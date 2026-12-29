/* 시설: 카페 [일상] · 모던 BAR 백일몽 · 구내식당 · 도원경 ("카드 들고 가" 가능) */
'use strict';

function couponSelect(coupons, label = '쓸 수 있는 쿠폰') {
  if (!coupons || !coupons.length) return '';
  return `<label class="fld">${esc(label)} ${coupons.length}장<select class="inp" data-coupon><option value="">쓰지 않음</option>${coupons.map((c) => `<option value="${esc(c.소지품ID)}">${esc(c.이름)}${c.유효종료 ? ` (${esc(c.유효종료.slice(5, 16))}까지)` : ''}</option>`).join('')}</select></label>`;
}

/* S20 카페 [일상] */
function qtyCtl(key, n, dark) {
  return `<div class="qty2">${n ? `<button class="q-minus" data-dec="${esc(key)}" aria-label="빼기">−</button><span class="mono">${n}</span>` : ''}<button class="q-plus ${dark ? 'dk' : ''}" data-inc="${esc(key)}" aria-label="더하기">+</button></div>`;
}
screen('cafe', { title: '카페 [일상]', enter: '카페 [일상] 문을 여는 중…', color: '#22382C', fg: '#EEE8D8' }, async ({ el }) => {
  const cat = await get('catalog', { 상점: '카페', 요원번호: S.agent });
  const tabs = ['커피', '차·스무디', '디저트', '메뉴 외', 'VIP'];
  let tab = '커피';
  let vipAll = false;
  const cart = []; // {key, 품목ID, 이름, 맛, 수량, 가격, 메뉴외}
  const flav = {}; // 품목ID → 고른 맛
  const c = clock();
  const total = () => cart.reduce((a, x) => a + x.가격 * x.수량, 0);
  const count = () => cart.reduce((a, x) => a + x.수량, 0);
  const keyOf = (id, f) => id + '|' + (f || '');
  const qtyOf = (k) => (cart.find((x) => x.key === k) || {}).수량 || 0;
  const inc = (k) => {
    const f = cart.find((x) => x.key === k);
    if (f) { f.수량++; return; }
    const [id, fl] = k.split('|'); const it = cat.품목.find((x) => x.품목ID === id);
    if (it) cart.push({ key: k, 품목ID: id, 이름: it.이름, 맛: fl || '', 수량: 1, 가격: it.가격 });
  };
  const dec = (k) => { const i = cart.findIndex((x) => x.key === k); if (i < 0) return; cart[i].수량--; if (cart[i].수량 <= 0) cart.splice(i, 1); };
  const vipInfo = () => {
    const cats = ['커피', '차·스무디', '디저트'];
    const rows = cats.map((g) => {
      const its = cat.품목.filter((x) => x.분류 === g);
      const n = its.reduce((a, x) => a + (vipAll && g === '디저트' && x.맛.length ? x.맛.length : 1), 0);
      const sum = its.reduce((a, x) => a + x.가격 * (vipAll && g === '디저트' && x.맛.length ? x.맛.length : 1), 0);
      return { g, n, sum };
    });
    const key = vipAll ? '50' : '33';
    return { rows, key, n: rows.reduce((a, x) => a + x.n, 0), price: cat.VIP[key], gross: rows.reduce((a, x) => a + x.sum, 0) };
  };
  const draw = () => {
    const items = cat.품목.filter((x) => x.분류 === tab);
    const priceSet = [...new Set(items.map((x) => x.가격))];
    let body;
    if (tab === 'VIP') {
      const v = vipInfo();
      body = `<div class="vipcard"><span class="vipbadge">VIP</span><h2 class="serif" style="margin:0;font-size:21px;line-height:1.45">"사장님, 여기서부터 저기까지!"</h2>
        <span class="small" style="color:#CFDACF;line-height:1.6">메뉴판에 있는 모든 메뉴를 한 번씩, 한꺼번에 주문합니다.</span>
        <div class="col" style="gap:6px;font-size:13px;border-top:1px solid #3C5446;padding-top:10px">${v.rows.map((r) => `<span class="between"><span>${esc(r.g)}</span><span class="mono">${r.n}종 · ${P(r.sum)}</span></span>`).join('')}</div>
        <button class="viptoggle ${vipAll ? 'on' : ''}" data-vipall><span class="box"></span>디저트 맛까지 전부 (쿠키·소금빵 맛별로)</button>
        <div class="between" style="align-items:baseline"><span class="small" style="color:#CFDACF">${v.key}종</span><span class="mono" style="font-size:24px;color:#E9CD86">${P(v.price)}</span></div>
        <button class="btn full" style="min-height:52px;background:#C9A55B;color:#1D2126;font-size:15px" data-vip="${v.key}">VIP 주문하기</button></div>`;
    } else if (tab === '메뉴 외') {
      body = `<div class="panel col" style="margin:0"><span class="small sub">메뉴판에 없는 것도 주문할 수 있어요. 1개 ${P(cat.메뉴외가격)}</span><div class="row"><input class="inp" data-outname placeholder="예: 데운 우유, 커스터드 푸딩" maxlength="30"><button class="btn" data-outadd>담기</button></div></div>`;
    } else {
      body = `<div class="menucard"><div class="between" style="padding:12px 14px 8px;align-items:baseline"><h2 style="margin:0;font-size:14px">${esc(tab)}</h2><span class="mono small sub">${priceSet.length === 1 ? P(priceSet[0]) : ''}</span></div>
        ${items.map((it) => {
          const f = it.맛.length ? (flav[it.품목ID] || it.맛[0]) : '';
          const k = keyOf(it.품목ID, f);
          return `<div class="menurow"><div class="row" style="gap:10px;min-height:36px"><span class="grow col" style="gap:1px;min-width:0"><span style="font-size:14px;font-weight:500">${esc(it.이름)}</span><span class="tiny sub">${priceSet.length === 1 ? '' : P(it.가격) + (it.설명 ? ' · ' : '')}${esc(it.설명 || '')}</span></span>${qtyCtl(k, qtyOf(k), true)}</div>
            ${it.맛.length ? `<div class="chips" style="gap:5px">${it.맛.map((fl) => { const n = qtyOf(keyOf(it.품목ID, fl)); return `<button class="chip sm ${fl === f ? 'on' : ''}" data-flav="${esc(it.품목ID)}" data-f="${esc(fl)}">${esc(fl)}${n ? ` <b>${n}</b>` : ''}</button>`; }).join('')}</div>` : ''}</div>`;
        }).join('')}</div>`;
    }
    el.innerHTML = `${header('카페 [일상]', 'WELFARE / CAFE')}${evBand('CF')}
      <section class="dark" style="background:#22382C"><div class="between"><span class="row small" style="color:#BFD3C3"><span class="teamdot" style="background:#7FC49A"></span>영업 중</span><span class="mono tiny" style="color:#BFD3C3">${c.date} ${c.time}</span></div>
        <p class="lead">달이 질 무렵까지, 홀린 듯 들르는 복지동 1층 카페.</p><span class="small" style="color:#BFD3C3;line-height:1.6">주문하면 바로 결제되고 오늘 날짜 이용권이 나옵니다. 이용권을 밴드 [카페] 글에 붙여 RP를 이어가세요.</span></section>
      <div class="chips" style="padding:12px 16px 0">${tabs.map((t) => `<button class="chip ${t === tab ? 'on' : ''}" data-tab="${t}">${t}</button>`).join('')}</div>
      <div style="padding:10px 16px 140px">${body}
      ${cart.length ? `<h2 class="date-h">담은 메뉴</h2><div class="list">${cart.map((x) => `<div class="li"><div class="grow col" style="gap:2px"><span class="tt">${esc(x.이름)}${x.맛 ? ` <span class="sub">· ${esc(x.맛)}</span>` : ''}</span><span class="ss">${P(x.가격)}</span></div>${qtyCtl(x.key, x.수량)}</div>`).join('')}</div>` : ''}</div>
      ${cart.length ? `<div class="cartbar"><span><b>${count()}개</b> · <span class="mono">${P(total())}</span></span><button class="btn light sm" data-order>주문서</button></div>` : ''}`;
    const y = window.scrollY;
    $$('[data-tab]', el).forEach((b) => (b.onclick = () => { tab = b.dataset.tab; draw(); }));
    $$('[data-inc]', el).forEach((b) => (b.onclick = () => { inc(b.dataset.inc); draw(); window.scrollTo(0, y); }));
    $$('[data-dec]', el).forEach((b) => (b.onclick = () => { dec(b.dataset.dec); draw(); window.scrollTo(0, y); }));
    $$('[data-flav]', el).forEach((b) => (b.onclick = () => { flav[b.dataset.flav] = b.dataset.f; draw(); window.scrollTo(0, y); }));
    const oa = $('[data-outadd]', el); if (oa) oa.onclick = () => { const n = $('[data-outname]', el).value.trim(); if (!n) return toast('이름을 적어 주세요.'); const k = 'OUT|' + n; const f = cart.find((x) => x.key === k); if (f) f.수량++; else cart.push({ key: k, 이름: n, 맛: '', 수량: 1, 가격: cat.메뉴외가격, 메뉴외: true }); draw(); };
    const va = $('[data-vipall]', el); if (va) va.onclick = () => { vipAll = !vipAll; draw(); };
    $$('[data-vip]', el).forEach((b) => (b.onclick = () => orderSheet(b.dataset.vip)));
    const ob = $('[data-order]', el); if (ob) ob.onclick = () => orderSheet(null);
  };
  const orderSheet = (vip) => {
    const lines = vip ? [{ 이름: `VIP · 사장님, 여기서부터 저기까지! (${vip}종)`, 수량: 1, 가격: cat.VIP[vip] }] : cart;
    const sum = lines.reduce((a, x) => a + x.가격 * x.수량, 0);
    const m = modal(`<h3>주문서</h3><div class="list" style="margin-bottom:10px">${lines.map((x) => `<div class="li"><span class="grow">${esc(x.이름)}${x.맛 ? ` · ${esc(x.맛)}` : ''} × ${x.수량}</span><span class="mono">${P(x.가격 * x.수량)}</span></div>`).join('')}</div>
      <div class="between" style="font-weight:700;margin:6px 2px 12px"><span>합계</span><span class="mono" style="font-size:18px" data-total>${cat.무료기간 ? `<s class="sub">${P(sum)}</s> 0P` : P(sum)}</span></div>
      ${cat.무료기간 ? `<div class="ev-band" style="margin:0 0 10px">${esc(cat.무료기간)} · 무료</div>` : ''}
      <div data-card></div><div style="height:10px"></div>${cat.무료기간 ? '' : couponSelect(cat.쿠폰)}
      <div class="acts"><button class="btn ghost" data-x>더 고르기</button><button class="btn" data-pay>결제</button></div>`);
    const cp = cardPicker($('[data-card]', m), null, 'CF');
    /* 쿠폰 적용 뒤 금액 (서버와 같은 규칙: 디저트 배 = 가장 비싼 1개 무료, 후식까지 완벽했다 = 전액 무료) */
    const pay = () => {
      const id = $('[data-coupon]', m) ? $('[data-coupon]', m).value : '';
      const c = id && (cat.쿠폰 || []).find((x) => x.소지품ID === id);
      if (!c) return sum;
      if (c.대상 === 'FACILITY_FREE') return 0;
      if (c.대상 === 'CAFE_ONE' && !vip) return Math.max(0, sum - Math.max(0, ...lines.map((x) => Number(x.가격) || 0)));
      return sum;
    };
    const showTotal = () => { const t = $('[data-total]', m); const n = pay(); if (t && !cat.무료기간) t.innerHTML = n === sum ? P(sum) : `<s class="sub">${P(sum)}</s> ${P(n)}`; };
    if ($('[data-coupon]', m)) $('[data-coupon]', m).onchange = showTotal;
    $('[data-x]', m).onclick = () => m.close();
    $('[data-pay]', m).onclick = async () => {
      const coupon = $('[data-coupon]', m) ? $('[data-coupon]', m).value : '';
      const due = pay();
      if (!vip && !cat.무료기간 && !coupon && sum >= cat.큰주문기준) {
        const ok = await confirmBox({ title: '혈당 스파이크 주의!', body: `요원님, 이 금액이 맞나 확인해주세요!<br><b>${count()}개 · ${P(sum)}</b>`, ok: '네, 결제할게요', cancel: '다시 볼게요' });
        if (!ok) return;
      }
      const ok2 = await confirmBox({ title: `${cat.무료기간 || !due ? '무료로 주문합니다' : P(due) + '를 사용합니다'}`, body: `결제 카드: <b>${esc(cp.label())}</b>${due !== sum && !cat.무료기간 ? `<br><span class="small sub">쿠폰 적용 전 ${P(sum)}</span>` : ''}`, ok: '결제' });
      if (!ok2) return;
      try {
        const body = { 주문요원: S.agent, 카드주인: cp.get(), 쿠폰ID: coupon || undefined };
        if (vip) body.VIP종류 = vip; else { body.품목 = cart.filter((x) => !x.메뉴외).map((x) => ({ 품목ID: x.품목ID, 맛: x.맛, 수량: x.수량 })); body.메뉴외 = cart.filter((x) => x.메뉴외).map((x) => ({ 이름: x.이름, 수량: x.수량 })); }
        const r = await post('cafe.order', body);
        m.close(); if (!vip) cart.length = 0; refreshMe(); draw(); openDoc(r.doc, { note: '당일 유효 · 이용권을 밴드 [카페] 글에 붙여 주세요' });
      } catch (e) { fail(e); }
    };
  };
  draw();
});

