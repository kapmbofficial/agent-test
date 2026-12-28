/* 게임: 해월당 · 귀전 던지기((나) 몰아 적기) · 사다리 타기 */
'use strict';

function gameStatusLine(me, recvName) {
  if (!me.하루1회제한) return '';
  return me.오늘.게임 ? `<div class="status"><span class="lamp off"></span><span>${recvName ? esc(recvName) + ' 요원은 ' : ''}오늘은 이미 ${me.오늘.게임 === 'HW' ? '해월당' : '귀전 던지기'}을(를) 이용했어요</span></div>`
    : `<div class="status"><span class="lamp"></span><span>오늘 뽑기 가능 <span class="sub">(해월당·귀전 둘 중 1회)</span></span></div>`;
}
/** 대신 해 주기 목록에서 뺄 요원: 나 + 오늘 이미 게임한 요원 */
async function availableExclude(key) {
  let t = { 게임함: [], 허용: {} };
  try { t = await get('game.today', {}, { fresh: true }); } catch (e) {}
  const allow = ((t.허용 || {})[key] || []).map(String);
  const done = (key === 'SD' ? t.사다리함 : t.게임함) || [];
  return S.boot.멤버.map((m) => String(m.번호)).filter((no) => no === String(S.agent) || done.map(String).includes(no) || !allow.includes(no));
}
/** 오늘 내가 받은 해월당·귀전 서류 (그날 결과를 화면에 계속 보여 주려고) */
async function todayDoc(code) {
  try {
    const day = (S.me && S.me.오늘 && S.me.오늘.날짜) || '';
    const r = await get('docs', { 요원번호: S.agent, 종류: '확인증' }, { fresh: true });
    return (r.서류 || []).find((d) => d.코드 === code && String(d.대상 && d.대상.번호) === String(S.agent) && String(d.일시).slice(0, 10) === day && !d.취소됨) || null;
  } catch (e) { return null; }
}
async function recentOf(code, n = 5) {
  try { const r = await get('ledger', { 요원번호: S.agent, 기간: '전체' }); return r.줄.filter((x) => x.코드 === code).slice(0, n); } catch (e) { return []; }
}

