/* 설정 자료실 (12/29) — 밴드 [창작 설정]에서 확정된 공식 설정을 분류별로. 요원은 보기·복사, 운영진이 [설정 자료 관리]에서 등록 */
'use strict';
const LORE_CATS = ['시설·장소', '제도·교육', '장비·귀물', '관습·문화', '영물·괴이', '기타'];
let LORE_CACHE = null, LORE_AT = 0;
async function loreList(fresh) { if (!LORE_CACHE || fresh || Date.now() - LORE_AT > 300000) { LORE_CACHE = (await get('lore', {}, { fresh: !!fresh })).설정 || []; LORE_AT = Date.now(); } return LORE_CACHE; }
/** 앱 화면 이름 (바로가기 표시용) */
const loreScreenName = (h) => { let n = ''; MENU.forEach((g) => g.items.forEach(([name, hash]) => { if (hash === h) n = name; })); return n || (h === 'home' ? '홈' : h); };
const loreText = (x) => `[${x.제목}]\n${x.본문}${x.창작자 ? `\n\n설정 창작: ${x.창작자}` : ''}`;

const TEAM_OF = ['청명', '황혼', '심원', '서광'];
let PEOPLE_CACHE = null, PEOPLE_AT = 0;
async function peopleList(fresh) { if (!PEOPLE_CACHE || fresh || Date.now() - PEOPLE_AT > 300000) { PEOPLE_CACHE = (await get('people', {}, { fresh: !!fresh })).인물 || []; PEOPLE_AT = Date.now(); } return PEOPLE_CACHE; }
/** 그림 여러 장 (누르면 새 창에서 크게) */
const loreGallery = (urls) => ((urls || []).length ? `<div class="lore-gal">${urls.map((u, n) => `<button type="button" data-zoom="${n}"><img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></button>`).join('')}</div>` : '');
/** 그림 크게 보기: 앱 안에서 열고 확대(버튼 · 두 번 누르기 · 두 손가락) · 여러 장이면 좌우로 넘김 */
function imageViewer(urls, start = 0) {
  let i = start, z = 1;
  const big = (u) => u.replace(/sz=w\d+/, 'sz=w2000');
  const ov = document.createElement('div'); ov.className = 'imgv';
  ov.innerHTML = `<div class="imgv-top"><span class="imgv-n"></span><span class="row" style="gap:6px"><button type="button" data-z="-">−</button><button type="button" data-z="+">＋</button><button type="button" data-close>닫기</button></span></div>
    <div class="imgv-body"><img alt="" referrerpolicy="no-referrer"></div>
    ${urls.length > 1 ? '<button type="button" class="imgv-nav l" data-nav="-1">‹</button><button type="button" class="imgv-nav r" data-nav="1">›</button>' : ''}`;
  document.body.appendChild(ov);
  const body = $('.imgv-body', ov), img = $('img', ov);
  const apply = () => { z = Math.max(1, Math.min(5, z)); img.style.width = z === 1 ? '' : (z * 100) + '%'; img.style.maxWidth = z === 1 ? '100%' : 'none'; img.style.maxHeight = z === 1 ? '100%' : 'none'; body.classList.toggle('zoomed', z > 1); };
  const show = () => { z = 1; apply(); img.src = urls[i]; const b = new Image(); b.referrerPolicy = 'no-referrer'; const want = i; b.onload = () => { if (i === want) img.src = b.src; }; b.src = big(urls[i]); $('.imgv-n', ov).textContent = urls.length > 1 ? `${i + 1} / ${urls.length}` : ''; };
  const close = () => { ov.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight' && urls.length > 1) { i = (i + 1) % urls.length; show(); } if (e.key === 'ArrowLeft' && urls.length > 1) { i = (i - 1 + urls.length) % urls.length; show(); } };
  document.addEventListener('keydown', onKey);
  $('[data-close]', ov).onclick = close;
  $$('[data-z]', ov).forEach((b) => (b.onclick = () => { z += b.dataset.z === '+' ? 0.75 : -0.75; apply(); }));
  $$('[data-nav]', ov).forEach((b) => (b.onclick = () => { i = (i + Number(b.dataset.nav) + urls.length) % urls.length; show(); }));
  img.ondblclick = () => { z = z > 1 ? 1 : 2.5; apply(); };
  body.onclick = (e) => { if (e.target === body && z === 1) close(); };
  // 두 손가락 확대
  const pts = new Map(); let d0 = 0, z0 = 1;
  body.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, e); if (pts.size === 2) { const [a, b] = [...pts.values()]; d0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); z0 = z; } });
  body.addEventListener('pointermove', (e) => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e); if (pts.size === 2 && d0) { const [a, b] = [...pts.values()]; z = z0 * (Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / d0); apply(); } });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => body.addEventListener(ev, (e) => { pts.delete(e.pointerId); if (pts.size < 2) d0 = 0; }));
  show();
}
/** 창 안의 그림들에 크게 보기 연결 */
const bindZoom = (root, urls) => $$('[data-zoom]', root).forEach((b) => (b.onclick = () => imageViewer(urls || [], Number(b.dataset.zoom))));
const personAvatar = (x, size = 52) => ((x.사진주소 || []).length
  ? `<span class="np-av" style="width:${size}px;height:${size}px"><img src="${esc(x.사진주소[0])}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('no');this.remove()"><b>${esc((x.이름 || '?').slice(0, 1))}</b></span>`
  : `<span class="np-av no" style="width:${size}px;height:${size}px"><b>${esc((x.이름 || '?').slice(0, 1))}</b></span>`);