/* S21 모던 BAR 백일몽 */
screen('bar', { title: '모던 BAR 백일몽', enter: '백일몽 문을 여는 중…', color: '#1B1420', fg: '#EDE3D0' }, async ({ el }) => {
  const me = await refreshMe();
  if (me.오늘.백일몽 && me.하루1회제한) {
    let doc = null;
    try { doc = (await get('doc', { 발급번호: me.오늘.백일몽, 요원번호: S.agent })).doc; } catch (e) {}
    el.innerHTML = `${header('모던 BAR 백일몽', 'WELFARE / BAR')}<section class="dark" style="background:#1B1420;color:#EDE3D0;align-items:center;text-align:center;border:1px solid #3A2A36;padding:28px 20px">
      <span class="mono tiny" style="letter-spacing:.3em;color:#C9A55B">MODERN BAR · 白日夢</span><p class="lead" style="font-size:22px">편안한 시간 되시길.</p><span class="small" style="color:#CDBFCB">오늘은 더 결제하지 않으셔도 됩니다. 자정까지 마음껏.</span></section>
      <div style="display:flex;justify-content:center;padding:18px 0">${doc ? `<div data-tab style="cursor:pointer">${barTab(doc)}</div>` : ''}</div>`;
    const t = $('[data-tab]', el); if (t) t.onclick = () => openDoc(doc, { onCancel: () => route() });
    return;
  }
  const cat = await get('catalog', { 상점: '바', 요원번호: S.agent });
  const tabs = cat.구분가격.map((x) => x.구분).concat(['VIP']);
  let tab = tabs[0]; const picked = new Map(); // 품목ID → 잔 수
  const vipPrice = () => cat.구분가격.reduce((a, x) => a + x.가격, 0);
  const priceOf = (g) => (cat.구분가격.find((x) => x.구분 === g) || {}).가격 || 0;
  const cups = () => [...picked.values()].reduce((a, n) => a + n, 0);
  const draw = () => {
    const pickedItems = cat.품목.filter((x) => picked.has(x.품목ID));
    const groups = [...new Set(pickedItems.map((x) => x.분류))];
    const sum = groups.reduce((a, g) => a + priceOf(g), 0);
    const y = window.scrollY;
    el.innerHTML = `${header('모던 BAR 백일몽', 'WELFARE / BAR')}${evBand('BM')}
      <section class="dark" style="background:#1B1420;color:#EDE3D0;border:1px solid #3A2A36"><div class="between"><span class="mono tiny" style="letter-spacing:.3em;color:#C9A55B">MODERN BAR · 白日夢</span><span class="mono tiny" style="color:#B5A8B2">${clock().time}</span></div>
        <p class="lead">깨고 싶지 않은 꿈 같은 밤, 한 잔 하고 가시죠.</p>
        <div class="row" style="align-items:flex-start;background:#251B26;border:1px solid #3A2A36;border-radius:10px;padding:10px 12px"><span class="teamdot" style="background:#C9A55B;margin-top:6px"></span><span class="small" style="color:#CDBFCB;line-height:1.6">오늘 처음 한 번만 계산하면 자정까지 더 내지 않고 마실 수 있어요.<br>값은 <b>종류마다 한 번</b>만 받아요. 예) 시그니처 2잔 + 기본 1잔 = 시그니처 1번 + 기본 1번 값</span></div></section>
      <div class="chips" style="padding:12px 16px 0">${tabs.map((t) => `<button class="chip ${t === tab ? 'on' : ''}" data-tab="${esc(t)}">${t === 'VIP' ? 'VIP' : esc(t) + ' · ' + P(priceOf(t))}</button>`).join('')}</div>
      <div style="padding:10px 16px 140px">${tab === 'VIP' ? `<div class="vipcard" style="background:#1B1420;border-color:#C9A55B;color:#EDE3D0"><span class="vipbadge">VIP</span><h2 class="serif" style="margin:0;font-size:21px;line-height:1.45">"사장님, 여기서부터 저기까지!"</h2>
          <span class="small" style="color:#CDBFCB;line-height:1.6">메뉴판에 있는 모든 술을 한 잔씩, 한꺼번에 주문합니다.</span>
          <div class="col" style="gap:6px;font-size:13px;border-top:1px solid #3A2A36;padding-top:10px">${cat.구분가격.map((g) => `<span class="between"><span>${esc(g.구분)}</span><span class="mono">${cat.품목.filter((x) => x.분류 === g.구분).length}종 · ${P(g.가격)}</span></span>`).join('')}</div>
          <div class="between" style="align-items:baseline"><span class="small" style="color:#CDBFCB">${cat.품목.length}종</span><span class="mono" style="font-size:24px;color:#E9CD86">${cat.무료기간 ? '0P' : P(vipPrice())}</span></div>
          <button class="btn full" style="min-height:52px;background:#C9A55B;color:#1B1420;font-size:15px" data-vip>VIP 주문하기</button></div>`
        : `<div class="list">${cat.품목.filter((x) => x.분류 === tab).map((it) => `<div class="li"><div class="grow col" style="gap:2px"><span class="tt">${esc(it.이름)}</span>${it.설명 ? `<span class="ss">${esc(it.설명)}</span>` : ''}</div>${qtyCtl(it.품목ID, picked.get(it.품목ID) || 0, true)}</div>`).join('')}</div>`}
      ${groups.length ? `<div class="panel" style="margin:12px 0 0">${groups.map((g) => `<div class="between small" style="padding:3px 0"><span>${esc(g)} <span class="sub">(${pickedItems.filter((x) => x.분류 === g).map((x) => esc(x.이름) + (picked.get(x.품목ID) > 1 ? ' ×' + picked.get(x.품목ID) : '')).join(', ')})</span></span><span class="mono">${P(priceOf(g))}</span></div>`).join('')}</div>` : ''}</div>
      ${picked.size ? `<div class="cartbar" style="background:#1B1420;border:1px solid #C9A55B"><span>${cups()}잔 · <span class="mono" style="color:#E9CD86">${cat.무료기간 ? '0P' : P(sum)}</span></span><button class="btn gold sm" data-pay>결제</button></div>` : ''}`;
    $$('[data-tab]', el).forEach((b) => (b.onclick = () => { tab = b.dataset.tab; draw(); }));
    $$('[data-inc]', el).forEach((b) => (b.onclick = () => { const id = b.dataset.inc; picked.set(id, (picked.get(id) || 0) + 1); draw(); window.scrollTo(0, y); }));
    $$('[data-dec]', el).forEach((b) => (b.onclick = () => { const id = b.dataset.dec; const n = (picked.get(id) || 0) - 1; if (n <= 0) picked.delete(id); else picked.set(id, n); draw(); window.scrollTo(0, y); }));
    const vb = $('[data-vip]', el); if (vb) vb.onclick = () => { picked.clear(); cat.품목.forEach((x) => picked.set(x.품목ID, 1)); payModal(true); };
    const pb = $('[data-pay]', el); if (pb) pb.onclick = () => payModal(false);
  };
  const payModal = (vip) => {
    const pickedItems = cat.품목.filter((x) => picked.has(x.품목ID));
    const sum = [...new Set(pickedItems.map((x) => x.분류))].reduce((a, g) => a + priceOf(g), 0);
    {
      const m = modal(`<h3>${vip ? 'VIP · 여기서부터 저기까지' : '오늘 밤 계산'}</h3><div class="between" style="font-weight:700;margin-bottom:12px"><span>이용 금액</span><span class="mono" style="font-size:18px" data-total>${cat.무료기간 ? `<s class="sub">${P(sum)}</s> 0P` : P(sum)}</span></div>
        <div data-card></div><div style="height:10px"></div>${cat.무료기간 ? '' : couponSelect(cat.쿠폰)}<div class="acts"><button class="btn ghost" data-x>더 고르기</button><button class="btn gold" data-ok>결제</button></div>`);
      const cp = cardPicker($('[data-card]', m), null, 'BM');
      const pay = () => { const id = ($('[data-coupon]', m) || {}).value; const c = id && (cat.쿠폰 || []).find((x) => x.소지품ID === id); return c && c.대상 === 'FACILITY_FREE' ? 0 : sum; };
      if ($('[data-coupon]', m)) $('[data-coupon]', m).onchange = () => { const n = pay(); if (!cat.무료기간) $('[data-total]', m).innerHTML = n === sum ? P(sum) : `<s class="sub">${P(sum)}</s> ${P(n)}`; };
      $('[data-x]', m).onclick = () => m.close();
      $('[data-ok]', m).onclick = async () => {
        const due = pay();
        if (!(await confirmBox({ title: cat.무료기간 || !due ? '무료로 계산합니다' : `${P(due)}를 사용합니다`, body: `결제 카드: <b>${esc(cp.label())}</b>`, ok: '결제' }))) return;
        const menu = []; picked.forEach((n, id) => { for (let i = 0; i < n; i++) menu.push(id); });
        try { const r = await post('bar.order', { 주문요원: S.agent, 카드주인: cp.get(), 메뉴: menu, VIP: !!vip, 쿠폰ID: ($('[data-coupon]', m) || {}).value || undefined }); m.close(); refreshMe(); openDoc(r.doc, { onClose: () => route() }); }
        catch (e) { fail(e); if (e.code === 'BAR_DONE') { m.close(); route(); } }
      };
      if (vip) { const x = $('[data-x]', m); x.onclick = () => { picked.clear(); m.close(); draw(); }; }
    }
  };
  draw();
});