/* S10 해월당 */
screen('haewoldang', { title: '해월당', enter: '해월당 문을 여는 중…', color: '#191C33', fg: '#EDE7D6' }, async ({ el }) => {
  const [me, cards] = await Promise.all([refreshMe(), cached('cards', () => get('cards'))]);
  const pass = (me.쿠폰 || []).find((c) => c.대상 === 'HW_FREE');
  const free = cards.무료기간 || (pass ? pass.이름 : '');
  const recent = await recentOf('HW');
  el.innerHTML = `${header('해월당', 'WELFARE / HAEWOLDANG')}${evBand('HW')}
    <div class="split"><div>
      <section class="dark" style="background:#191C33;align-items:center;text-align:center;min-height:340px;justify-content:center" data-stage>
        <div class="col" style="align-items:center;gap:16px" data-stack>
          <div style="position:relative;width:160px;height:190px">${[-10, 10, 0].map((r, i) => `<div style="position:absolute;left:20px;top:0;width:120px;height:180px;border-radius:9px;background:radial-gradient(circle at 50% 38%,#E9D9A4 0 16px,transparent 17px),linear-gradient(160deg,#2B2F55,#14162A);border:2px solid #C9A55B;box-shadow:0 6px 14px rgba(0,0,0,.4);transform:rotate(${r}deg) translateX(${i === 2 ? 0 : r * 2}px)"></div>`).join('')}</div>
          <p class="lead" style="margin:0">달빛 아래 패를 한 장 뽑습니다.</p>
          <span class="small" style="color:#B9B4C8">카드 100장 · 이용료 ${free ? `<s>${P(cards.이용료)}</s> 0P (${esc(free)})` : P(cards.이용료)}</span></div>
      </section></div>
      <div>${gameStatusLine(me)}
      <div class="panel col"><button class="btn full" data-mine ${me.하루1회제한 && me.오늘.게임 ? 'disabled' : ''}>내 카드 뽑기</button>
        <button class="btn ghost full" data-other>다른 요원 대신 뽑아 주기</button>
        <span class="tiny sub">대신 뽑기: 이용료·카드 포인트·하루 1회 모두 받는 요원 몫</span></div>
      <div class="panel"><h2>최근 내 기록</h2>${recent.length ? recent.map((x) => `<div class="between small" style="padding:4px 0"><span>${esc(x.한줄)}</span><span class="mono ${x.증감 < 0 ? 'minus' : 'plus'}">${sgn(x.증감)}P</span></div>`).join('') : '<span class="small sub">아직 없습니다.</span>'}</div></div></div>`;
  const stage = $('[data-stage]', el);
  const run = async (recv) => {
    const self = String(recv.번호) === String(S.agent);
    const fee = free && self ? 0 : cards.무료기간 ? 0 : cards.이용료;
    const ok = await confirmBox({ title: self ? '카드를 뽑을까요?' : `${recv.이름} 요원 대신 뽑기`, body: `이용료 <b>${fee ? P(fee) : '0P'}</b>`, ok: '뽑기' });
    if (!ok) return;
    // 누르자마자 연출 시작 (서버 응답을 기다리는 동안에도 화면이 움직임)
    const before = stage.innerHTML;
    stage.innerHTML = `<div class="moon"><span class="glow"></span><p class="serif fade" style="position:relative;color:#DCD5C3">달빛이 번지는 중…</p></div>`;
    stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
    let r;
    try { [r] = await Promise.all([post('haewol.draw', { 받는요원: recv.번호, 뽑는요원: S.agent }, { quiet: true }), sleep(reduced() ? 0 : 1300)]); }
    catch (e) { stage.innerHTML = before; fail(e); return; }
    showCard(r.카드, r.doc, self, recv.이름);
    refreshMe();
  };
  // 뽑은 카드 화면 (오늘 이미 뽑았으면 들어올 때도 이 화면)
  const showCard = (c, doc, self, recvName) => {
    const desc = c.해설 || ((cards.카드 || []).find((x) => x.이름 === c.카드) || {}).해설 || '';
    stage.innerHTML = `<div class="col" style="align-items:center;gap:10px;padding:8px 4px"><div class="hwcard reveal"><img src="${img(c.이미지)}" alt="${esc(c.카드)}"></div>
      <b class="serif fade" style="font-size:24px;animation-delay:.5s">${esc(c.카드)}</b><span class="mono fade" style="font-size:20px;color:${c.포인트 < 0 ? '#F0A49A' : '#E9CD86'};animation-delay:.6s">${sgn(c.포인트)}P</span>
      ${desc ? `<p class="fade" style="margin:2px 0 0;max-width:420px;font-size:14px;line-height:1.75;color:#DCD5C3;white-space:pre-line;animation-delay:.8s">${esc(desc)}</p>` : ''}
      ${c.인연 ? `<div class="fade row" style="gap:10px;align-items:center;border:1px solid rgba(201,165,91,.5);border-radius:10px;padding:8px 12px;animation-delay:.9s"><span class="bondmark" style="width:36px;height:36px;font-size:17px">${esc(BOND_MARK[c.인연] || c.인연.slice(0, 1))}</span><span class="small" style="color:#E9CD86;text-align:left">오늘의 인연 <b>${esc(c.인연)} 문양</b><br><span style="color:#B9B4C8">같은 문양을 받은 사람을 밴드에서 찾아보세요</span></span></div>` : ''}
      <span class="small fade" style="color:#B9B4C8;animation-delay:1s">${self ? '' : esc(recvName) + ' 요원 · '}이용료 ${P(c.이용료)} · 순변동 ${sgn(c.포인트 - c.이용료)}P</span>
      <span class="tiny fade" style="color:#8E89A0;animation-delay:1.1s">카드를 누르면 크게 볼 수 있어요</span>
      <div class="row fade" style="gap:8px;animation-delay:1.2s"><button class="btn gold sm" data-fortune>오늘의 패 저장</button>${self ? '' : '<button class="btn ghost sm" style="color:#EDE7D6;border-color:#5A5C78" data-back>확인</button>'}</div></div>`;
    if ($('[data-back]', stage)) $('[data-back]', stage).onclick = () => route();
    $('[data-fortune]', stage).onclick = () => openDoc(doc, { note: '밴드 해월당 글에 올려 같은 문양의 인연을 찾아보세요' });
    // 카드를 누르면 크게 (카드 그림 안의 설명을 읽기 쉽게)
    $('.hwcard', stage).style.cursor = 'zoom-in';
    $('.hwcard', stage).onclick = () => { const m = modal(`<img src="${img(c.이미지)}" alt="${esc(c.카드)}" style="max-width:min(92vw,460px);max-height:80vh;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.5)"><button class="btn ghost full" style="color:#fff;border-color:#6B7780;max-width:360px" data-x>닫기</button>`, 'docwin'); $('[data-x]', m).onclick = () => m.close(); };
  };
  if (me.오늘.게임 === 'HW') { const d = await todayDoc('HW'); if (d && d.내용) showCard(d.내용, d, true, ''); }
  $('[data-mine]', el).onclick = () => run(me.요원);
  $('[data-other]', el).onclick = async () => { const a = await pickAgent({ title: '누구에게 카드를 뽑아 줄까요?', exclude: await availableExclude('HW'), note: '대신 뽑기를 허용했고, 오늘 아직 해월당·귀전을 안 한 요원만 보여요' }); if (a) run(a); };
});

