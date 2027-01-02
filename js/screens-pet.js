/* 반려 신수 성장 기록 (12/29) — 소지품의 반려 신수 줄 · 자세히 창 · 운영진 관리 화면
   단계: 알 → 부화 → 성장 완료. 그림은 단계마다 한 장(알 단계는 반려 신수의 방 그림). */
const PET_STAGES = ['알', '부화', '성장 완료'];
const PET_KEY = { 알: '알', 부화: '부화', '성장 완료': '성장' };
const PET_DAY = { 알: '입양일', 부화: '부화일', '성장 완료': '성장일' };
let PET_CACHE = null, PET_AT = 0;
/** { 소지품ID: 기록 } — 5분 동안 받아 둔 것을 씀. 서버가 아직 모르는 요청이면 빈 값 */
async function petMap(fresh) {
  if (!PET_CACHE || fresh || Date.now() - PET_AT > 300000) {
    try { const r = await call('pets', {}, false); PET_CACHE = {}; (r.반려 || []).forEach((x) => { PET_CACHE[x.소지품ID] = x; }); PET_AT = Date.now(); } catch (e) { return PET_CACHE || {}; }
  }
  return PET_CACHE;
}
const petStage = (p) => (p && PET_STAGES.includes(p.단계) ? p.단계 : '알');
const petImg = (p, st) => (p && p.그림 && p.그림[PET_KEY[st]]) || '';
/** 지금 단계 그림 (없으면 그 앞 단계 그림) */
const petNow = (p) => { for (let n = PET_STAGES.indexOf(petStage(p)); n >= 0; n--) { const u = petImg(p, PET_STAGES[n]); if (u) return u; } return ''; };
const petOrder = (x) => ((String(x.이름 || '').match(/첫째|둘째|셋째/) || [''])[0]);
const petName = (x, p) => (p && p.이름) || (petStage(p) === '알' ? '알 수 없는 알' : '이름 미정');
const petBadge = (st) => `<span class="pet-b ${st === '성장 완료' ? 'done' : st === '부화' ? 'hatch' : ''}">${st}</span>`;
const petThumb = (p, size = 52) => { const u = petNow(p); return u ? `<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" style="width:${size}px;height:${size}px;object-fit:cover;border-radius:8px;flex:none;background:var(--navy)">` : `<span class="pet-egg" style="width:${size}px;height:${size}px"></span>`; };
/** 소지품 줄 안쪽 (이름 · 단계 딱지 · 종) */
function petLine(x, p) {
  const sub = [p && p.종, petOrder(x)].filter(Boolean).join(' · ');
  return `<span class="tt" data-pet="${esc(x.소지품ID)}" style="cursor:pointer">${esc(petName(x, p))} ${petBadge(petStage(p))}</span>${sub ? `<span class="tiny" style="color:#3F4A54">${esc(sub)}</span>` : ''}`;
}
/** 자세히 창: 큰 그림 · 단계 딱지(누르면 그 단계 그림과 날짜) · 방 링크 */
function petDetail(x, p, owner) {
  const cur = petStage(p), ci = PET_STAGES.indexOf(cur);
  const day = (st) => (p && p[PET_DAY[st]]) || (st === '알' ? String(x.받은일시 || '').slice(0, 10) : '');
  let view = PET_STAGES.slice(0, ci + 1).reverse().find((st) => petImg(p, st)) || cur;
  const m = modal(`<div data-pv></div>
    <h3 class="serif" style="margin:12px 0 2px;font-size:20px">${esc(petName(x, p))}</h3>
    <span class="small sub">${esc([p && p.종, owner ? owner + '의 ' + (petOrder(x) || '반려 신수') : petOrder(x)].filter(Boolean).join(' · '))}</span>
    <div class="pet-steps" data-ps></div>
    <div class="col" style="gap:8px;margin-top:12px">${p && p.방 ? `<a class="btn full" href="${esc(p.방)}" target="_blank" rel="noopener">반려 신수의 방 보기 (밴드)</a>` : ''}<button class="btn ghost full" data-x>닫기</button></div>`);
  const paint = () => {
    const u = petImg(p, view);
    $('[data-pv]', m).innerHTML = u ? `<button type="button" class="pet-big" data-zoom="0"><img src="${esc(u)}" alt="" referrerpolicy="no-referrer"></button>` : `<div class="pet-big none"><span class="tiny">${view === cur && !p ? '아직 기록이 없습니다' : '이 단계 그림이 없습니다'}</span></div>`;
    $('[data-ps]', m).innerHTML = PET_STAGES.map((st, i) => `<button type="button" class="pet-step ${st === view ? 'on' : ''}" data-st="${st}" ${i > ci ? 'disabled' : ''}><b>${st}</b><span>${i > ci ? '아직' : esc(dateDot(day(st)).slice(5) || '날짜 미상')}</span></button>`).join('<i></i>');
    $$('[data-st]', m).forEach((b) => (b.onclick = () => { view = b.dataset.st; paint(); }));
    const z = $('[data-zoom]', m); if (z && typeof imageViewer === 'function') z.onclick = () => imageViewer([u.replace(/sz=w\d+/, 'sz=w2000')], 0);
  };
  paint();
  $('[data-x]', m).onclick = () => m.close();
}