/** 순직·사망한 인물은 이름 앞에 故 */
const personGone = (x) => /순직|사망|작고|별세/.test(x.상태 || '');
const personName = (x) => (personGone(x) ? '故 ' : '') + (x.이름 || '');
const personWhere = (x) => [x.소속, x.팀번호 ? x.팀번호 + '팀' : '', x.구분 !== '팀 요원' ? x.구분 : ''].filter(Boolean).join(' ');
/** 인물 글을 인사기록 양식으로 나눔 — 글자는 바꾸지 않고 "항목 : 값" 줄은 표로, [대괄호 제목]은 소제목으로 */
function personParse(x) {
  const fields = [], sections = []; let cur = null, first = true;
  const sec = (t) => { cur = { title: t, lines: [] }; sections.push(cur); return cur; };
  String(x.설명 || '').replace(/\u200b/g, '').split('\n').forEach((raw) => {
    const line = raw.trim();
    if (!line) { if (cur && cur.lines.length && cur.lines[cur.lines.length - 1] !== '') cur.lines.push(''); return; }
    const h = line.match(/^[\[［<〈]\s*(.{1,30}?)\s*[\]］>〉]$/);
    if (h) { const wasFirst = first; first = false; if (wasFirst && /팀|인사기록|NPC|정보/.test(h[1])) return; sec(h[1]); return; }
    first = false;
    const f = line.match(/^([^:：\/\[\]［］]{1,10}?)\s*[:：]\s*(.+)$/);
    if (f && !/^https?$/i.test(f[1])) { const k = f[1].trim(), v = f[2].trim(); if (v.length <= 60) { fields.push([k, v]); return; } sec(k).lines.push(v); return; }
    if (!cur && line.replace(/\s/g, '') === String(x.이름 || '').replace(/\s/g, '')) return;   // 이름만 적힌 첫 줄은 성명 칸과 겹치므로 뺌
    (cur || sec('기록')).lines.push(line);
  });
  sections.forEach((c) => { while (c.lines.length && c.lines[c.lines.length - 1] === '') c.lines.pop(); });
  const body = sections.filter((c) => c.lines.length);
  const unknown = (v) => /^(미상|불명|불상|모름|알 수 없음|없음|\?+|？+|-+|x+)$/i.test(String(v || '').trim());
  fields.forEach((f) => { if (unknown(f[1])) f[1] = ''; });
  const get = (re) => { const hit = fields.find(([k]) => re.test(k)); return hit ? hit[1] : ''; };
  const all = String(x.설명 || '');
  const age = get(/^나이$/) || ((all.match(/(\d{2,4}\s*세|\d{2}\s*살|\d0대\s*(?:초|중|후)반)/) || [])[1] || '');
  const rank = get(/^직급$/) || ((all.match(/(과장|팀장|선임\s?요원)/) || [])[1] || ((all.match(/(?:^|[\s\/])(요원)(?=[\s\/.,]|$)/) || [])[1] || ''));
  const where = get(/^소속$/) || [x.소속, x.팀번호 ? x.팀번호 + '팀' : ''].filter(Boolean).join(' ');
  const race = get(/^종족$/);
  const used = /^(이름|성명|나이|직급|소속|종족)$/;
  // 핵심 5칸: 적혀 있지 않으면 검은 칠. 종족은 협력 영물·괴이일 때만 가림(사람으로 보이는 요원은 칸을 두지 않음)
  const core = [['성명', personName(x) || get(/^(이름|성명)$/)]];
  if (race || fields.some(([k]) => /^종족$/.test(k)) || /영물|괴이/.test(x.구분 || '')) core.push(['종족', race]);   // 종족이 "미상"으로 적혀 있으면 칸은 두고 검은 칠
  core.push(['소속', where], ['직급', rank], ['나이', age]);
  const rest = fields.filter(([k]) => !used.test(k)), side = [];
  while (rest.length && core.length + side.length < 7 && rest[0][1].length <= 26) side.push(rest.shift());
  if (x.상태) core.push(['상태', x.상태]);
  return { core: core.concat(side), extra: rest, body, short: all.length < 220 };
}
const pfRedact = (n = 6) => `<span class="pf-x" aria-label="열람 제한">${'■'.repeat(n)}</span>`;
/** 인물 자세히 창 — 관리국 인사기록 양식 */
function personDetail(x) {
  const d = personParse(x);
  const no = 'NP-' + String(x.인물ID || '').replace(/\D/g, '').padStart(3, '0');
  const row = ([k, v], i) => `<div class="pf-r"><span class="pf-k">${esc(k)}</span><span class="pf-v">${v ? esc(v) : pfRedact(4 + ((i * 3) % 5))}</span></div>`;
  const para = (lines) => lines.join('\n').split(/\n{2,}/).map((t) => `<p class="pf-p">${esc(t)}</p>`).join('');
  const photo = (x.사진주소 || [])[0];
  const m = modal(`<div class="pf">
      <div class="pf-h"><div><span class="pf-en">K.A.P.M.B. PERSONNEL FILE</span><b class="serif pf-t">괴현상관리국 인사기록</b></div>
        <div class="pf-no"><span>No. ${esc(no)}</span><span>${esc(personWhere(x) || x.구분 || '')}</span></div></div>
      <div class="pf-top">
        ${photo ? `<button type="button" class="pf-ph${personGone(x) ? ' gone' : ''}" data-zoom="0"><img src="${esc(photo)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('none');this.remove()"><span class="pf-st">열람 제한</span></button>`
    : '<div class="pf-ph none"><span class="pf-st">열람 제한</span></div>'}
        <div class="pf-core">${d.core.map(row).join('')}</div>
      </div>
      ${d.extra.length ? `<div class="pf-extra">${d.extra.map(row).join('')}</div>` : ''}
      ${d.body.length ? d.body.map((c) => `<h4 class="pf-s">■ ${esc(c.title)}</h4>${para(c.lines)}`).join('') : `<h4 class="pf-s">■ 기록</h4><p class="pf-p">${pfRedact(18)}<br>${pfRedact(11)}</p>`}
      ${(d.short || !d.body.length) && !x.덧붙임 ? `<h4 class="pf-s">■ 추가 정보</h4><p class="pf-p">${pfRedact(22)}<br>${pfRedact(14)}</p><p class="pf-note">열람 제한 · 현재 접근할 수 없는 정보입니다.</p>` : ''}
      ${x.덧붙임 ? `<h4 class="pf-s">■ 추가 기록</h4>${para(x.덧붙임.split('\n'))}` : ''}
      ${(x.사진주소 || []).length > 1 ? `<h4 class="pf-s">■ 첨부 자료</h4><div class="lore-gal" style="margin-top:6px">${x.사진주소.slice(1).map((u, n) => `<button type="button" data-zoom="${n + 1}"><img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></button>`).join('')}</div>` : ''}
      <div class="pf-f"><span>${x.작성자 ? '기록 작성: ' + esc(x.작성자) : ''}</span><button data-copy aria-label="복사" title="복사" class="pf-copy">${ICON.copy}</button></div>
    </div>
    <div class="col" style="gap:8px;margin-top:12px">${x.원문 ? `<a class="btn ghost full" href="${esc(x.원문)}" target="_blank" rel="noopener">밴드 원문 보기</a>` : ''}<button class="btn ghost full" data-x>닫기</button></div>`);
  $('[data-x]', m).onclick = () => m.close();
  bindZoom(m, x.사진주소);
  $('[data-copy]', m).onclick = async () => { try { await navigator.clipboard.writeText(`[${personWhere(x)}] ${x.이름}\n${x.설명}`); toast('복사했습니다.'); } catch (e) { toast('복사하지 못했습니다.'); } };
}

