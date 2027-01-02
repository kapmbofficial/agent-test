/* 저장 키: 같은 주소(kapmbofficial.github.io)의 본품·시험판·베타가 섞이지 않게 환경별로 나눔 */
if (window.KAPMB_CONFIG && window.KAPMB_CONFIG.TITLE) document.title = window.KAPMB_CONFIG.TITLE;
const SKEY = 'kapmb.' + ((window.KAPMB_CONFIG && window.KAPMB_CONFIG.KEY) ? window.KAPMB_CONFIG.KEY + '.' : '');
/* 괴현상관리국 요원 앱 — 공통 (API · 상태 · 라우터 · 공용 부품) */
'use strict';
const CFG = window.KAPMB_CONFIG || {};
const API = new URLSearchParams(location.search).get('api') || CFG.API;
const LS = {
  get(k, d) { try { const v = localStorage.getItem(SKEY + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(SKEY + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(SKEY + k); } catch (e) {} }
};
const S = { boot: null, me: null, agent: LS.get('agent', null), adminCode: LS.get('adminCode', ''), adminMode: LS.get('adminMode', false), cache: {} };

/* ───────── 작은 도우미 ───────── */
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));
const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => (Number(n) || 0).toLocaleString('ko-KR');
const sgn = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));
const P = (n) => fmt(n) + 'P';
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const isPC = () => window.innerWidth >= 900;
const TEAMS = ['심원', '청명', '황혼', '서광'];
const teamColor = (t) => ({ 심원: '#9AA3AA', 청명: '#5B8FD9', 황혼: '#D9534F', 서광: '#E0B23A' }[t] || '#999');
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
function nowKST() { const d = new Date(Date.now() + 9 * 3600e3); return d; }
function clock() {
  const d = nowKST(); const h = d.getUTCHours(), m = d.getUTCMinutes();
  return { date: `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')} (${DOW[d.getUTCDay()]})`,
           time: `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(m).padStart(2, '0')}` };
}
function dateDot(s) { return s ? s.slice(0, 10).replace(/-/g, '.') : ''; }
function member(no) { return (S.boot && S.boot.멤버 || []).find((m) => String(m.번호) === String(no)) || null; }
/** 요원 동화율 현황 (전원 공개, 12/29). { 번호: 값 } — 5분 동안 받아 둔 것을 씀. 서버가 아직 모르는 요청이면 빈 값 */
let DONG_CACHE = null, DONG_AT = 0;
async function dongMap(fresh) {
  if (!DONG_CACHE || fresh || Date.now() - DONG_AT > 300000) {
    try { const r = await call('dong.list', {}, false); DONG_CACHE = {}; (r.동화율 || []).forEach((x) => { DONG_CACHE[String(x.번호)] = Number(x.동화율); }); DONG_AT = Date.now(); } catch (e) { return DONG_CACHE || {}; }
  }
  return DONG_CACHE;
}
const dongPill = (v) => `<b class="mono" style="color:${v >= 60 ? '#A8322A' : 'inherit'}">${v}%</b>`;
/* 밴드 바로가기 (진행자·의뢰 편의) */
const BAND_LINK = { 스토리공지: 'https://band.us/band/104334278/post/7', 귀물공작소: 'https://band.us/band/104334278/media/82809798338' };
const isPet = (k) => k === '반려 신수' || k === '반려 괴이'; // 옛 이름도 받음 (2027-01-02 명칭 변경)
function label(b) { return b ? `${b.팀 ? b.팀 + ' ' : ''}${b.이름}` : ''; }
function photoUrl(id, sz = 200) { return id ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${sz}` : ''; }
function photo(b, cls = '') {
  const id = b && b.사진; const ch = b && b.이름 ? b.이름.trim()[0] : '?';
  return `<span class="photo ${cls}">${id ? `<img src="${photoUrl(id)}" alt="" loading="lazy" onerror="this.remove()">` : ''}${id ? '' : esc(ch)}</span>`;
}
function teamLine(b) { return b ? `<span class="row" style="gap:6px"><span class="teamdot" style="background:${teamColor(b.팀)}"></span>${esc(b.팀)}팀 · ${esc(b.직급)}</span>` : ''; }
function img(path) { return 'images/' + path; }

/* ───────── API ───────── */
class ApiError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
async function call(action, params = {}, post = false) {
  if (!API) throw new ApiError('NO_API', 'API 주소가 설정되지 않았습니다. js/config.js를 확인해 주세요.');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  let res;
  try {
    if (post) {
      res = await fetch(API, { method: 'POST', credentials: 'omit', signal: ctrl.signal, headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ action }, params)) });
    } else {
      const qs = new URLSearchParams({ action });
      const complex = {};
      Object.entries(params).forEach(([k, v]) => { if (v === undefined || v === null) return; if (typeof v === 'object') complex[k] = v; else qs.set(k, v); });
      if (Object.keys(complex).length) qs.set('payload', JSON.stringify(complex));
      res = await fetch(API + (API.includes('?') ? '&' : '?') + qs.toString(), { credentials: 'omit', signal: ctrl.signal });
    }
  } catch (e) {
    clearTimeout(timer);
    if (e.name === 'AbortError') throw new ApiError('BUSY', '지금 창구가 붐빕니다. 잠시 뒤 다시 눌러 주세요.');
    throw new ApiError('NET', '연결이 끊겼습니다. 인터넷을 확인하고 다시 눌러 주세요.');
  }
  clearTimeout(timer);
  let data;
  try { data = await res.json(); } catch (e) { throw new ApiError('BAD', '서버 응답을 읽지 못했습니다. 잠시 뒤 다시 시도해 주세요.'); }
  if (!data.ok) throw new ApiError(data.code, data.message || '처리하지 못했습니다.');
  return data;
}
/* ── 조회 캐시 (먼저 보여 주고 뒤에서 새로 받기) ──
 * 저장해 둔 값이 있으면 바로 돌려주고, 뒤에서 서버에 다시 물어 달라졌으면 화면을 조용히 다시 그림.
 * 서류·진행 중 판·운영 조회는 항상 서버에서. */
const NOSWR = (a) => a === 'doc' || a === 'docs' || a === 'ledger' || a === 'ladder.get' || a === 'gwijeon.active' || a === 'lookup' || a.startsWith('admin.');
const MEM = LS.get('swr', {});
const INFLIGHT = {};
const SWR = { fresh: new Set(), lastPost: 0, touched: false, entering: false, pending: false };
const ckey = (a, p) => a + '?' + JSON.stringify(p || {});
let saveT = null;
function putCache(k, v) {
  MEM[k] = { t: Date.now(), v };
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const keys = Object.keys(MEM).sort((x, y) => MEM[y].t - MEM[x].t).slice(0, 60);
    const o = {}; keys.forEach((x) => (o[x] = MEM[x]));
    LS.set('swr', o);
  }, 400);
}
function net(a, p, k) {
  if (INFLIGHT[k]) return INFLIGHT[k];
  const pr = call(a, p, false).catch(async (e) => {
    if (e.code !== 'BUSY' && e.code !== 'NET') throw e;
    await sleep(500 + Math.random() * 1500); return call(a, p, false);
  }).then((v) => { if (!NOSWR(a)) putCache(k, v); SWR.fresh.add(k); return v; })
    .finally(() => { delete INFLIGHT[k]; });
  INFLIGHT[k] = pr;
  return pr;
}
/* 화면이 서버를 기다리는 동안: 위쪽 진행 막대 + 0.3초 넘으면 "불러오는 중…" + 본문 터치 막기(잘못 누르기 방지) */
let fgN = 0, fgT = null;
function fg(pr) {
  if (SWR.bg) return pr; // 뒤에서 조용히 다시 그릴 때는 표시하지 않음
  if (fgN++ === 0) {
    document.body.classList.add('loading');
    fgT = setTimeout(() => { if (fgN > 0) document.body.classList.add('loading-slow'); }, 300);
  }
  const end = () => { if (--fgN <= 0) { fgN = 0; clearTimeout(fgT); document.body.classList.remove('loading', 'loading-slow'); } };
  pr.then(end, end);
  return pr;
}
async function get(a, p = {}, opt = {}) {
  const k = ckey(a, p);
  if (NOSWR(a) || opt.fresh) return fg(net(a, p, k));
  const c = MEM[k];
  if (!c) return fg(net(a, p, k));
  if (SWR.fresh.has(k) && c.t >= SWR.lastPost) return c.v;
  // 내가 방금 쓴 뒤 화면 안에서 다시 그리는 경우엔 기다려서 새 값
  if (c.t < SWR.lastPost && !SWR.entering) return fg(net(a, p, k));
  const old = JSON.stringify(c.v), seq = routeSeq;
  net(a, p, k).then((v) => { if (JSON.stringify(v) !== old) swrChanged(k, v, seq); }).catch(() => {});
  return c.v;
}
function peek(a, p = {}) { const c = MEM[ckey(a, p)]; return c ? c.v : null; }
let rerT = null;
function swrChanged(k, v, seq) {
  if (k.startsWith('boot?')) S.boot = v;
  if (k.startsWith('me?')) { S.me = v; drawChrome(currentName()); dongNotice(); }
  if (seq !== routeSeq || SWR.touched) return;
  if ($('.modal')) { SWR.pending = true; return; }
  clearTimeout(rerT); rerT = setTimeout(() => { if (seq === routeSeq && !SWR.touched && !$('.modal')) route({ quiet: true }); }, 120);
}
/** 첫 화면 뒤 자주 쓰는 목록을 요청 1번(bundle)으로 미리 받아 둠.
 *  모두가 같은 순간에 보내지 않도록 1~8초 사이 아무 때나 보냄(개시 첫날 몰림 방지). */
async function prefetch() {
  const no = S.agent;
  const kb = ckey('bundle', { 요원번호: no }), c = MEM[kb];
  if (c && Date.now() - c.t < 5 * 60e3) return;
  await sleep(1000 + Math.random() * 7000);
  if (no !== S.agent) return;
  let b;
  try { b = await call('bundle', { 요원번호: no }, false); } catch (e) { return; }
  putCache(kb, { ok: true });
  const put = (a, p, v) => { if (v) { const k = ckey(a, p); if (!SWR.fresh.has(k)) putCache(k, v); } };
  put('cards', {}, b.cards); put('effects', {}, b.effects);
  Object.entries(b.catalog || {}).forEach(([shop, v]) => put('catalog', { 상점: shop, 요원번호: no }, v));
  put('shop.info', { 요원번호: no }, b.shopInfo); put('items', { 요원번호: no }, b.items); put('ladder.list', { 요원번호: no }, b.ladderList);
}
/** 포인트가 움직이는 요청: 요청ID 자동, 버튼 잠금, 붐빔 안내 */
async function post(action, params = {}, opt = {}) {
  const body = Object.assign({ 요청ID: opt.reqId || uid() }, params);
  if (S.adminMode && action.startsWith('admin.')) { body.요원번호 = S.agent; body.운영코드 = S.adminCode; }
  const ov = busy(opt.quiet);
  const say = (t) => { if (opt.quiet) return; const sp = $('span', ov); if (sp) sp.textContent = t; };
  const t1 = setTimeout(() => say('다른 요원 처리를 기다리는 중… 그대로 두세요'), 3500);
  const t2 = setTimeout(() => say('창구가 붐빕니다. 순서대로 처리 중이에요'), 11000);
  try {
    let r;
    try { r = await call(action, body, true); }
    catch (e) {
      // 붐빔·끊김이면 같은 요청ID로 한 번 더(서버가 중복을 막으므로 두 번 처리되지 않음)
      if (e.code !== 'BUSY' && e.code !== 'NET') throw e;
      say('다시 줄 서는 중…');
      await sleep(800 + Math.random() * 2200);
      r = await call(action, body, true);
    }
    S.cache = {}; SWR.lastPost = Date.now(); SWR.fresh.clear(); return r;
  } finally { clearTimeout(t1); clearTimeout(t2); ov.remove(); }
}
function adminParams(p = {}) { return Object.assign({ 요원번호: S.agent, 운영코드: S.adminCode }, p); }
async function cached(key, fn) { if (S.cache[key]) return S.cache[key]; const v = await fn(); S.cache[key] = v; return v; }

/* ───────── 공용 UI ───────── */
/** 처리 중 가림막: 화면 전체를 막아 두 번 누르기·잘못 누르기 방지. quiet이면 투명(연출 화면용) */
function busy(quiet) { const d = document.createElement('div'); d.className = 'busy' + (quiet ? ' quiet' : ''); d.innerHTML = quiet ? '' : '<div class="spin"></div><span>처리 중…</span>'; document.body.appendChild(d); return d; }
function toast(msg, ms = 2600) {
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; document.body.appendChild(d);
  setTimeout(() => d.remove(), ms);
}
function fail(e) { toast(e && e.message ? e.message : String(e), 3600); if (e && e.code === 'NO_AGENT') { LS.del('agent'); S.agent = null; go('login'); } }
/** 모달. html 문자열 + 버튼 핸들러는 호출 쪽에서 */
function modal(html, cls = '') {
  const m = document.createElement('div'); m.className = 'modal ' + cls;
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  m.addEventListener('click', (e) => { if (e.target === m && !m.dataset.locked) close(); });
  document.body.appendChild(m);
  const close = () => {
    m.remove(); window.removeEventListener('popstate', onPop);
    if (SWR.pending && !$('.modal')) { SWR.pending = false; const seq = routeSeq; setTimeout(() => { if (seq === routeSeq && !SWR.touched && !$('.modal')) route({ quiet: true }); }, 50); }
  };
  const onPop = () => close();
  m.close = close;
  return m;
}
function confirmBox({ title, body = '', ok = '확인', cancel = '취소', danger = false }) {
  return new Promise((resolve) => {
    const m = modal(`<h3>${esc(title)}</h3><div style="font-size:14px;line-height:1.6">${body}</div>
      <div class="acts"><button class="btn ghost" data-no>${esc(cancel)}</button><button class="btn ${danger ? 'red' : ''}" data-yes>${esc(ok)}</button></div>`);
    $('[data-no]', m).onclick = () => { m.close(); resolve(false); };
    $('[data-yes]', m).onclick = () => { m.close(); resolve(true); };
  });
}
function promptBox({ title, body = '', placeholder = '', value = '', ok = '확인', type = 'text' }) {
  return new Promise((resolve) => {
    const m = modal(`<h3>${esc(title)}</h3><div style="font-size:14px;line-height:1.6;margin-bottom:10px">${body}</div>
      <input class="inp" type="${type}" placeholder="${esc(placeholder)}" value="${esc(value)}">
      <div class="acts"><button class="btn ghost" data-no>취소</button><button class="btn" data-yes>${esc(ok)}</button></div>`);
    const inp = $('input', m); setTimeout(() => inp.focus(), 50);
    $('[data-no]', m).onclick = () => { m.close(); resolve(null); };
    $('[data-yes]', m).onclick = () => { m.close(); resolve(inp.value); };
    inp.onkeydown = (e) => { if (e.key === 'Enter') { m.close(); resolve(inp.value); } };
  });
}

/** 요원 선택기: 팀 탭 → 이름 목록. exclude: 번호 배열 */
function pickAgent({ title = '요원 선택', exclude = [], note = '' } = {}) {
  return new Promise((resolve) => {
    const me = member(S.agent);
    let team = me ? me.팀 : '심원';
    const m = modal(`<h3>${esc(title)}</h3>${note ? `<p class="small sub" style="margin:-4px 0 8px">${esc(note)}</p>` : ''}<div class="picker"><div class="chips tabs"></div><div class="list-a"></div></div>
      <div class="acts"><button class="btn ghost" data-close>닫기</button></div>`);
    const draw = () => {
      $('.tabs', m).innerHTML = TEAMS.map((t) => `<button class="chip ${t === team ? 'on' : ''}" data-t="${t}"><span class="teamdot" style="background:${teamColor(t)}"></span> ${t}</button>`).join('');
      const list = S.boot.멤버.filter((x) => x.팀 === team && !exclude.map(String).includes(String(x.번호)));
      $('.list-a', m).innerHTML = list.length ? list.map((x) => `<button class="ag" data-ag="${esc(x.번호)}">${photo(x, 'sm')}<span class="col" style="gap:2px"><b>${esc(x.이름)}</b><span class="small sub">${esc(x.직급)}</span></span></button>`).join('') : '<div class="empty">고를 수 있는 요원이 없습니다.</div>';
      $$('[data-t]', m).forEach((b) => (b.onclick = () => { team = b.dataset.t; draw(); }));
      $$('[data-ag]', m).forEach((b) => (b.onclick = () => { m.close(); resolve(member(b.dataset.ag)); }));
    };
    draw();
    $('[data-close]', m).onclick = () => { m.close(); resolve(null); };
  });
}
/** 결제 카드 선택 부품: 반환 {html, get()} — 다른 요원 카드는 잔액을 보여 주지 않음 */
function cardPicker(container, onChange, key, initial) {
  let owner = initial || null;
  const draw = () => {
    container.innerHTML = `<div class="col" style="gap:6px"><span class="small sub">결제 카드</span>
      <div class="seg" style="align-self:flex-start"><button class="${owner ? '' : 'on'}" data-mine>내 카드</button><button class="${owner ? 'on' : ''}" data-other>다른 요원 카드</button></div>
      ${owner ? `<div class="row small">${photo(owner, 'xs')} <b>${esc(label(owner))}</b> 요원 카드 <button class="btn ghost sm" data-chg>바꾸기</button></div>
      <div class="tiny sub">카드 주인에게 결제 문자 알림이 갑니다. 잔액은 보이지 않아요.</div>` : ''}</div>`;
    $('[data-mine]', container).onclick = () => { owner = null; draw(); onChange && onChange(); };
    const pick = async () => {
      let allow = null;
      try { allow = ((await get('game.today', {}, { fresh: true })).허용 || {})[key]; } catch (e) {}
      const ex = S.boot.멤버.map((m) => String(m.번호)).filter((no) => no === String(S.agent) || (key && allow && !allow.map(String).includes(no)));
      const a = await pickAgent({ title: '누구의 카드로 낼까요?', exclude: ex, note: key ? '카드 결제를 허용한 요원만 보여요' : '' });
      if (a) { owner = a; draw(); onChange && onChange(); }
    };
    $('[data-other]', container).onclick = pick;
    const c = $('[data-chg]', container); if (c) c.onclick = pick;
  };
  draw();
  return { get: () => (owner ? owner.번호 : S.agent), owner: () => owner, label: () => (owner ? label(owner) + ' 요원' : '내 카드') };
}

/* 이매특별의뢰 신청서 양식 (이매 화면 · 의뢰서 창에서 복사) */
const IMAE_FORM = '신청자 :\n소속 :\n용도 :\n효과 :\n외형 :';
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-imaeform]'); if (!b) return;
  e.preventDefault();
  try { await navigator.clipboard.writeText(IMAE_FORM); toast('신청서 양식을 복사했어요. 밴드 댓글에 붙여 넣으세요.'); } catch (err) { modal(`<h3>신청서 양식</h3><textarea class="inp" style="min-height:140px">${esc(IMAE_FORM)}</textarea><div class="acts"><button class="btn" onclick="this.closest('.modal').close()">닫기</button></div>`); }
});
/* ───────── 서류 창 ───────── */
function openDoc(doc, opt = {}) {
  // 이매특별의뢰 의뢰서: 저장 → 신청서 양식 복사 → 이매에게 가기를 이 창에서 바로 (서류함에서 다시 열어도 같음)
  const imae = /^IM-/.test(String(doc.발급번호 || '')) && !doc.취소됨;
  const imaeNext = imae ? `<div class="col" style="gap:8px;border:1px solid #6B7780;border-radius:12px;padding:10px 12px">
        <span class="small" style="color:#C3CCD2;line-height:1.6">다음 단계 · 의뢰서를 저장한 뒤 밴드 귀물공작소에 <b style="color:#fff">의뢰서 이미지 + 신청서 + 짧은 로그</b>를 댓글로 남겨 주세요.</span>
        <div class="between" style="color:#fff"><span class="small">신청서 양식</span><button data-imaeform aria-label="신청서 양식 복사" title="복사" style="border:0;background:transparent;color:#C3CCD2;padding:4px;cursor:pointer;line-height:0">${ICON.copy}</button></div>
        <a class="btn light full" href="${BAND_LINK.귀물공작소}" target="_blank" rel="noopener">이매에게 가기 (밴드 귀물공작소)</a></div>` : '';
  const m = modal(`<div class="docbox" style="position:relative">${renderDoc(doc)}</div>
    <div class="col" style="width:min(360px,100%);gap:8px">
      <button class="btn light full" data-save>${ICON.down} 이미지 저장</button>${imaeNext}
      <button class="btn ghost full" data-cancel style="color:#fff;border-color:#6B7780">취소</button>
      <button class="btn ghost full" data-close style="color:#fff;border-color:#6B7780">닫기</button>
      <span class="small" style="color:#C3CCD2;text-align:center;line-height:1.6">${esc(opt.note || '이 서류는 서류함에 보관됩니다 · 밴드 게시글에 붙여 RP를 이어가세요')}</span>
    </div>`, 'docwin');
  const cbtn = $('[data-cancel]', m);
  let remain = doc.취소가능초 || 0, t = null;
  const tick = () => {
    if (remain <= 0 || doc.취소됨) { cbtn.classList.add('hidden'); clearInterval(t); return; }
    cbtn.textContent = `취소 · ${Math.floor(remain / 60)}:${String(remain % 60).padStart(2, '0')} 남음`; remain--;
  };
  tick(); t = setInterval(tick, 1000);
  $('[data-close]', m).onclick = () => { clearInterval(t); m.close(); opt.onClose && opt.onClose(); };
  $('[data-save]', m).onclick = () => saveImage($('.docbox > *', m), doc.발급번호);
  cbtn.onclick = async () => {
    const ok = await confirmBox({ title: '이 서류를 취소할까요?', body: `${esc(doc.제목)} · ${esc(doc.발급번호)}<br>포인트가 되돌아가고 서류에 取消 도장이 찍힙니다.`, ok: '취소하기', cancel: '그대로 두기', danger: true });
    if (!ok) return;
    try {
      const r = await post('cancel', { 발급번호: doc.발급번호, 요원번호: S.agent });
      clearInterval(t); m.close(); toast('취소했습니다.');
      openDoc(r.doc, opt); opt.onCancel && opt.onCancel(r);
      refreshMe();
    } catch (e) { fail(e); }
  };
  return m;
}
/** 서류 이미지 저장: PC·안드로이드는 바로, 아이폰은 공유(저장) 창 */
async function saveImage(node, name) {
  const ov = busy();
  try {
    const opts = { pixelRatio: 2, cacheBust: false, backgroundColor: null, filter: (n) => !(n.dataset && n.dataset.noprint !== undefined) };
    let url;
    try { url = await htmlToImage.toPng(node, opts); }
    catch (e) { url = await htmlToImage.toPng(node, Object.assign({}, opts, { skipFonts: true })); }
    const file = (name || '관리국서류') + '.png';
    const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (iOS && navigator.canShare) {
      const blob = await (await fetch(url)).blob();
      const f = new File([blob], file, { type: 'image/png' });
      if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
    }
    const a = document.createElement('a'); a.href = url; a.download = file; document.body.appendChild(a); a.click(); a.remove();
    toast('이미지를 저장했습니다.');
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    toast('이미지를 만들지 못했습니다. 밴드 앱이 아닌 크롬·사파리에서 열어 주세요.', 4000);
  } finally { ov.remove(); }
}

/* ───────── 아이콘 ───────── */
const svg = (d, s = 24, w = 1.6) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"></path></svg>`;
const ICO = {
  보고서: 'M6 3h9l3 3v15H6z M9 10h6 M9 14h6 M9 18h4', 구호: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
  잔재: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13', 로그: 'M4 20l4-1 11-11-3-3L5 16z M14 6l3 3',
  해월당: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z', 귀전: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M10 10h4v4h-4z',
  사다리: 'M7 3v18 M17 3v18 M7 7h10 M7 12h10 M7 17h10', 카페: 'M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z M16 10h2a2 2 0 0 1 0 4h-2 M8 3v2 M12 3v2',
  백일몽: 'M5 4h14l-7 8z M12 12v8 M8 20h8', 구내식당: 'M3 12h18a9 7 0 0 1-18 0z M14 3l-3 7 M18 4l-4 6',
  도원경: 'M3 19l6-9 4 5 3-3 5 7z M16 5a2 2 0 1 0 0.01 0', 공작소: 'M3 8l9-5 9 5v8l-9 5-9-5z M3 8l9 5 9-5 M12 13v8',
  이매: 'M3 6h18v12H3z M3 6l9 7 9-7', 입양소: 'M12 3c4 0 7 6 7 11a7 7 0 0 1-14 0c0-5 3-11 7-11z',
  소식: 'M4 5h13v14H6a2 2 0 0 1-2-2z M17 9h3v8a2 2 0 0 1-2 2 M7 9h7 M7 13h7 M7 16h4', 기록: 'M12 7v5l3 2 M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z',
  소지품: 'M5 8h14l-1 12H6z M9 8V6a3 3 0 0 1 6 0v2', 서류: 'M10 4a6 6 0 1 0 0 12a6 6 0 1 0 0-12z M15 15l5 5',
  양도: 'M4 9h13l-3-3 M20 15H7l3 3', 창고: 'M3 10l9-6 9 6v10H3z M8 20v-7h8v7 M8 16.5h8', 홈: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', 서류함: 'M4 6h6l2 2h8v11H4z',
  요원증: 'M4 5h16v14H4z M8 10a2 2 0 1 0 0.01 0 M6 16c1-2 3-2 4 0 M13 10h4 M13 14h4', 조회: 'M10 4a6 6 0 1 0 0 12a6 6 0 1 0 0-12z M15 15l5 5',
  지급: 'M12 3v18 M7 8l5-5 5 5 M5 21h14', 운영: 'M4 6h16 M4 12h16 M4 18h10', 멤버: 'M9 8a3 3 0 1 0 0.01 0 M3 20c1-4 4-6 6-6s5 2 6 6 M17 7a2.5 2.5 0 1 0 0.01 0 M16 14c2 0 4 1.5 5 5',
  설정: 'M12 9a3 3 0 1 0 0.01 0 M19 12l2-1-1-3-2 .3-1.5-1.5L17 5l-3-1-1 2h-2L10 4 7 5l.5 2.3L6 8.7 4 8.4l-1 3 2 1v2l-2 1 1 3 2-.3 1.5 1.5L7 21l3 1 1-2h2l1 2 3-1-.5-2.3 1.5-1.5 2 .3 1-3-2-1z',
  현황: 'M5 20V10 M12 20V4 M19 20v-7',
  스토리: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z M5 17a3 3 0 0 1 3-3h11 M9 8h6',
  자료: 'M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4z M20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z'
};
const ICON = { back: svg('M15 5l-7 7 7 7', 24, 2), down: svg('M12 4v11 M7 10l5 5 5-5 M5 20h14', 18, 2), copy: svg('M8 8h11v11H8z M5 16V5h11', 18, 1.8) };

/* ───────── 메뉴 구성 (결투장 없음) ───────── */
const MENU = [
  { title: '업무 보고', code: 'DUTY', items: [['스토리', 'stories', '스토리'], ['보고서 제출', 'reward/BG', '보고서'], ['시민 구호', 'reward/GH', '구호'], ['현장 잔재', 'reward/JJ', '잔재'], ['로그 제출', 'reward/LG', '로그']] },
  { title: '복지 시설', code: 'WELFARE', items: [['해월당', 'haewoldang', '해월당'], ['귀전 던지기', 'gwijeon', '귀전'], ['사다리 타기', 'ladder', '사다리'], ['카페 일상', 'cafe', '카페'], ['백일몽', 'bar', '백일몽'], ['구내식당', 'cafeteria', '구내식당'], ['도원경', 'dowon', '도원경']] },
  { title: '조달', code: 'SUPPLY', items: [['귀물공작소', 'gongjakso', '공작소'], ['이매특별의뢰', 'imae', '이매'], ['신수 입양소', 'adopt', '입양소']] },
  { title: '행정', code: 'ADMIN', items: [['설정 자료실', 'lore', '자료'], ['관리국 소식', 'news', '소식'], ['소지품', 'items', '소지품'], ['팀 창고', 'depot', '창고'], ['양도', 'transfer', '양도'], ['내 기록', 'ledger', '기록']] }
];
const ADMIN_MENU = [
  { title: '운영', items: [['운영 홈', 'admin', '운영'], ['운영 기록', 'admin/log', '조회'], ['멤버·직급', 'admin/members', '멤버'], ['동화율 관리', 'admin/dong', '멤버'], ['운영진 지급', 'admin/grant', '지급'], ['스토리 관리', 'admin/stories', '스토리'], ['설정 자료 관리', 'admin/lore', '자료'], ['반려 신수 관리', 'admin/pets', '자료'], ['팀 창고 관리', 'admin/depot', '창고'], ['이벤트·가격 설정', 'admin/settings', '설정']] },
  { title: '조회', items: [['발급 번호 조회', 'admin/lookup', '조회'], ['사다리 판 관리', 'admin/ladder', '사다리'], ['포인트 현황', 'admin/board', '현황'], ['동시 접속 시험', 'admin/loadtest', '사다리']] }
];

/* ───────── 라우터 ───────── */
const SCREENS = {};
function screen(name, opt, fn) { SCREENS[name] = Object.assign({ fn }, opt); }
function go(hash) { if (location.hash === '#' + hash) route(); else location.hash = hash; }
let routeSeq = 0;
async function route(opt) {
  const quiet = !!(opt && opt.quiet);
  const raw = decodeURIComponent(location.hash.replace(/^#/, '')) || 'home';
  const parts = raw.split('/');
  let name = parts[0], params = parts.slice(1);
  if (name === 'admin' && parts[1]) { name = 'admin/' + parts[1]; params = parts.slice(2); }
  if (!S.agent && name !== 'login') { LS.set('afterLogin', raw); name = 'login'; params = []; }
  const def = SCREENS[name] || SCREENS.home;
  if (quiet && (def.noQuiet || name === 'login' || (name === 'ladder' && params.length))) return;
  const seq = ++routeSeq;
  if (def.admin && !(S.adminMode && S.adminCode)) { go('id'); return; }
  if (!def.admin && S.adminMode && name !== 'login') { S.adminMode = false; LS.set('adminMode', false); }
  const main = $('#main');
  const y = window.scrollY;
  if (!quiet) { $$('.modal').forEach((m) => m.remove()); SWR.touched = false; SWR.pending = false; }
  const olds = Array.from(main.children);
  const el = document.createElement('div');
  if (quiet) { el.style.display = 'none'; main.appendChild(el); } else { main.innerHTML = ''; main.appendChild(el); window.scrollTo(0, 0); }
  drawChrome(name);
  // 입장 연출: 0.15초 안에 그려지면(저장된 값) 생략, 늦어질 때만 보여 줌
  let ov = null, shownAt = 0;
  const ovT = (!quiet && def.enter && !reduced()) ? setTimeout(() => {
    ov = document.createElement('div'); ov.className = 'enter';
    ov.style.background = def.color; ov.style.color = def.fg || '#EEE8D8';
    ov.innerHTML = `<span class="ring"></span><span>${esc(def.enter)}</span>`;
    main.appendChild(ov); shownAt = Date.now();
  }, 150) : null;
  SWR.entering = true; SWR.bg = quiet;
  try {
    await def.fn({ el, params, name });
  } catch (e) {
    if (seq !== routeSeq) return;
    if (quiet) { el.remove(); return; }
    el.innerHTML = `${header(def.title || '오류', def.code || 'ERROR')}<div class="empty">${esc(e.message || e)}<br><br><button class="btn sm" onclick="route()">다시 시도</button></div>`;
    if (e.code === 'NO_AGENT') { LS.del('agent'); S.agent = null; go('login'); }
  } finally { if (seq === routeSeq) SWR.entering = false; SWR.bg = false; }
  clearTimeout(ovT);
  if (seq !== routeSeq) { if (quiet) el.remove(); return; }
  if (quiet) {
    if (SWR.touched || $('.modal')) { el.remove(); return; }
    olds.forEach((o) => { if (o.parentNode === main && !o.classList.contains('enter')) o.remove(); });
    el.style.display = ''; window.scrollTo(0, y); return;
  }
  if (ov) {
    await sleep(Math.max(0, 350 - (Date.now() - shownAt)));
    ov.style.opacity = '0'; el.classList.add('scr'); setTimeout(() => ov.remove(), 300);
  } else el.classList.add('scr');
  if (S.afterRoute) { const f = S.afterRoute; S.afterRoute = null; f(); }
  if (S.agent && !SWR.prefetched) { SWR.prefetched = true; prefetch(); }
  if (S.agent && name === 'home' && !S.adminMode && !LS.get(guideKey(), false)) setTimeout(() => { if (currentName() === 'home' && !$('.modal')) showGuide(); }, 400);
}
function header(title, code, right = '') {
  return `<header class="hd"><button class="back" aria-label="뒤로" onclick="history.length>1?history.back():go('home')">${ICON.back}</button>
    <div class="col" style="gap:0"><span class="code">${esc(code)}</span><h1>${esc(title)}</h1></div>${right ? `<div class="right">${right}</div>` : ''}</header>`;
}

/* 띠·사이드·하단 메뉴 */
function drawChrome(name) {
  const env = S.boot ? S.boot.환경 : (window.KAPMB_CONFIG.ENV || '베타');
  const envTag = env === '베타' ? '베타 · 가상 데이터' : env === '시험판' ? '시험판 · 운영자 전용' : '';
  $('#band').innerHTML = (S.adminMode ? '<div class="band admin">운영진 모드' + (envTag ? ' · ' + envTag : '') + '</div>' : (envTag ? '<div class="band beta">' + envTag + '</div>' : ''));
  const navOn = (k) => (name === k || name.startsWith(k + '/') ? 'on' : '');
  const unread = S.me && S.me.안읽은알림 > 0;
  if (!S.agent || name === 'login') { $('#nav').classList.add('hidden'); $('#side').classList.add('hidden'); return; }
  $('#nav').classList.remove('hidden'); $('#side').classList.remove('hidden');
  $('#nav').innerHTML = S.adminMode
    ? `<a href="#admin" class="${name === 'admin' ? 'on' : ''}">${svg(ICO.운영, 22, 1.8)}운영 홈</a><a href="#admin/lookup" class="${navOn('admin/lookup')}">${svg(ICO.조회, 22, 1.8)}조회</a><a href="#admin/grant" class="${navOn('admin/grant')}">${svg(ICO.지급, 22, 1.8)}지급</a>`
    : `<a href="#home" class="${navOn('home')}">${svg(ICO.홈, 22, 1.8)}홈</a><a href="#docs" class="${navOn('docs')}">${svg(ICO.서류함, 22, 1.8)}서류함${unread ? '<span class="dot"></span>' : ''}</a><a href="#id" class="${navOn('id')}">${svg(ICO.요원증, 22, 1.8)}요원증</a>`;
  const me = S.me ? S.me.요원 : member(S.agent);
  const groups = S.adminMode ? ADMIN_MENU : MENU;
  $('#side').innerHTML = `<div class="side-logo"><div class="seal">管</div><div class="col" style="gap:0"><span class="mono" style="font-size:9.5px;letter-spacing:.12em;color:#B8C2C9">K.A.P.M.B. INTRANET</span><span class="serif" style="font-size:17px;font-weight:700">괴현상관리국</span></div></div>
    <div class="side-me" onclick="go('id')">${photo(me, 'sm')}<div class="col" style="gap:2px;min-width:0"><b style="font-size:14px">${esc(me ? me.이름 : '')}${dongBadge(S.me)}</b>
      <span class="tiny" style="color:#DCE3E8">${me ? `<span class="teamdot" style="background:${teamColor(me.팀)}"></span> ${esc(me.팀)}팀 · ${esc(me.직급)}` : ''}</span>
      <span class="mono" style="font-size:13px">${S.me ? P(S.me.잔액) : ''}</span></div></div>
    <div class="side-g">${S.adminMode ? `<a class="top" href="#id">요원으로 돌아가기</a>` : `<a class="top ${navOn('home')}" href="#home">홈</a><a class="top ${navOn('docs')}" href="#docs">서류함${unread ? ' •' : ''}</a>`}</div>
    ${groups.map((g) => `<div class="side-g"><span class="t">${esc(g.title)}</span>${g.items.map(([n, h]) => `<a href="#${h}" class="${name === h || (h.includes('/') && name === h.split('/')[0] && 0) ? 'on' : ''}">${esc(n)}</a>`).join('')}</div>`).join('')}`;
}

/** 동화율 표시 (운영진이 값을 넣은 요원만, 60% 이상은 붉게) */
function dongBadge(me) {
  if (!me || me.동화율 === null || me.동화율 === undefined) return '';
  const v = Number(me.동화율), hi = v >= 60;
  return ` <span class="dong ${hi ? 'hi' : ''}" title="동화율">동화율 ${v}%</span>`;
}

/** 코드로 여는 확장 화면: 내용은 서버가 코드를 확인한 뒤에만 보내 줌 (앱 코드에는 없음) */
async function openExt() {
  const code = await promptBox({ title: '코드 입력', type: 'password', placeholder: '코드' });
  if (!code) return;
  let r;
  try { r = await get('admin.ext', { 요원번호: S.agent, 코드: code }, { fresh: true }); } catch (e) { fail(e); return; }
  const m = modal(`<div data-ext style="width:min(560px,100%)"></div>`, 'docwin');
  const box = $('[data-ext]', m);
  const ctx = { box, close: () => m.close(), esc, toast, fail, members: S.boot.멤버,
    get: (a, p = {}) => get(a, Object.assign({ 요원번호: S.agent, 코드: code }, p), { fresh: true }),
    post: (a, p = {}) => post(a, Object.assign({ 요원번호: S.agent, 코드: code }, p)) };
  try { new Function('ctx', r.js)(ctx); } catch (e) { box.innerHTML = '<div class="panel">열 수 없습니다.</div>'; }
}

/* ───────── 처음 쓰는 요원 안내 (4장) ───────── */
/* 안내서: 기능이 바뀌면 GUIDE와 GUIDE_VER를 같이 고친다 (버전이 오르면 모두에게 한 번 다시 뜸) */
const GUIDE_VER = 3;
const GUIDE = [
  ['管', '관리국 인트라넷에 오신 것을 환영합니다', ['복지 포인트로 시설을 이용하고, 보고서 보상을 받는 곳입니다.', '<b>크롬·사파리</b>로 열고 홈 화면에 추가해 두면 앱처럼 쓸 수 있습니다.', '<span class="small sub">(요원증 화면에 자세한 방법 기재)</span>']],
  ['✓', '"처리 중…"이 뜨면 그대로 기다리세요', ['포인트가 빠지기 전엔 꼭 확인창이 뜹니다.', '[확인]을 누르면 화면이 잠깐 덮입니다.', '여러 요원이 동시에 쓰면 몇 초 걸릴 수 있습니다.', '<b>다시 누를 필요 없고, 두 번 빠지지도 않습니다.</b>']],
  ['券', '서류·오늘의 패는 밴드 RP에 붙이세요', ['이용권 · 계산서 · 오늘의 패 · 사용증은 <b>서류함</b>에 모입니다.', '[이미지 저장]으로 받아 밴드에 붙이면 됩니다.', '해월당 <b>오늘의 패</b>에는 인연 문양이 있습니다.', '밴드에 올려 같은 문양의 인연을 찾아보세요.']],
  ['⇄', '대신하기·카드 허용은 꺼져 있습니다', ['다른 요원이 <b>내 카드로 결제</b>하거나', '<b>나를 위해 대신 뽑기·던지기·사다리 넣기</b>를 하려면 허용이 필요합니다.', '원하면 <b>요원증</b> 화면에서 전체·종류별·하나씩 켜 주세요.', '대신 해 줄 때 내 쿠폰은 쓰이지 않습니다.', '<span class="tiny sub">이 안내는 요원증 화면에서 다시 볼 수 있습니다.</span>']]
];
const guideKey = () => 'guide:' + S.agent + ':v' + GUIDE_VER;
function showGuide() {
  let i = 0;
  const m = modal('<div data-g></div>', 'guide');
  m.dataset.locked = '1';
  const done = () => { LS.set(guideKey(), true); m.close(); };
  const draw = () => {
    const [ic, t, b] = GUIDE[i];
    $('[data-g]', m).innerHTML = `<div class="col" style="gap:14px;align-items:center;text-align:center">
      <div class="seal" style="width:56px;height:56px;font-size:26px">${ic}</div>
      <span class="mono tiny sub">관리국 신입 안내 ${i + 1} / ${GUIDE.length}</span>
      <h3 style="margin:0">${t}</h3><div class="col" style="gap:8px;font-size:14px;line-height:1.6;word-break:keep-all">${b.map((x) => `<span>${x}</span>`).join('')}</div>
      <div class="row" style="gap:6px">${GUIDE.map((_, k) => `<span style="width:7px;height:7px;border-radius:50%;background:${k === i ? 'var(--navy)' : 'var(--line)'}"></span>`).join('')}</div></div>
      <div class="acts">${i ? '<button class="btn ghost" data-prev>이전</button>' : '<button class="btn ghost" data-skip>건너뛰기</button>'}<button class="btn" data-next>${i === GUIDE.length - 1 ? '시작하기' : '다음'}</button></div>`;
    const pv = $('[data-prev]', m); if (pv) pv.onclick = () => { i--; draw(); };
    const sk = $('[data-skip]', m); if (sk) sk.onclick = done;
    $('[data-next]', m).onclick = () => { if (i === GUIDE.length - 1) done(); else { i++; draw(); } };
  };
  draw();
}

/* ───────── 내 정보 ───────── */
async function refreshMe() {
  if (!S.agent) return null;
  try { S.me = await get('me', { 요원번호: S.agent }); } catch (e) { if (e.code === 'NO_AGENT') { LS.del('agent'); S.agent = null; go('login'); } throw e; }
  drawChrome(currentName());
  dongNotice();
  return S.me;
}
/** 동화율 60% 안내: 60% 미만 → 이상으로 넘어갈 때마다 한 번 (확인하면 서버에 표시, 60% 아래로 내려가면 서버가 표시를 지움) */
let dongNoticing = false;
async function dongNotice() {
  if (dongNoticing || !S.agent || !S.me || !S.me.동화율안내) return;
  dongNoticing = true;
  const no = S.agent;
  try {
    // 저장해 둔 옛 값일 수 있으므로 서버에 한 번 더 확인
    const me = await net('me', { 요원번호: no }, ckey('me', { 요원번호: no }));
    if (no !== S.agent || !me.동화율안내) return;
    for (let i = 0; i < 40 && ($('.modal') || $('.busy') || currentName() === 'login'); i++) await sleep(700); // 다른 창이 떠 있으면 닫힐 때까지 기다림
    if (no !== S.agent || $('.modal')) return;
    await new Promise((resolve) => {
      const m = modal(`<div class="col" style="gap:14px;align-items:center;text-align:center">
        <div class="seal" style="width:56px;height:56px;font-size:26px">警</div>
        <span class="mono tiny sub">복지과 · 동화율 안내</span>
        <h3 style="margin:0">동화율 <span style="color:#A8322A">${esc(me.동화율)}%</span></h3>
        <div style="font-size:14.5px;line-height:1.7;word-break:keep-all">원활한 괴현상 클리어 및 일상 복귀를 위한<br><b>도원경 방문이 필요합니다.</b></div></div>
        <div class="acts"><button class="btn ghost" data-go>도원경 가기</button><button class="btn" data-ok>확인</button></div>`);
      m.dataset.locked = '1';
      const done = (to) => {
        m.close();
        if (S.me && no === S.agent) { S.me.동화율안내 = false; putCache(ckey('me', { 요원번호: no }), S.me); }
        resolve(call('dong.ack', { 요원번호: no, 요청ID: uid() }, true).catch(() => {})); // 서버에 표시가 끝날 때까지는 다시 띄우지 않음
        if (to) go(to);
      };
      $('[data-ok]', m).onclick = () => done(null);
      $('[data-go]', m).onclick = () => done('dowon');
    });
  } catch (e) { /* 다음에 다시 */ } finally { dongNoticing = false; }
}
function currentName() { const raw = decodeURIComponent(location.hash.replace(/^#/, '')) || 'home'; const p = raw.split('/'); return p[0] === 'admin' && p[1] ? 'admin/' + p[1] : p[0]; }
function evBand(code) {
  const evs = (S.me && S.me.이벤트 || S.boot && S.boot.이벤트 || []).filter((e) => (e.진행 === undefined || e.진행) && e.무료 && e.무료.includes(code));
  return evs.length ? `<div class="ev-band">🎐 ${esc(evs[0].이름)} · 참가비·이용료 무료 <span class="sub">(${esc(String(evs[0].종료).slice(5, 16))}까지)</span></div>` : '';
}

/* ───────── 시작 ───────── */
async function start() {
  // 사용자가 화면을 만지면, 뒤에서 받은 새 값으로 화면을 갈아엎지 않음(장바구니·입력 보호)
  ['click', 'keydown', 'input', 'change'].forEach((ev) => $('#main').addEventListener(ev, () => { SWR.touched = true; }, { passive: true }));
  const cachedBoot = peek('boot');
  try {
    S.boot = cachedBoot ? await get('boot') : await net('boot', {}, ckey('boot', {}));
  } catch (e) {
    $('#main').innerHTML = `<div class="empty" style="padding-top:80px"><div class="seal" style="margin:0 auto 16px">管</div>관리국 서버에 연결하지 못했습니다.<br>${esc(e.message)}<br><br><button class="btn sm" onclick="location.reload()">다시 시도</button></div>`;
    return;
  }
  if (S.agent && !member(S.agent)) { LS.del('agent'); S.agent = null; }
  if (S.agent) { const pm = peek('me', { 요원번호: S.agent }); if (pm) { S.me = pm; refreshMe().catch(() => {}); } else { try { await refreshMe(); } catch (e) {} } }
  window.addEventListener('hashchange', () => route());
  await route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
document.addEventListener('DOMContentLoaded', start);
