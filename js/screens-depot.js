/* 팀 공용 창고 (2027-01-02)
   - 누구나 어느 팀 창고에든 넣고 수량을 볼 수 있음. 꺼내기는 그 팀 요원만.
   - 넣을 수 있는 물건은 양도와 같음(귀물·반려 용품). 무기는 안 됨.
   - 출납 기록은 우리 팀 것만 보이고, 기간·요원을 골라 "창고 출납 내역서" 서류로 뽑을 수 있음(RP용, 기록은 남지 않음). */
'use strict';
const DEPOT_KIND = { 넣음: '입고', 꺼냄: '출고', 되찾음: '반출', '운영진 반출': '반출(운영)', '운영진 입고': '입고(운영)' };
const DEPOT_IN = ['넣음', '운영진 입고'];
const depotTime = (s) => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/); if (!m) return String(s || ''); const h = Number(m[4]); return `${m[2]}-${m[3]} ${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${m[5]}`; };
const depotToday = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.toISOString().slice(0, 10); };

const DEPOT_DOC = '창고 출납 내역서';
/** 결재란 도장 (임의 도장, 한국식 인주 느낌). kind: name = 타원 막도장(이름 세로), ok = 둥근 확인 도장, sq = 네모 직인 */
function depotSeal(kind, text, rot) {
  const c = '#B3261E', f = 'font-family="Noto Serif KR, serif" font-weight="900" fill="' + c + '"';
  let body = '';
  if (kind === 'name') { const ch = [...String(text || '印')].slice(0, 3); const fs = ch.length > 2 ? 10.5 : 13, gap = ch.length > 2 ? 10.5 : 13, y0 = 19 - ((ch.length - 1) * gap) / 2 + fs * 0.36;
    body = `<ellipse cx="14" cy="19" rx="11.5" ry="17" fill="none" stroke="${c}" stroke-width="1.8"/>${ch.map((t, i) => `<text x="14" y="${y0 + i * gap}" text-anchor="middle" font-size="${fs}" ${f}>${esc(t)}</text>`).join('')}`;
    return `<svg width="28" height="38" viewBox="0 0 28 38" style="transform:rotate(${rot}deg);opacity:.86;mix-blend-mode:multiply">${body}</svg>`; }
  if (kind === 'ok') { body = `<circle cx="18" cy="18" r="16" fill="none" stroke="${c}" stroke-width="1.8"/><circle cx="18" cy="18" r="12.5" fill="none" stroke="${c}" stroke-width=".7"/><text x="18" y="16" text-anchor="middle" font-size="10" ${f}>確</text><text x="18" y="27" text-anchor="middle" font-size="10" ${f}>認</text>`;
    return `<svg width="36" height="36" viewBox="0 0 36 36" style="transform:rotate(${rot}deg);opacity:.82;mix-blend-mode:multiply">${body}</svg>`; }
  const ch = [...String(text)];
  body = `<rect x="2" y="2" width="32" height="32" fill="none" stroke="${c}" stroke-width="2.2"/><text x="26" y="16" text-anchor="middle" font-size="12" ${f}>${ch[0]}</text><text x="26" y="30" text-anchor="middle" font-size="12" ${f}>${ch[1]}</text><text x="11" y="16" text-anchor="middle" font-size="12" ${f}>${ch[2]}</text><text x="11" y="30" text-anchor="middle" font-size="12" ${f}>${ch[3]}</text>`;
  return `<svg width="36" height="36" viewBox="0 0 36 36" style="transform:rotate(${rot}deg);opacity:.86;mix-blend-mode:multiply">${body}</svg>`;
}
/** 창고 출납 내역서 (이미지용 서류). o = { 팀, 시작, 끝, 요원, 출력자, 일시, 줄[] } */
function depotLedgerDoc(o) {
  const tin = o.줄.filter((x) => DEPOT_IN.includes(x.구분)), tout = o.줄.filter((x) => !DEPOT_IN.includes(x.구분));
  const sum = (a) => a.reduce((n, x) => n + (Number(x.개수) || 0), 0);
  const cell = 'border:1px solid #1D2126;padding:5px 8px;font-size:11.5px;line-height:1.45;vertical-align:top;white-space:nowrap';
  // 줄이 어색하게 꺾이지 않게: 칸은 한 줄로 두고 서류 폭을 내용에 맞춰 넓힘. 품목이 여러 가지일 때만 쉼표에서 줄을 바꿈
  const goods = (t) => String(t || '').split(', ').map((g) => `<span style="white-space:nowrap">${esc(g)}</span>`).join(', ');
  const th = cell + ';background:#E9E5DA;font-weight:700;text-align:center;white-space:nowrap';
  const ok = (t, name) => `<td style="border:1px solid #1D2126;width:54px;padding:0"><div style="border-bottom:1px solid #1D2126;font-size:10px;text-align:center;padding:2px 0;background:#E9E5DA">${t}</div><div style="height:44px;display:flex;align-items:center;justify-content:center">${name}</div></td>`;
  return `<article class="doc-off" style="width:fit-content;min-width:540px;gap:14px">
    <div class="between" style="align-items:flex-start;gap:12px"><div class="col" style="gap:2px;min-width:0"><span class="mono" style="font-size:10px;letter-spacing:.12em;color:#5F6368">K.A.P.M.B. / 총무과 · 물품 관리</span><h1 class="ttl" style="white-space:normal;line-height:1.3">${DEPOT_DOC}</h1><span style="font-size:12px;color:#5F6368">${esc(o.팀)}팀 공용 창고</span></div>
      <table style="border-collapse:collapse;flex:none"><tr><td style="border:1px solid #1D2126;width:18px;font-size:10px;text-align:center;background:#E9E5DA;line-height:1.3">결<br>재</td>${ok('담당', depotSeal('name', String(o.출력자 || '').split(' ').filter((w) => !/^\d+$/.test(w)).slice(-1)[0] || '', -5))}${ok('팀장', depotSeal('ok', '', 7))}${ok('과장', depotSeal('sq', '課長之印', -3))}</tr></table></div>
    <dl><dt>관리 부서</dt><dd><b>${esc(o.팀)}팀</b></dd><dt>대상 기간</dt><dd class="mono">${esc(o.시작)} ~ ${esc(o.끝)}</dd><dt>대상 요원</dt><dd>${esc(o.요원 || '전체')}</dd><dt>작성</dt><dd>${esc(o.출력자)} · ${esc(o.일시)}</dd></dl>
    <table style="border-collapse:collapse;width:100%"><thead><tr><th style="${th}">일시</th><th style="${th}">구분</th><th style="${th}">품목</th><th style="${th}">수량</th><th style="${th}">담당 요원</th><th style="${th}">비고</th></tr></thead>
      <tbody>${o.줄.length ? o.줄.map((x) => `<tr><td style="${cell};white-space:nowrap" class="mono">${esc(depotTime(x.일시))}</td><td style="${cell};text-align:center;white-space:nowrap">${DEPOT_KIND[x.구분] || esc(x.구분)}</td><td style="${cell}${String(x.품목 || '').split(', ').length > 3 ? ';white-space:normal;min-width:240px;max-width:320px' : ''}">${goods(x.품목)}</td><td style="${cell};text-align:center" class="mono">${esc(String(x.개수))}</td><td style="${cell};white-space:nowrap">${esc(x.요원)}</td><td style="${cell}">${esc(x.한마디 || '')}</td></tr>`).join('') : `<tr><td colspan="6" style="${cell};text-align:center;padding:18px 6px;color:#5F6368">해당 기간에 출납 내역이 없습니다.</td></tr>`}</tbody></table>
    <div class="tot"><div class="ln" style="font-size:13px"><span>입고</span><span class="v">${tin.length}건 · ${sum(tin)}개</span></div><div class="ln" style="font-size:13px"><span>출고·반출</span><span class="v">${tout.length}건 · ${sum(tout)}개</span></div></div>
    <div class="sign"><div class="signrow"><b>괴현상관리국 총무과장</b>${sealSvg()}</div></div></article>`;
}

