/* 스토리 란 (12/29) — 요원: 월별 앨범처럼 보기 · 운영진: [스토리 관리]에서 등록·수정 · 지급·지참 목록에서 스토리 고르기 */
'use strict';
const STORY_STATES = ['대기 중', '모집 중', '진행 중', '종료'];
/* 괴현상 등급별 시나리오 내 동화율 상승폭 (2027-01-02 공지). 새 스토리는 등급을 꼭 고름 */
const STORY_GRADES = [
  ['액', '厄', '5~20%', '', '제한적인 이상현상', '존재는 하지만 인간에게 직접적인 위해가 거의 없음.'],
  ['살', '煞', '21~40%', '', '직접적인 인명 위해 가능', '일정 조건에서 사람이나 주변 환경에 영향을 미침.'],
  ['흉', '凶', '41~60%', '', '사망·실종 등 중대한 피해 발생', '부상·실종 등 명백한 피해가 발생할 가능성이 높음.'],
  ['재', '災', '61~80%', '', '지역 단위 피해 및 대규모 대응 필요', '다수의 민간인 또는 넓은 지역에 피해를 줄 수 있음.'],
  ['멸', '滅', '81~100%', '95% 이하 권장', '현실·사회 자체의 존속을 위협', '통제 실패 시 도시·사회 단위의 피해가 예상됨.']
];
const STORY_GRADE_TITLE = '괴현상 등급 안내 및 동화율 상승폭';
/** 등급 칸 목록 (스토리 화면 · 진행 신청 창 공용): 등급 · 상승폭 · 설명 두 줄 */
const storyGradeRows = () => STORY_GRADES.map((x) => `<div class="col" style="gap:2px;padding:8px 0;border-top:1px solid rgba(128,128,128,.25)"><div class="between" style="font-size:14px"><span><b>${x[0]}</b><span class="sub">(${x[1]})</span></span><span>${x[3] ? `<span class="tiny sub" style="margin-right:8px">${x[3]}</span>` : ''}<span class="mono">${x[2]}</span></span></div><span class="small" style="line-height:1.55">${x[4]}</span><span class="tiny sub" style="line-height:1.55">${x[5]}</span></div>`).join('');
const STORY_NOGRADE = '해당 없음';
const storyGrade = (g) => STORY_GRADES.find((x) => x[0] === g) || null;
const storyGradeText = (g) => { const x = storyGrade(g); return x ? `${x[0]}(${x[1]}) · 동화율 상승 ${x[2]}${x[3] ? ' (' + x[3] + ')' : ''}\n${x[4]}\n${x[5]}` : ''; };
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-gradecopy]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const txt = '✓ ' + STORY_GRADE_TITLE + '\n' + STORY_GRADES.map((x) => `- ${x[0]}(${x[1]}) · 동화율 상승 ${x[2]}${x[3] ? ' (' + x[3] + ')' : ''} : ${x[4]} / ${x[5]}`).join('\n');
  try { await navigator.clipboard.writeText(txt); toast('복사했습니다.'); } catch (err) { modal(`<h3>${STORY_GRADE_TITLE}</h3><textarea class="inp" style="min-height:220px">${esc(txt)}</textarea><div class="acts"><button class="btn" onclick="this.closest('.modal').close()">닫기</button></div>`); }
});
/* 진행자용: 모집 댓글 양식 복사 + 밴드 [스토리 공지]로 가기 (이매특별의뢰 화면과 같은 방식) */
const STORY_FORM = ['제목 : ', '괴현상 등급 : (액 / 살 / 흉 / 재 / 멸 중 하나)', '일시 : ', '요약 : ', '인원 : ', 'NPC 구인 : ', '필요·지급 귀물 : ', '특이 사항 : ', '진행 형식 : '].join('\n');
function storyHostGuide() {
  const step = (n, t, b) => `<div class="row" style="gap:10px;align-items:flex-start"><span class="mono" style="flex:none;width:22px;height:22px;border-radius:50%;background:var(--navy);color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px">${n}</span><div class="col" style="gap:2px"><b class="small">${t}</b><span class="tiny sub" style="line-height:1.6">${b}</span></div></div>`;
  const m = modal(`<h3>스토리 진행 신청</h3><div class="col" style="gap:12px">
    ${step(1, '모집 양식을 복사해 채웁니다', '괴현상 등급은 아래 안내를 보고 고르세요.')}
    <div class="col" style="gap:6px"><div class="between"><b class="small">모집 양식</b><button data-cp aria-label="모집 양식 복사" title="복사" style="border:0;background:transparent;color:var(--sub);padding:4px;cursor:pointer;line-height:0">${ICON.copy}</button></div>
    <div class="mono small" style="background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:10px 12px;line-height:1.8;white-space:pre-line">${esc(STORY_FORM)}</div></div>
    <details class="panel" style="margin:0;padding:10px 12px"><summary class="small" style="cursor:pointer"><b>${STORY_GRADE_TITLE}</b></summary><div class="col" style="gap:0;margin-top:8px">${storyGradeRows()}</div></details>
    ${step(2, '밴드 [스토리 공지]에 올립니다', '운영진과 조율한 뒤 모집 댓글로 올라가면, 앱 스토리 목록에는 운영진이 등록합니다.')}
    <a class="btn full" href="${BAND_LINK.스토리공지}" target="_blank" rel="noopener">밴드 [스토리 공지]로 가기</a></div>
    <div class="acts"><button class="btn ghost" onclick="this.closest('.modal').close()">닫기</button></div>`);
  $('[data-cp]', m).onclick = async () => { try { await navigator.clipboard.writeText(STORY_FORM); toast('양식을 복사했어요. 밴드에 붙여 넣으세요.'); } catch (e) { toast('복사가 막혀 있어요. 양식을 길게 눌러 복사해 주세요.'); } };
}
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-hostguide]'); if (b) { e.preventDefault(); storyHostGuide(); } });
const storyGradeTable = () => `<details class="panel" style="margin:0 16px 10px;padding:10px 12px"><summary class="small" style="cursor:pointer"><b>${STORY_GRADE_TITLE}</b><button data-gradecopy aria-label="괴현상 등급 안내 복사" title="복사" style="float:right;border:0;background:transparent;color:var(--sub);padding:0 4px;cursor:pointer;line-height:0">${ICON.copy}</button></summary>
  <div class="col" style="gap:0;margin-top:8px">${storyGradeRows()}</div>
  <p class="tiny sub" style="margin:8px 0 0;line-height:1.6">시나리오 한 번에 오르는 동화율은 괴현상 등급에 따라 이 범위 안에서 정해집니다.</p></details>`;