/* S22 구내식당 (토요일 특식) */
screen('cafeteria', { title: '구내식당', enter: '구내식당 문을 여는 중…', color: '#2F5D57', fg: '#F4EFE4' }, async ({ el }) => {
  const me = await refreshMe();
  const fx = await cached('effects', () => get('effects'));
  const stamps = `<div class="panel col"><div class="between"><b>특별 스탬프</b><span class="small sub">${me.스탬프} / ${me.스탬프필요}</span></div>
    <div class="row" style="gap:8px">${Array.from({ length: me.스탬프필요 }, (_, i) => `<span style="width:40px;height:40px;border-radius:50%;border:2px ${i < me.스탬프 ? 'solid #C8453A' : 'dashed #C9C4B8'};display:flex;align-items:center;justify-content:center;font-family:var(--serif);font-weight:900;color:#C8453A">${i < me.스탬프 ? '食' : ''}</span>`).join('')}</div>
    ${me.스탬프 >= me.스탬프필요 ? '<button class="btn full" data-redeem>간식 뽑기권 받기</button>' : '<span class="tiny sub">특식을 먹을 때마다 1개 · 5개를 모으면 특별 간식 뽑기권 1장 (소지품에서 뽑기)</span>'}</div>`;
  let ticket = null;
  if (me.오늘.식권 && me.하루1회제한) { try { ticket = (await get('doc', { 발급번호: me.오늘.식권, 요원번호: S.agent })).doc; } catch (e) {} }
  if (!me.구내식당열림) {
    el.innerHTML = `${header('구내식당', 'WELFARE / CAFETERIA')}<section class="dark" style="background:#2F5D57;color:#F4EFE4;align-items:center;text-align:center;padding:30px 20px">
      <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><path d="${ICO.구내식당}"/></svg><p class="lead" style="font-size:20px">오늘은 무료로 먹는 날</p><span class="small" style="color:#C9DBD5">특식 날(${esc(me.특식요일 || '토요일')})에 식권 받으러 오세요. [특이한] 특식이 나와요!</span></section>${stamps}`;
  } else {
    el.innerHTML = `${header('구내식당', 'WELFARE / CAFETERIA')}${evBand('SK')}
      <section class="dark" style="background:#2F5D57;color:#F4EFE4"><div class="between"><span class="row small"><span class="teamdot" style="background:#9FD3A8"></span>배식 중</span><span class="mono tiny" style="color:#C9DBD5">${clock().date}</span></div>
        <p class="lead">${me.특식날 ? '<span style="font-size:11px;font-weight:700;color:#fff;background:#C8553D;border-radius:3px;padding:2px 6px;vertical-align:middle;font-family:var(--sans)">특식</span> 오늘은 [특이한] 특별 음식 날' : '오늘의 식권 (시험용으로 열림)'}</p>
        <span class="small" style="color:#C9DBD5;line-height:1.6">식권 ${fx.무료기간 ? '0P (' + esc(fx.무료기간) + ')' : P(fx.식권가격)} · 사는 순간 식후 효과가 함께 찍혀 나와요. 100자 내외 로그는 밴드에.</span></section>
      <div class="split"><div data-area style="display:flex;justify-content:center;${ticket ? 'padding:18px 0' : ''}">${ticket ? `<div data-t style="cursor:pointer">${mealTicket(ticket)}</div>` : ''}</div>
      <div>${ticket ? '<div class="status"><span class="lamp off"></span><span>오늘 식권은 이미 받았어요 (하루 1번)</span></div>' : `<div class="panel col"><div data-card></div><button class="btn full" data-buy>식권 사기</button></div>`}${stamps}</div></div>`;
  }
  const t = $('[data-t]', el); if (t) t.onclick = () => openDoc(ticket);
  const rd = $('[data-redeem]', el); if (rd) rd.onclick = async () => { try { await post('stamp.redeem', { 요원번호: S.agent }); toast('간식 뽑기권을 받았어요. 소지품에서 뽑을 수 있어요.'); route(); } catch (e) { fail(e); } };
  const bb = $('[data-buy]', el);
  if (bb) {
    const cp = cardPicker($('[data-card]', el), null, 'SK');
    bb.onclick = async () => {
      if (!(await confirmBox({ title: fx.무료기간 ? '무료 식권을 받습니다' : `${P(fx.식권가격)}를 사용합니다`, body: `결제 카드: <b>${esc(cp.label())}</b><br><span class="small sub">식권은 취소할 수 없어요.</span>`, ok: '식권 사기' }))) return;
      // 누르자마자 김 모락모락 (서버 응답을 기다리는 동안에도 화면이 움직임)
      const area = $('[data-area]', el); const before = area.innerHTML; bb.disabled = true;
      area.innerHTML = `<div class="col" style="align-items:center;gap:8px;padding:30px 0"><svg class="steam" width="80" height="40" viewBox="0 0 80 40" fill="none" stroke="#6B8F88" stroke-width="2" stroke-linecap="round"><path d="M25 35c-6-8 6-12 0-22"/><path d="M40 35c-6-8 6-12 0-22"/><path d="M55 35c-6-8 6-12 0-22"/></svg>
        <svg width="110" height="50" viewBox="0 0 110 50"><path d="M5 10h100a50 40 0 0 1-100 0z" fill="#F4EFE4" stroke="#2F5D57" stroke-width="3"/></svg><span class="small sub">김이 모락모락…</span></div>`;
      area.scrollIntoView({ behavior: 'smooth', block: 'center' });
      let r;
      try { [r] = await Promise.all([post('cafeteria.buy', { 주문요원: S.agent, 카드주인: cp.get() }, { quiet: true }), sleep(reduced() ? 0 : 1200)]); }
      catch (e) { area.innerHTML = before; bb.disabled = false; fail(e); return; }
      refreshMe(); openDoc(r.doc, { note: `식후 효과: ${r.효과.map((e) => e.이름).join(' + ')}${r.받은소지품.length ? ' · 소지품에 들어갔어요' : ''}`, onClose: () => route() });
    };
  }
});