screen('depot', { title: '팀 창고' }, async ({ el }) => {
  let r = await get('depot', { 요원번호: S.agent }, { fresh: true });
  let team = r.내팀, mode = '보관', msg = '';
  const picked = new Set();
  let mine = null, info = {};
  const loadMine = async () => { const it = await get('items', { 요원번호: S.agent }, { fresh: true }); info = await itemInfo(); mine = it.소지품.filter((x) => x.상태 === '보유' && GIVE_KINDS.includes(x.종류) && !isWeapon(x)); };
  const T = () => r.팀.find((t) => t.팀 === team) || r.팀[0];
  /** 이름(누르면 설명 창) + 효과 요약 한 줄 — 소지품 화면과 같게 */
  const nm = (n) => { const i = info[n]; return `<span class="tt" ${i && i.설명 ? `data-info="${esc(n)}" style="cursor:pointer;text-decoration:underline dotted #9AA3AA;text-underline-offset:3px"` : ''}>${esc(n)}</span>${i && i.요약 ? `<span class="tiny" style="color:#3F4A54;line-height:1.5">${esc(i.요약)}</span>` : ''}`; };
  const names = (rows) => { const c = {}; rows.forEach((x) => { c[x.이름] = (c[x.이름] || 0) + 1; }); return Object.keys(c).map((n) => (c[n] > 1 ? `${n} ×${c[n]}` : n)); };
  const ask = (title, body, ok) => new Promise((res) => {
    const m = modal(`<h3>${title}</h3><div style="font-size:14px;line-height:1.6">${body}</div><label class="fld" style="margin-top:10px">한마디 (선택, 30자 · 출납 기록에 남습니다)<input class="inp" data-m maxlength="30" value="${esc(msg)}"></label><div class="acts"><button class="btn ghost" data-x>취소</button><button class="btn" data-ok>${ok}</button></div>`);
    $('[data-x]', m).onclick = () => { m.close(); res(false); };
    $('[data-ok]', m).onclick = () => { msg = $('[data-m]', m).value.trim(); m.close(); res(true); };
  });
  const ledger = () => {
    const today = depotToday();
    const who = [...new Set(r.기록.map((x) => x.요원))];
    const m = modal(`<h3>${DEPOT_DOC} 뽑기</h3><div class="col" style="gap:12px">
      <span class="small sub" style="line-height:1.6">${esc(r.내팀)}팀 창고의 출납 기록을 서류 한 장으로 만듭니다. 밴드에 올릴 RP용이고, 앱에는 남지 않습니다.</span>
      <div class="row" style="gap:8px"><label class="fld" style="flex:1;min-width:0">시작일<input class="inp" type="date" data-f="시작" value="${today.slice(0, 8)}01"></label><label class="fld" style="flex:1;min-width:0">끝일<input class="inp" type="date" data-f="끝" value="${today}"></label></div>
      <label class="fld">요원<select class="inp" data-f="요원"><option value="">전체</option>${who.map((n) => `<option>${esc(n)}</option>`).join('')}</select></label>
</div>
      <div class="acts"><button class="btn ghost" data-x>닫기</button><button class="btn" data-go>서류 만들기</button></div>`);
    $('[data-x]', m).onclick = () => m.close();
    $('[data-go]', m).onclick = () => {
      const v = (k) => $(`[data-f="${k}"]`, m).value;
      let a = v('시작') || '0000-00-00', b = v('끝') || today; if (a > b) { const t = a; a = b; b = t; }
      const rows = r.기록.filter((x) => x.일시.slice(0, 10) >= a && x.일시.slice(0, 10) <= b && (!v('요원') || x.요원 === v('요원'))).slice().reverse();
      const me = S.me ? S.me.요원 : member(S.agent);
      const now = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
      const html = depotLedgerDoc({ 팀: r.내팀, 시작: a === '0000-00-00' ? '처음' : a, 끝: b, 요원: v('요원'), 출력자: me ? label(me) : '', 일시: now.slice(0, 10) + ' ' + depotTime(now + ':00').slice(6), 줄: rows });
      m.close();
      const d = modal(`<div class="docbox" style="max-width:100%"><div data-fit>${html}</div></div><div class="col" style="width:min(360px,100%)"><button class="btn light full" data-s>${ICON.down} 이미지 저장</button><button class="btn ghost full" style="color:#fff;border-color:#6B7780" onclick="this.closest('.modal').close()">닫기</button></div>`, 'docwin');
      const fit = $('[data-fit]', d), art = $('article', fit), room = Math.min(window.innerWidth, (d.querySelector('.sheet') || d).clientWidth || window.innerWidth) - 24; // 화면이 좁으면 서류 전체가 한 번에 보이게 줄여서 보여 줌(저장 이미지는 원래 크기)
      if (art.offsetWidth > room) fit.style.zoom = String(Math.max(0.4, room / art.offsetWidth));
      $('[data-s]', d).onclick = () => saveImage(art, DEPOT_DOC);
    };
  };
  const draw = async () => {
    if (mode === '넣기' && !mine) await loadMine();
    if (mode === '기록' && team !== r.내팀) mode = '보관';
    const t = T();
    const canTake = t.물건.length > 0;
    let body = '';
    if (mode === '보관') {
      body = `${t.내팀 ? '' : `<p class="tiny sub" style="margin:0 2px 8px;line-height:1.6">${esc(t.팀)}팀 창고는 수량만 볼 수 있습니다. 꺼내기는 ${esc(t.팀)}팀 요원만 됩니다.${canTake ? ` 내가 방금 넣은 물건은 ${r.되찾기분}분 안에 되찾을 수 있어요.` : ''}</p>`}
        ${t.내팀 ? (t.물건.length ? `<div class="list">${t.물건.map((x) => `<label class="li" style="cursor:pointer">${itemThumb((info[x.이름] || {}).그림)}<div class="grow col" style="gap:2px">${nm(x.이름)}<span class="ss">${esc(x.넣은요원 || '')} 보관 · ${esc(x.넣은일시 || '')}</span></div><input type="checkbox" class="usechk" data-take="${esc(x.소지품ID)}" ${picked.has(x.소지품ID) ? 'checked' : ''}></label>`).join('')}</div>` : '<div class="empty">창고가 비어 있습니다.<br><span class="small sub">[넣기]에서 물건을 보관해 보세요.</span></div>')
    : `${t.품목.length ? `<div class="list">${t.품목.map((x) => `<div class="li">${itemThumb((info[x.이름] || {}).그림)}<div class="grow col" style="gap:2px">${nm(x.이름)}<span class="ss">${esc(KIND_LABEL[x.종류] || x.종류)}</span></div><b class="mono">×${x.개수}</b></div>`).join('')}</div>` : '<div class="empty">창고가 비어 있습니다.</div>'}
        ${canTake ? `<h2 class="date-h">방금 넣은 물건</h2><div class="list">${t.물건.map((x) => `<label class="li" style="cursor:pointer"><div class="grow col" style="gap:2px">${nm(x.이름)}<span class="ss">${esc(x.넣은일시 || '')}</span></div><input type="checkbox" class="usechk" data-take="${esc(x.소지품ID)}" ${picked.has(x.소지품ID) ? 'checked' : ''}></label>`).join('')}</div>` : ''}`}`;
    } else if (mode === '넣기') {
      const groups = GIVE_KINDS.map((k) => ({ k, rows: mine.filter((x) => x.종류 === k) })).filter((g) => g.rows.length);
      body = `<p class="tiny sub" style="margin:0 2px 8px;line-height:1.6"><b>${esc(t.팀)}팀 창고</b>에 넣습니다. 귀물과 반려 용품만 넣을 수 있고 무기는 안 됩니다.${t.내팀 ? '' : ` 다른 팀 창고에 넣은 물건은 ${r.되찾기분}분이 지나면 되찾을 수 없어요.`}</p>
        ${groups.length ? groups.map((g) => `<h2 class="date-h">${esc(KIND_LABEL[g.k] || g.k)}</h2><div class="list">${g.rows.map((x) => `<label class="li" style="cursor:pointer">${itemThumb((info[x.이름] || {}).그림)}<div class="grow col" style="gap:2px">${nm(x.이름)}<span class="ss">${esc(x.출처 || '')} · ${esc(x.받은일시 || '날짜 미상')}</span></div><input type="checkbox" class="usechk" data-put="${esc(x.소지품ID)}" ${picked.has(x.소지품ID) ? 'checked' : ''}></label>`).join('')}</div>`).join('') : '<div class="empty">넣을 수 있는 물건이 없습니다.</div>'}`;
    } else {
      body = `<div class="between" style="padding:0 2px 8px"><span class="tiny sub">${esc(r.내팀)}팀 창고 · ${r.기록.length}건</span><button class="btn ghost sm" data-ledger>${ICON.down} 출납 내역서 뽑기</button></div>
        ${r.기록.length ? `<div class="list">${r.기록.map((x) => `<div class="li"><div class="grow col" style="gap:2px"><span class="tt"><span class="cx" style="margin-right:6px">${DEPOT_KIND[x.구분] || esc(x.구분)}</span>${esc(x.품목)}</span><span class="ss">${esc(x.요원)} · ${esc(depotTime(x.일시))}</span>${x.한마디 ? `<span class="tiny mute">“${esc(x.한마디)}”</span>` : ''}</div></div>`).join('')}</div>` : '<div class="empty">아직 출납 기록이 없습니다.</div>'}`;
    }
    const bar = mode === '보관' && canTake ? `<div class="cartbar"><span><b data-n>${picked.size}</b>개 선택</span><button class="btn light sm" data-takego ${picked.size ? '' : 'disabled'}>${t.내팀 ? '꺼내기' : '되찾기'}</button></div>` : mode === '넣기' && mine.length ? `<div class="cartbar"><span><b data-n>${picked.size}</b>개 선택</span><button class="btn light sm" data-putgo ${picked.size ? '' : 'disabled'}>${esc(t.팀)}팀 창고에 넣기</button></div>` : '';
    el.innerHTML = `${header('팀 공용 창고', 'ADMIN / DEPOT')}
      <div class="chips" style="padding:0 16px;flex-wrap:wrap">${r.팀.map((x) => `<button class="chip ${x.팀 === team ? 'on' : ''}" data-team="${esc(x.팀)}"><span class="teamdot" style="background:${teamColor(x.팀)}"></span> ${esc(x.팀)}${x.내팀 ? ' (우리 팀)' : ''} ${x.합계}</button>`).join('')}</div>
      <div class="seg" style="margin:10px 16px;display:flex"><button class="${mode === '보관' ? 'on' : ''}" data-mode="보관" style="flex:1">보관 물품</button><button class="${mode === '넣기' ? 'on' : ''}" data-mode="넣기" style="flex:1">넣기</button>${team === r.내팀 ? `<button class="${mode === '기록' ? 'on' : ''}" data-mode="기록" style="flex:1">출납 기록</button>` : ''}</div>
      <div style="padding:0 16px ${bar ? 140 : 24}px">${body}</div>${bar}`;
    $$('[data-team]', el).forEach((b) => (b.onclick = () => { if (team !== b.dataset.team) { team = b.dataset.team; if (mode === '보관') picked.clear(); draw(); } }));
    $$('[data-mode]', el).forEach((b) => (b.onclick = () => { if (mode !== b.dataset.mode) { mode = b.dataset.mode; picked.clear(); draw(); } }));
    const sync = () => { const n = $('[data-n]', el); if (n) n.textContent = picked.size; const g = $('[data-takego],[data-putgo]', el); if (g) g.disabled = !picked.size; };
    $$('[data-take],[data-put]', el).forEach((c) => (c.onchange = () => { const id = c.dataset.take || c.dataset.put; c.checked ? picked.add(id) : picked.delete(id); sync(); }));
    $$('[data-info]', el).forEach((t) => (t.onclick = (e) => { e.preventDefault(); e.stopPropagation(); itemInfoOpen(t.dataset.info, info[t.dataset.info]); }));
    const lg = $('[data-ledger]', el); if (lg) lg.onclick = ledger;
    const tg = $('[data-takego]', el); if (tg) tg.onclick = async () => {
      const rows = t.물건.filter((x) => picked.has(x.소지품ID)); if (!rows.length) return;
      if (!(await ask(`${esc(t.팀)}팀 창고에서 ${rows.length}개를 ${t.내팀 ? '꺼냅니다' : '되찾습니다'}`, `${names(rows).map(esc).join(', ')}<br><span class="small sub">내 소지품으로 들어옵니다.</span>`, t.내팀 ? '꺼내기' : '되찾기'))) return;
      try { r = await post('depot.take', { 요원번호: S.agent, 소지품IDs: rows.map((x) => x.소지품ID), 한마디: msg }); msg = ''; picked.clear(); mine = null; toast('내 소지품으로 옮겼습니다.'); draw(); }
      catch (e) { fail(e); try { r = await get('depot', { 요원번호: S.agent }, { fresh: true }); } catch (e2) {} picked.clear(); draw(); }
    };
    const pg = $('[data-putgo]', el); if (pg) pg.onclick = async () => {
      const rows = mine.filter((x) => picked.has(x.소지품ID)); if (!rows.length) return;
      if (!(await ask(`${esc(t.팀)}팀 창고에 ${rows.length}개를 넣습니다`, `${names(rows).map(esc).join(', ')}<br><span class="small sub">내 소지품에서 빠집니다.${t.내팀 ? ' 우리 팀 요원 누구나 꺼낼 수 있습니다.' : ` ${esc(t.팀)}팀 요원만 꺼낼 수 있습니다.`}</span>`, '넣기'))) return;
      try { r = await post('depot.put', { 요원번호: S.agent, 팀: t.팀, 소지품IDs: rows.map((x) => x.소지품ID), 한마디: msg }); msg = ''; picked.clear(); mine = null; mode = '보관'; toast(`${t.팀}팀 창고에 넣었습니다.`); draw(); }
      catch (e) { fail(e); mine = null; picked.clear(); draw(); }
    };
  };
  try { info = await itemInfo(); } catch (e) {}
  await draw();
});