const STORY_COLOR = { '대기 중': '#15191E', '모집 중': '#A8322A', '진행 중': '#2F6B4F', '종료': '#6B7780' };
const storyBadge = (st) => `<span class="st-badge" style="background:${STORY_COLOR[st] || '#6B7780'}">${esc(st)}</span>`;
const storyMonth = (d) => (d ? `${d.slice(0, 4)}년 ${Number(d.slice(5, 7))}월` : '일정 미정');
/** 진행자 글이 멤버 이름이면 그 요원 번호 (아니면 '') */
const storyGmNo = (text) => { const v = String(text || '').trim(); if (!v) return ''; const m = (S.boot.멤버 || []).find((x) => label(x) === v || x.이름 === v || label(x).replace(/\s*\d+$/, '') === v || x.이름.replace(/\s*\d+$/, '') === v); return m ? String(m.번호) : ''; };
const storyWho = (s) => { const gm = storyGmNo(s.진행자); return (s.참여 || []).filter((no) => String(no) !== gm).map((no) => { const m = member(no); return m ? label(m) : null; }).filter(Boolean); };
const storyPosStyle = (pos) => (pos === 'contain' ? 'object-fit:contain' : `object-fit:cover;object-position:${/^\d{1,3}% \d{1,3}%$/.test(pos || '') ? pos : '50% 50%'}`);
const storySort = (list) => list.sort((a, b) => { if (!a.날짜 !== !b.날짜) return a.날짜 ? -1 : 1; return a.날짜 < b.날짜 ? 1 : a.날짜 > b.날짜 ? -1 : Number(String(b.스토리ID).replace(/\D/g, '')) - Number(String(a.스토리ID).replace(/\D/g, '')); });
const storyCover = (s) => (s.표지주소
  ? `<div class="st-cover"><img src="${esc(s.표지주소)}" alt="" loading="lazy" referrerpolicy="no-referrer" style="${storyPosStyle(s.표지위치)}" onerror="this.parentNode.classList.add('noimg');this.remove()"><span class="st-fallback serif">${esc(s.제목)}</span></div>`
  : `<div class="st-cover noimg"><span class="st-fallback serif">${esc(s.제목)}</span></div>`);
let STORY_CACHE = null;
let STORY_AT = 0;
/** 스토리 목록 (fresh가 아니면 5분 동안은 받아 둔 것을 씀) */
async function storyList(fresh) { if (!STORY_CACHE || fresh || Date.now() - STORY_AT > 300000) { STORY_CACHE = (await get('stories', {}, { fresh: !!fresh })).스토리 || []; storySort(STORY_CACHE); STORY_AT = Date.now(); } return STORY_CACHE; }
const storyMine = (s) => { const me = String(S.agent); return (s.참여 || []).map(String).includes(me) || storyGmNo(s.진행자) === me; };
const storyMD = (d) => (d ? `${Number(d.slice(5, 7))}월 ${Number(d.slice(8, 10))}일` : '');

