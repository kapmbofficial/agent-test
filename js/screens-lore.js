/* 설정 자료실 (12/29) — 밴드 [창작 설정]에서 확정된 공식 설정을 분류별로. 요원은 보기·복사, 운영진이 [설정 자료 관리]에서 등록 */
'use strict';
const LORE_CATS = ['시설·장소', '제도·교육', '장비·귀물', '관습·문화', '영물·괴이', '기타'];
let LORE_CACHE = null, LORE_AT = 0;
async function loreList(fresh) { if (!LORE_CACHE || fresh || Date.now() - LORE_AT > 300000) { LORE_CACHE = (await get('lore')).설정 || []; LORE_AT = Date.now(); } return LORE_CACHE; }
/** 앱 화면 이름 (바로가기 표시용) */
const loreScreenName = (h) => { let n = ''; MENU.forEach((g) => g.items.forEach(([name, hash]) => { if (hash === h) n = name; })); return n || (h === 'home' ? '홈' : h); };
const loreText = (x) => `[${x.제목}]\n${x.본문}${x.창작자 ? `\n\n설정 창작: ${x.창작자}` : ''}`;

/** 설정 자세히 창 */
function loreDetail(x) {
  const m = modal(`<div class="between" style="align-items:center;gap:8px"><span class="st-badge" style="background:#3F4A54">${esc(x.분류)}</span>
      <button data-copy aria-label="설정 복사" title="복사" style="border:0;background:transparent;color:var(--sub);padding:4px;display:flex">${ICON.copy}</button></div>
    <h3 class="serif" style="margin:8px 0 4px;font-size:20px;line-height:1.35">${esc(x.제목)}</h3>
    <span class="tiny sub">${[x.창작자 && '설정 창작 ' + esc(x.창작자), x.채택일 && '채택 ' + esc(x.채택일.replace(/-/g, '.'))].filter(Boolean).join(' · ')}</span>
    <div style="font-size:14px;line-height:1.75;margin:12px 0 0;white-space:pre-wrap;word-break:keep-all;max-height:52vh;overflow:auto;border-top:1px solid var(--line);padding-top:12px">${esc(x.본문)}</div>
    <div class="col" style="gap:8px;margin-top:14px">
      ${x.바로가기 ? `<button class="btn full" data-go>앱에서 열기 · ${esc(loreScreenName(x.바로가기))}</button>` : ''}
      ${x.원문 ? `<a class="btn ghost full" href="${esc(x.원문)}" target="_blank" rel="noopener">밴드 원문 보기</a>` : ''}
      <button class="btn ghost full" data-x>닫기</button></div>`);
  $('[data-x]', m).onclick = () => m.close();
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

/* S61 설정 자료실 (요원 화면) */
screen('lore', { title: '설정 자료실' }, async ({ el }) => {
  const list = await loreList(true);
  let cat = '';
  const cats = LORE_CATS.concat(list.map((x) => x.분류)).filter((c, i, a) => a.indexOf(c) === i).filter((c) => list.some((x) => x.분류 === c));
  const draw = () => {
    const groups = cats.filter((c) => !cat || c === cat);
    el.innerHTML = `${header('설정 자료실', 'OFFICIAL SETTINGS')}
      <div class="panel small sub" style="line-height:1.7">밴드 [창작 설정]에서 운영진 조율을 거쳐 확정된 공식 설정입니다. 로그와 RP에 자유롭게 활용하세요. 새 설정 제안과 조율은 밴드에서 합니다.</div>
      <div class="chips" style="padding:10px 16px 0;flex-wrap:wrap"><button class="chip ${cat ? '' : 'on'}" data-c="">전체 ${list.length}</button>${cats.map((c) => `<button class="chip ${cat === c ? 'on' : ''}" data-c="${esc(c)}">${esc(c)} ${list.filter((x) => x.분류 === c).length}</button>`).join('')}</div>
      <div style="padding:0 16px 24px">${list.length ? groups.map((c) => `<h2 class="date-h">${esc(c)}</h2><div class="list">${list.filter((x) => x.분류 === c).map((x) => `<button class="li" data-open="${esc(x.설정ID)}" style="align-items:flex-start"><div class="grow col" style="gap:3px;min-width:0"><span class="tt">${esc(x.제목)}</span>${x.요약 ? `<span class="tiny" style="color:#3F4A54;line-height:1.5">${esc(x.요약)}</span>` : ''}<span class="tiny sub">${x.창작자 ? '설정 창작 ' + esc(x.창작자) : ''}${x.바로가기 ? `${x.창작자 ? ' · ' : ''}앱 연결: ${esc(loreScreenName(x.바로가기))}` : ''}</span></div><span class="sub" style="align-self:center">›</span></button>`).join('')}</div>`).join('') : '<div class="empty">아직 등록된 설정이 없습니다.</div>'}</div>`;
    $$('[data-c]', el).forEach((b) => (b.onclick = () => { cat = b.dataset.c; draw(); }));
    $$('[data-open]', el).forEach((b) => (b.onclick = () => { const x = list.find((y) => y.설정ID === b.dataset.open); if (x) loreDetail(x); }));
  };
  draw();
});

/* S93 설정 자료 관리 (운영진) */
screen('admin/lore', { title: '설정 자료 관리', admin: true }, async ({ el }) => {
  let list = (await loreList(true)).slice();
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
      <label class="fld">순서 (작은 수가 위 · 비워도 됩니다)<input class="inp" type="number" data-f="순서" value="${esc(x.순서 || '')}"></label></div>
      <div class="acts">${x.설정ID ? '<button class="btn ghost" data-del style="color:#A8322A">지우기</button>' : ''}<button class="btn ghost" data-x>취소</button><button class="btn" data-save style="flex:1">저장</button></div>`);
    m.dataset.locked = '1';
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
      try { const r = await AP('admin.lore.save', body); m.close(); toast('저장했습니다.'); put(r.설정); } catch (e) { sv.disabled = false; sv.textContent = '저장'; fail(e); }
    };
  };
  const draw = () => {
    el.innerHTML = `${header('설정 자료 관리', 'OPERATIONS / SETTINGS')}
      <div class="panel col" style="gap:8px"><button class="btn full" data-new>새 설정 등록</button>
        <span class="tiny sub" style="line-height:1.6">밴드에서 조율이 끝나 확정된 설정만 올립니다. 요원 화면 [설정 자료실]에 분류별로 보입니다.</span></div>
      <div style="padding:10px 16px 32px">${list.length ? `<div class="list">${list.map((x) => `<button class="li" data-edit="${esc(x.설정ID)}"><div class="grow col" style="gap:3px;min-width:0"><span class="tt">${esc(x.제목)}</span><span class="tiny sub">${esc(x.분류)}${x.창작자 ? ' · ' + esc(x.창작자) : ''}${x.바로가기 ? ' · 연결: ' + esc(loreScreenName(x.바로가기)) : ''}</span></div><span class="sub">›</span></button>`).join('')}</div>` : '<div class="empty">아직 등록된 설정이 없습니다.</div>'}</div>`;
    $('[data-new]', el).onclick = () => edit(null);
    $$('[data-edit]', el).forEach((b) => (b.onclick = () => edit(list.find((y) => y.설정ID === b.dataset.edit))));
  };
  draw();
});