/* S23 도원경: 500자 이상 로그를 붙여 넣으면 초기화 신청 */
/** 동화율 단계별 증상 (도원경 화면 안내 · 복사용) */
const DONG_STAGES = [['10~30%', '심계항진 / 집중력 저하'], ['31~50%', '감각 과민 / 수면 장애'], ['51~70%', '기억 혼선 / 공간 인지 이상'], ['71~80%', '환청·환시·환각 / 공황 반응'], ['81~94%', '신체의 70% 이상 괴이화 / 이성 저하 / 공격성 증가'], ['95~100%', '완전 괴이화 / 인간성 소실 / 인간으로의 회복 가능성 극히 낮음']];
screen('dowon', { title: '도원경', enter: '도원경 길을 여는 중…', color: '#5A3446', fg: '#F6E8EE' }, async ({ el }) => {
  const me = await refreshMe();
  const set = S.boot.설정 || {};
  const price = Number(set.도원경가격 || 500);
  const need = Number(set.도원경_최소글자 || 500);
  const freeEv = (me.이벤트 || []).find((e) => e.무료.includes('DW'));
  el.innerHTML = `${header('도원경', 'WELFARE / DOWONGYEONG')}${evBand('DW')}
    <section class="dark" style="background:#5A3446;color:#F6E8EE"><p class="lead">복사꽃 흩날리는 곳. 머물다 보면 동화율이 맑아집니다.</p>
      <span class="small" style="color:#E6C9D6;line-height:1.6">공백 포함 <b>${fmt(need)}자 이상</b> 로그를 붙여 넣고 ${P(price)}를 내면 동화율이 0%로 초기화됩니다. 로그는 밴드 도원경 게시글에.</span></section>
    <div class="panel col" style="gap:8px"><div class="between"><b>동화율 단계</b><button data-dongcopy aria-label="동화율 단계 복사" title="복사" style="border:0;background:transparent;color:var(--sub);padding:4px;cursor:pointer;line-height:0">${ICON.copy}</button></div>
      <div class="col small" style="gap:6px;line-height:1.5">${DONG_STAGES.map(([r, t]) => `<div class="row" style="gap:10px;align-items:flex-start"><b class="mono" style="flex:none;width:72px">${r}</b><span>${esc(t)}</span></div>`).join('')}</div></div>
    <div class="panel col" style="gap:8px" data-dongall><div class="between"><b>요원 동화율 현황</b><span class="tiny sub">60% 이상은 붉게</span></div><span class="tiny sub">불러오는 중…</span></div>
    <div class="panel col"><b>도원경 로그</b><textarea class="inp" data-log style="min-height:180px" placeholder="밴드에 올린 로그를 그대로 붙여 넣어 주세요"></textarea>
      <div class="between small"><span data-cnt class="mono">0자</span><span data-need class="sub">${fmt(need)}자 더 필요</span></div>
      <span class="tiny sub">글은 서버에 보내지 않고 글자 수만 셉니다 (공백·줄바꿈 포함).</span></div>
    <div class="panel col"><div class="between"><span class="small sub">초기화 비용</span><b class="mono">${freeEv ? `<s>${P(price)}</s> 0P` : P(price)}</b></div><span class="tiny sub">본인 카드로만 결제할 수 있어요.</span><button class="btn full" data-pay style="background:#5A3446" disabled>초기화 신청</button></div>`;
  loreAttach(el, 'dowon');
  dongMap().then((map) => {
    const box = $('[data-dongall]', el); if (!box) return;
    const rk = (m) => (/팀장/.test(m.직급) ? 0 : /선임/.test(m.직급) ? 1 : 2);
    const rows = TEAMS.map((t) => [t, (S.boot.멤버 || []).filter((m) => m.팀 === t && map[String(m.번호)] !== undefined).map((m, i) => [m, i]).sort((a, b) => rk(a[0]) - rk(b[0]) || a[1] - b[1]).map((x) => x[0])]).filter(([, ms]) => ms.length);
    box.innerHTML = `<div class="between"><b>요원 동화율 현황</b><span class="tiny sub">60% 이상은 붉게</span></div>` + (rows.length
      ? rows.map(([t, ms]) => `<div class="row" style="gap:10px;align-items:flex-start;font-size:13.5px;line-height:1.7"><b style="flex:none;width:36px">${esc(t)}</b><span style="flex:1;min-width:0">${ms.map((m) => `<span style="white-space:nowrap;margin-right:12px">${esc(m.이름)} ${dongPill(map[String(m.번호)])}</span>`).join(' ')}</span></div>`).join('') + '<span class="tiny sub">동화율이 기록된 요원만 나옵니다. 60% 이상이면 다음 스토리 참여가 제한됩니다.</span>'
      : '<span class="tiny sub">동화율이 기록된 요원이 아직 없습니다.</span>');
  });
  $('[data-dongcopy]', el).onclick = async () => { const txt = DONG_STAGES.map(([r, t]) => `${r} : ${t}`).join('\n'); try { await navigator.clipboard.writeText(txt); toast('복사했습니다.'); } catch (e) { modal(`<h3>동화율 단계</h3><textarea class="inp" style="min-height:200px">${esc(txt)}</textarea><div class="acts"><button class="btn" onclick="this.closest('.modal').close()">닫기</button></div>`); } };
  const ta = $('[data-log]', el), pay = $('[data-pay]', el);
  const upd = () => { const n = [...ta.value].length; $('[data-cnt]', el).textContent = fmt(n) + '자'; const left = need - n; $('[data-need]', el).innerHTML = left > 0 ? `${fmt(left)}자 더 필요` : '<b style="color:#2F6B45">신청할 수 있어요</b>'; pay.disabled = left > 0; };
  ta.addEventListener('input', upd);
  pay.onclick = async () => {
    const n = [...ta.value].length;
    if (!(await confirmBox({ title: freeEv ? '무료로 신청합니다' : `${P(price)}를 사용합니다`, body: `로그 ${fmt(n)}자 · 내 카드로 결제`, ok: '신청' }))) return;
    try { const r = await post('dowon.pay', { 주문요원: S.agent, 글자수: n }); ta.value = ''; upd(); refreshMe(); openDoc(r.doc); } catch (e) { fail(e); }
  };
});