/** 스토리 자세히 (누르면 열리는 창) */
function storyDetail(s) {
  const who = storyWho(s);
  const row = (k, v) => (v ? `<div class="st-row"><span class="k">${k}</span><span class="v">${esc(v).replace(/\n/g, '<br>')}</span></div>` : '');
  const m = modal(`${s.표지주소 ? `<div class="st-full"><img src="${esc(s.표지주소)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></div>` : ''}
    <div class="row" style="gap:8px;align-items:center;margin-top:${s.표지주소 ? 12 : 0}px">${storyBadge(s.상태)}<span class="tiny sub">${esc(s.일시 || s.날짜 || '일정 미정')}</span>${s.게시일 ? `<span class="tiny mute" style="margin-left:auto;white-space:nowrap">모집글 ${storyMD(s.게시일)}</span>` : ''}</div>
    <h3 class="serif" style="margin:8px 0 10px;font-size:20px;line-height:1.35">${esc(s.제목)}</h3>
    ${s.요약 ? `<p style="font-size:14px;line-height:1.7;margin:0 0 12px;white-space:pre-wrap">${esc(s.요약)}</p>` : ''}
    <div class="col" style="gap:0">${row('괴현상 등급', storyGradeText(s.등급))}${row('진행', s.진행자)}${row('인원', s.인원)}${row('NPC 구인', s.NPC)}${row('참여 요원', who.join(', ')).replace('class="v"', 'class="v" data-who')}</div>
    <p class="tiny sub" style="margin:10px 0 0;line-height:1.6">자세한 안내는 모집글에서 확인하세요.</p>
    <div class="col" style="gap:8px;margin-top:8px">
      ${[['모집글 보기 (밴드)', s.모집글, '모집글 링크가 아직 없습니다'], ['앨범 보기 (밴드)', s.앨범, '앨범 링크가 아직 없습니다']].map(([t, u, no]) => (u ? `<a class="btn full" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : `<span class="btn ghost full st-nolink">${no}</span>`)).join('')}
      <button class="btn ghost full" data-x>닫기</button></div>`);
  // 참여 요원 옆에 동화율 (기록된 요원만, 60% 이상 붉게)
  dongMap().then((map) => {
    const w = $('[data-who]', m); if (!w) return;
    const gm = storyGmNo(s.진행자);
    const ms = (s.참여 || []).filter((no) => String(no) !== gm).map((no) => member(no)).filter(Boolean);
    if (!ms.some((x) => map[String(x.번호)] !== undefined)) return;
    w.innerHTML = ms.map((x) => `<span style="white-space:nowrap">${esc(label(x))}${map[String(x.번호)] !== undefined ? ' ' + dongPill(map[String(x.번호)]) : ''}</span>`).join(', ');
  });
  $('[data-x]', m).onclick = () => m.close();
}

/* S60 스토리 (요원 화면) */
screen('stories', { title: '스토리' }, async ({ el }) => {
  const list = await storyList(true);
  let st = '', view = LS.get('storyView') === 'list' ? 'list' : 'album';
  const draw = () => {
    const f = list.filter((s) => (st === '내 참여' ? storyMine(s) : !st || s.상태 === st));
    const months = []; f.forEach((s) => { const k = storyMonth(s.날짜); let g = months.find((x) => x.k === k); if (!g) { g = { k, rows: [] }; months.push(g); } g.rows.push(s); });
    const cnt = (x) => list.filter((s) => s.상태 === x).length;
    el.innerHTML = `${header('스토리', 'STORY ARCHIVE', '<button class="btn ghost sm" data-hostguide style="flex:none">스토리 진행 신청</button>')}${storyGradeTable()}
      <div class="chips" style="padding:0 16px;flex-wrap:wrap"><button class="chip ${st ? '' : 'on'}" data-st="">전체 ${list.length}</button>${STORY_STATES.map((x) => `<button class="chip ${st === x ? 'on' : ''}" data-st="${x}">${x} ${cnt(x)}</button>`).join('')}${list.some(storyMine) ? `<button class="chip ${st === '내 참여' ? 'on' : ''}" data-st="내 참여">내 참여 ${list.filter(storyMine).length}</button>` : ''}</div>
      <div class="between" style="padding:8px 16px 0"><span class="tiny sub">${f.length}건</span><div class="seg"><button class="${view === 'album' ? 'on' : ''}" data-view="album">앨범</button><button class="${view === 'list' ? 'on' : ''}" data-view="list">목록</button></div></div>
      <div style="padding:0 16px 24px">${f.length ? months.map((g) => `<h2 class="date-h">${esc(g.k)} · ${g.rows.length}</h2>${view === 'list'
    ? `<div class="list">${g.rows.map((s) => `<button class="li" data-open="${esc(s.스토리ID)}" style="gap:10px"><div class="grow col" style="gap:3px;min-width:0"><span class="tt">${esc(s.제목)}</span><span class="tiny sub">${esc(s.일시 || s.날짜 || '일정 미정')}${s.진행자 ? ' · 진행 ' + esc(s.진행자) : ''}</span></div>${storyBadge(s.상태)}</button>`).join('')}</div>`
    : `<div class="st-grid">${g.rows.map((s) => `
        <button class="st-card" data-open="${esc(s.스토리ID)}">${storyCover(s)}<div class="st-meta">${storyBadge(s.상태)}<b class="st-title">${esc(s.제목)}</b><span class="tiny sub">${esc(s.일시 || s.날짜 || '일정 미정')}</span></div></button>`).join('')}</div>`}`).join('')
    : `<div class="empty">${list.length ? '해당하는 스토리가 없습니다.' : '아직 등록된 스토리가 없습니다.'}</div>`}</div>`;
    $$('[data-view]', el).forEach((b) => (b.onclick = () => { view = b.dataset.view; LS.set('storyView', view); draw(); }));
    $$('[data-st]', el).forEach((b) => (b.onclick = () => { st = b.dataset.st; draw(); }));
    $$('[data-open]', el).forEach((b) => (b.onclick = () => { const s = list.find((x) => x.스토리ID === b.dataset.open); if (s) storyDetail(s); }));
  };
  draw();
});

/** 스토리 고르기 창 → 고른 스토리(없으면 null). 모집 중·진행 중이 위에. */
async function pickStory({ title = '스토리 고르기', note = '' } = {}) {
  let list; try { list = await storyList(true); } catch (e) { fail(e); return null; }
  return new Promise((resolve) => {
    const order = list.slice().sort((a, b) => STORY_STATES.indexOf(a.상태) - STORY_STATES.indexOf(b.상태));
    const m = modal(`<h3>${esc(title)}</h3>${note ? `<p class="small sub" style="margin:0 0 8px;line-height:1.6">${note}</p>` : ''}
      <div class="list" style="max-height:56vh;overflow:auto">${order.length ? order.map((s) => `<button class="li" data-p="${esc(s.스토리ID)}"><div class="grow col" style="gap:3px;min-width:0"><span class="tt">${esc(s.제목)}</span><span class="tiny sub">${esc(s.일시 || s.날짜 || '일정 미정')}${(s.참여 || []).length ? ` · 참여 ${s.참여.length}명` : ''}</span></div>${storyBadge(s.상태)}</button>`).join('') : '<div class="empty">등록된 스토리가 없습니다.</div>'}</div>
      <div class="acts"><button class="btn ghost" data-x>취소</button></div>`);
    $('[data-x]', m).onclick = () => { m.close(); resolve(null); };
    $$('[data-p]', m).forEach((b) => (b.onclick = () => { m.close(); resolve(list.find((x) => x.스토리ID === b.dataset.p) || null); }));
  });
}

/** 모집 댓글을 붙여 넣으면 "제목 : …" 줄을 읽어 칸을 채움 */
function parseStoryPost(text) {
  const keys = [['등급', /등급$/], ['제목', /^제목$/], ['일시', /^일시$/], ['요약', /^(요약|소개)$/], ['인원', /^인원$/], ['NPC', /^NPC\s*(구인|모집)?$/i]];
  const out = {}; let cur = null;
  const src = String(text || '').replace(/\u200b/g, '');
  src.split('\n').forEach((raw) => {
    const line = raw.trim(); if (!line) return;
    const mm = line.match(/^([^:：]{1,14})\s*[:：]\s*(.*)$/);
    const hit = mm && !/^https?$/i.test(mm[1].trim()) ? keys.find((k) => k[1].test(mm[1].trim())) : null;
    if (hit) { cur = hit[0]; out[cur] = out[cur] ? out[cur] + '\n' + mm[2].trim() : mm[2].trim(); }
    else if (mm && !/^https?$/i.test(mm[1].trim())) cur = null;   // 다른 항목(귀물·특이 사항 등)은 읽지 않음 — 자세한 내용은 모집글 링크에서
    else if (cur === '요약' && !/^[-※*]/.test(line)) out[cur] = (out[cur] ? out[cur] + '\n' : '') + line;
  });
  // 일시에서 날짜 뽑기 (예: 11월 7일, 12/25, 25일)
  const now = new Date(), nowM = now.getMonth() + 1;
  const yearFor = (mo, y0) => { if (y0) return y0; let y = now.getFullYear(); if (mo - nowM > 6) y -= 1; if (nowM - mo > 6) y += 1; return y; };
  const ymd = (y, mo, da) => `${y}-${String(mo).padStart(2, '0')}-${String(da).padStart(2, '0')}`;
  // 모집글 올린 날: 댓글 끝의 "12월 16일 오후 6:31" (맨 마지막에 나온 것)
  const pm = [...src.matchAll(/(?:(\d{4})년\s*)?(\d{1,2})월\s*(\d{1,2})일\s*(?:오전|오후)\s*\d{1,2}:\d{2}/g)].pop();
  if (pm) out.게시일 = ymd(yearFor(Number(pm[2]), pm[1] ? Number(pm[1]) : 0), Number(pm[2]), Number(pm[3]));
  // 일시에서 날짜: "11월 7일", "2026년 12월 (20, 21 일 중 택)", "12/25", 달이 없으면("25일 밤 9시") 모집글 올린 달
  const t = out.일시 || '';
  const yy = (t.match(/(\d{4})\s*년/) || [])[1];
  const mm2 = t.match(/(\d{1,2})\s*월/), sl = t.match(/(\d{1,2})\s*\/\s*(\d{1,2})/);
  let mo = mm2 ? Number(mm2[1]) : sl ? Number(sl[1]) : out.게시일 ? Number(out.게시일.slice(5, 7)) : 0;
  const rest = mm2 ? t.slice(mm2.index + mm2[0].length) : t;
  const dm = sl && !mm2 ? [0, sl[2]] : rest.match(/(\d{1,2})\s*(?:일|,|\)|~|-)/) || rest.match(/(\d{1,2})/);
  const da = dm ? Number(dm[1]) : 0;
  if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31) { let y = yy ? Number(yy) : out.게시일 && !mm2 && !sl ? Number(out.게시일.slice(0, 4)) : yearFor(mo, 0); if (!yy && out.게시일 && ymd(y, mo, da) < out.게시일 && mo < Number(out.게시일.slice(5, 7))) y += 1; out.날짜 = ymd(y, mo, da); }
  // 맨 윗줄이 "청명 이관 26요원 / …"처럼 글쓴이면 진행자 후보로
  const first = (src.split('\n').map((x) => x.trim()).filter(Boolean)[0] || '').split('/')[0].replace(/요원\s*$/, '').trim();
  if (first && !/[:：]/.test(first) && typeof storyGmNo === 'function' && storyGmNo(first)) out.진행자 = label(member(storyGmNo(first)));
  return out;
}

/* S92 스토리 관리 (운영진) */
screen('admin/stories', { title: '스토리 관리', admin: true }, async ({ el }) => {
  let list = (await storyList(true)).slice();
  const reload = async () => { list = (await storyList(true)).slice(); draw(); };
  /** 저장 결과를 목록에 바로 반영 (다시 불러오지 않음) */
  const put = (st) => { if (!st) return reload(); const i = list.findIndex((x) => x.스토리ID === st.스토리ID); if (i >= 0) list[i] = st; else list.push(st); storySort(list); STORY_CACHE = list.slice(); draw(); };
  const edit = (s0) => {
    const s = Object.assign({ 스토리ID: '', 게시일: '', 제목: '', 날짜: '', 일시: '', 상태: '모집 중', 진행자: '', 요약: '', 인원: '', NPC: '', 귀물: '', 주의: '', 형식: '', 참여: [], 모집글: '', 앨범: '', 표지주소: '' }, s0 || {});
    const who = new Set((s.참여 || []).map(String)); let img = '', wipe = false, state = s.상태, grade = s.등급 || '', pos = s.표지위치 || '50% 50%';
    const fld = (k, lab, ph = '', area = false) => `<label class="fld">${lab}${area ? `<textarea class="inp" data-f="${k}" rows="3" placeholder="${esc(ph)}">${esc(s[k] || '')}</textarea>` : `<input class="inp" data-f="${k}" placeholder="${esc(ph)}" value="${esc(s[k] || '')}">`}</label>`;
    const m = modal(`<h3>${s.스토리ID ? '스토리 수정' : '새 스토리'}</h3>
      <div class="col" style="gap:12px">
        <details class="panel" style="margin:0;padding:10px 12px"${s.스토리ID ? '' : ' open'}><summary class="small" style="cursor:pointer"><b>모집 댓글 붙여 넣어 자동으로 채우기</b></summary>
          <textarea class="inp" data-paste rows="5" placeholder="제목 : …&#10;일시 : …&#10;요약 : …&#10;인원 : …" style="margin-top:8px"></textarea>
          <button class="btn ghost sm" data-fill style="margin-top:8px">아래 칸 채우기</button></details>
        ${fld('제목', '제목 (필수)')}
        <div class="col" style="gap:6px"><span class="small sub">상태</span><div class="seg" style="align-self:stretch">${STORY_STATES.map((x) => `<button type="button" class="${state === x ? 'on' : ''}" data-state="${x}" style="flex:1">${x}</button>`).join('')}</div></div>
        <div class="col" style="gap:6px"><span class="small sub">괴현상 등급 (${s.스토리ID ? '지난 스토리는 비워 둬도 됩니다' : '필수'}) · 동화율 상승폭</span><div class="chips" style="flex-wrap:wrap">${STORY_GRADES.map((x) => `<button type="button" class="chip ${grade === x[0] ? 'on' : ''}" data-grade="${x[0]}">${x[0]}(${x[1]}) ${x[2]}</button>`).join('')}<button type="button" class="chip ${grade === STORY_NOGRADE ? 'on' : ''}" data-grade="${STORY_NOGRADE}">${STORY_NOGRADE}</button></div></div>
        <label class="fld">날짜 (월별 분류에 씁니다. 미정이면 비워 두세요)<input class="inp" type="date" data-f="날짜" value="${esc(s.날짜 || '')}"></label>
        ${fld('일시', '일시 (보이는 글)', '예: 12월 25일 (금) 밤 9시 ~')}
        <label class="fld">모집글 올린 날 (작게 표시됩니다. 몰라도 됩니다)<input class="inp" type="date" data-f="게시일" value="${esc(s.게시일 || '')}"></label>
        <div class="col" style="gap:6px"><span class="small sub">진행자</span><div class="row" style="gap:8px"><input class="inp" data-f="진행자" placeholder="멤버에서 고르거나 직접 입력" value="${esc(s.진행자 || '')}" style="flex:1;min-width:0"><button type="button" class="btn ghost sm" data-gm>멤버에서 고르기</button></div></div>
        ${fld('요약', '간단 설명', '', true)}
        ${fld('인원', '인원', '예: 4명')}${fld('NPC', 'NPC 구인', '예: 1~2명')}
        ${fld('모집글', '모집글 링크 (밴드 게시글·댓글 주소)', 'https://band.us/…')}${fld('앨범', '앨범 링크 (밴드 앨범 주소)', 'https://band.us/…')}
        ${s.스토리ID ? `<div class="col" style="gap:6px"><span class="small sub">확정된 참여 요원 (<b data-wc>${who.size}</b>명) · 지급할 때 자동으로 체크됩니다. 진행자는 빼고 고릅니다.</span>
          ${TEAMS.map((t) => `<div class="chips" style="flex-wrap:wrap"><span class="tiny sub" style="align-self:center;width:28px">${t}</span>${S.boot.멤버.filter((x) => x.팀 === t).map((x) => `<button type="button" class="chip sm ${who.has(String(x.번호)) ? 'on' : ''}" data-w="${esc(x.번호)}">${esc(x.이름.split(' ')[0])}</button>`).join('')}</div>`).join('')}</div>`
    : '<span class="tiny sub" style="line-height:1.6">참여 요원은 확정된 뒤에 이 스토리를 다시 열어 추가합니다.</span>'}
        <div class="col" style="gap:6px"><span class="small sub">표지 그림 (없으면 제목 카드로 보입니다)</span>
          <div data-prevwrap style="${s.표지주소 ? '' : 'display:none'}"><div class="st-cover st-edit" data-prev>${s.표지주소 ? `<img src="${esc(s.표지주소)}" referrerpolicy="no-referrer" draggable="false" style="${storyPosStyle(pos)}">` : ''}</div>
            <span class="tiny sub" style="line-height:1.6;display:block;margin-top:6px">위 네모가 목록 카드에 보이는 모양입니다. <b>그림을 끌어서</b> 보일 부분을 맞추세요. 카드를 누르면 열리는 창에서는 그림 전체가 보입니다.</span>
            <div class="chips" style="margin-top:6px"><button type="button" class="chip sm ${pos === 'contain' ? 'on' : ''}" data-fit>자르지 않고 전체 넣기</button><button type="button" class="chip sm" data-center>가운데로</button></div></div>
          <div class="row" style="gap:8px"><label class="btn ghost sm" style="display:inline-flex;align-items:center;cursor:pointer">그림 고르기<input type="file" accept="image/*" data-file style="display:none"></label>${s.표지주소 ? '<button type="button" class="btn ghost sm" data-wipe>표지 지우기</button>' : ''}</div></div>
      </div>
      <div class="acts">${s.스토리ID ? '<button class="btn ghost" data-del style="color:#A8322A">지우기</button>' : ''}<button class="btn ghost" data-x>취소</button><button class="btn" data-save style="flex:1">저장</button></div>`);
    m.dataset.locked = '1';
    const val = (k) => $(`[data-f="${k}"]`, m).value;
    $$('[data-state]', m).forEach((b) => (b.onclick = () => { state = b.dataset.state; $$('[data-state]', m).forEach((c) => c.classList.toggle('on', c === b)); }));
    $$('[data-grade]', m).forEach((b) => (b.onclick = () => { grade = grade === b.dataset.grade ? '' : b.dataset.grade; $$('[data-grade]', m).forEach((c) => c.classList.toggle('on', c.dataset.grade === grade)); }));
    /** 진행자는 참여 요원 칩에서 숨기고 목록에서도 뺌 */
    const syncGm = () => { const gm = storyGmNo(val('진행자')); if (gm) who.delete(gm); $$('[data-w]', m).forEach((b) => { b.style.display = b.dataset.w === gm ? 'none' : ''; b.classList.toggle('on', who.has(b.dataset.w)); }); const wc = $('[data-wc]', m); if (wc) wc.textContent = who.size; };
    $$('[data-w]', m).forEach((b) => (b.onclick = () => { const no = b.dataset.w; who.has(no) ? who.delete(no) : who.add(no); b.classList.toggle('on', who.has(no)); $('[data-wc]', m).textContent = who.size; }));
    $('[data-f="진행자"]', m).addEventListener('input', syncGm); syncGm();
    $('[data-fill]', m).onclick = () => { const p = parseStoryPost($('[data-paste]', m).value); if (p.진행자 && val('진행자').trim()) delete p.진행자; const ks = Object.keys(p); if (!ks.length) return toast('"제목 : …" 같은 줄을 찾지 못했습니다.'); ks.forEach((k) => { const i = $(`[data-f="${k}"]`, m); if (i) i.value = p[k]; }); if (p.등급) { const g = (String(p.등급).match(/[액살흉재멸]/) || [])[0]; if (g) { grade = g; $$('[data-grade]', m).forEach((c) => c.classList.toggle('on', c.dataset.grade === grade)); } } syncGm(); toast(`${ks.length}칸을 채웠습니다. 확인하고 고쳐 주세요.`); };
    const prev = $('[data-prev]', m), wrap = $('[data-prevwrap]', m);
    const applyPos = () => { const im = $('img', prev); if (im) im.style.cssText = storyPosStyle(pos); $('[data-fit]', m).classList.toggle('on', pos === 'contain'); };
    // 그림 끌어서 위치 맞추기 (가로·세로 0~100%)
    let drag = null;
    prev.addEventListener('pointerdown', (e) => { if (!$('img', prev)) return; if (pos === 'contain') pos = '50% 50%'; const [x, y] = pos.split(' ').map((v) => parseFloat(v)); drag = { sx: e.clientX, sy: e.clientY, x, y }; prev.setPointerCapture(e.pointerId); e.preventDefault(); });
    prev.addEventListener('pointermove', (e) => { if (!drag) return; const r = prev.getBoundingClientRect(); const nx = Math.max(0, Math.min(100, drag.x - ((e.clientX - drag.sx) / r.width) * 100)); const ny = Math.max(0, Math.min(100, drag.y - ((e.clientY - drag.sy) / r.height) * 100)); pos = `${Math.round(nx)}% ${Math.round(ny)}%`; applyPos(); });
    const endDrag = () => { drag = null; }; prev.addEventListener('pointerup', endDrag); prev.addEventListener('pointercancel', endDrag);
    $('[data-fit]', m).onclick = () => { pos = pos === 'contain' ? '50% 50%' : 'contain'; applyPos(); };
    $('[data-center]', m).onclick = () => { pos = '50% 50%'; applyPos(); };
    $('[data-gm]', m).onclick = async () => { const a = await pickAgent({ title: '진행자 고르기' }); if (a) { $('[data-f="진행자"]', m).value = label(a); syncGm(); } };
    $('[data-file]', m).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { img = await shrinkImage(f, 900); wipe = false; pos = '50% 50%'; prev.innerHTML = `<img src="${img}" draggable="false" style="${storyPosStyle(pos)}">`; wrap.style.display = ''; applyPos(); } catch (x) { toast('그림을 읽지 못했습니다.'); } };
    const wp = $('[data-wipe]', m); if (wp) wp.onclick = () => { wipe = true; img = ''; prev.innerHTML = ''; wrap.style.display = 'none'; toast('저장하면 표지가 지워집니다.'); };
    $('[data-x]', m).onclick = () => m.close();
    const del = $('[data-del]', m); if (del) del.onclick = async () => { if (!(await confirmBox({ title: '스토리를 지웁니다', body: esc(s.제목), ok: '지우기', danger: true }))) return; try { await AP('admin.story.remove', { 스토리ID: s.스토리ID }); m.close(); toast('지웠습니다.'); list = list.filter((x) => x.스토리ID !== s.스토리ID); STORY_CACHE = list.slice(); draw(); } catch (e) { fail(e); } };
    $('[data-save]', m).onclick = async () => {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();   // 한글 입력 중인 마지막 글자까지 확정
      await new Promise((r) => setTimeout(r, 60));
      if (!val('제목').trim()) return toast('제목을 적어 주세요.');
      if (!s.스토리ID && !grade) return toast('괴현상 등급을 골라 주세요.');
      syncGm();
      const body = { 스토리ID: s.스토리ID, 상태: state, 등급: grade, 참여: [...who] }; ['제목', '날짜', '게시일', '일시', '진행자', '요약', '인원', 'NPC', '모집글', '앨범'].forEach((k) => { body[k] = val(k).trim(); });
      if (img) body.이미지 = img; if (wipe) body.표지지움 = true; body.표지위치 = pos;
      const sv = $('[data-save]', m); sv.disabled = true; sv.textContent = img ? '그림 올리는 중…' : '저장 중…';
      try { const r = await AP('admin.story.save', body); m.close(); toast('저장했습니다.'); put(r.스토리); } catch (e) { sv.disabled = false; sv.textContent = '저장'; fail(e); }
    };
  };
  const picked = new Set();
  const setState = async (ids, state) => { try { const r = await AP('admin.story.state', { 스토리IDs: ids, 상태: state }); (r.스토리 || []).forEach((st) => { const i2 = list.findIndex((x) => x.스토리ID === st.스토리ID); if (i2 >= 0) list[i2] = st; }); STORY_CACHE = list.slice(); picked.clear(); toast(`${(r.스토리 || []).length}건을 "${state}"(으)로 바꿨습니다.`); draw(); } catch (e) { fail(e); draw(); } };
  const draw = () => {
    [...picked].forEach((id) => { if (!list.some((x) => x.스토리ID === id)) picked.delete(id); });
    el.innerHTML = `${header('스토리 관리', 'OPERATIONS / STORY')}
      <div class="panel col" style="gap:8px"><button class="btn full" data-new>새 스토리 등록</button>
        <span class="tiny sub" style="line-height:1.6">모집 댓글을 붙여 넣으면 제목·일시·요약·인원·NPC 구인이 자동으로 채워집니다. 여러 개를 체크하면 아래에서 상태를 한 번에 바꿉니다.</span></div>
      <div style="padding:10px 16px ${picked.size ? 150 : 32}px">${list.length ? `<div class="between" style="padding:0 2px 8px"><span class="small sub">전체 ${list.length}건 · ${STORY_STATES.map((x) => `${x} ${list.filter((y) => y.상태 === x).length}`).join(' · ')}</span><button class="chip sm" data-all>${picked.size === list.length ? '전체 해제' : '전체 선택'}</button></div>
        <div class="list">${list.map((s) => `<div class="li" style="gap:10px;align-items:center"><input type="checkbox" class="usechk" data-pk="${esc(s.스토리ID)}" ${picked.has(s.스토리ID) ? 'checked' : ''}><button class="grow col" data-edit="${esc(s.스토리ID)}" style="gap:3px;min-width:0;background:none;border:0;text-align:left;padding:0"><span class="tt">${esc(s.제목)}</span><span class="tiny sub">${esc(storyMonth(s.날짜))} · ${esc(s.일시 || '일시 미정')}${storyWho(s).length ? ` · 참여 ${storyWho(s).length}명` : ''}${s.모집글 ? '' : ' · 모집글 링크 없음'}${s.앨범 ? '' : ' · 앨범 링크 없음'}</span></button>
        ${storyBadge(s.상태)}</div>`).join('')}</div>` : '<div class="empty">아직 등록된 스토리가 없습니다.</div>'}</div>
      ${picked.size ? `<div class="cartbar" style="flex-wrap:wrap;gap:8px"><span><b>${picked.size}</b>건 선택</span><span class="row" style="gap:6px">${STORY_STATES.map((x) => `<button class="btn light sm" data-set="${x}">${x}</button>`).join('')}</span></div>` : ''}`;
    $('[data-new]', el).onclick = () => edit(null);
    $$('[data-edit]', el).forEach((b) => (b.onclick = () => edit(list.find((x) => x.스토리ID === b.dataset.edit))));
    $$('[data-pk]', el).forEach((c) => (c.onchange = () => { c.checked ? picked.add(c.dataset.pk) : picked.delete(c.dataset.pk); const y = window.scrollY; draw(); window.scrollTo(0, y); }));
    const all = $('[data-all]', el); if (all) all.onclick = () => { if (picked.size === list.length) picked.clear(); else list.forEach((x) => picked.add(x.스토리ID)); draw(); };
    $$('[data-set]', el).forEach((b) => (b.onclick = () => setState([...picked], b.dataset.set)));
  };
  draw();
});