/** 설정 자세히 창 */
function loreDetail(x) {
  const m = modal(`<div class="between" style="align-items:center;gap:8px"><span class="st-badge" style="background:#3F4A54">${esc(x.분류)}</span>
      <button data-copy aria-label="설정 복사" title="복사" style="border:0;background:transparent;color:var(--sub);padding:4px;display:flex">${ICON.copy}</button></div>
    <h3 class="serif" style="margin:8px 0 4px;font-size:20px;line-height:1.35">${esc(x.제목)}</h3>
    <span class="tiny sub">${[x.창작자 && '설정 창작 ' + esc(x.창작자), x.채택일 && '채택 ' + esc(x.채택일.replace(/-/g, '.'))].filter(Boolean).join(' · ')}</span>
    ${loreGallery(x.그림주소)}
    <div style="font-size:14px;line-height:1.75;margin:12px 0 0;white-space:pre-wrap;word-break:keep-all;border-top:1px solid var(--line);padding-top:12px">${esc(x.본문)}</div>
    <div class="col" style="gap:8px;margin-top:14px">
      ${x.바로가기 ? `<button class="btn full" data-go>앱에서 열기 · ${esc(loreScreenName(x.바로가기))}</button>` : ''}
      ${x.원문 ? `<a class="btn ghost full" href="${esc(x.원문)}" target="_blank" rel="noopener">밴드 원문에서 자세히 보기</a>` : ''}
      <button class="btn ghost full" data-x>닫기</button></div>`);
  $('[data-x]', m).onclick = () => m.close();
  bindZoom(m, x.그림주소);
  $('[data-copy]', m).onclick = async () => { try { await navigator.clipboard.writeText(loreText(x)); toast('복사했습니다. 밴드에 붙여 넣으세요.'); } catch (e) { toast('복사하지 못했습니다. 글을 길게 눌러 복사해 주세요.'); } };
  const g = $('[data-go]', m); if (g) g.onclick = () => { m.close(); go(x.바로가기); };
}