/* S11 귀전 던지기 */
function coinHTML(face, cls = '') {
  const t = face === '뒤' ? '<span style="top:6px;transform:translateX(-50%)">管</span><span style="top:auto;bottom:6px;transform:translateX(-50%)">局</span>'
    : '<span style="top:6px;transform:translateX(-50%)">鬼</span><span style="top:auto;bottom:6px;transform:translateX(-50%)">錢</span><span style="left:auto;right:8px;top:50%;transform:translateY(-50%)">通</span><span style="left:8px;top:50%;transform:translateY(-50%)">寶</span>';
  return `<div class="coin ${cls}"><div class="c4">${t}</div></div>`;
}
screen('gwijeon', { title: '귀전 던지기', noQuiet: true, enter: '귀전함 문을 여는 중…', color: '#2A1C1A', fg: '#F0E6D2' }, async ({ el }) => {
  let mode = 'real';
  let [info] = await Promise.all([get('gwijeon.active', { 요원번호: S.agent }), refreshMe()]);
  let recv = S.me.요원;
  let game = info.진행중;                 // 서버 판 (실전)
  let prac = null;                       // 연습은 판 없이 매번 따로 던짐
  let seq = [];
  let last = null;                       // 마지막으로 던진 결과 {seq, res} — 화면에 그대로 남김
  let lastDoc = null;                    // 끝난 판의 확인증
  const MAX = info.최대;
  const feeFor = () => (mode === 'practice' ? 0 : (game ? game.참가비 : (String(recv.번호) === String(S.agent) && info.첫이용무료) || info.무료기간 ? 0 : info.참가비));
  const succ = () => (mode === 'practice' ? (prac ? prac.성공 : 0) : (game ? game.성공 : 0));
  const remain = () => (mode === 'practice' ? MAX : MAX - succ());
  const payout = (s, failed, fee) => (s <= 0 ? fee : failed ? info.첫성공 : info.첫성공 + info.추가성공 * (s - 1));
  const draw = (msg = '') => {
    const g = mode === 'practice' ? prac : game;
    const st = g ? (g.상태 || '진행') : null;
    const s = succ();
    el.innerHTML = `${header('귀전 던지기', 'WELFARE / GWIJEON', `<div class="seg"><button class="${mode === 'real' ? 'on' : ''}" data-m="real">실전</button><button class="${mode === 'practice' ? 'on' : ''}" data-m="practice">연습</button></div>`)}
      ${mode === 'real' ? evBand('GJ') : ''}
      <div class="split"><div><section class="dark" style="background:#2A1C1A;color:#F0E6D2;align-items:center;text-align:center;min-height:330px;justify-content:center" data-stage>
        ${mode === 'practice' ? '<span class="small" style="color:#E9CD86">연습 · 포인트 변동 없음</span>' : ''}
        <div class="row" style="gap:18px;justify-content:center" data-coins>${last ? resultHTML(last.seq, last.res) : coinHTML('앞')}</div>
        <p class="lead" style="margin:6px 0 0">${msg || (g ? `성공 ${s}회 · 지금 받으면 ${P(payout(s, false, feeFor()))}` : '앞뒤 순서를 적고 한 번에 던집니다')}</p>
        ${mode === 'practice' ? '' : `<span class="small" style="color:#C8B8A0">첫 성공 ${P(info.첫성공)} · 이어서 성공할 때마다 +${P(info.추가성공)} · 최대 ${MAX}회</span>`}
      </section></div><div>
      ${mode === 'real' && !game ? `${S.me.하루1회제한 && S.me.오늘.게임 && String(recv.번호) === String(S.agent) ? `<div class="status"><span class="lamp off"></span><span>오늘은 이미 ${S.me.오늘.게임 === 'HW' ? '해월당' : '귀전 던지기'}을(를) 이용했어요</span></div>` : ''}
        <div class="panel col"><div class="between"><span class="small sub">받을 요원</span><div class="seg"><button class="${String(recv.번호) === String(S.agent) ? 'on' : ''}" data-me>나</button><button class="${String(recv.번호) !== String(S.agent) ? 'on' : ''}" data-other>대신 던져 주기</button></div></div>
        ${String(recv.번호) !== String(S.agent) ? `<div class="row small">${photo(recv, 'xs')} <b>${esc(label(recv))}</b> 요원에게</div>` : ''}
        <div class="between small"><span class="sub">참가비</span><b>${feeFor() ? P(feeFor()) : `0P (${String(recv.번호) === String(S.agent) && info.첫이용무료 ? '첫 이용' : esc(info.무료기간 || '무료')})`}</b></div></div>` : ''}
      ${g && st === '실패대기' ? `<div class="panel col"><b>틀렸습니다!</b>${String(game.받는요원.번호) === String(S.agent) && String(game.던지는요원.번호) === String(S.agent) ? `<span class="small sub">"진짜 찐막" 쿠폰으로 한 번 더 던질 수 있어요.</span>
        <button class="btn gold full" data-coupon>쿠폰 쓰고 한 번 더</button>` : '<span class="small sub">대신 던질 때는 쿠폰을 쓸 수 없어요.</span>'}<button class="btn ghost full" data-stop>그만하기 (${P(payout(s, true, feeFor()))} 받기)</button></div>` : ''}
      ${!(g && st === '실패대기') && !(g && g.끝) ? `<div class="panel col"><div class="between"><b>순서 적기</b><span class="small sub">남은 칸 ${remain() - seq.length}</span></div>
        <div class="row" style="gap:8px;flex-wrap:wrap" data-seq>${Array.from({ length: remain() }, (_, i) => seq[i] ? `<span class="seqslot ${seq[i] === '앞' ? 'f' : 'b'}">${seq[i]}</span>` : '<span class="seqslot"></span>').join('')}</div>
        <div class="row"><button class="btn grow" style="background:#C9A55B;color:#2A1C1A" data-add="앞">앞</button><button class="btn grow" style="background:#5A3A2A" data-add="뒤">뒤</button></div>
        <div class="row"><button class="btn ghost sm grow" data-del ${seq.length ? '' : 'disabled'}>칸 지우기</button><button class="btn sm grow" data-throw ${seq.length ? '' : 'disabled'}>던지기 (${seq.length}개)</button></div>
        ${g && s > 0 ? `<button class="btn ghost full" data-stop>그만하고 받기 · ${P(payout(s, false, feeFor()))}</button>` : ''}</div>` : ''}
      ${g && g.끝 ? `<div class="panel col">${lastDoc ? '<button class="btn gold full" data-doc>결과 이미지 저장</button>' : ''}<button class="btn ghost full" data-again>처음으로</button></div>` : ''}
      ${mode === 'practice' ? '<div class="panel small sub" style="line-height:1.7">· 연습은 포인트가 움직이지 않아요. 순서를 적고 던져서 몇 개 맞는지만 봅니다.</div>' : `<div class="panel small sub" style="line-height:1.7">· 적은 걸 전부 맞히면 <b>그만하고 받기 / 이어서 더 던지기</b>를 고릅니다.<br>· 첫 판에 틀리면 참가비를 돌려드려요(순 0). 성공한 뒤 틀리면 첫 성공 ${P(info.첫성공)}만.<br>· 앱을 닫아도 판은 이어집니다. 자정까지 안 끝내면 자동으로 받습니다.</div>`}
      </div></div>`;
    $$('[data-m]', el).forEach((b) => (b.onclick = () => { if (b.dataset.m === mode) return; mode = b.dataset.m; seq = []; last = null; draw(); }));
    const q = (s2) => $(s2, el);
    if (q('[data-me]')) q('[data-me]').onclick = () => { recv = S.me.요원; draw(); };
    if (q('[data-other]')) q('[data-other]').onclick = async () => { const a = await pickAgent({ title: '누구에게 던져 줄까요?', exclude: await availableExclude('GJ'), note: '대신 던지기를 허용했고, 오늘 아직 해월당·귀전을 안 한 요원만 보여요' }); if (a) { recv = a; draw(); } };
    $$('[data-add]', el).forEach((b) => (b.onclick = () => { if (seq.length < remain()) { seq.push(b.dataset.add); draw(); } }));
    if (q('[data-del]')) q('[data-del]').onclick = () => { seq.pop(); draw(); };
    if (q('[data-throw]')) q('[data-throw]').onclick = doThrow;
    $$('[data-stop]', el).forEach((b) => (b.onclick = doStop));
    if (q('[data-coupon]')) q('[data-coupon]').onclick = async () => { try { const r = await post('gwijeon.coupon', { 판ID: game.판ID, 요원번호: S.agent }); game = r.판; seq = []; draw('쿠폰을 썼습니다. 다시 적어 던지세요.'); } catch (e) { fail(e); } };
    if (q('[data-again]')) q('[data-again]').onclick = async () => { seq = []; last = null; lastDoc = null; game = null; info = await get('gwijeon.active', { 요원번호: S.agent }); await refreshMe(); draw(); };
    if (q('[data-doc]')) q('[data-doc]').onclick = () => openDoc(lastDoc);
  };
  // 던지는 모션은 한 번, 결과는 탕·탕·탕 바로바로
  const slotRow = (seqUsed, res) => seqUsed.map((f, i) => `<span class="seqslot ${f === '앞' ? 'f' : 'b'} ${res && i < res.length ? (res[i] === f ? 'ok' : 'ng') : ''}">${f}</span>`).join('');
  // pre = 같은 판에서 앞서 던진 결과 {seq, res} — 이어 던질 때도 판이 끝날 때까지 화면에 남김
  const tossStart = (seqUsed, pre) => {
    const box = $('[data-coins]', el);
    const ps = pre ? pre.seq : [], pr = pre ? pre.res : [];
    box.innerHTML = `<div class="col" style="align-items:center"><div class="col" style="align-items:center">${coinHTML('앞', 'toss')}<div class="coinshadow toss"></div></div><div class="row" style="gap:6px;margin-top:12px;flex-wrap:wrap;justify-content:center">${slotRow(ps, pr)}${slotRow(seqUsed)}</div></div>`;
    return Date.now();
  };
  const reveal = async (t0, seqUsed, results, pre) => {
    await sleep(Math.max(0, (reduced() ? 0 : 1300) - (Date.now() - t0)));
    const box = $('[data-coins]', el);
    const ps = pre ? pre.seq : [], pr = pre ? pre.res : [];
    for (let i = 1; i <= results.length; i++) {
      const ok = results[i - 1] === seqUsed[i - 1];
      box.innerHTML = `<div class="col" style="align-items:center"><div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap">${pr.concat(results.slice(0, i)).map((f) => `<div style="transform:scale(.62);margin:-18px -14px">${coinHTML(f)}</div>`).join('')}</div>
        <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap;justify-content:center">${slotRow(ps, pr)}${slotRow(seqUsed, results.slice(0, i))}</div><b style="margin-top:8px;color:${ok ? '#9FD3A8' : '#F0A49A'}">${ok ? (i === results.length && results.length === seqUsed.length ? '모두 맞힘' : '맞힘') : '틀림'}</b></div>`;
      await sleep(reduced() ? 0 : 280);
    }
    await sleep(reduced() ? 0 : 500);
  };
  const animate = async (seqUsed, results) => reveal(tossStart(seqUsed), seqUsed, results);
  // 던진 결과를 화면에 남겨 두는 그림 (동전 + 내가 적은 칸 맞음/틀림)
  const resultHTML = (seqUsed, results) => {
    const okN = results.filter((f, i) => f === seqUsed[i]).length;
    const allOk = okN === results.length && results.length === seqUsed.length;
    return `<div class="col" style="align-items:center"><div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap">${results.map((f) => `<div style="transform:scale(.62);margin:-18px -14px">${coinHTML(f)}</div>`).join('')}</div>
      <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap;justify-content:center">${slotRow(seqUsed, results)}</div><b style="margin-top:8px;color:${allOk ? '#9FD3A8' : '#F0A49A'}">${allOk ? '모두 맞힘' : '틀림'}</b></div>`;
  };
  // 끝났을 때 멘트: 3~5회 성공은 단계별(중길·대길·천운)
  const endMsg = (succN, failed) => {
    const t = gjTier(succN);
    if (t) return `<span class="serif" style="color:${t[3]};font-size:${succN >= 5 ? 30 : 24}px;font-weight:900">${t[0]} · ${t[1]}</span><br>${t[2]}${failed ? '<br><span style="font-size:14px;color:#C8B8A0">…마지막 닢이 미끄러졌습니다.</span>' : ''}`;
    return failed ? (succN ? `성공 ${succN}회 뒤 실패 · ${P(info.첫성공)} 받음` : '첫 판 실패 · 참가비 반환') : `${succN}회 연속 성공!`;
  };
  const doThrow = async () => {
    const used = seq.slice();
    $$('button', el).forEach((b) => (b.disabled = true));
    if (mode === 'practice') {
      const res = used.map(() => (Math.random() < 0.5 ? '앞' : '뒤'));
      await animate(used, res); seq = [];
      const okN = res.filter((f, i) => f === used[i]).length;
      last = { seq: used, res };
      draw(okN === used.length ? `${used.length}개 모두 맞혔어요!` : `${used.length}개 중 ${okN}개 맞힘`);
      return;
    }
    const pre = game && last ? last : null; // 같은 판에서 앞서 던진 결과
    const t0 = tossStart(used, pre); // 누르자마자 던지는 모션
    try {
      if (!game) {
        const st = await post('gwijeon.start', { 받는요원: recv.번호, 던지는요원: S.agent }, { quiet: true });
        game = st.판;
        if (st.이어하기) { toast('진행 중인 판이 있어 이어서 던집니다.'); seq = []; draw(); return; }
      }
      const r = await post('gwijeon.throw', { 판ID: game.판ID, 순서: used, 요원번호: S.agent }, { quiet: true });
      await reveal(t0, used, r.결과, pre); seq = [];
      last = pre ? { seq: pre.seq.concat(used), res: pre.res.concat(r.결과) } : { seq: used, res: r.결과 };
      game = r.판;
      if (r.끝) { game.끝 = true; lastDoc = r.doc || null; draw(endMsg(r.판.성공, r.실패)); refreshMe(); }
      else if (r.실패) draw('틀렸습니다!');
      else draw(`모두 맞혔습니다! 성공 ${r.판.성공}회 · 그만 받을지, 더 던질지 고르세요`);
    } catch (e) { fail(e); draw(); }
  };
  const doStop = async () => {
    const s = succ(); const failedState = game.상태 === '실패대기';
    if (!(await confirmBox({ title: '그만하고 받을까요?', body: `${P(payout(s, failedState, feeFor()))}를 받고 판을 끝냅니다.`, ok: '받기' }))) return;
    try { const r = await post('gwijeon.stop', { 판ID: game.판ID, 요원번호: S.agent }); game = r.판; game.끝 = true; lastDoc = r.doc || null; draw(endMsg(s, failedState) + ` · ${P(payout(s, failedState, feeFor()))} 받음`); refreshMe(); } catch (e) { fail(e); }
  };
  if (game) { recv = member(game.받는요원.번호) || recv; }
  else if (S.me.오늘.게임 === 'GJ') {
    // 오늘 이미 던졌으면 그날 결과를 계속 보여 줌
    const d = await todayDoc('GJ');
    if (d && d.내용) {
      const rs = (d.내용.라운드 || []).filter((r) => !r.쿠폰으로무효);
      last = { seq: [].concat(...rs.map((r) => r.순서.slice(0, r.결과.length))), res: [].concat(...rs.map((r) => r.결과)) };
      lastDoc = d;
      game = { 끝: true, 성공: d.내용.성공, 상태: '끝', 받는요원: { 번호: S.agent }, 던지는요원: { 번호: S.agent } };
      draw('오늘의 결과 · ' + endMsg(d.내용.성공, d.내용.실패));
      return;
    }
  }
  draw(game ? '진행 중인 판이 있습니다 · 그 자리부터 이어서' : '');
});