/** 지참 목록용: 스토리 제목 적기 + 모집 중·진행 중 스토리에서 고르기 → 제목(취소는 null) */
function storyTitlePrompt(value) {
  return new Promise((resolve) => {
    const m = modal(`<h3>스토리 지참 목록</h3><div style="font-size:14px;line-height:1.6;margin-bottom:10px">가려는 스토리를 고르거나 제목을 직접 적어 주세요. 목록 맨 위에 들어갑니다.</div>
      <div class="chips" data-sl style="flex-wrap:wrap;margin-bottom:8px"><span class="tiny sub">스토리 목록을 불러오는 중…</span></div>
      <input class="inp" placeholder="스토리 제목" value="${esc(value || '')}">
      <div class="acts"><button class="btn ghost" data-no>취소</button><button class="btn" data-yes>목록 만들기</button></div>`);
    const inp = $('input', m);
    $('[data-no]', m).onclick = () => { m.close(); resolve(null); };
    $('[data-yes]', m).onclick = () => { m.close(); resolve(inp.value); };
    inp.onkeydown = (e) => { if (e.key === 'Enter') { m.close(); resolve(inp.value); } };
    storyList(false).then((list) => {
      const box = $('[data-sl]', m); if (!box) return;
      const open = list.filter((x) => x.상태 !== '종료');
      box.innerHTML = open.length ? open.map((x) => `<button type="button" class="chip sm" data-t="${esc(x.제목)}">${esc(x.제목)}</button>`).join('') : '';
      if (!open.length) box.style.display = 'none';
      $$('[data-t]', box).forEach((b) => (b.onclick = () => { inp.value = b.dataset.t; $$('[data-t]', box).forEach((c) => c.classList.toggle('on', c === b)); }));
    }).catch(() => { const box = $('[data-sl]', m); if (box) box.style.display = 'none'; });
  });
}