/** 다른 화면 아래에 "관련 설정" 붙이기 (그 화면으로 바로가기가 걸린 설정이 있을 때만) */
function loreAttach(el, hash) {
  const put = (list) => {
    const rel = (list || []).filter((x) => x.바로가기 === hash); if (!rel.length || !el.isConnected) return;
    let box = $('[data-lorelinks]', el);
    if (!box) { box = document.createElement('div'); box.dataset.lorelinks = '1'; box.style.cssText = 'padding:12px 16px 110px'; el.appendChild(box); }
    box.innerHTML = `<span class="small sub" style="display:block;margin:0 2px 6px">관련 설정</span><div class="list">${rel.map((x) => `<button class="li" data-lore="${esc(x.설정ID)}"><div class="grow col" style="gap:2px;min-width:0"><span class="tt">${esc(x.제목)}</span>${x.요약 ? `<span class="tiny sub">${esc(x.요약)}</span>` : ''}</div><span class="sub">›</span></button>`).join('')}</div>`;
    $$('[data-lore]', box).forEach((b) => (b.onclick = () => { const x = rel.find((y) => y.설정ID === b.dataset.lore); if (x) loreDetail(x); }));
  };
  if (LORE_CACHE && Date.now() - LORE_AT <= 300000) put(LORE_CACHE); else loreList(false).then(put).catch(() => {});
}

