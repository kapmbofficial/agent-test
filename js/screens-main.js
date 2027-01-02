/* 요원 공통 화면: 로그인 · 홈 · 요원증 · 서류함 · 내 기록 · 관리국 소식 · 소지품 */
'use strict';

/* S01 요원증 로그인 */
screen('login', { title: '요원증' }, async ({ el }) => {
  let team = '심원';
  const draw = (pick) => {
    if (pick) {
      el.innerHTML = `<div style="padding:60px 20px;display:flex;flex-direction:column;align-items:center;gap:16px;text-align:center">
        ${photo(pick, 'lg')}<div class="col" style="gap:4px;align-items:center"><span class="small sub">${esc(pick.팀)}팀 · ${esc(pick.직급)}</span><b class="serif" style="font-size:22px">${esc(pick.이름)}</b></div>
        <p class="serif" style="font-size:17px;margin:4px 0">${esc(pick.이름)} 요원님이 맞으십니까?</p>
        <div class="col" style="width:100%;max-width:320px"><button class="btn full" data-yes>맞습니다</button><button class="btn ghost full" data-again>다시 고르기</button></div></div>`;
      $('[data-yes]', el).onclick = async () => {
        S.agent = String(pick.번호); LS.set('agent', S.agent); S.adminMode = false; LS.set('adminMode', false);
        try { await refreshMe(); } catch (e) {}
        const after = LS.get('afterLogin', 'home'); LS.del('afterLogin');
        go(after && after !== 'login' ? after : 'home');
      };
      $('[data-again]', el).onclick = () => draw(null);
      return;
    }
    const list = S.boot.멤버.filter((m) => m.팀 === team);
    el.innerHTML = `<div style="padding:40px 16px 20px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center">
      <div class="seal" style="width:56px;height:56px;font-size:26px;border-width:3.5px">管</div><span class="mono tiny" style="letter-spacing:.12em;color:var(--sub)">K.A.P.M.B. INTRANET</span>
      <h1 class="serif" style="margin:0;font-size:24px">괴현상관리국</h1><p class="sub small" style="margin:0">요원증을 골라 주세요. 이 기기가 기억합니다.</p></div>
      <div class="panel"><div class="chips" style="margin-bottom:10px">${TEAMS.map((t) => `<button class="chip ${t === team ? 'on' : ''}" data-t="${t}"><span class="teamdot" style="background:${teamColor(t)}"></span> ${t}</button>`).join('')}</div>
      <div class="picker">${list.map((m) => `<button class="ag" data-ag="${esc(m.번호)}">${photo(m, 'sm')}<span class="col" style="gap:2px"><b>${esc(m.이름)}</b><span class="small sub">${esc(m.직급)}</span></span></button>`).join('')}</div></div>
      <p class="tiny sub" style="text-align:center;margin:16px">문의: 황혼 임운택 선임</p>`;
    $$('[data-t]', el).forEach((b) => (b.onclick = () => { team = b.dataset.t; draw(null); }));
    $$('[data-ag]', el).forEach((b) => (b.onclick = () => draw(member(b.dataset.ag))));
  };
  draw(null);
});

/* S02 홈 */
screen('home', { title: '홈' }, async ({ el }) => {
  const me = await refreshMe();
  const a = me.요원, c = clock();
  const status = [];
  status.push(me.오늘.게임 ? `<div class="status click" data-go="${me.오늘.게임 === 'HW' ? 'haewoldang' : 'gwijeon'}"><span class="lamp off"></span><span>오늘은 ${me.오늘.게임 === 'HW' ? '해월당' : '귀전 던지기'}을(를) 이용했어요 <span class="sub">(둘 중 1회)</span></span></div>`
    : `<div class="status"><span class="lamp"></span><span>오늘 해월당 · 귀전 던지기 이용 가능 <span class="sub">(둘 중 1회)</span></span></div>`);
  if (me.진행중귀전) status.push(`<div class="status click" data-go="gwijeon"><span class="lamp" style="background:#C9A55B"></span><span>진행 중인 귀전 판이 있습니다 · 이어서 던지기</span></div>`);
  (me.사다리띠 || []).forEach((x) => status.push(`<div class="status click" data-go="ladder/${x.판번호}" data-seen="${x.판번호}"><span class="lamp" style="background:#C0392B"></span><span>${esc(x.문구)}</span></div>`));
  const extra = [];
  extra.push(`사다리 ${me.오늘.사다리판 ? me.오늘.사다리판 + '번 판 참가' : '오늘 참가 가능'}`);
  if (me.오늘.백일몽) extra.push('백일몽 계산 완료');
  if (me.토요일) extra.push('구내식당 특식 날');
  extra.push(`보고서 ${me.이번주.보고서}/${me.이번주.한도} · 구호 ${me.이번주.구호}/${me.이번주.한도} · 잔재 ${me.이번주.잔재}/${me.이번주.한도}`);
  extra.push(`다음 주간 포인트까지 ${me.다음주간까지}일`);
  el.innerHTML = `<header class="homehd"><div class="row" style="gap:10px"><div class="seal">管</div><div class="col" style="gap:0"><span class="mono" style="font-size:10px;letter-spacing:.12em;color:var(--sub)">K.A.P.M.B. INTRANET</span><h1>괴현상관리국</h1></div></div>
    <div class="mono" style="text-align:right;font-size:11px;color:var(--sub);line-height:1.5">${c.date}<br>${c.time}</div></header>
    <section class="idcard" aria-label="요원증" onclick="go('id')" style="cursor:pointer">
      <div class="between" style="align-items:flex-start"><div class="row" style="gap:12px">${photo(a)}<div class="col" style="gap:3px"><span class="tiny" style="color:#B8C2C9">요원증 · 복지 포인트 계정</span>
        <span style="font-size:19px;font-weight:700">${esc(a.이름)}${dongBadge(me)}</span><span class="small" style="color:#DCE3E8">${teamLine(a)}</span></div></div><span class="no">No. ${String(a.번호).padStart(4, '0')}</span></div>
      <div class="foot"><div class="col" style="gap:2px"><span class="tiny" style="color:#B8C2C9">보유 포인트</span><span class="bal">${fmt(me.잔액)}<span style="font-size:15px;margin-left:3px">P</span></span></div>
        <span class="small" style="color:${me.이번주순변동 >= 0 ? '#9FD3A8' : '#F0A49A'}">이번 주 ${sgn(me.이번주순변동)}P</span></div></section>
    ${status.join('')}<div data-storyband></div><div data-ladderband></div>
    <div class="panel small sub" style="line-height:1.8;padding:10px 14px">${extra.map(esc).join('<br>')}</div>
    ${MENU.map((s) => `<div class="sec"><div class="t"><h2>${esc(s.title)}</h2><span>${s.code}</span></div><div class="grid4">${s.items.map(([n, h, k]) => `<a class="ico" href="#${h}"><span class="b">${svg(ICO[k])}</span><span class="l">${esc(n)}</span></a>`).join('')}</div></div>`).join('')}
    <div style="height:16px"></div>`;
  $$('[data-go]', el).forEach((d) => (d.onclick = async () => { if (d.dataset.seen) { post('ladder.seen', { 판번호: d.dataset.seen, 요원번호: S.agent }, { quiet: true }).catch(() => {}); } go(d.dataset.go); }));
  // 모집 중인 사다리 판 띠 (오늘 아직 사다리를 안 했을 때만 · 누르면 그 판으로)
  // 모집 중 스토리 띠
  storyList(false).then((ls) => { const box = $('[data-storyband]', el); const open = (ls || []).filter((x) => x.상태 === '모집 중'); if (!box || !open.length) return;
    box.innerHTML = `<div class="status click" data-sgo><span class="lamp" style="background:#A8322A"></span><span>스토리 모집 중 <b>${open.length}건</b> <span class="sub">· ${esc(open[0].제목)}${open.length > 1 ? ' 외' : ''}</span></span></div>`;
    $('[data-sgo]', box).onclick = () => go('stories');
  }).catch(() => {});
  if (!me.오늘.사다리판) get('ladder.list', { 요원번호: S.agent }).then((r) => {
    const box = $('[data-ladderband]', el); if (!box || !r || !(r.모집 || []).length) return;
    box.innerHTML = r.모집.slice(0, 3).map((b) => `<div class="status click" data-lgo="${esc(b.판번호)}"><span class="lamp" style="background:#C9A55B"></span><span>사다리 ${esc(b.판번호)}번 판 모집 중 <b>${b.참가수}/5</b> <span class="sub">· 눌러서 참가</span></span></div>`).join('');
    $$('[data-lgo]', box).forEach((d) => (d.onclick = () => go('ladder/' + d.dataset.lgo)));
  }).catch(() => {});
});

