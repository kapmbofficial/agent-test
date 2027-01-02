/* 글 보상 · 귀물공작소 · 반려 신수 입양소 · 이매특별의뢰 · 멤버 간 양도 */
'use strict';
const parseMap = (s) => String(s || '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean).map((x) => x.split(':').map((y) => y.trim()));

/* S30 글 보상 */
const RW = { LG: '로그(글)', LD: '로그(그림)', BG: '보고서', GH: '시민 구호', JJ: '현장 잔재' };
screen('reward', { title: '업무 보고' }, async ({ el, params }) => {
  let code = RW[params[0]] ? params[0] : 'LG';
  const me = await refreshMe();
  const set = S.boot.설정;
  const tiersOf = (c) => parseMap(set[c === 'LG' ? '글보상_로그글기준' : '글보상_보고서기준']).map(([k, v]) => ({ min: +k, p: +v })).sort((a, b) => a.min - b.min);
  const teamBonus = (c) => { let t = 0; parseMap(set.글보상_팀보너스).forEach(([b, team, v]) => { if ((RW[c] === b || c === b) && team === me.요원.팀) t += +v; }); return t; };
  const evBonus = (c) => (me.이벤트 || []).filter((e) => e.보너스 && (!e.보너스대상.length || e.보너스대상.includes(c))).reduce((a, e) => a + e.보너스, 0);
  const wk = { BG: me.이번주.보고서, GH: me.이번주.구호, JJ: me.이번주.잔재 };
  let text = '';
  const count = (s) => [...s].length;
  const draw = () => {
    const limited = ['BG', 'GH', 'JJ'].includes(code);
    const locked = limited && me.하루1회제한 !== false && wk[code] >= me.이번주.한도;
    const tiers = tiersOf(code), tb = teamBonus(code), eb = evBonus(code);
    el.innerHTML = `${header('업무 보고', 'DUTY / REPORT')}
      <div class="chips" style="padding:0 16px">${Object.entries(RW).map(([k, n]) => `<button class="chip ${k === code ? 'on' : ''}" data-c="${k}">${n}${['BG', 'GH', 'JJ'].includes(k) ? ` ${wk[k]}/${me.이번주.한도}` : ''}</button>`).join('')}</div>
      <details class="panel"><summary class="small" style="cursor:pointer"><b>${RW[code]} 기준표</b></summary><div class="small" style="margin-top:8px;line-height:1.8">
        ${code === 'LD' ? parseMap(set.글보상_로그그림).map(([k, v]) => `${esc(k)} → ${fmt(v)}P`).join('<br>') : tiers.map((t) => `공백 포함 ${fmt(t.min)}자 이상 → ${fmt(t.p)}P`).join('<br>')}
        ${tb ? `<br>${esc(me.요원.팀)} 보너스 +${tb}P` : ''}${eb ? `<br>이벤트 보너스 +${eb}P` : ''}${limited ? `<br>주 ${me.이번주.한도}회 (게시판별)` : ''}</div></details>
      ${locked ? `<div class="status"><span class="lamp off"></span><span>${RW[code]}은(는) 이번 주 ${me.이번주.한도}회를 모두 제출했어요</span></div>` : ''}
      <div class="panel col">${code === 'LD' ? `<span class="small sub">그림 등급을 골라 주세요 (채색은 간단 채색 가능, 밑색 제외)</span><div class="chips">${parseMap(set.글보상_로그그림).map(([k, v]) => `<button class="chip" data-g="${esc(k)}">${esc(k)} · ${fmt(v)}P</button>`).join('')}</div>`
        : `${code === 'BG' ? '<span class="small" style="color:#8A5A10">작성 목록 문구를 옮긴 부분은 빼고 붙여 넣어 주세요. (앱은 붙여 넣은 그대로 셉니다)</span>' : ''}
          <textarea class="inp" data-text placeholder="밴드에 올린 글을 여기에 붙여 넣으세요. 글은 저장하지 않고 글자 수만 셉니다." ${locked ? 'disabled' : ''}>${esc(text)}</textarea>
          <div data-live class="small"></div><button class="btn full" data-submit ${locked ? 'disabled' : ''}>받기</button>`}</div>`;
    $$('[data-c]', el).forEach((b) => (b.onclick = () => { code = b.dataset.c; draw(); }));
    const ta = $('[data-text]', el);
    const live = () => {
      const n = count(ta.value); text = ta.value;
      const hit = tiers.filter((t) => n >= t.min).pop(); const next = tiers.find((t) => n < t.min);
      $('[data-live]', el).innerHTML = `<b class="mono">${fmt(n)}자</b> <span class="sub">(공백·줄바꿈 포함)</span> · ${hit ? `<b>${fmt(hit.p)}P 등급</b>` : '<span class="minus">기준 미달</span>'}${next ? ` <span class="sub">· ${fmt(next.min - n)}자 더 쓰면 ${fmt(next.p)}P</span>` : ''}${hit && tb ? ` · +${tb} ${esc(me.요원.팀)} 보너스` : ''}${hit && eb ? ` · +${eb} 이벤트` : ''}`;
      $('[data-submit]', el).disabled = locked || !hit;
    };
    if (ta) { ta.oninput = live; live(); }
    const submit = async (grade) => {
      const n = ta ? count(ta.value) : 0;
      const hit = tiers.filter((t) => n >= t.min).pop();
      const pts = code === 'LD' ? +(parseMap(set.글보상_로그그림).find(([k]) => k === grade) || [0, 0])[1] : hit.p;
      if (!(await confirmBox({ title: `${RW[code]} 보상을 받을까요?`, body: `${code === 'LD' ? esc(grade) : fmt(n) + '자'} → <b>${fmt(pts + tb + eb)}P</b> 바로 지급`, ok: '받기' }))) return;
      try {
        const r = await post('reward.submit', code === 'LD' ? { 요원번호: S.agent, 종류: code, 그림등급: grade } : { 요원번호: S.agent, 종류: code, 글자수: n });
        text = ''; await refreshMe(); Object.assign(wk, { BG: S.me.이번주.보고서, GH: S.me.이번주.구호, JJ: S.me.이번주.잔재 }); draw(); openDoc(r.doc);
      } catch (e) { fail(e); }
    };
    const sb = $('[data-submit]', el); if (sb) sb.onclick = () => submit();
    $$('[data-g]', el).forEach((b) => (b.onclick = () => submit(b.dataset.g)));
  };
  draw();
});

/* S40 귀물공작소 — 여러 개 담아 한 번에 구매 (쿠폰은 고른 물건 1개에만, 주문 1건에 1장) */
screen('gongjakso', { title: '귀물공작소', enter: '공작소 문을 여는 중…', color: '#3A2E22', fg: '#F1E6D2' }, async ({ el }) => {
  const cat = await get('catalog', { 상점: '공작소', 요원번호: S.agent });
  const cats = [...new Set(cat.품목.map((x) => x.분류))];
  let tab = cats[0]; const cart = {}; let cardOwner = null;
  const sumOf = (it) => it.요약 || (window.ITEM_SUMMARY || {})[it.이름] || ''; // 효과 요약 한 줄
  const itemOf = (id) => cat.품목.find((x) => x.품목ID === id);
  const keep = (fn) => { const y = window.scrollY; fn(); window.scrollTo(0, y); };
  const n = () => Object.values(cart).reduce((a, c) => a + c, 0);
  const total = () => Object.entries(cart).reduce((a, [id, q]) => a + itemOf(id).가격 * q, 0);
  const discountOf = (cp, id) => { const it = itemOf(id); if (!cp || !it) return 0; return cp.대상 === 'GM_ONE' ? it.가격 : Math.floor(it.가격 * 0.1 / 10) * 10; };
  const draw = () => {
    el.innerHTML = `${header('귀물공작소', 'SUPPLY / WORKSHOP')}
      <section class="dark" style="background:#3A2E22;color:#F1E6D2"><p class="lead">현장에서 쓸 귀물을 조달합니다.</p><span class="small" style="color:#D8C8A8">여러 개를 담아 한 번에 구매 · 구매 의뢰서와 함께 소지품에 들어갑니다. 효과는 밴드 RP에서.</span></section>
      <div class="panel"><div data-card></div></div>
      <div class="chips" style="padding:12px 16px 0">${cats.map((c) => `<button class="chip ${c === tab ? 'on' : ''}" data-t="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div style="padding:10px 16px 140px"><div class="list">${cat.품목.filter((x) => x.분류 === tab).map((it) => `<div class="li">${itemThumb(itemImg(it.품목ID), 48)}<div class="grow col" style="gap:2px"><span class="tt" data-desc="${esc(it.품목ID)}"style="cursor:pointer;text-decoration:underline dotted #9AA3AA;text-underline-offset:3px">${esc(it.이름)}</span>${sumOf(it) ? `<span class="ss" style="line-height:1.5">${esc(sumOf(it))}</span>` : it.설명 ? `<span class="ss" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(it.설명)}</span>` : ''}</div>
        <b class="mono" style="font-size:13px">${P(it.가격)}</b><div class="qty"><button data-dec="${esc(it.품목ID)}">−</button><span>${cart[it.품목ID] || 0}</span><button data-inc="${esc(it.품목ID)}">+</button></div></div>`).join('')}</div></div>
      ${n() ? `<div class="cartbar" style="background:#3A2E22"><span>${n()}개 · <span class="mono">${P(total())}</span></span><button class="btn light sm" data-buy>주문서</button></div>` : ''}`;
    const cp = cardPicker($('[data-card]', el), () => { cardOwner = cp.owner(); }, 'GM', cardOwner);
    loreAttach(el, 'gongjakso');
    $$('[data-t]', el).forEach((b) => (b.onclick = () => { tab = b.dataset.t; draw(); }));
    $$('[data-inc]', el).forEach((b) => (b.onclick = () => keep(() => { cart[b.dataset.inc] = (cart[b.dataset.inc] || 0) + 1; draw(); })));
    $$('[data-dec]', el).forEach((b) => (b.onclick = () => keep(() => { if (cart[b.dataset.dec]) cart[b.dataset.dec]--; if (!cart[b.dataset.dec]) delete cart[b.dataset.dec]; draw(); })));
    $$('[data-desc]', el).forEach((t) => (t.onclick = () => { const it = itemOf(t.dataset.desc);
      modal(`<h3>${esc(it.이름)}</h3>${itemImg(it.품목ID) ? `<div style="text-align:center;margin:0 0 10px"><img src="${itemImg(it.품목ID)}" alt="" style="width:min(220px,70%);border-radius:12px;background:#fff"></div>` : ''}${sumOf(it) ? `<p class="small" style="margin:0 0 10px;font-weight:500;line-height:1.6">${esc(sumOf(it))}</p>` : ''}${it.설명 ? `<p class="small" style="white-space:pre-line;line-height:1.7;margin:0 0 12px;max-height:45vh;overflow:auto;color:#3F4448">${esc(it.설명)}</p>` : ''}<div class="between" style="margin-bottom:10px"><span class="sub">가격</span><b class="mono">${P(it.가격)}</b></div><div class="acts"><button class="btn" onclick="this.closest('.modal').close()">닫기</button></div>`); }));
    const bb = $('[data-buy]', el); if (bb) bb.onclick = () => {
      const ids = Object.keys(cart);
      const m = modal(`<h3>구매 주문서</h3><div class="col" style="gap:4px;margin-bottom:10px">${ids.map((id) => `<div class="between small"><span>${esc(itemOf(id).이름)} × ${cart[id]}</span><span class="mono">${P(itemOf(id).가격 * cart[id])}</span></div>`).join('')}</div>
        ${couponSelect(cat.쿠폰)}<label class="fld" data-cpwrap style="display:none">쿠폰을 쓸 물건 (1개에만 적용)<select class="inp" data-cpitem>${ids.slice().sort((a, c) => itemOf(c).가격 - itemOf(a).가격).map((id) => `<option value="${esc(id)}">${esc(itemOf(id).이름)} (${P(itemOf(id).가격)})</option>`).join('')}</select></label>
        <div class="between" style="margin:10px 0"><span class="sub">결제 카드</span><span class="small">${esc(cp.label())}</span></div>
        <div class="between" style="margin-bottom:10px"><span class="sub">합계</span><b class="mono" data-sum></b></div>
        <div class="acts"><button class="btn ghost" data-x>취소</button><button class="btn" data-ok>구매</button></div>`);
      const cpSel = $('[data-coupon]', m), cpItem = $('[data-cpitem]', m);
      const cur = () => (cpSel && cpSel.value ? (cat.쿠폰 || []).find((c) => c.소지품ID === cpSel.value) : null);
      const upd = () => { const c = cur(); $('[data-cpwrap]', m).style.display = c ? '' : 'none'; const d = c ? discountOf(c, cpItem.value) : 0; $('[data-sum]', m).innerHTML = d ? `<span class="tiny sub" style="text-decoration:line-through;margin-right:6px">${P(total())}</span>${P(total() - d)}` : P(total()); };
      if (cpSel) cpSel.onchange = upd; cpItem.onchange = upd; upd();
      $('[data-x]', m).onclick = () => m.close();
      $('[data-ok]', m).onclick = async () => {
        const c = cur();
        try {
          const r = await post('shop.buy', { 요원번호: S.agent, 상점: '공작소', 품목: ids.map((id) => ({ 품목ID: id, 수량: cart[id] })), 쿠폰ID: c ? c.소지품ID : undefined, 쿠폰품목: c ? cpItem.value : undefined, 카드주인: cp.get() });
          m.close(); ids.forEach((k) => delete cart[k]); refreshMe(); if (c) cat.쿠폰 = cat.쿠폰.filter((x) => x.소지품ID !== c.소지품ID); draw(); openDoc(r.doc);
        } catch (e) { fail(e); }
      };
    };
  };
  draw();
});

/* S41 반려 신수 입양소 */
screen('adopt', { title: '반려 신수 입양소', enter: '입양소 문을 여는 중…', color: '#3E3550', fg: '#EFE8F6' }, async ({ el }) => {
  const cat = await get('catalog', { 상점: '입양소', 요원번호: S.agent });
  const tabs = ['입양', '용품', '음식', '장난감'];
  let tab = '입양'; const cart = {}; let cardOwner = null;
  const eggId = (cat.품목.find((x) => x.분류 === '입양') || {}).품목ID;
  const priceOf = (it, nth) => (it.분류 === '입양' ? (cat.입양횟수 + nth <= 0 ? it.가격 : it.두번째가격 || it.가격) : it.가격);
  const total = () => { let eggs = 0; return Object.entries(cart).reduce((a, [id, q]) => { const it = cat.품목.find((x) => x.품목ID === id); let s = 0; for (let i = 0; i < q; i++) { s += priceOf(it, it.분류 === '입양' ? eggs++ : 0); } return a + s; }, 0); };
  const n = () => Object.values(cart).reduce((a, b) => a + b, 0);
  const tagPrice = () => (cat.품목.find((x) => x.이름 === '인식표') || {}).가격 || 0;
  const minPrice = (g) => { const ps = cat.품목.filter((x) => x.분류 === g).map((x) => x.가격); return ps.length ? Math.min(...ps) : 0; };
  const setPrice = () => cat.다음알가격 + tagPrice() + minPrice('장난감') + minPrice('음식');
  const draw = () => {
    el.innerHTML = `${header('반려 신수 입양소', 'SUPPLY / ADOPTION')}
      <section class="dark" style="background:#3E3550;color:#EFE8F6"><p class="lead">알 수 없는 알에서 무엇이 태어날지는 아무도 모릅니다.</p>
        <div class="small" style="color:#D3C8E4;line-height:1.8">· 입양: 알 + 인식표 + 장난감(처음 한 번)<br>· 성장 로그 4회 → 부화<br>· 교감 로그 6회 + 성장석 → 2차 성장<br>· 최대 2마리 (첫째 2차 성장 후 둘째)</div>
        <span class="small" style="color:#EFE8F6">지금까지 입양 ${cat.입양횟수}회 · 다음 알 <b class="mono">${P(cat.다음알가격)}</b></span></section>
      <div class="panel col"><div class="between"><b>입양 기본 세트</b><b class="mono">${P(setPrice())}</b></div>
        <div class="small" style="line-height:1.8">· 알 수 없는 알 <span class="mono sub">${P(cat.다음알가격)}</span><br>· 인식표 <span class="mono sub">${P(tagPrice())}</span><br>· 장난감 1개 <span class="mono sub">${P(minPrice('장난감'))}</span> <span class="tiny sub">(골라 담기)</span><br>· 음식 1개 <span class="mono sub">${P(minPrice('음식'))}</span> <span class="tiny sub">(골라 담기)</span></div>
        <button class="btn full" data-set style="background:#3E3550">입양 기본 세트 담기</button></div>
      <div class="panel"><div data-card></div></div>
      <div class="chips" style="padding:12px 16px 0">${tabs.map((t) => `<button class="chip ${t === tab ? 'on' : ''}" data-t="${t}">${t}</button>`).join('')}</div>
      <div style="padding:10px 16px 140px"><div class="list">${cat.품목.filter((x) => x.분류 === tab).map((it) => `<div class="li"><div class="grow col" style="gap:2px"><span class="tt">${esc(it.이름)}</span>${it.설명 ? `<span class="ss" style="white-space:pre-line;line-height:1.6">${esc(it.설명)}</span>` : ''}</div>
        <b class="mono" style="font-size:13px">${P(it.분류 === '입양' ? cat.다음알가격 : it.가격)}</b><div class="qty"><button data-dec="${esc(it.품목ID)}">−</button><span>${cart[it.품목ID] || 0}</span><button data-inc="${esc(it.품목ID)}">+</button></div></div>`).join('')}</div></div>
      ${n() ? `<div class="cartbar" style="background:#3E3550"><span>${n()}개 · <span class="mono">${P(total())}</span></span><button class="btn light sm" data-buy>구매</button></div>` : ''}`;
    const cp = cardPicker($('[data-card]', el), () => { cardOwner = cp.owner(); }, 'GM', cardOwner);
    $$('[data-t]', el).forEach((b) => (b.onclick = () => { tab = b.dataset.t; draw(); }));
    $$('[data-inc]', el).forEach((b) => (b.onclick = () => { cart[b.dataset.inc] = (cart[b.dataset.inc] || 0) + 1; draw(); }));
    $$('[data-dec]', el).forEach((b) => (b.onclick = () => { if (cart[b.dataset.dec]) cart[b.dataset.dec]--; if (!cart[b.dataset.dec]) delete cart[b.dataset.dec]; draw(); }));
    const st = $('[data-set]', el); if (st) st.onclick = () => { cart[eggId] = 1; const tag = cat.품목.find((x) => x.이름 === '인식표'); if (tag) cart[tag.품목ID] = 1; tab = '장난감'; toast('알 + 인식표를 담았어요. 장난감과 음식을 하나씩 골라 담아 주세요.', 3200); draw(); };
    const bb = $('[data-buy]', el); if (bb) bb.onclick = async () => {
      const lines = Object.entries(cart).map(([id, q]) => `${esc(cat.품목.find((x) => x.품목ID === id).이름)} × ${q}`).join('<br>');
      if (!(await confirmBox({ title: `${P(total())}를 사용합니다`, body: `${lines}<br><span class="small sub">결제 카드: ${esc(cp.label())}</span>`, ok: '구매' }))) return;
      try { const r = await post('shop.buy', { 요원번호: S.agent, 상점: '입양소', 품목: Object.entries(cart).map(([id, q]) => ({ 품목ID: id, 수량: q })), 카드주인: cp.get() }); Object.keys(cart).forEach((k) => delete cart[k]); refreshMe(); const c2 = await get('catalog', { 상점: '입양소', 요원번호: S.agent }); Object.assign(cat, c2); draw(); openDoc(r.doc); } catch (e) { fail(e); }
    };
  };
  draw();
});

/* S42 이매특별의뢰 — 앱에는 이름만, 자세한 내용은 밴드 댓글로 */
screen('imae', { title: '이매특별의뢰', enter: '이매의 공방을 여는 중…', color: '#2B2A3A', fg: '#ECE8F4' }, async ({ el }) => {
  const info = await get('shop.info', { 요원번호: S.agent });
  const step = (n, t, d) => `<div class="row" style="gap:12px;align-items:flex-start"><span style="flex:none;width:28px;height:28px;border-radius:50%;background:#2B2A3A;color:#ECE8F4;display:flex;align-items:center;justify-content:center;font-weight:700">${n}</span><div class="col" style="gap:3px"><b>${t}</b><span class="small sub" style="line-height:1.65">${d}</span></div></div>`;
  el.innerHTML = `${header('이매특별의뢰', 'SUPPLY / SPECIAL ORDER')}
    <section class="dark" style="background:#2B2A3A;color:#ECE8F4"><p class="lead">캐릭터 전용 무기·영구 아이템을 주문 제작합니다.</p>
      <span class="small" style="color:#C9C4DA;line-height:1.6">제작 최대 2주 · 지금까지 ${info.이매횟수}회 의뢰</span></section>
    <div class="panel col" style="gap:14px"><h2 style="margin:0">의뢰는 두 단계예요</h2>
      ${step(1, '앱: 물건 이름만 적고 결제', '여기서는 <b>이름만</b> 적습니다. 효과·외형은 적지 않아요.<br>결제하면 <b>구매 의뢰서</b>가 나오고, 소지품에 "제작 중"으로 들어갑니다.')}
      ${step(2, '밴드: 귀물공작소 [이매 특별의뢰] 댓글', '구매 의뢰서 이미지 + 아래 신청서 + 이매에게 제작을 맡기는 짧은 로그를 댓글로 남겨 주세요.')}
      <div class="mono small" style="background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:10px 12px;line-height:1.8;white-space:pre-line">신청자 :
소속 :
용도 :
효과 :
외형 :</div>
      <div class="row" style="gap:8px"><button class="btn ghost sm" data-copy>신청서 양식 복사</button><span class="tiny sub" style="align-self:center">효과는 비워도 됩니다 (이매가 어울리게 정해 줌)</span></div>
      <a class="btn ghost full" href="${BAND_LINK.복지포인트앨범}" target="_blank" rel="noopener">이매에게 가기 (밴드 [복지 포인트] › 귀물공작소)</a></div>
    ${info.이매막힘 ? '<div class="panel"><b>세 번째 의뢰부터는 운영진에게 문의해 주세요.</b><p class="small sub" style="margin:6px 0 0">문의: 황혼 임운택 선임</p></div>' : `
    <div class="panel col"><b>1단계 · 의뢰하기</b>
      <label class="fld">물건 이름만<input class="inp" data-name maxlength="40" placeholder="예: 매화 각인 장검"></label>
      <label class="row small" style="gap:8px"><input type="checkbox" data-rush style="width:20px;height:20px"> 빠른 완성 추가금 (+${P(info.급행가격)})</label>
      <div data-card></div>
      <div class="between"><span class="sub small">${info.이매횟수 + 1}회차 가격</span><b class="mono" data-price>${P(info.이매가격)}</b></div>
      <button class="btn full" data-go style="background:#2B2A3A">의뢰하고 의뢰서 받기</button></div>`}`;
  const FORM = '신청자 :\n소속 :\n용도 :\n효과 :\n외형 :';
  $('[data-copy]', el).onclick = async () => { try { await navigator.clipboard.writeText(FORM); toast('신청서 양식을 복사했어요. 밴드 댓글에 붙여 넣으세요.'); } catch (e) { toast('복사가 막혀 있어요. 양식을 길게 눌러 복사해 주세요.'); } };
  if (info.이매막힘) return;
  const cp = cardPicker($('[data-card]', el), null, 'GM');
  const pr = () => info.이매가격 + ($('[data-rush]', el).checked ? info.급행가격 : 0);
  $('[data-rush]', el).onchange = () => { $('[data-price]', el).textContent = P(pr()); };
  $('[data-go]', el).onclick = async () => {
    const name = $('[data-name]', el).value.trim(); if (!name) return toast('의뢰할 물건 이름을 적어 주세요.');
    if (!(await confirmBox({ title: `${P(pr())}를 사용합니다`, body: `${esc(name)} 제작 의뢰${$('[data-rush]', el).checked ? ' · 빠른 완성' : ''}<br>결제 카드: <b>${esc(cp.label())}</b>`, ok: '의뢰' }))) return;
    try {
      const r = await post('imae.request', { 요원번호: S.agent, 물건이름: name, 급행: $('[data-rush]', el).checked, 카드주인: cp.get() });
      refreshMe();
      openDoc(r.doc, { note: '다음 단계: 이 의뢰서를 저장해서 밴드 귀물공작소 [이매 특별의뢰]에 신청서·짧은 로그와 함께 댓글로 남겨 주세요.', onClose: () => route() });
    } catch (e) { fail(e); }
  };
});

/* S50 멤버 간 양도 — 포인트 / 물건 (물건은 귀물·반려 용품만, 12/29) */
const GIVE_KINDS = ['귀물', '반려 용품'];
screen('transfer', { title: '양도' }, async ({ el, params }) => {
  const me = await refreshMe();
  let mode = params[0] === 'items' ? '물건' : '포인트';
  let to = null, msg = '';
  const picked = new Set(); let items = null, info = {};
  const loadItems = async () => { const r = await get('items', { 요원번호: S.agent }); info = await itemInfo(); items = r.소지품.filter((x) => x.상태 === '보유' && GIVE_KINDS.includes(x.종류)); [...picked].forEach((id) => { if (!items.some((x) => x.소지품ID === id)) picked.delete(id); }); };
  const toBox = () => `<span class="small sub">받는 요원</span>${to ? `<div class="row">${photo(to, 'sm')}<b class="grow">${esc(label(to))}</b><button class="btn ghost sm" data-pick>바꾸기</button></div>` : '<button class="btn ghost full" data-pick>요원 고르기</button>'}`;
  const seg = () => `<div class="seg" style="margin:0 16px 10px;display:flex"><button class="${mode === '포인트' ? 'on' : ''}" data-mode="포인트" style="flex:1">포인트</button><button class="${mode === '물건' ? 'on' : ''}" data-mode="물건" style="flex:1">물건</button></div>`;
  const draw = async () => {
    if (mode === '물건' && !items) await loadItems();
    if (mode === '포인트') {
      el.innerHTML = `${header('멤버 간 양도', 'ADMIN / TRANSFER')}${seg()}
      <div class="panel between"><span class="small sub">내 잔액</span><b class="mono">${P(me.잔액)}</b></div>
      <div class="panel col">${toBox()}
        <label class="fld">금액<input class="inp mono" data-amt type="number" inputmode="numeric" min="1" step="1" placeholder="0" style="font-size:22px;text-align:right"></label>
        <label class="fld">한마디 (선택, 20자)<input class="inp" data-msg maxlength="20" value="${esc(msg)}"></label>
        <button class="btn full" data-send>보내기</button><span class="tiny sub">보낸 뒤 10분 안에는 서류에서 취소할 수 있어요(받은 요원 잔액이 남아 있을 때만).</span></div>`;
    } else {
      const groups = GIVE_KINDS.map((k) => ({ k, rows: items.filter((x) => x.종류 === k) })).filter((g) => g.rows.length);
      el.innerHTML = `${header('멤버 간 양도', 'ADMIN / TRANSFER')}${seg()}
      <div class="panel col">${toBox()}
        <label class="fld">한마디 (선택, 20자)<input class="inp" data-msg maxlength="20" value="${esc(msg)}"></label>
        <span class="tiny sub" style="line-height:1.6">귀물과 반려 용품만 보낼 수 있어요. 포인트는 변하지 않습니다. 보낸 뒤 10분 안에는 서류에서 취소할 수 있어요(받은 요원이 그 물건을 그대로 갖고 있을 때만).</span></div>
      <div style="padding:4px 16px 140px">${groups.length ? groups.map((g) => `<h2 class="date-h">${esc(KIND_LABEL[g.k] || g.k)}</h2><div class="list">${g.rows.map((x) => `
        <label class="li" style="cursor:pointer">${itemThumb((info[x.이름] || {}).그림)}<div class="grow col" style="gap:2px"><span class="tt">${esc(x.이름)}</span><span class="ss">${esc(x.출처 || '')} · ${esc(x.받은일시 || '날짜 미상')}</span>${x.메모 ? `<span class="tiny mute">${esc(x.메모)}</span>` : ''}</div>
          <input type="checkbox" class="usechk" data-give="${esc(x.소지품ID)}" ${picked.has(x.소지품ID) ? 'checked' : ''}></label>`).join('')}</div>`).join('') : '<div class="empty">보낼 수 있는 물건이 없습니다.<br><span class="small sub">귀물과 반려 용품만 양도할 수 있어요.</span></div>'}</div>
      <div class="cartbar"><span><b data-n>${picked.size}</b>개 선택</span><button class="btn light sm" data-sendit ${picked.size ? '' : 'disabled'}>보내기</button></div>`;
    }
    const mi = $('[data-msg]', el); if (mi) mi.oninput = () => { msg = mi.value; };
    $$('[data-mode]', el).forEach((b) => (b.onclick = () => { if (mode !== b.dataset.mode) { mode = b.dataset.mode; draw(); } }));
    $('[data-pick]', el).onclick = async () => { const a = await pickAgent({ title: '누구에게 보낼까요?', exclude: [S.agent] }); if (a) { to = a; draw(); } };
    const sp = $('[data-send]', el); if (sp) sp.onclick = async () => {
      const amt = parseInt($('[data-amt]', el).value, 10);
      if (!to) return toast('받는 요원을 골라 주세요.');
      if (!(amt >= 1)) return toast('금액을 적어 주세요.');
      if (!(await confirmBox({ title: `${to.이름} 요원에게 ${P(amt)}를 보냅니다`, body: msg ? `“${esc(msg)}”` : '', ok: '보내기' }))) return;
      try { const r = await post('transfer.send', { 보내는요원: S.agent, 받는요원: to.번호, 금액: amt, 한마디: msg }); await refreshMe(); openDoc(r.doc, { onClose: () => route() }); } catch (e) { fail(e); }
    };
    $$('[data-give]', el).forEach((c) => (c.onchange = () => { c.checked ? picked.add(c.dataset.give) : picked.delete(c.dataset.give); $('[data-n]', el).textContent = picked.size; $('[data-sendit]', el).disabled = !picked.size; }));
    const si = $('[data-sendit]', el); if (si) si.onclick = async () => {
      if (!to) return toast('받는 요원을 골라 주세요.');
      if (!picked.size) return toast('보낼 물건을 골라 주세요.');
      const cnt = {}; items.filter((x) => picked.has(x.소지품ID)).forEach((x) => { cnt[x.이름] = (cnt[x.이름] || 0) + 1; });
      const names = Object.keys(cnt).map((n) => (cnt[n] > 1 ? `${n} ×${cnt[n]}` : n));
      if (!(await confirmBox({ title: `${to.이름} 요원에게 물건 ${picked.size}개를 보냅니다`, body: `${names.map(esc).join(', ')}${msg ? `<br>“${esc(msg)}”` : ''}<br><span class="small sub">내 소지품에서 빠지고 받는 요원 소지품으로 들어갑니다.</span>`, ok: '보내기' }))) return;
      try { const r = await post('transfer.item', { 보내는요원: S.agent, 받는요원: to.번호, 소지품IDs: [...picked], 한마디: msg }); picked.clear(); items = null; refreshMe(); openDoc(r.doc, { onClose: () => route() }); } catch (e) { fail(e); items = null; draw(); }
    };
  };
  await draw();
});