/* S61 설정 자료실 (요원 화면) — [공식 설정 | 인물 명부] */
screen('lore', { title: '설정 자료실' }, async ({ el }) => {
  let tab = LS.get('loreTab') === 'people' ? 'people' : 'lore';
  let list = await loreList(true), people = null;
  let cat = '', team = '';
  const drawLore = () => {
    const cats = LORE_CATS.concat(list.map((x) => x.분류)).filter((c, i, a) => a.indexOf(c) === i).filter((c) => list.some((x) => x.분류 === c));
    const groups = cats.filter((c) => !cat || c === cat);
    return `<div class="chips" style="padding:10px 16px 0;flex-wrap:wrap"><button class="chip ${cat ? '' : 'on'}" data-c="">전체<span class="chip-n">${list.length}</span></button>${cats.map((c) => `<button class="chip ${cat === c ? 'on' : ''}" data-c="${esc(c)}">${esc(c)}<span class="chip-n">${list.filter((x) => x.분류 === c).length}</span></button>`).join('')}</div>
      <div style="padding:0 16px 24px">${list.length ? groups.map((c) => `<h2 class="date-h">${esc(c)}</h2><div class="list">${list.filter((x) => x.분류 === c).map((x) => `<button class="li" data-open="${esc(x.설정ID)}" style="align-items:flex-start">${(x.그림주소 || []).length ? `<img src="${esc(x.그림주소[0])}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" style="width:52px;height:52px;border-radius:8px;object-fit:cover;flex:none;background:var(--navy)">` : ''}<div class="grow col" style="gap:3px;min-width:0"><span class="tt">${esc(x.제목)}</span>${x.요약 ? `<span class="tiny" style="color:#3F4A54;line-height:1.5">${esc(x.요약)}</span>` : ''}<span class="tiny sub">${x.창작자 ? '설정 창작 ' + esc(x.창작자) : ''}${x.바로가기 ? `${x.창작자 ? ' · ' : ''}앱 연결: ${esc(loreScreenName(x.바로가기))}` : ''}</span></div><span class="sub" style="align-self:center">›</span></button>`).join('')}</div>`).join('') : '<div class="empty">아직 등록된 설정이 없습니다.</div>'}</div>`;
  };
  const drawPeople = () => {
    const P2 = people || [];
    const keyOf = (x) => (x.구분 === '팀 요원' && x.팀번호 ? x.팀번호 + '팀' : x.구분 || '기타');
    const keys = ['간부', '1팀', '2팀', '3팀', '4팀', '5팀'].concat(P2.map(keyOf)).filter((k, i, a) => a.indexOf(k) === i).filter((k) => P2.some((x) => keyOf(x) === k));
    const shown = keys.filter((k) => !team || k === team);
    const sect = (rows) => { const order = TEAM_OF.concat(rows.map((x) => x.소속)).filter((t, i, a) => a.indexOf(t) === i).filter((t) => rows.some((x) => x.소속 === t));
      return order.map((t) => `<div class="np-sect"><span class="small" style="font-weight:700">${t ? `<span class="teamdot" style="background:${teamColor(t)}"></span> ${esc(t)}` : '소속 없음'}</span><div class="np-grid">${rows.filter((x) => x.소속 === t).map((x) => `<button class="np-card" data-person="${esc(x.인물ID)}">${personAvatar(x)}<span class="col" style="gap:2px;min-width:0;text-align:left"><b class="np-name">${esc(personName(x))}</b>${x.한줄 ? `<span class="tiny sub np-one">${esc(x.한줄)}</span>` : ''}</span></button>`).join('')}</div></div>`).join(''); };
    return `<div class="chips" style="padding:10px 16px 0;flex-wrap:wrap"><button class="chip ${team ? '' : 'on'}" data-team="">전체<span class="chip-n">${P2.length}</span></button>${keys.map((k) => `<button class="chip ${team === k ? 'on' : ''}" data-team="${esc(k)}">${esc(k)}<span class="chip-n">${P2.filter((x) => keyOf(x) === k).length}</span></button>`).join('')}</div>
      <div style="padding:0 16px 24px">${P2.length ? shown.map((k) => `<h2 class="date-h">${esc(k)} · ${P2.filter((x) => keyOf(x) === k).length}명</h2><div class="panel col" style="margin:0;gap:12px">${sect(P2.filter((x) => keyOf(x) === k))}</div>`).join('') : '<div class="empty">아직 등록된 인물이 없습니다.</div>'}</div>`;
  };
  const draw = () => {
    el.innerHTML = `${header('설정 자료실', 'OFFICIAL SETTINGS')}
      <div style="padding:0 16px"><div class="seg" style="align-self:stretch"><button class="${tab === 'lore' ? 'on' : ''}" data-tab="lore" style="flex:1">공식 설정</button><button class="${tab === 'people' ? 'on' : ''}" data-tab="people" style="flex:1">인물 명부</button></div></div>
      <div class="panel small sub" style="line-height:1.7">${tab === 'lore' ? '밴드 [창작 설정]에서 운영진 조율을 거쳐 확정된 공식 설정입니다. 로그와 RP에 자유롭게 활용하세요. 새 설정 제안과 조율은 밴드에서 합니다.' : '다른 팀 요원, 간부, 협력 영물 등 RP에 등장하는 인물 설정입니다. 밴드 [각 팀 정보 게시판]에 올라온 내용을 팀별로 모았습니다.'}</div>
      ${tab === 'lore' ? drawLore() : drawPeople()}`;
    $$('[data-tab]', el).forEach((b) => (b.onclick = async () => { tab = b.dataset.tab; LS.set('loreTab', tab); if (tab === 'people' && !people) { try { people = await peopleList(true); } catch (e) { fail(e); people = []; } } draw(); }));
    $$('[data-c]', el).forEach((b) => (b.onclick = () => { cat = b.dataset.c; draw(); }));
    $$('[data-team]', el).forEach((b) => (b.onclick = () => { team = b.dataset.team; draw(); }));
    $$('[data-open]', el).forEach((b) => (b.onclick = () => { const x = list.find((y) => y.설정ID === b.dataset.open); if (x) loreDetail(x); }));
    $$('[data-person]', el).forEach((b) => (b.onclick = () => { const x = (people || []).find((y) => y.인물ID === b.dataset.person); if (x) personDetail(x); }));
  };
  if (tab === 'people') { try { people = await peopleList(true); } catch (e) { people = []; } }
  draw();
});