/* 운영: 반려 신수 관리 — 단계·이름·종·날짜·단계별 그림 */
screen('admin/pets', { title: '반려 신수 관리', admin: true }, async ({ el }) => {
  let list = (await call('admin.pet.list', adminParams(), false)).반려 || [];
  const who = (x) => { const b = member(x.요원번호); return b ? label(b) : x.요원번호 + '번'; };
  const edit = (x) => {
    const p = Object.assign({ 이름: '', 종: '', 단계: '알', 입양일: String(x.받은일시 || '').slice(0, 10), 부화일: '', 성장일: '', 방: '', 그림: {} }, x.기록 || {});
    const add = {}, wipe = {};
    const m = modal(`<h3>${esc(who(x))} · ${esc(petOrder(x) || '반려 신수')}</h3><div class="col" style="gap:12px">
      <label class="fld">단계<select class="inp" data-f="단계">${PET_STAGES.map((s) => `<option ${s === petStage(p) ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <label class="fld">이름<input class="inp" data-f="이름" maxlength="30" value="${esc(p.이름)}" placeholder="아직 없으면 비워 둡니다"></label>
      <label class="fld">종 (부화하면 알려 주는 이름)<input class="inp" data-f="종" maxlength="30" value="${esc(p.종)}" placeholder="예: 등불 주작"></label>
      ${PET_STAGES.map((st) => `<div class="col" style="gap:6px"><span class="small sub">${st}${st === '알' ? ' (방이 열린 날 · 방 그림)' : st === '부화' ? ' (부화한 날 · 부화 그림)' : ' (성장이 끝난 날 · 다 자란 그림)'}</span>
        <div class="row" style="gap:8px;align-items:center"><input class="inp" type="date" data-f="${PET_DAY[st]}" value="${esc(p[PET_DAY[st]] || '')}" style="flex:1;min-width:0">
        <span class="ie-th" data-th="${st}">${petImg(p, st) ? `<img src="${esc(petImg(p, st))}" referrerpolicy="no-referrer">` : ''}</span>
        <label class="btn ghost sm" style="flex:none">그림<input type="file" accept="image/*" data-up="${st}" style="display:none"></label>
        <button type="button" class="btn ghost sm" data-rm="${st}" style="flex:none">빼기</button></div></div>`).join('')}
      <label class="fld">반려 신수의 방 링크 (밴드 사진 주소)<input class="inp" data-f="방" value="${esc(p.방)}" placeholder="https://band.us/band/…/media/…"></label>
      <div class="row" style="gap:8px"><button class="btn ghost grow" data-x>취소</button><button class="btn grow" data-sv>저장</button></div></div>`);
    $$('[data-up]', m).forEach((inp) => (inp.onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { const d = await shrinkImage(f, 1000); add[inp.dataset.up] = d; delete wipe[inp.dataset.up]; $(`[data-th="${inp.dataset.up}"]`, m).innerHTML = `<img src="${d}">`; } catch (err) { toast('그림을 읽지 못했습니다.'); } }));
    $$('[data-rm]', m).forEach((b) => (b.onclick = () => { delete add[b.dataset.rm]; wipe[b.dataset.rm] = true; $(`[data-th="${b.dataset.rm}"]`, m).innerHTML = ''; }));
    $('[data-x]', m).onclick = () => m.close();
    const sv = $('[data-sv]', m);
    sv.onclick = async () => {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      const body = { 소지품ID: x.소지품ID }; $$('[data-f]', m).forEach((i) => { body[i.dataset.f] = i.value.trim(); });
      body.그림지움 = Object.keys(wipe).map((st) => PET_KEY[st]);
      const ups = Object.keys(add); sv.disabled = true;
      try {
        let r = null;
        if (!ups.length) { sv.textContent = '저장 중…'; r = await AP('admin.pet.save', body); }
        for (let i = 0; i < ups.length; i++) { sv.textContent = `그림 ${i + 1}/${ups.length} 올리는 중…`; r = await AP('admin.pet.save', Object.assign({}, body, { 그림지움: i ? [] : body.그림지움, 그림단계: PET_KEY[ups[i]], 이미지: add[ups[i]] })); }
        x.기록 = r.반려; PET_CACHE = null; m.close(); toast('저장했습니다.'); draw();
      } catch (e) { sv.disabled = false; sv.textContent = '저장'; fail(e); }
    };
  };
  const draw = () => {
    const cnt = (st) => list.filter((x) => petStage(x.기록) === st).length;
    el.innerHTML = `${header('반려 신수 관리', 'ADMIN / PETS')}
      <div class="col" style="padding:0 16px 16px;gap:10px">
        <span class="small sub" style="line-height:1.6">부화하거나 성장이 끝나면 여기서 단계와 날짜, 그 단계 그림을 넣어 주세요. 요원의 소지품에 바로 보입니다. 전체 ${list.length}마리 · 알 ${cnt('알')} · 부화 ${cnt('부화')} · 성장 완료 ${cnt('성장 완료')}</span>
        <div class="panel" style="padding:0"><div class="list">${list.length ? list.map((x, i) => `<button class="li" data-e="${i}">${petThumb(x.기록, 44)}<div class="grow col" style="gap:2px;min-width:0"><span class="tt">${esc(petName(x, x.기록))} ${petBadge(petStage(x.기록))}</span><span class="ss">${esc([who(x), petOrder(x), x.기록 && x.기록.종].filter(Boolean).join(' · '))}</span></div></button>`).join('') : '<div class="empty">입양된 반려 신수가 없습니다.</div>'}</div></div></div>`;
    $$('[data-e]', el).forEach((b) => (b.onclick = () => edit(list[Number(b.dataset.e)])));
  };
  draw();
});