/* S12 사다리 타기 */
screen('ladder', { title: '사다리 타기', enter: '사다리 판을 펴는 중…', color: '#3A2A18', fg: '#F4EEDD' }, async ({ el, params }) => {
  if (params[0]) return ladderBoard(el, params[0]);
  const r = await get('ladder.list', { 요원번호: S.agent });
  el.innerHTML = `${header('사다리 타기', 'WELFARE / LADDER')}${evBand('SD')}
    <section class="dark" style="background:#3A2A18;color:#F4EEDD"><p class="lead">판을 열고 링크를 밴드에 붙이면, 5명이 모이는 순간 자동으로 시작합니다.</p>
      <span class="small" style="color:#D8C8A8">참가비 ${P(r.참가비)} (첫 참여 무료) · 신수를 골라 내려가면 ${r.상금.map((x) => Number(x.금액)).sort((a, c) => c - a).map(fmt).join(' / ')}P 중 하나 · 자정까지 안 차면 환불</span></section>
    ${r.오늘참가 ? `<div class="status click" onclick="go('ladder/${r.오늘참가}')"><span class="lamp"></span><span>오늘 ${r.오늘참가}번 판에 참가했어요 (하루 한 판)</span></div>` : ''}
    <div class="panel col"><button class="btn full" data-open ${r.오늘참가 ? 'disabled' : ''}>새 판 열기</button><span class="tiny sub">판을 연 요원도 신수 하나를 골라 함께 참가합니다. 내 참가비: ${r.내참가비 ? P(r.내참가비) : '0P (무료)'}</span></div>
    <div style="padding:0 16px"><h2 class="date-h">모집 중</h2>${r.모집.length ? `<div class="list">${r.모집.map((b) => `<button class="li" onclick="go('ladder/${b.판번호}')"><span class="mark" style="border-top-color:#6B4A2A;color:#6B4A2A">${b.판번호}</span><div class="grow col" style="gap:2px"><span class="tt">${esc(label(b.연요원))} 요원의 판</span><span class="ss">${esc(b.연일시)}</span></div><b class="mono">${b.참가수}/5</b></button>`).join('')}</div>` : '<div class="empty">모집 중인 판이 없습니다.</div>'}
    ${r.오늘끝남.length ? `<h2 class="date-h">오늘 끝난 판</h2><div class="list">${r.오늘끝남.map((b) => `<button class="li" onclick="go('ladder/${b.판번호}')"><span class="mark" style="border-top-color:#999">${b.판번호}</span><div class="grow col" style="gap:2px"><span class="tt">${b.상태 === '완료' ? '결과 나옴' : '해산 · 환불'}</span><span class="ss">${esc(b.끝난일시)}</span></div></button>`).join('')}</div>` : ''}</div>`;
  $('[data-open]', el).onclick = async () => {
    const bs = r.상금.map((x) => x.신수);
    const m = modal(`<h3>어느 신수를 고를까요?</h3><p class="small sub">판을 연 요원도 신수 하나를 골라 참가합니다. 참가비 ${r.내참가비 ? P(r.내참가비) : '0P (첫 참여 무료)'}</p>
      <div class="row" style="gap:6px">${bs.map((nm, i) => `<button class="slotbtn grow" data-s="${i + 1}"><b style="font-size:15px">${esc(nm)}</b></button>`).join('')}</div><div class="acts"><button class="btn ghost" data-x>취소</button></div>`);
    $('[data-x]', m).onclick = () => m.close();
    $$('[data-s]', m).forEach((b) => (b.onclick = async () => {
      m.close();
      try { const x = await post('ladder.open', { 요원번호: S.agent, 칸: Number(b.dataset.s) }); refreshMe(); S.afterRoute = () => shareBoard(x.판, true); go('ladder/' + x.판.판번호); } catch (e) { fail(e); }
    }));
  };
});
const BEASTS = ['구미호', '해태', '청룡', '주작', '백호'];
function beastOf(b, slot) { return ((b && b.칸신수 && b.칸신수.length ? b.칸신수 : BEASTS)[Number(slot) - 1]) || slot + '칸'; }
function boardLink(b) { return b.링크 && b.링크.startsWith('http') ? b.링크 : location.origin + location.pathname + '#ladder/' + b.판번호; }
function shareBoard(b, opened) {
  b = Object.assign({}, b, { 링크: boardLink(b) });
  const m = modal(`${opened ? '<h3 style="color:#fff">판이 열렸습니다</h3>' : ''}<div class="docbox">${recruitImage(b)}</div>
    <div class="col" style="width:min(360px,100%)"><button class="btn light full" data-copy>${ICON.copy} 판 링크 복사</button><button class="btn ghost full" style="color:#fff;border-color:#6B7780" data-save>${ICON.down} 모집 공고 이미지 저장</button>
    <button class="btn ghost full" style="color:#fff;border-color:#6B7780" data-x>닫기</button><span class="small" style="color:#C3CCD2;text-align:center">밴드 사다리 게시글에 링크를 붙이면, 누른 사람이 이 판으로 바로 들어옵니다.</span></div>`, 'docwin');
  $('[data-copy]', m).onclick = async () => { try { await navigator.clipboard.writeText(b.링크); toast('링크를 복사했습니다.'); } catch (e) { prompt('링크를 복사하세요', b.링크); } };
  $('[data-save]', m).onclick = () => saveImage($('.docbox > *', m), `사다리_${b.판번호}번판_모집`);
  $('[data-x]', m).onclick = () => m.close();
}
async function ladderBoard(el, no) {
  let r;
  try { r = await get('ladder.get', { 판번호: no, 요원번호: S.agent }); } catch (e) { el.innerHTML = `${header('사다리 타기', 'WELFARE / LADDER')}<div class="empty">${esc(e.message)}<br><br><button class="btn sm" onclick="go('ladder')">판 목록</button></div>`; return; }
  const b = r.판;
  const mine = b.내칸;
  const done = b.상태 === '완료';
  const myRes = done && (b.결과 || []).find((x) => x.요원 === String(S.agent));
  el.innerHTML = `${header(`사다리 ${b.판번호}번 판`, 'WELFARE / LADDER')}
    ${b.상태 === '해산' ? `<div class="status"><span class="lamp off"></span><span>${esc(b.해산사유 || '해산된 판')} · 참가비를 돌려드렸어요</span></div>` : ''}
    ${done ? `<div class="status"><span class="lamp" style="background:#C0392B"></span><span>끝난 판입니다${myRes ? ` · 내 결과 <b>${esc(beastOf(b, myRes.칸))} +${P(myRes.금액)}</b>` : ''}</span></div>` : ''}
    <div class="split"><div><section class="panel" style="background:#F4EEDD;border-color:#CBBE9F">
      <div class="row" style="gap:6px;margin-bottom:10px">${b.칸.map((s) => {
        const me2 = s.요원 && s.요원.번호 === String(S.agent);
        const bn = beastOf(b, s.칸);
        return `<button class="slotbtn grow ${s.요원 ? 'taken' : ''} ${me2 ? 'me' : ''}" data-slot="${s.칸}" ${s.요원 || b.상태 !== '모집' ? 'disabled' : ''}><span class="tiny">${esc(bn)}</span>${s.요원 ? photo(s.요원, 'xs') + `<b>${esc(s.요원.이름.split(' ')[0])}</b>` : '<b>빈 자리</b>'}</button>`;
      }).join('')}</div>
      <div class="lad" data-lad>${ladderSvg(b, done, done && mine ? mine : 0)}</div></section></div>
    <div><div class="panel col">${b.상태 === '모집' ? `<div class="between"><span class="small sub">참가 ${b.참가수}/5 · 연 요원 ${esc(label(b.연요원))}</span></div>
      ${mine ? `<span class="small">${esc(beastOf(b, mine))}(으)로 참가 중 · 빈 신수를 누르면 다른 요원을 넣을 수 있어요 · 5명이 모이면 자동 시작</span><button class="btn ghost full" data-leave>빠지기 (참가비 환불)</button>` : `<span class="small">빈 신수를 눌러 참가하거나 다른 요원을 넣으세요 · 내 참가비 ${r.내참가비 ? P(r.내참가비) : '0P (무료)'}</span>`}
      ${b.참가수 < 5 ? '<button class="btn ghost full" data-many>여러 명 한 번에 넣기</button>' : ''}
      <button class="btn full" data-share>${ICON.copy} 판 링크 · 모집 공고</button>` : ''}
      ${done ? '<button class="btn full" data-board>결과판 이미지</button>' : ''}
      <button class="btn ghost full" onclick="go('ladder')">판 목록</button></div></div></div>`;
  // 다른 요원 넣기 (사다리 대신 넣기를 허용한 요원만, 참가비는 그 요원 지갑에서)
  const addOther = async (slot) => {
    const onBoard = b.칸.filter((x) => x.요원).map((x) => String(x.요원.번호));
    const ex = (await availableExclude('SD')).concat(onBoard);
    const a = await pickAgent({ title: `${beastOf(b, slot)} 자리에 누구를 넣을까요?`, exclude: ex, note: '사다리 대신 넣기를 허용했고 오늘 사다리를 안 한 요원만 보여요. 참가비는 그 요원이 냅니다.' });
    if (!a) return;
    if (!(await confirmBox({ title: `${a.이름} 요원을 ${beastOf(b, slot)}(으)로 넣을까요?`, body: '참가비는 그 요원 잔액에서 빠지고, 서류함에 알림이 갑니다.', ok: '넣기' }))) return;
    try {
      const x = await post('ladder.join', { 판번호: b.판번호, 칸: slot, 참가요원: a.번호, 넣는요원: S.agent });
      if (x.시작) { await ladderBoard(el, no); ladderFinale(x.판); } else { toast(`${a.이름} 요원을 넣었습니다.`); ladderBoard(el, no); }
    } catch (e) { fail(e); ladderBoard(el, no); }
  };
  // 여러 명 한 번에 넣기: 빈 자리마다 요원을 지정 → 되는 사람만 들어가고, 안 된 사람은 이유를 알려 줌
  const mb = $('[data-many]', el); if (mb) mb.onclick = async () => {
    const empty = b.칸.filter((x) => !x.요원).map((x) => x.칸);
    const onBoard = b.칸.filter((x) => x.요원).map((x) => String(x.요원.번호));
    const baseEx = (await availableExclude('SD')).concat(onBoard);
    const pick = {}; // 칸 → 요원
    const m = modal(`<h3>여러 명 한 번에 넣기</h3><p class="small sub" style="margin:-4px 0 10px">빈 자리마다 넣을 요원을 고르세요. 사다리 대신 넣기를 허용했고 오늘 사다리를 안 한 요원만 고를 수 있습니다. 참가비는 각자 냅니다.</p><div class="col" style="gap:8px" data-rows></div><div class="acts"><button class="btn ghost" data-x>닫기</button><button class="btn" data-ok disabled>넣기</button></div>`);
    const drawRows = () => {
      $('[data-rows]', m).innerHTML = empty.map((sl) => `<div class="between" style="gap:8px"><b class="small" style="min-width:64px">${esc(beastOf(b, sl))}</b><button class="btn ghost sm grow" data-pk="${sl}">${pick[sl] ? esc(pick[sl].이름) : '요원 고르기'}</button>${pick[sl] ? `<button class="btn ghost sm" data-rm="${sl}">빼기</button>` : ''}</div>`).join('');
      const cnt = Object.keys(pick).length; const ok = $('[data-ok]', m); ok.disabled = !cnt; ok.textContent = cnt ? `${cnt}명 넣기` : '넣기';
      $$('[data-pk]', m).forEach((bt) => (bt.onclick = async () => { const sl = Number(bt.dataset.pk); const a = await pickAgent({ title: `${beastOf(b, sl)} 자리에 누구를 넣을까요?`, exclude: baseEx.concat(Object.entries(pick).filter(([k]) => Number(k) !== sl).map(([, v]) => String(v.번호))), note: '참가비는 그 요원이 냅니다.' }); if (a) { pick[sl] = a; drawRows(); } }));
      $$('[data-rm]', m).forEach((bt) => (bt.onclick = () => { delete pick[Number(bt.dataset.rm)]; drawRows(); }));
    };
    drawRows();
    $('[data-x]', m).onclick = () => m.close();
    $('[data-ok]', m).onclick = async () => {
      const list = Object.entries(pick).map(([sl, a]) => ({ 칸: Number(sl), 요원번호: a.번호 }));
      try {
        const x = await post('ladder.joinMany', { 판번호: b.판번호, 요원번호: S.agent, 넣는요원: S.agent, 참가: list });
        m.close();
        const failed = x.실패 || [];
        if (x.시작) { await ladderBoard(el, no); ladderFinale(x.판); } else { await ladderBoard(el, no); }
        if (failed.length) modal(`<h3>${(x.성공 || []).length}명 넣음 · ${failed.length}명은 못 넣음</h3><div class="col small" style="gap:6px;line-height:1.6">${failed.map((f) => `<div><b>${esc(f.이름 || f.요원번호)}</b> · ${esc(f.이유)}</div>`).join('')}</div><div class="acts"><button class="btn" onclick="this.closest('.modal').close()">확인</button></div>`);
        else toast(`${(x.성공 || []).length}명을 넣었습니다.`);
      } catch (e) { fail(e); ladderBoard(el, no); }
    };
  };
  $$('[data-slot]', el).forEach((btn) => (btn.onclick = async () => {
    const slot = Number(btn.dataset.slot);
    if (mine || r.오늘참가) { addOther(slot); return; }
    const m2 = modal(`<h3>${esc(beastOf(b, slot))} 자리</h3><div class="col" style="gap:8px"><button class="btn full" data-me>내가 참가</button><button class="btn ghost full" data-other>다른 요원 넣기</button></div><div class="acts"><button class="btn ghost" data-x>닫기</button></div>`);
    const goMe = await new Promise((res) => {
      $('[data-x]', m2).onclick = () => { m2.close(); res(false); };
      $('[data-other]', m2).onclick = () => { m2.close(); res(false); addOther(slot); };
      $('[data-me]', m2).onclick = () => { m2.close(); res(true); };
    });
    if (!goMe) return;
    if (!(await confirmBox({ title: `${beastOf(b, slot)}(으)로 참가할까요?`, body: `참가비 ${r.내참가비 ? P(r.내참가비) : '0P (무료)'}${r.오늘참가 ? '<br><span class="minus small">오늘 이미 다른 판에 참가했어요.</span>' : ''}`, ok: '참가' }))) return;
    try {
      const x = await post('ladder.join', { 판번호: b.판번호, 칸: slot, 요원번호: S.agent });
      refreshMe();
      if (x.시작) { await ladderBoard(el, no); ladderFinale(x.판); } else { toast(`${beastOf(b, slot)}(으)로 참가했습니다.`); ladderBoard(el, no); }
    } catch (e) { fail(e); ladderBoard(el, no); }
  }));
  const q = (s) => $(s, el);
  if (q('[data-leave]')) q('[data-leave]').onclick = async () => {
    const opener = b.연요원 && b.연요원.번호 === String(S.agent);
    if (!(await confirmBox({ title: '이 판에서 빠질까요?', body: opener ? '판을 연 요원이 빠지면 <b>판이 해산</b>되고 모두에게 참가비를 돌려드립니다.' : '참가비를 돌려드립니다.', ok: '빠지기', danger: opener }))) return;
    try { await post('ladder.leave', { 판번호: b.판번호, 요원번호: S.agent }); refreshMe(); ladderBoard(el, no); } catch (e) { fail(e); }
  };
  if (q('[data-share]')) q('[data-share]').onclick = () => shareBoard(b);
  if (q('[data-board]')) q('[data-board]').onclick = () => ladderFinale(b, null, true);
  if (done && mine) post('ladder.seen', { 판번호: b.판번호, 요원번호: S.agent }, { quiet: true }).catch(() => {});
}
function ladderFinale(b, myDoc, quiet) {
  const m = modal(`${quiet ? '' : '<h3 style="color:#fff">결과가 나왔습니다!</h3>'}<div class="docbox">${ladderBoardImage(b)}</div>
    <div class="col" style="width:min(360px,100%)"><button class="btn light full" data-save>${ICON.down} 결과판 이미지 저장</button>
    <button class="btn ghost full" style="color:#fff;border-color:#6B7780" data-x>닫기</button>${quiet ? '' : '<span class="small" style="color:#C3CCD2;text-align:center">밴드 사다리 게시글에 올려 주세요</span>'}</div>`, 'docwin');
  $('[data-save]', m).onclick = () => saveImage($('.docbox > *', m), `사다리_${b.판번호}번판_결과`);
  $('[data-x]', m).onclick = () => { m.close(); route(); };
}