/* S03 요원증 */
screen('id', { title: '요원증' }, async ({ el }) => {
  const me = await refreshMe();
  const a = me.요원;
  el.innerHTML = `${header('요원증', 'AGENT ID')}
    <section class="idcard" style="align-items:center;text-align:center;gap:10px;padding:24px 18px">${photo(a, 'lg')}
      <span class="small" style="color:#B8C2C9">${esc(a.팀)}팀 · ${esc(a.직급)}</span><b class="serif" style="font-size:24px">${esc(a.이름)}</b>${dongBadge(me)}
      <div class="row small" style="gap:14px;color:#DCE3E8"><span>요원 번호 <span class="mono">${esc(a.번호)}</span></span><span>가입 ${esc(dateDot(a.가입일))}</span></div>
      <div class="foot" style="width:100%"><div class="col" style="gap:2px;text-align:left"><span class="tiny" style="color:#B8C2C9">보유 포인트</span><span class="bal">${fmt(me.잔액)}P</span></div>
        <button class="btn light sm" onclick="go('items')">소지품 ${me.소지품수}개</button></div></section>
    <div class="panel col"><div class="between"><div class="col" style="gap:2px"><b>포인트 비공개</b><span class="small sub">켜면 내가 붙이는 서류의 잔액 칸이 "잔액 비공개"로 찍히고, 다른 요원 화면에도 내 잔액이 안 나와요.</span><span class="tiny sub">운영진은 확인할 수 있어요.</span></div>
      <button class="btn sm ${a.비공개 ? '' : 'ghost'}" data-priv>${a.비공개 ? '켜짐' : '꺼짐'}</button></div></div>
    <div class="panel col" data-allow></div>
    <div class="panel col"><button class="btn ghost full" data-pwa>홈 화면에 추가하는 방법</button><button class="btn ghost full" onclick="showGuide()">이용 안내 다시 보기</button>
      ${a.운영진 ? `<button class="btn red full" data-admin>운영진 전환</button>` : ''}
      <button class="btn ghost full" data-out>요원 바꾸기</button></div>
    <p class="tiny sub" style="text-align:center;margin:16px">문의: 황혼 임운택 선임 · ${esc(S.boot.버전 || '')}</p>`;
  // 대신하기·카드 허용 (기본 꺼짐) — 전체 / 유형별 / 하나씩
  const ALLOW_GROUPS = [['내 카드 결제', '다른 요원이 내 카드로 결제', [['CF', '카페 일상'], ['BM', '백일몽'], ['SK', '구내식당'], ['GM', '상점 (공작소·입양소·이매)']]],
    ['대신 해 주기', '다른 요원이 나를 위해 대신 하고, 비용은 내 지갑에서', [['HW', '해월당 대신 뽑기'], ['GJ', '귀전 대신 던지기'], ['SD', '사다리에 나를 넣기']]]];
  let allow = new Set(me.허용 || []);
  const ALL = ALLOW_GROUPS.flatMap((g) => g[2].map((x) => x[0]));
  const sw = (on, attr) => `<button class="sw ${on ? 'on' : ''}" ${attr} aria-pressed="${on}"><span></span></button>`;
  const drawAllow = () => {
    const box = $('[data-allow]', el);
    const allOn = ALL.every((k) => allow.has(k));
    box.innerHTML = `<div class="between"><div class="col" style="gap:2px"><b>대신하기 · 카드 허용</b><span class="small sub">켜 둔 것만 다른 요원이 할 수 있어요. 처음에는 모두 꺼져 있어요.</span></div>${sw(allOn, 'data-all')}</div>
      ${ALLOW_GROUPS.map(([t, d, items], gi) => { const gOn = items.every(([k]) => allow.has(k)); return `<div class="allowg"><div class="between"><div class="col" style="gap:1px"><b class="small">${t}</b><span class="tiny sub">${d}</span></div>${sw(gOn, `data-grp="${gi}"`)}</div>
        ${items.map(([k, n]) => `<div class="between allowi"><span class="small">${n}</span>${sw(allow.has(k), `data-k="${k}"`)}</div>`).join('')}</div>`; }).join('')}
      <span class="tiny sub">대신 해 줄 때는 내 쿠폰이 쓰이지 않아요.</span>`;
    const save = async (next) => {
      try { const r = await post('setAllow', { 요원번호: S.agent, 허용: [...next] }); allow = new Set(r.허용); drawAllow(); refreshMe(); } catch (e) { fail(e); }
    };
    $('[data-all]', box).onclick = () => save(allOn ? new Set() : new Set(ALL));
    $$('[data-grp]', box).forEach((b) => (b.onclick = () => { const ks = ALLOW_GROUPS[b.dataset.grp][2].map((x) => x[0]); const on = ks.every((k) => allow.has(k)); const n = new Set(allow); ks.forEach((k) => (on ? n.delete(k) : n.add(k))); save(n); }));
    $$('[data-k]', box).forEach((b) => (b.onclick = () => { const n = new Set(allow); n.has(b.dataset.k) ? n.delete(b.dataset.k) : n.add(b.dataset.k); save(n); }));
  };
  drawAllow();
  $('[data-priv]', el).onclick = async () => { try { await post('setPrivacy', { 요원번호: S.agent, 비공개: !a.비공개 }); toast(!a.비공개 ? '포인트 비공개를 켰어요.' : '포인트 비공개를 껐어요.'); route(); } catch (e) { fail(e); } };
  $('[data-pwa]', el).onclick = () => modal(`<h3>홈 화면에 추가</h3><div class="small" style="line-height:1.8"><b>안드로이드 (크롬)</b><br>오른쪽 위 ⋮ → <b>홈 화면에 추가</b> → 추가<br><br><b>아이폰 (사파리)</b><br>아래 공유 버튼(□↑) → <b>홈 화면에 추가</b> → 추가<br><br>밴드 앱 안에서 열었다면 먼저 <b>크롬/사파리로 열기</b>를 눌러 주세요. 밴드 안 브라우저와 홈 화면 앱은 로그인 기억이 따로라 한 번 더 고를 수 있어요.</div><div class="acts"><button class="btn" onclick="this.closest('.modal').close()">알겠어요</button></div>`);
  $('[data-out]', el).onclick = async () => { if (await confirmBox({ title: '요원을 바꿀까요?', body: '이 기기에 기억한 요원증을 지우고 다시 고릅니다.', ok: '바꾸기' })) { LS.del('agent'); LS.del('adminMode'); S.agent = null; S.me = null; S.adminMode = false; go('login'); } };
  const ad = $('[data-admin]', el);
  if (ad) ad.onclick = async () => {
    if (me.확장) {
      const pick = await new Promise((res) => {
        const m = modal(`<h3>운영자로 접속합니다</h3><div class="acts" style="flex-direction:column;gap:8px"><button class="btn full" data-go>접속</button><button class="btn ghost full" data-cd>코드 입력하기</button><button class="btn ghost full" data-no>취소</button></div>`);
        $('[data-go]', m).onclick = () => { m.close(); res('go'); };
        $('[data-cd]', m).onclick = () => { m.close(); res('code'); };
        $('[data-no]', m).onclick = () => { m.close(); res(null); };
      });
      if (!pick) return;
      if (pick === 'code') { openExt(); return; }
    }
    let code = S.adminCode;
    if (!code) { code = await promptBox({ title: '운영 코드', body: '처음 한 번만 입력하면 이 기기가 기억합니다.', placeholder: '운영 코드' }); if (!code) return; }
    try { await call('admin.verify', { 요원번호: S.agent, 운영코드: code }, true); S.adminCode = code; LS.set('adminCode', code); S.adminMode = true; LS.set('adminMode', true); go('admin'); }
    catch (e) { if (e.code === 'BAD_CODE') { S.adminCode = ''; LS.del('adminCode'); } fail(e); }
  };
});