/** 수정 창 안의 그림 관리 칸: 남길 그림 목록(ids)과 새로 올릴 그림들(dataURL) */
function imageEditor(box, ids, urls) {
  const st = { keep: (ids || []).slice(), urls: (urls || []).slice(), add: [] };
  const draw = () => {
    box.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap">${st.keep.map((id, i) => `<span class="ie-th"><img src="${esc(st.urls[i] || '')}" referrerpolicy="no-referrer"><button type="button" data-rm="${i}" aria-label="빼기">×</button></span>`).join('')}${st.add.map((d, i) => `<span class="ie-th"><img src="${d}"><button type="button" data-rma="${i}" aria-label="빼기">×</button></span>`).join('')}
      <label class="ie-add">＋<input type="file" accept="image/*" multiple style="display:none"></label></div>`;
    $$('[data-rm]', box).forEach((b) => (b.onclick = () => { const i = Number(b.dataset.rm); st.keep.splice(i, 1); st.urls.splice(i, 1); draw(); }));
    $$('[data-rma]', box).forEach((b) => (b.onclick = () => { st.add.splice(Number(b.dataset.rma), 1); draw(); }));
    $('input', box).onchange = async (e) => { for (const f of [...e.target.files].slice(0, 12)) { try { st.add.push(await shrinkImage(f, 1000)); } catch (x) { toast('그림을 읽지 못했습니다.'); } } draw(); };
  };
  draw();
  return st;
}
/** 그림이 여러 장이면 한 장씩 이어서 저장 (요청 하나에 그림 하나) */
async function saveWithImages(action, body, keepKey, st, pick, onStep) {
  let r = await AP(action, Object.assign({}, body, { [keepKey]: st.keep, 이미지: st.add[0] || undefined }));
  for (let i = 1; i < st.add.length; i++) { if (onStep) onStep(i + 1, st.add.length); const cur = pick(r); r = await AP(action, Object.assign({}, body, { [cur.idKey]: cur.id, [keepKey]: cur.ids, 이미지: st.add[i] })); }
  return r;
}

/* S93 설정 자료 관리 (운영진) */
screen('admin/lore', { title: '설정 자료 관리', admin: true }, async ({ el }) => {
  let list = (await loreList(true)).slice(), people = (await peopleList(true)).slice(), tab = 'lore';
  const putP = (x) => { const i = people.findIndex((y) => y.인물ID === x.인물ID); if (i >= 0) people[i] = x; else people.push(x); PEOPLE_CACHE = people.slice(); PEOPLE_AT = Date.now(); draw(); };
  const put = (x) => { const i = list.findIndex((y) => y.설정ID === x.설정ID); if (i >= 0) list[i] = x; else list.push(x); list.sort((a, b) => (a.순서 || 9999) - (b.순서 || 9999)); LORE_CACHE = list.slice(); LORE_AT = Date.now(); draw(); };
  const edit = (x0) => {
    const x = Object.assign({ 설정ID: '', 분류: LORE_CATS[0], 제목: '', 요약: '', 본문: '', 창작자: '', 채택일: '', 바로가기: '', 원문: 'https://band.us/band/104334278/post/11', 순서: '' }, x0 || {});
    const screens = []; MENU.forEach((g) => g.items.forEach(([name, hash]) => screens.push([hash, name])));
    const catOpts = LORE_CATS.concat(list.map((y) => y.분류)).filter((c, i, a) => a.indexOf(c) === i);
    const m = modal(`<h3>${x.설정ID ? '설정 수정' : '새 설정 등록'}</h3><div class="col" style="gap:12px">
      <label class="fld">제목 (필수)<input class="inp" data-f="제목" value="${esc(x.제목)}"></label>
      <label class="fld">분류<select class="inp" data-f="분류">${catOpts.map((c) => `<option ${c === x.분류 ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <label class="fld">한 줄 요약 (목록에 보입니다)<input class="inp" data-f="요약" maxlength="200" value="${esc(x.요약)}"></label>
      <label class="fld">내용 (필수 · 밴드의 확정 글을 그대로 붙여 넣으세요)<textarea class="inp" data-f="본문" rows="9">${esc(x.본문)}</textarea></label>
      <div class="col" style="gap:6px"><span class="small sub">설정 창작자</span><div class="row" style="gap:8px"><input class="inp" data-f="창작자" placeholder="멤버에서 고르거나 직접 입력" value="${esc(x.창작자)}" style="flex:1;min-width:0"><button type="button" class="btn ghost sm" data-who>멤버 추가</button></div></div>
      <label class="fld">채택일<input class="inp" type="date" data-f="채택일" value="${esc(x.채택일)}"></label>
      <label class="fld">앱 화면 연결 (그 화면 아래에 "관련 설정"으로도 뜹니다)<select class="inp" data-f="바로가기"><option value="">연결 안 함</option>${screens.map(([h, n]) => `<option value="${esc(h)}" ${h === x.바로가기 ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label class="fld">밴드 원문 링크<input class="inp" data-f="원문" placeholder="https://band.us/…" value="${esc(x.원문)}"></label>
      <label class="fld">순서 (작은 수가 위 · 비워도 됩니다)<input class="inp" type="number" data-f="순서" value="${esc(x.순서 || '')}"></label>
      <div class="col" style="gap:6px"><span class="small sub">그림 (여러 장 · 설정 창 아래에 보입니다)</span><div data-imgs></div></div></div>
      <div class="acts">${x.설정ID ? '<button class="btn ghost" data-del style="color:#A8322A">지우기</button>' : ''}<button class="btn ghost" data-x>취소</button><button class="btn" data-save style="flex:1">저장</button></div>`);
    m.dataset.locked = '1';
    const ie = imageEditor($('[data-imgs]', m), x.그림, x.그림주소);
    const val = (k) => $(`[data-f="${k}"]`, m).value;
    $('[data-x]', m).onclick = () => m.close();
    $('[data-who]', m).onclick = async () => { const a = await pickAgent({ title: '설정 창작자 고르기' }); if (!a) return; const i = $('[data-f="창작자"]', m); const cur = i.value.trim(); if (!cur.split(/\s*,\s*/).includes(label(a))) i.value = cur ? cur + ', ' + label(a) : label(a); };
    const del = $('[data-del]', m); if (del) del.onclick = async () => { if (!(await confirmBox({ title: '설정을 지웁니다', body: esc(x.제목), ok: '지우기', danger: true }))) return; try { await AP('admin.lore.remove', { 설정ID: x.설정ID }); m.close(); toast('지웠습니다.'); list = list.filter((y) => y.설정ID !== x.설정ID); LORE_CACHE = list.slice(); draw(); } catch (e) { fail(e); } };
    $('[data-save]', m).onclick = async () => {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      await new Promise((r) => setTimeout(r, 60));
      if (!val('제목').trim()) return toast('제목을 적어 주세요.');
      if (!val('본문').trim()) return toast('내용을 적어 주세요.');
      const body = { 설정ID: x.설정ID }; ['제목', '분류', '요약', '본문', '창작자', '채택일', '바로가기', '원문', '순서'].forEach((k) => { body[k] = val(k).trim(); });
      const sv = $('[data-save]', m); sv.disabled = true; sv.textContent = '저장 중…';
      try { const r = await saveWithImages('admin.lore.save', body, '그림', ie, (rr) => ({ idKey: '설정ID', id: rr.설정.설정ID, ids: rr.설정.그림 }), (a, b) => { sv.textContent = `그림 ${a}/${b} 올리는 중…`; }); m.close(); toast('저장했습니다.'); put(r.설정); } catch (e) { sv.disabled = false; sv.textContent = '저장'; fail(e); }
    };
  };
  const editP = (x0) => {
    const x = Object.assign({ 인물ID: '', 상태: '', 덧붙임: '', 구분: '팀 요원', 팀번호: '', 소속: '', 이름: '', 한줄: '', 설명: '', 작성자: '', 사진: [], 사진주소: [], 원문: 'https://band.us/band/104334278/media/81766078375', 순서: '' }, x0 || {});
    const kinds = ['팀 요원', '간부', '협력 영물·괴이', '기타'].concat(people.map((y) => y.구분)).filter((c, i2, a) => a.indexOf(c) === i2);
    const m = modal(`<h3>${x.인물ID ? '인물 수정' : '새 인물 등록'}</h3><div class="col" style="gap:12px">
      <label class="fld">이름 (필수)<input class="inp" data-f="이름" value="${esc(x.이름)}"></label>
      <div class="row" style="gap:8px"><label class="fld" style="flex:1">구분<select class="inp" data-f="구분">${kinds.map((c) => `<option ${c === x.구분 ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
        <label class="fld" style="flex:1">소속<select class="inp" data-f="소속"><option value="">없음</option>${TEAM_OF.map((t) => `<option ${t === x.소속 ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="fld" style="width:84px">팀 번호<select class="inp" data-f="팀번호"><option value="">—</option>${[1, 2, 3, 4, 5].map((n) => `<option ${String(n) === String(x.팀번호) ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
      <label class="fld">상태 (순직·사망이면 이름 앞에 故가 붙습니다)<select class="inp" data-f="상태">${['', '순직', '사망', '실종', '퇴직', '휴직'].map((c) => `<option value="${c}" ${c === (x.상태 || '') ? 'selected' : ''}>${c || '재직 (표시 안 함)'}</option>`).join('')}</select></label>
      <label class="fld">한 줄 소개 (목록에 보입니다)<input class="inp" data-f="한줄" maxlength="200" value="${esc(x.한줄)}"></label>
      <label class="fld">설정 내용<textarea class="inp" data-f="설명" rows="8">${esc(x.설명)}</textarea></label>
      <label class="fld">추가 기록 (나중에 밴드 댓글로 덧붙은 내용 · 원래 글은 그대로 두고 여기에 적습니다)<textarea class="inp" data-f="덧붙임" rows="3" placeholder="예: (12/30 이도화) 최근 4팀 팀장에게 혼났다고 함">${esc(x.덧붙임 || '')}</textarea></label>
      <div class="col" style="gap:6px"><span class="small sub">작성자</span><div class="row" style="gap:8px"><input class="inp" data-f="작성자" placeholder="멤버에서 고르거나 직접 입력" value="${esc(x.작성자)}" style="flex:1;min-width:0"><button type="button" class="btn ghost sm" data-who>멤버 추가</button></div></div>
      <label class="fld">밴드 원문 링크<input class="inp" data-f="원문" value="${esc(x.원문)}"></label>
      <div class="col" style="gap:6px"><span class="small sub">사진 (첫 장이 프로필 사진)</span><div data-imgs></div></div></div>
      <div class="acts">${x.인물ID ? '<button class="btn ghost" data-del style="color:#A8322A">지우기</button>' : ''}<button class="btn ghost" data-x>취소</button><button class="btn" data-save style="flex:1">저장</button></div>`);
    m.dataset.locked = '1';
    const ie = imageEditor($('[data-imgs]', m), x.사진, x.사진주소);
    const val = (k) => $(`[data-f="${k}"]`, m).value;
    $('[data-x]', m).onclick = () => m.close();
    $('[data-who]', m).onclick = async () => { const a = await pickAgent({ title: '작성자 고르기' }); if (!a) return; const i2 = $('[data-f="작성자"]', m); const cur = i2.value.trim(); if (!cur.split(/\s*,\s*/).includes(label(a))) i2.value = cur ? cur + ', ' + label(a) : label(a); };
    const del = $('[data-del]', m); if (del) del.onclick = async () => { if (!(await confirmBox({ title: '인물을 지웁니다', body: esc(x.이름), ok: '지우기', danger: true }))) return; try { await AP('admin.people.remove', { 인물ID: x.인물ID }); m.close(); toast('지웠습니다.'); people = people.filter((y) => y.인물ID !== x.인물ID); PEOPLE_CACHE = people.slice(); draw(); } catch (e) { fail(e); } };
    $('[data-save]', m).onclick = async () => {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      await new Promise((r) => setTimeout(r, 60));
      if (!val('이름').trim()) return toast('이름을 적어 주세요.');
      const body = { 인물ID: x.인물ID, 순서: x.순서 || '' }; ['이름', '구분', '소속', '팀번호', '상태', '한줄', '설명', '덧붙임', '작성자', '원문'].forEach((k) => { body[k] = val(k).trim(); });
      const sv = $('[data-save]', m); sv.disabled = true; sv.textContent = '저장 중…';
      try { const r = await saveWithImages('admin.people.save', body, '사진', ie, (rr) => ({ idKey: '인물ID', id: rr.인물.인물ID, ids: rr.인물.사진 }), (a, b) => { sv.textContent = `사진 ${a}/${b} 올리는 중…`; }); m.close(); toast('저장했습니다.'); putP(r.인물); } catch (e) { sv.disabled = false; sv.textContent = '저장'; fail(e); }
    };
  };
  const draw = () => {
    el.innerHTML = `${header('설정 자료 관리', 'OPERATIONS / SETTINGS')}
      <div style="padding:0 16px"><div class="seg" style="align-self:stretch"><button class="${tab === 'lore' ? 'on' : ''}" data-tab="lore" style="flex:1">공식 설정 ${list.length}</button><button class="${tab === 'people' ? 'on' : ''}" data-tab="people" style="flex:1">인물 명부 ${people.length}</button></div></div>
      <div class="panel col" style="gap:8px"><button class="btn full" data-new>${tab === 'lore' ? '새 설정 등록' : '새 인물 등록'}</button>
        <span class="tiny sub" style="line-height:1.6">${tab === 'lore' ? '밴드에서 조율이 끝나 확정된 설정만 올립니다. 내용은 보기 좋게 간추리고, 자세한 것은 밴드 원문 링크로 넘깁니다.' : '타팀 요원·간부·협력 영물 설정입니다. 소속과 팀 번호를 고르면 요원 화면에서 팀별로 묶여 보입니다.'}</span></div>
      <div style="padding:10px 16px 32px">${tab === 'lore'
    ? (list.length ? `<div class="list">${list.map((x) => `<button class="li" data-edit="${esc(x.설정ID)}"><div class="grow col" style="gap:3px;min-width:0"><span class="tt">${esc(x.제목)}</span><span class="tiny sub">${esc(x.분류)}${x.창작자 ? ' · ' + esc(x.창작자) : ''}${x.바로가기 ? ' · 연결: ' + esc(loreScreenName(x.바로가기)) : ''}${(x.그림 || []).length ? ` · 그림 ${x.그림.length}장` : ''}</span></div><span class="sub">›</span></button>`).join('')}</div>` : '<div class="empty">아직 등록된 설정이 없습니다.</div>')
    : (people.length ? `<div class="list">${people.map((x) => `<button class="li" data-editp="${esc(x.인물ID)}">${personAvatar(x, 40)}<div class="grow col" style="gap:3px;min-width:0"><span class="tt">${esc(x.이름)}</span><span class="tiny sub">${esc(personWhere(x))}${x.작성자 ? ' · ' + esc(x.작성자) : ''}</span></div><span class="sub">›</span></button>`).join('')}</div>` : '<div class="empty">아직 등록된 인물이 없습니다.</div>')}</div>`;
    $$('[data-tab]', el).forEach((b) => (b.onclick = () => { tab = b.dataset.tab; draw(); }));
    $('[data-new]', el).onclick = () => (tab === 'lore' ? edit(null) : editP(null));
    $$('[data-edit]', el).forEach((b) => (b.onclick = () => edit(list.find((y) => y.설정ID === b.dataset.edit))));
    $$('[data-editp]', el).forEach((b) => (b.onclick = () => editP(people.find((y) => y.인물ID === b.dataset.editp))));
  };
  draw();
});