/* 운영: 팀 창고 관리 — 네 팀 창고를 모두 보고, 물건을 요원에게 돌려주거나 다른 팀 창고로 옮김 (잘못 넣은 물건·나간 요원 대비) */
screen('admin/depot', { title: '팀 창고 관리', admin: true }, async ({ el }) => {
  let r = await get('admin.depot', adminParams(), { fresh: true });
  let team = r.팀[0].팀, mode = '보관', info = {};
  const picked = new Set();
  try { info = await itemInfo(); } catch (e) {}
  const T = () => r.팀.find((t) => t.팀 === team) || r.팀[0];
  const move = async (to) => {
    const t = T(), rows = t.물건.filter((x) => picked.has(x.소지품ID)); if (!rows.length) return;
    const c = {}; rows.forEach((x) => { c[x.이름] = (c[x.이름] || 0) + 1; }); const names = Object.keys(c).map((n) => (c[n] > 1 ? `${n} ×${c[n]}` : n));
    const dest = to.요원 ? `${esc(label(to.요원))} 요원에게 돌려줍니다` : `${esc(to.팀)}팀 창고로 옮깁니다`;
    const ok = await new Promise((res) => {
      const m = modal(`<h3>${esc(t.팀)}팀 창고 물건 ${rows.length}개를 ${dest}</h3><div style="font-size:14px;line-height:1.6">${names.map(esc).join(', ')}</div><label class="fld" style="margin-top:10px">사유 (선택, 30자 · 출납 기록에 남습니다)<input class="inp" data-m maxlength="30"></label><div class="acts"><button class="btn ghost" data-x>취소</button><button class="btn" data-ok>옮기기</button></div>`);
      $('[data-x]', m).onclick = () => { m.close(); res(null); };
      $('[data-ok]', m).onclick = () => { const v = $('[data-m]', m).value.trim(); m.close(); res({ 사유: v }); };
    });
    if (!ok) return;
    try { r = await AP('admin.depot.move', Object.assign({ 소지품IDs: rows.map((x) => x.소지품ID), 사유: ok.사유 }, to.요원 ? { 받는요원: to.요원.번호 } : { 받는팀: to.팀 })); picked.clear(); toast('옮겼습니다.'); draw(); }
    catch (e) { fail(e); try { r = await get('admin.depot', adminParams(), { fresh: true }); } catch (e2) {} picked.clear(); draw(); }
  };
  const draw = () => {
    const t = T();
    const body = mode === '보관'
      ? (t.물건.length ? `<div class="list">${t.물건.map((x) => `<label class="li" style="cursor:pointer">${itemThumb((info[x.이름] || {}).그림)}<div class="grow col" style="gap:2px"><span class="tt">${esc(x.이름)}</span><span class="ss">${esc(x.넣은요원 || '')} 보관 · ${esc(x.넣은일시 || '')}</span></div><input type="checkbox" class="usechk" data-pick="${esc(x.소지품ID)}" ${picked.has(x.소지품ID) ? 'checked' : ''}></label>`).join('')}</div>` : '<div class="empty">창고가 비어 있습니다.</div>')
      : (() => { const log = r.기록.filter((x) => x.팀 === team); return log.length ? `<div class="list">${log.map((x) => `<div class="li"><div class="grow col" style="gap:2px"><span class="tt"><span class="cx" style="margin-right:6px">${DEPOT_KIND[x.구분] || esc(x.구분)}</span>${esc(x.품목)}</span><span class="ss">${esc(x.요원)} · ${esc(depotTime(x.일시))}</span>${x.한마디 ? `<span class="tiny mute">${esc(x.한마디)}</span>` : ''}</div></div>`).join('')}</div>` : '<div class="empty">출납 기록이 없습니다.</div>'; })();
    const bar = mode === '보관' && picked.size ? `<div class="cartbar" style="flex-wrap:wrap;gap:8px"><span><b>${picked.size}</b>개 선택</span><span class="row" style="gap:6px;flex-wrap:wrap"><button class="btn light sm" data-toagent>요원에게 돌려주기</button>${r.팀.filter((x) => x.팀 !== team).map((x) => `<button class="btn light sm" data-toteam="${esc(x.팀)}">${esc(x.팀)} 창고로</button>`).join('')}</span></div>` : '';
    el.innerHTML = `${header('팀 창고 관리', 'ADMIN / DEPOT')}
      <p class="tiny sub" style="margin:0 16px 8px;line-height:1.6">네 팀 창고를 모두 볼 수 있습니다. 잘못 들어간 물건은 체크해서 요원에게 돌려주거나 다른 팀 창고로 옮기세요. 옮긴 내용은 그 팀 출납 기록과 운영 기록에 남습니다.</p>
      <div class="chips" style="padding:0 16px;flex-wrap:wrap">${r.팀.map((x) => `<button class="chip ${x.팀 === team ? 'on' : ''}" data-team="${esc(x.팀)}"><span class="teamdot" style="background:${teamColor(x.팀)}"></span> ${esc(x.팀)} ${x.합계}</button>`).join('')}</div>
      <div class="seg" style="margin:10px 16px;display:flex"><button class="${mode === '보관' ? 'on' : ''}" data-mode="보관" style="flex:1">보관 물품</button><button class="${mode === '기록' ? 'on' : ''}" data-mode="기록" style="flex:1">출납 기록</button></div>
      <div style="padding:0 16px ${bar ? 150 : 24}px">${body}</div>${bar}`;
    $$('[data-team]', el).forEach((b) => (b.onclick = () => { if (team !== b.dataset.team) { team = b.dataset.team; picked.clear(); draw(); } }));
    $$('[data-mode]', el).forEach((b) => (b.onclick = () => { if (mode !== b.dataset.mode) { mode = b.dataset.mode; picked.clear(); draw(); } }));
    $$('[data-pick]', el).forEach((c) => (c.onchange = () => { c.checked ? picked.add(c.dataset.pick) : picked.delete(c.dataset.pick); draw(); }));
    const ta = $('[data-toagent]', el); if (ta) ta.onclick = async () => { const a = await pickAgent({ title: '누구에게 돌려줄까요?' }); if (a) move({ 요원: a }); };
    $$('[data-toteam]', el).forEach((b) => (b.onclick = () => move({ 팀: b.dataset.toteam })));
  };
  draw();
});