/* S04 서류함 */
const DOC_TABS = ['전체', '영수증/계산서', '이용권/식권', '확인증', '구매 의뢰서', '알림'];
const DOC_MARK = { CF: ['券', '#22382C'], BM: ['夢', '#1B1420'], SK: ['食', '#2F5D57'], GM: ['購', '#A8322A'], IY: ['購', '#A8322A'], IM: ['購', '#A8322A'], HW: ['月', '#191C33'], GJ: ['錢', '#2A1C1A'], SD: ['梯', '#6B4A2A'], DW: ['桃', '#8A4A6A'], YD: ['讓', '#2F5D9E'], YM: ['讓', '#2F5D9E'] };
screen('docs', { title: '서류함', noQuiet: true }, async ({ el, params }) => {
  let tab = '전체', page = 0;
  if (params[0]) { try { const r = await get('doc', { 발급번호: params[0], 요원번호: S.agent }); openDoc(r.doc, { onCancel: () => draw() }); } catch (e) { fail(e); } }
  const draw = async () => {
    el.innerHTML = `${header('서류함', 'FILE CABINET')}<p class="small sub" style="margin:0 20px 12px;line-height:1.55">${esc(S.me ? S.me.요원.이름 : '')} 요원에게 발급된 서류 전체. 눌러서 다시 열고 언제든 이미지로 저장할 수 있습니다.</p>
      <div class="chips" style="padding:0 16px 12px">${DOC_TABS.map((t) => `<button class="chip ${t === tab ? 'on' : ''}" data-tab="${t}">${t}${t === '알림' && S.me && S.me.안읽은알림 ? ` <b style="color:${t === tab ? '#fff' : 'var(--red)'}">${S.me.안읽은알림}</b>` : ''}</button>`).join('')}</div>
      <div class="body" style="padding:0 16px 16px"><div class="empty"><div class="spin" style="margin:auto"></div></div></div>`;
    $$('[data-tab]', el).forEach((b) => (b.onclick = () => { tab = b.dataset.tab; page = 0; draw(); }));
    const body = $('.body', el);
    try {
      const r = await get('docs', { 요원번호: S.agent, 종류: tab, 쪽: page });
      if (tab === '알림') {
        body.innerHTML = r.알림.length ? `<div class="list">${r.알림.map((a) => `<button class="li" ${a.발급번호 ? `data-doc="${esc(a.발급번호)}"` : ''}><span class="mark" style="border-top-color:#C0392B;font-family:var(--mono);font-size:10px">SMS</span><div class="grow col" style="gap:2px"><span class="tt" style="${a.읽음 ? '' : 'font-weight:700'}">${esc(a.문구)}</span><span class="ss">${esc(a.일시표시)}</span></div></button>`).join('')}</div>` : '<div class="empty">알림이 없습니다.</div>';
        if (r.안읽은알림) { post('readAlerts', { 요원번호: S.agent }, { quiet: true }).then(() => refreshMe()).catch(() => {}); }
      } else {
        let last = '';
        body.innerHTML = r.서류.length ? r.서류.map((d) => {
          const day = d.일시.slice(0, 10); const head = day !== last ? `<h2 class="date-h">${dateDot(day)}</h2>` : ''; last = day;
          const mk = DOC_MARK[d.코드] || ['證', '#5F6368'];
          return `${head}<div class="list" style="margin-bottom:6px"><button class="li" data-doc="${esc(d.발급번호)}"><span class="mark" style="border-top-color:${mk[1]};color:${mk[1]}">${mk[0]}</span>
            <div class="grow col" style="gap:2px"><span class="tt">${esc(d.제목)}</span><span class="ss">${esc(d.일시표시.slice(11))} · <span class="mono">${esc(d.발급번호)}</span>${d.행위 && d.대상 && d.행위.번호 !== d.대상.번호 && d.대상.번호 !== S.agent ? ` · ${esc(d.대상.이름)}` : ''}</span></div>
            <span class="col" style="align-items:flex-end;gap:2px"><span class="amt ${d.증감 < 0 ? 'minus' : d.증감 > 0 ? 'plus' : ''}">${d.증감 ? sgn(d.증감) + 'P' : '—'}</span>${d.취소됨 ? '<span class="cx">취소됨</span>' : d.취소가능초 > 0 ? '<span class="tiny sub">취소 가능</span>' : ''}</span></button></div>`;
        }).join('') + (r.전체수 > (page + 1) * 50 ? `<button class="btn ghost full" data-more>더 보기</button>` : '') : '<div class="empty">아직 발급된 서류가 없습니다.</div>';
        const more = $('[data-more]', body); if (more) more.onclick = () => { page++; draw(); };
      }
      $$('[data-doc]', body).forEach((b) => (b.onclick = async () => { try { const x = await get('doc', { 발급번호: b.dataset.doc, 요원번호: S.agent }); openDoc(x.doc, { onCancel: () => draw() }); } catch (e) { fail(e); } }));
    } catch (e) { body.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
  };
  draw();
});

/* S05 내 기록 */
screen('ledger', { title: '내 기록' }, async ({ el }) => {
  let period = '이번주', filter = '전체';
  const draw = async () => {
    const r = await get('ledger', { 요원번호: S.agent, 기간: period, 필터: filter });
    el.innerHTML = `${header('내 기록', 'LEDGER')}
      <div class="panel between"><span class="small sub">보유 포인트</span><b class="mono" style="font-size:20px">${P(r.잔액)}</b></div>
      ${r.이월 ? `<div class="status"><span class="lamp off"></span><span>이월 잔액 <b class="mono">${P(r.이월.금액)}</b> <span class="sub">(${esc(r.이월.일시표시.slice(0, 10))} 시작)</span></span></div>` : ''}
      <div class="between" style="padding:12px 16px 0;flex-wrap:wrap"><div class="seg">${['이번주', '지난주', '전체'].map((p) => `<button class="${p === period ? 'on' : ''}" data-p="${p}">${p === '이번주' ? '이번 주' : p}</button>`).join('')}</div>
        <div class="seg">${['전체', '받음', '씀'].map((f) => `<button class="${f === filter ? 'on' : ''}" data-f="${f}">${f}</button>`).join('')}</div></div>
      <div style="padding:10px 16px">${r.줄.length ? `<div class="list">${r.줄.map((x) => `<${x.서류없음 ? 'div' : 'button'} class="li" ${x.서류없음 ? '' : `data-doc="${esc(x.발급번호)}"`}><div class="grow col" style="gap:2px"><span class="tt">${esc(x.항목명)}${x.취소됨 ? ' <span class="cx">취소됨</span>' : ''}</span><span class="ss">${esc(x.한줄)}</span><span class="tiny mute">${esc(x.일시표시)}</span></div>
        <span class="col" style="align-items:flex-end;gap:2px"><span class="amt ${x.증감 < 0 ? 'minus' : x.증감 > 0 ? 'plus' : ''}">${sgn(x.증감)}P</span><span class="tiny mute mono">${fmt(x.잔액)}P</span></span></${x.서류없음 ? 'div' : 'button'}>`).join('')}</div>` : '<div class="empty">이 기간에는 기록이 없습니다.</div>'}</div>`;
    $$('[data-p]', el).forEach((b) => (b.onclick = () => { period = b.dataset.p; draw(); }));
    $$('[data-f]', el).forEach((b) => (b.onclick = () => { filter = b.dataset.f; draw(); }));
    $$('[data-doc]', el).forEach((b) => (b.onclick = async () => { try { const x = await get('doc', { 발급번호: b.dataset.doc, 요원번호: S.agent }); openDoc(x.doc, { onCancel: draw }); } catch (e) { fail(e); } }));
  };
  await draw();
});

/* S06 관리국 소식 (이름·금액·순위 없음) */
screen('news', { title: '관리국 소식' }, async ({ el }) => {
  let wk = 0;
  const draw = async () => {
    const n = await get('news', { 주: wk });
    const cards = [];
    const wkLabel = n.이번주 === false ? '지난주' : '이번 주';
    if (n.해월당) {
      const hw = n.해월당, w = hw.가장큰마이너스, b = hw.가장큰카드;
      const cardBox = (im, cap, nm, sub) => `<div class="col" style="align-items:center;gap:6px;flex:1;text-align:center">${im ? `<img src="${img(im)}" style="width:96px;height:144px;object-fit:cover;border-radius:8px;box-shadow:0 4px 10px rgba(0,0,0,.18)">` : ''}<span class="tiny sub">${cap}</span><b class="serif" style="font-size:18px">${esc(nm)}</b><span class="small sub">${sub}</span></div>`;
      const bond = hw.인연수 === undefined ? '' : `<div class="serif" style="font-size:16px;text-align:center;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)">${hw.인연수 > 0 ? `${wkLabel} 인연이 <b>${fmt(hw.인연수)}번</b> 이어졌습니다` : '아직 이어진 인연이 없습니다'}${n.인연문양 ? `<div style="font-size:14px;margin-top:6px">가장 많이 나온 인연 문양은 <b>${esc(n.인연문양)}</b>입니다</div>` : ''}</div>`;
      cards.push(`<div class="panel col"><span class="small sub">해월당 · ${wkLabel}</span><div class="row" style="gap:12px;align-items:flex-start;margin-top:6px">
        ${b ? cardBox(b.이미지, '가장 값이 큰 카드', b.이름, `${sgn(b.포인트)}P`) : ''}
        ${w ? cardBox(w.이미지, '가장 큰 마이너스 카드', w.이름, `${sgn(w.포인트)}P`) : ''}</div>${bond}</div>`);
    }
    if (n.귀전) { const g = n.귀전, tot = (g.앞 || 0) + (g.뒤 || 0); const lines = [];
      if (tot) lines.push(`${wkLabel} 귀전은 <b>${g.앞 >= g.뒤 ? '앞' : '뒤'}</b>이 <b>${Math.round(Math.max(g.앞, g.뒤) / tot * 100)}%</b> 나왔습니다`);
      if (g.다섯연속 || !tot) lines.push(`5연속 성공이 <b>${g.다섯연속}번</b> 나왔습니다`);
      cards.push(`<div class="panel"><span class="small sub">귀전 던지기</span>${lines.map((x, i) => `<div class="serif" style="font-size:${i ? 15 : 18}px;margin-top:4px">${x}</div>`).join('')}</div>`); }
    if (n.사다리) cards.push(`<div class="panel"><span class="small sub">사다리 타기</span><div class="serif" style="font-size:18px;margin-top:4px">${n.사다리.열린판}판이 열렸습니다</div>${n.사다리.대박신수 ? `<div class="serif" style="font-size:15px;margin-top:4px">가장 후한 신수는 <b>${esc(n.사다리.대박신수)}</b>입니다 <span class="small sub">(${fmt(n.사다리.대박금액 || 400)}P)</span></div>` : ''}${n.사다리.짠신수 ? `<div class="serif" style="font-size:15px;margin-top:4px">가장 인색한 신수는 <b>${esc(n.사다리.짠신수)}</b>입니다 <span class="small sub">(${fmt(n.사다리.짠금액 || 50)}P)</span></div>` : ''}</div>`);
    if (n.카페) cards.push(`<div class="panel"><span class="small sub">카페 일상 · 인기 메뉴</span><div class="serif" style="font-size:17px;margin-top:4px">${n.카페.인기메뉴.map((x, i) => `${i + 1}. ${esc(x)}`).join('<br>')}</div></div>`);
    if (n.백일몽) cards.push(`<div class="panel"><span class="small sub">백일몽 · 인기 한 잔</span><div class="serif" style="font-size:18px;margin-top:4px">${esc(n.백일몽.인기한잔)}</div></div>`);
    if (n.공작소) cards.push(`<div class="panel"><span class="small sub">귀물공작소 · 인기 귀물</span><div class="serif" style="font-size:17px;margin-top:4px">${n.공작소.인기귀물.map((x) => (x === '씻김주악' ? '씻김 주악' : x)).filter((x, i, a) => a.indexOf(x) === i).map((x, i) => `${i + 1}. ${esc(x)}`).join('<br>')}</div></div>`);
    { const misc = [];
      if (n.도원경) misc.push(`${wkLabel} 도원경을 찾은 요원은 <b>${fmt(n.도원경.방문)}명</b>입니다`);
      if (n.입양) misc.push(`${wkLabel} 반려 신수 <b>${fmt(n.입양.마리)}마리</b>가 새로 입양됐습니다`);
      if (n.양도) misc.push(`${wkLabel} 요원들 사이에 포인트가 <b>${fmt(n.양도.횟수)}번</b> 오갔습니다`);
      if (n.붐빈시각 !== null && n.붐빈시각 !== undefined) { const h = Number(n.붐빈시각); misc.push(`관리국이 가장 붐빈 시각은 <b>${h === 0 ? '밤 12' : `${h < 6 ? '새벽' : h < 12 ? '오전' : h < 18 ? '오후' : '밤'} ${h % 12 || 12}`}시</b>입니다`); }
      if (misc.length) cards.push(`<div class="panel"><span class="small sub">관리국 이모저모</span>${misc.map((x) => `<div class="serif" style="font-size:16px;margin-top:6px">${x}</div>`).join('')}</div>`); }
    if (n.글) cards.push(`<div class="panel" style="background:var(--navy);color:var(--cream);border:0"><span class="small" style="color:#B8C2C9">업무 보고 · 로그</span><div class="serif" style="font-size:19px;margin-top:6px">관리국이 ${wkLabel} <b class="mono">${fmt(n.글.글자수합계)}</b>자를 썼습니다</div></div>`);
    el.innerHTML = `${header('관리국 소식', 'BULLETIN')}<div class="between" style="padding:0 16px"><span class="small sub">${esc(dateDot(n.주시작))} ~ ${esc(dateDot(n.주끝))}</span>
      <div class="seg"><button class="${wk === 0 ? 'on' : ''}" data-w="0">이번 주</button><button class="${wk === -1 ? 'on' : ''}" data-w="-1">지난주</button></div></div>
      ${cards.join('') || '<div class="empty">아직 소식이 없습니다. 토요일 0시에 새로 모읍니다.</div>'}<p class="tiny sub" style="text-align:center;margin:16px">누가 얼마를 쓰고 받았는지는 싣지 않습니다.</p>`;
    $$('[data-w]', el).forEach((b) => (b.onclick = () => { wk = Number(b.dataset.w); draw(); }));
  };
  await draw();
});

/* S07 소지품 */
const KIND_LABEL = { 귀물: '귀물', 이매: '이매 완성품', '반려 신수': '반려 신수', '반려 괴이': '반려 신수', '반려 용품': '반려 용품', 선물: '선물', 쿠폰: '쿠폰', RP: 'RP 효과', 뽑기권: '간식 뽑기권' };
const USABLE = ['귀물', 'RP']; // [사용] 버튼: 귀물공작소 물건 + RP 효과(식후 효과·간식)
// 반려 용품은 소모되는 것만 [사용] (12/29). 장난감·이동장처럼 소모되지 않는 물건은 버튼이 없음. 반려 신수 자체도 안 됨
const PET_CONSUMABLE = ['별사탕 조각', '구름솜', '달잠 쿠키', '꽃이슬 젤리', '반짝콩', '샛별 캔디', '성장석', '인식표', '이름표'];
// 무기(사인검·제마봉·단죄작두칼)는 소모품이 아니라 [사용]이 없음 (2027-01-02). 품목표 분류가 '무기'인 것도 같이 막음
const WEAPON_NAMES = new Set(['사인검', '제마봉', '단죄작두칼']);
const isWeapon = (x) => x.종류 === '귀물' && WEAPON_NAMES.has(x.이름);
const canUse = (x) => (USABLE.includes(x.종류) && !isWeapon(x)) || (x.종류 === '반려 용품' && PET_CONSUMABLE.includes(x.이름));
const SECRET_KIND = ['쿠폰', 'RP', '뽑기권']; // 효과는 비밀 → 설명·요약을 띄우지 않음
const NO_PACK = ['쿠폰', '뽑기권']; // 스토리 지참 목록에 넣지 않는 종류
/** 품목 이름 → { 요약, 설명 } (공작소·입양소 품목표에 있는 것만) */
/** 품목 그림 주소 (그림이 있는 품목만, 없으면 '') */
function itemImg(id) { return (window.ITEM_IMG_IDS || []).includes(id) ? img('items/' + id + '.webp') : ''; }
function itemThumb(src, size = 44) { return src ? `<img src="${src}" alt="" loading="lazy" style="width:${size}px;height:${size}px;object-fit:cover;border-radius:8px;flex:none;background:#fff">` : ''; }
let ITEM_CAT_ORDER = []; // 공작소 분류 순서 (상점 탭과 같게)
async function itemInfo() {
  const map = {};
  const cats = await Promise.all(['공작소', '입양소'].map((shop) => get('catalog', { 상점: shop, 요원번호: S.agent }).catch(() => null)));
  cats.forEach((c) => ((c && c.품목) || []).forEach((it) => { const sum = it.요약 || (window.ITEM_SUMMARY || {})[it.이름] || ''; map[it.이름] = { 요약: sum, 설명: it.설명 || '', 상점: c.상점, 분류: it.분류 || '', 그림: itemImg(it.품목ID) }; if (c.상점 === '공작소' && it.분류 === '무기') WEAPON_NAMES.add(it.이름); }));
  ITEM_CAT_ORDER = [...new Set(((cats[0] && cats[0].품목) || []).map((it) => it.분류).filter(Boolean))];
  return map;
}
/** 품목 설명 창 (소지품·팀 창고 공용): 그림 · 요약 · 원문 설명 · 텍스트 복사 */
function itemInfoOpen(name, i) {
  if (!i) return;
      modal(`<h3>${esc(name)}</h3>${i.그림 ? `<div style="text-align:center;margin:0 0 10px"><img src="${i.그림}" alt="" style="width:min(220px,70%);border-radius:12px;background:#fff"></div>` : ''}${i.요약 ? `<p class="small" style="margin:0 0 10px;font-weight:500;line-height:1.6">${esc(i.요약)}</p>` : ''}<p class="small" style="white-space:pre-line;line-height:1.7;margin:0 0 12px;max-height:45vh;overflow:auto;color:#3F4448">${esc(i.설명)}</p><div class="acts"><button class="btn ghost" data-cp>텍스트 복사</button><button class="btn" onclick="this.closest('.modal').close()">닫기</button></div>`);
      const m = $$('.modal').pop(); const txt = [name].concat(i.요약 ? [i.요약] : []).concat(i.설명 ? ['', i.설명] : []).join('\n');
      $('[data-cp]', m).onclick = async () => { try { await navigator.clipboard.writeText(txt); toast('복사했습니다. 밴드에 붙여 넣으세요.'); } catch (e) { modal(`<h3>텍스트</h3><textarea class="inp" style="min-height:240px">${esc(txt)}</textarea><div class="acts"><button class="btn" onclick="this.closest('.modal').close()">닫기</button></div>`); } };
}
screen('items', { title: '소지품' }, async ({ el }) => {
  let tab = '보유';
  let multi = false; const sel = new Set(); // 귀물 여러 개 한 번에 사용
  let pack = false; const psel = new Set(); // 스토리 지참 목록 (고르기만, 소지품·기록은 그대로)
  const PKEY = 'pack:' + S.agent; let saved = LS.get(PKEY, null); // 마지막 지참 목록 { 제목, ids } — 이 기기에만 기억
  let tidy = false; // 지난 지참 목록에서 쓴 물건 정리 중
  let q = '', kf = ''; // 이름 검색 · 분류 칩
  const view = 'cat'; // 항상 분류별: [전체] + 분류 칩 (공작소 물건은 상점과 같은 분류). 12/29: 전체 목록/분류별 전환 버튼은 뺌
  /** 분류: 공작소 품목표에 있는 귀물·선물은 상점 분류, 나머지는 종류 이름 */
  const catOf = (x) => { const i = SECRET_KIND.includes(x.종류) ? null : info[x.이름]; return i && i.상점 === '공작소' && i.분류 && (x.종류 === '귀물' || x.종류 === '선물') ? i.분류 : (KIND_LABEL[x.종류] || x.종류); };
  const info = await itemInfo();
  const inf = (x) => (SECRET_KIND.includes(x.종류) ? null : info[x.이름] || null);
  const draw = async () => {
    const r = await get('items', { 요원번호: S.agent });
    const pets = r.소지품.some((x) => isPet(x.종류)) ? await petMap() : {};
    const list = r.소지품.filter((x) => (tab === '보유' ? ['보유', '제작 중', '만료'].includes(x.상태) : ['사용함', '회수'].includes(x.상태)));
    const kinds = Object.keys(KIND_LABEL).concat(list.map((x) => x.종류).filter((k) => !KIND_LABEL[k]));
    const byKind = kinds.flatMap((k) => list.filter((x) => x.종류 === k));
    const catKeys = ITEM_CAT_ORDER.concat(kinds.map((k) => KIND_LABEL[k] || k)).filter((c, i, a) => a.indexOf(c) === i).filter((c) => list.some((x) => catOf(x) === c));
    const groups = view === 'cat' ? catKeys.map((c) => ({ key: c, title: c, rows: byKind.filter((x) => catOf(x) === c) })) : [{ key: '', title: '', rows: byKind }];
    if (view !== 'cat' || !catKeys.includes(kf)) kf = '';
    el.innerHTML = `${header('소지품', 'INVENTORY')}
      <div class="col" style="padding:0 16px;gap:10px">
        <div class="seg" style="align-self:stretch"><button class="${tab === '보유' ? 'on' : ''}" data-t="보유" style="flex:1">보유</button><button class="${tab === '사용함' ? 'on' : ''}" data-t="사용함" style="flex:1">사용함</button></div>
        ${tab === '보유' && !pack && !multi && list.length ? `<div class="row" style="gap:8px"><button class="btn ghost sm grow" data-export>${ICON.down} 목록 내보내기</button>${list.some((x) => canUse(x) && x.상태 === '보유') ? '<button class="btn ghost sm grow" data-multi>여러 개 사용</button>' : ''}${list.some((x) => x.상태 === '보유' && GIVE_KINDS.includes(x.종류)) ? '<button class="btn ghost sm grow" data-give>양도</button>' : ''}<button class="btn ghost sm grow" data-depot>팀 창고</button></div>` : ''}
        ${pack ? '<div class="panel between" style="margin:0;gap:10px;padding:10px 12px"><span class="small" style="line-height:1.5"><b>골라서 내보내기</b><br><span class="sub">스토리에 가져갈 물건을 체크하세요. 소지품은 그대로 남습니다.</span></span><button class="btn ghost sm" data-pack style="flex:none">취소</button></div>' : ''}
        ${multi ? `<div class="panel between" style="margin:0;gap:10px;padding:10px 12px"><span class="small" style="line-height:1.5"><b>여러 개 사용</b><br><span class="sub">${tidy ? '지난 지참 목록의 물건이 체크되어 있습니다. 실제로 쓴 것만 남기고 체크를 푸세요.' : '사용할 물건을 체크하세요. 사용 확인서 1장이 나옵니다.'}</span></span><button class="btn ghost sm" data-multi style="flex:none">취소</button></div>` : ''}
      </div>
      ${multi ? `<div class="cartbar"><span><b>${sel.size}</b>개 선택</span><button class="btn light sm" data-usesel ${sel.size ? '' : 'disabled'}>한 번에 사용</button></div>` : ''}
      ${pack ? `<div class="cartbar"><span><b>${psel.size}</b>개 선택</span><button class="btn light sm" data-packgo ${psel.size ? '' : 'disabled'}>목록 만들기</button></div>` : ''}
      ${list.length ? `<div style="padding:10px 16px 0" class="col">
        ${view === 'cat' ? `<div class="chips" style="flex-wrap:wrap"><button class="chip ${kf ? '' : 'on'}" data-kf="">전체</button>${catKeys.map((c) => `<button class="chip ${kf === c ? 'on' : ''}" data-kf="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}</div>` : ''}
      <div style="padding:4px 16px ${multi || pack ? 140 : 16}px">${list.length ? groups.map((g) => `<div data-kg="${esc(g.key)}">${g.title ? `<h2 class="date-h">${esc(g.title)}</h2>` : ''}<div class="list">${g.rows.map((x) => `
        <div class="li" data-nm="${esc(x.이름)}">${isPet(x.종류) ? petThumb(pets[x.소지품ID]) : itemThumb((inf(x) || {}).그림)}<div class="grow col" style="gap:2px">${isPet(x.종류) ? petLine(x, pets[x.소지품ID]) : ''}<span class="tt" ${isPet(x.종류) ? 'hidden ' : ''}${inf(x) && inf(x).설명 ? `data-info="${esc(x.이름)}" style="cursor:pointer;text-decoration:underline dotted #9AA3AA;text-underline-offset:3px"` : ''}>${esc(x.이름)}${x.상태 === '제작 중' ? ' <span class="tiny sub">(제작 중)</span>' : ''}${x.상태 === '만료' ? ' <span class="cx">기간 지남</span>' : ''}</span>${inf(x) && inf(x).요약 ? `<span class="tiny" style="color:#3F4A54;line-height:1.5">${esc(inf(x).요약)}</span>` : ''}
          <span class="ss">${esc(x.출처 || '')} · ${esc(x.받은일시 || '날짜 미상')}${x.유효종료 ? ` · ${esc(x.유효종료.slice(5, 16))}까지` : ''}</span>${x.메모 ? `<span class="tiny mute">${esc(x.메모)}</span>` : ''}${x.사용일시 ? `<span class="tiny mute">${x.상태 === '회수' ? '회수' : '사용'} ${esc(x.사용일시)}</span>` : ''}</div>
          ${pack ? (x.상태 === '보유' && !NO_PACK.includes(x.종류) ? `<input type="checkbox" class="usechk" data-ppick="${esc(x.소지품ID)}" ${psel.has(x.소지품ID) ? 'checked' : ''}>` : '') : tab === '보유' && x.상태 === '보유' ? (x.종류 === '뽑기권' ? `<button class="btn sm" data-draw="${esc(x.소지품ID)}">뽑기</button>` : x.종류 === '쿠폰' ? '<span class="tiny sub" style="text-align:right">결제·게임<br>화면에서 사용</span>' : canUse(x) ? (multi ? `<input type="checkbox" class="usechk" data-pick="${esc(x.소지품ID)}" ${sel.has(x.소지품ID) ? 'checked' : ''}>` : `<button class="btn ghost sm" data-use="${esc(x.소지품ID)}" data-name="${esc(x.이름)}">사용</button>`) : '') : ''}</div>`).join('')}</div></div>`).join('') + '<div class="empty" data-nohit style="display:none">찾는 물건이 없습니다.</div>' : `<div class="empty">${tab === '보유' ? '보유한 물건이 없습니다.' : '사용한 물건이 없습니다.'}</div>`}</div>`;
    const applyFilter = () => { let any = false; const kw = q.trim().toLowerCase();
      $$('[data-kg]', el).forEach((g) => { let n = 0; $$('.li', g).forEach((li) => { const ok = (!kf || g.dataset.kg === kf) && (!kw || (li.dataset.nm || '').toLowerCase().includes(kw)); li.style.display = ok ? '' : 'none'; if (ok) n += 1; }); g.style.display = n ? '' : 'none'; if (n) any = true; });
      const nh = $('[data-nohit]', el); if (nh) nh.style.display = any ? 'none' : ''; $$('[data-kf]', el).forEach((b) => b.classList.toggle('on', b.dataset.kf === kf)); };
    const qi = $('[data-q]', el); if (qi) qi.oninput = () => { q = qi.value; applyFilter(); }; else q = '';
    $$('[data-kf]', el).forEach((b) => (b.onclick = () => { kf = b.dataset.kf; applyFilter(); }));
    applyFilter();
    $$('[data-pet]', el).forEach((b) => (b.onclick = () => { const x = r.소지품.find((y) => y.소지품ID === b.dataset.pet); if (x) petDetail(x, pets[x.소지품ID]); }));
    $$('[data-t]', el).forEach((b) => (b.onclick = () => { tab = b.dataset.t; draw(); }));
    const held = (x) => x.상태 === '보유';
    const canPack = list.some((x) => held(x) && !NO_PACK.includes(x.종류));
    const copyAll = async () => { try { await navigator.clipboard.writeText(r.텍스트); toast('복사했습니다. 밴드에 붙여 넣으세요.'); } catch (e) { modal(`<h3>텍스트</h3><textarea class="inp" style="min-height:300px">${esc(r.텍스트)}</textarea><div class="acts"><button class="btn" onclick="this.closest('.modal').close()">닫기</button></div>`); } };
    const imageAll = () => { const m = modal(`<div class="docbox">${itemsImage(r.텍스트)}</div><div class="col" style="width:min(360px,100%)"><button class="btn light full" data-s>${ICON.down} 이미지 저장</button><button class="btn ghost full" style="color:#fff;border-color:#6B7780" onclick="this.closest('.modal').close()">닫기</button></div>`, 'docwin'); $('[data-s]', m).onclick = () => saveImage($('.docbox > *', m), '소지품'); };
    const startPack = (ids) => { pack = true; multi = false; tidy = false; sel.clear(); psel.clear(); if (ids) r.소지품.filter((x) => held(x) && !NO_PACK.includes(x.종류) && ids.includes(x.소지품ID)).forEach((x) => psel.add(x.소지품ID)); draw(); };
    const startTidy = () => {
      const can = r.소지품.filter((x) => held(x) && canUse(x) && saved.ids.includes(x.소지품ID));
      if (!can.length) return toast('지난 목록에 [사용]할 수 있는 물건이 남아 있지 않습니다.');
      multi = true; tidy = true; pack = false; psel.clear(); sel.clear(); can.forEach((x) => sel.add(x.소지품ID)); draw();
    };
    // [목록 내보내기]: 전체(이미지·텍스트) / 골라서(스토리 지참 목록) / 지난 지참 목록
    const ex = $('[data-export]', el); if (ex) ex.onclick = () => {
      const m = modal(`<h3>목록 내보내기</h3><div class="col" style="gap:16px">
        <div class="col" style="gap:6px"><b class="small">전체 소지품</b><div class="row" style="gap:8px"><button class="btn ghost grow" data-eimg>이미지로 저장</button><button class="btn ghost grow" data-etxt>텍스트 복사</button></div></div>
        ${canPack ? '<div class="col" style="gap:6px"><b class="small">스토리에 가져갈 물건만</b><span class="tiny sub" style="line-height:1.5">물건을 고르면 효과 요약이 붙은 지참 목록을 이미지·텍스트로 만듭니다. 소지품은 그대로 남습니다.</span><button class="btn full" data-epack>물건 고르기</button></div>' : ''}
        ${saved ? `<div class="col" style="gap:6px"><b class="small">지난 지참 목록 · ${esc(saved.제목 || '제목 없음')} · ${saved.ids.length}개</b><div class="row" style="gap:8px"><button class="btn ghost sm grow" data-eopen>다시 열기</button><button class="btn ghost sm grow" data-etidy>쓴 물건 사용 처리</button><button class="btn ghost sm" data-edel>지우기</button></div></div>` : ''}
        </div><div class="acts"><button class="btn ghost" data-x>닫기</button></div>`);
      const on = (sel2, fn) => { const b2 = $(sel2, m); if (b2) b2.onclick = () => { m.close(); fn(); }; };
      on('[data-x]', () => {}); on('[data-eimg]', imageAll); on('[data-etxt]', copyAll); on('[data-epack]', () => startPack(null));
      on('[data-eopen]', () => startPack(saved.ids)); on('[data-etidy]', startTidy); on('[data-edel]', () => { LS.del(PKEY); saved = null; toast('지난 지참 목록을 지웠습니다.'); });
    };
    const gv = $('[data-give]', el); if (gv) gv.onclick = () => go('transfer/items');
    const dp = $('[data-depot]', el); if (dp) dp.onclick = () => go('depot');
    $$('[data-multi]', el).forEach((mb) => (mb.onclick = () => { multi = !multi; tidy = false; pack = false; psel.clear(); sel.clear(); draw(); }));
    const pb = $('[data-pack]', el); if (pb) pb.onclick = () => { pack = false; multi = false; tidy = false; sel.clear(); psel.clear(); draw(); };
    $$('[data-ppick]', el).forEach((c) => (c.onchange = () => { c.checked ? psel.add(c.dataset.ppick) : psel.delete(c.dataset.ppick); draw(); }));
    $$('[data-info]', el).forEach((t) => (t.onclick = () => itemInfoOpen(t.dataset.info, info[t.dataset.info])));
    const pg = $('[data-packgo]', el); if (pg) pg.onclick = async () => {
      const title = await storyTitlePrompt((saved && saved.제목) || '');
      if (title === null) return;
      saved = { 제목: title.trim(), ids: [...psel] }; LS.set(PKEY, saved);
      const picked = r.소지품.filter((x) => psel.has(x.소지품ID));
      const groups = []; // [{ 종류, 줄: [{ 이름, 수량, 요약 }] }] — 같은 이름은 수량으로 합침
      kinds.forEach((k) => { const rows = []; picked.filter((x) => x.종류 === k).forEach((x) => { const hit = rows.find((y) => y.이름 === x.이름); if (hit) hit.수량 += 1; else rows.push({ 이름: x.이름, 수량: 1, 요약: (inf(x) || {}).요약 || '' }); }); if (rows.length) groups.push({ 종류: KIND_LABEL[k] || k, 줄: rows }); });
      const c = clock(); const who = (r.텍스트 || '').split('\n')[1] || ''; const at = `${c.date.slice(0, 10).replace(/\./g, '-')} ${c.time} 기준`;
      const data = { 제목: title.trim(), 요원: who, 일시: at, 묶음: groups };
      const text = ['괴현상관리국 스토리 지참 목록', who].concat(data.제목 ? ['스토리: ' + data.제목] : []).concat([at, '']).concat(groups.map((g) => [g.종류].concat(g.줄.map((y) => `${y.이름} ${y.수량}${y.요약 ? '\n└ ' + y.요약 : ''}`)).join('\n')).join('\n\n')).join('\n');
      const m = modal(`<div class="docbox">${packImage(data)}</div><div class="col" style="width:min(360px,100%)"><button class="btn light full" data-s>${ICON.down} 이미지 저장</button><button class="btn light full" data-c>텍스트 복사</button><button class="btn ghost full" style="color:#fff;border-color:#6B7780" onclick="this.closest('.modal').close()">닫기</button></div>`, 'docwin');
      $('[data-s]', m).onclick = () => saveImage($('.docbox > *', m), '스토리 지참 목록');
      $('[data-c]', m).onclick = async () => { try { await navigator.clipboard.writeText(text); toast('복사했습니다. 밴드에 붙여 넣으세요.'); } catch (e) { modal(`<h3>텍스트</h3><textarea class="inp" style="min-height:300px">${esc(text)}</textarea><div class="acts"><button class="btn" onclick="this.closest('.modal').close()">닫기</button></div>`); } };
    };
    $$('[data-pick]', el).forEach((c) => (c.onchange = () => { c.checked ? sel.add(c.dataset.pick) : sel.delete(c.dataset.pick); draw(); }));
    const us = $('[data-usesel]', el); if (us) us.onclick = async () => {
      const names = r.소지품.filter((x) => sel.has(x.소지품ID)).map((x) => x.이름);
      if (!(await confirmBox({ title: `${sel.size}개를 사용할까요?`, body: `${names.map(esc).join(', ')}<br><span class="small sub">상태가 "사용함"으로 바뀌고 사용 확인서 1장이 나옵니다.</span>`, ok: '사용하기' }))) return;
      try { const x = await post('useItem', { 요원번호: S.agent, 소지품IDs: [...sel] }); multi = false; tidy = false; sel.clear(); if (x.동화율 !== null && x.동화율 !== undefined) toast(`동화율이 ${x.동화율}%가 되었어요.`, 2600); refreshMe(); openDoc(x.doc); draw(); } catch (e) { fail(e); }
    };
    $$('[data-use]', el).forEach((b) => (b.onclick = async () => {
      if (!(await confirmBox({ title: `${b.dataset.name}을(를) 사용할까요?`, body: '상태가 "사용함"으로 바뀌고 사용 확인서가 나옵니다. 포인트는 변하지 않아요.', ok: '사용하기' }))) return;
      try { const x = await post('useItem', { 요원번호: S.agent, 소지품ID: b.dataset.use }); if (x.동화율 !== null && x.동화율 !== undefined) toast(`동화율이 ${x.동화율}%가 되었어요.`, 2600); refreshMe(); openDoc(x.doc); draw(); } catch (e) { fail(e); }
    }));
    $$('[data-draw]', el).forEach((b) => (b.onclick = async () => {
      try { const x = await post('drawSnack', { 요원번호: S.agent, 소지품ID: b.dataset.draw }); refreshMe(); openDoc(x.doc, { note: `${x.간식.이름} — ${x.간식.내용}` }); draw(); } catch (e) { fail(e); }
    }));
  };
  await draw();
});
