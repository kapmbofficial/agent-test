/* 운영자 화면 (폰 우선) — 공용 계정, 임운택·신해원 요원증의 [운영진 전환]으로만 들어옴 */
'use strict';
const A = (action, p) => get(action, adminParams(p));
const AP = (action, p) => post(action, adminParams(p));

/** 운영 기록의 동작 이름을 우리말로 (모르는 동작은 그대로 보여 줌) */
const OP_LABEL = { grant: '포인트 지급', gift: '선물 지급', cancel: '서류 취소', 'dong.save': '동화율 변경', 'event.save': '이벤트 저장', 'settings.save': '설정 변경', 'imae.done': '이매 의뢰 완성 처리',
  'ladder.close': '사다리 판 해산', 'ladder.start': '사다리 판 대신 시작', 'member.add': '멤버 추가', 'member.remove': '멤버 내보내기', 'member.save': '멤버 정보 수정', rebuild: '요약 다시 계산',
  'photo.upload': '사진 올리기', loadtest: '동시 접속 시험', ext: '확장 설정 변경', 'rules.set': '규칙 변경', 'x.rules.set': '규칙 변경', verify: '운영 코드 확인', 'story.save': '스토리 등록·수정', 'people.checked': '인물 명부 댓글 확인', 'story.paid': '스토리 보상 지급 표시', 'story.remove': '스토리 지우기', 'story.state': '스토리 상태 변경', 'lore.save': '설정 자료 등록·수정', 'lore.remove': '설정 자료 지우기', 'people.save': '인물 명부 등록·수정', 'people.remove': '인물 명부 지우기', 'pet.save': '반려 신수 정보 저장', migrate0102: '명칭 일괄 변경 (반려 신수·씻김 주악)', 'depot.move': '팀 창고 물건 옮기기' };
/** 스토리 번호(ST13) 대신 제목으로. 목록을 아직 못 받았거나 지워진 스토리면 '스토리' */
function opStory(id) { const st = (typeof STORY_CACHE !== 'undefined' && STORY_CACHE ? STORY_CACHE : []).find((x) => String(x.스토리ID) === String(id)); return st ? st.제목 : '스토리'; }
/** 운영 기록 나누기: 요원의 포인트·물건·신분에 닿는 '운영 업무'와, 앱 자료·설정을 손보는 '앱 관리' */
const OP_WORK = ['grant', 'gift', 'cancel', 'dong.save', 'imae.done', 'member.add', 'member.remove', 'member.save', 'ladder.close', 'ladder.start', 'story.paid', 'depot.move'];
function opKind(a) { return OP_WORK.includes(String(a || '').trim().replace(/^admin\./, '')) ? '운영 업무' : '앱 관리'; }
function opLabel(a) { const k = String(a || '').trim(); return OP_LABEL[k] || OP_LABEL[k.replace(/^admin\./, '')] || k; }
/** 대상: 사다리 동작이면 "n번 판", 멤버·지급·선물·동화율 동작이면 요원 번호를 이름으로, 나머지는 그대로 */
function opTarget(t, act) { const k = String(t === null || t === undefined ? '' : t).trim(); if (!k) return ''; const a = String(act || '').replace(/^admin\./, '');
  if (/^ladder\./.test(a)) return /^\d+$/.test(k) ? k + '번 판' : k;
  if (/^(story|lore|people|pet)\./.test(a)) return k.split(/\s*,\s*/).map((x) => (/^ST\d+$/.test(x) ? opStory(x) : /^(CS|NP|IT)\d+$/.test(x) ? '' : x)).filter(Boolean).join(', ');   // 번호(ST13·CS3·NP4·IT126)는 보여 주지 않음
  if (!/^(member\.|grant|gift|dong\.|imae\.)/.test(a)) return k;
  return k.split(/\s*,\s*/).map((x) => { const m = member(x), left = (window.OP_LEFT || {})[x]; return m ? label(m) : left ? left + ' (나간 요원)' : x; }).join(', '); }

/* S90 운영 홈 */
screen('admin', { title: '운영 홈', admin: true }, async ({ el }) => {
  const [h] = await Promise.all([A('admin.home'), storyList(false).catch(() => [])]);   // 운영 기록에 스토리 제목을 쓰려고 목록도 같이 받음
  window.OP_LEFT = h.이름표 || window.OP_LEFT || {};
  el.innerHTML = `${header('운영 홈', 'OPERATIONS')}
    <div class="panel" style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px">${[['오늘 기록', h.오늘기록수], ['오늘 취소', h.오늘취소수], ['모집 중 사다리', h.모집중사다리], ['진행 중 귀전', h.진행중귀전], ['제작 중 이매', h.제작중이매]].map(([k, v]) => `<div class="col" style="gap:2px"><span class="small sub">${k}</span><b class="mono" style="font-size:22px">${v}</b></div>`).join('')}</div>
    ${h.자동실행 ? `<div class="panel col" style="gap:8px"><h2 style="margin:0">자동 처리 상태</h2>${[['주간 포인트 지급', '매주 토요일 0시 · 직급별 주간 포인트를 전원에게 지급', h.자동실행.주간정상, h.자동실행.주간시각 || h.자동실행.주간, '이번 주 치 지급됨', '이번 주 치 아직 안 됨'], ['날짜 넘김 처리', '매일 0시 · 하루 1회 제한 풀기, 안 끝난 귀전 판 자동 받기, 5명이 안 찬 사다리 판 환불', h.자동실행.자정정상, h.자동실행.자정시각 || h.자동실행.자정, '오늘 치 처리됨', '오늘 치 아직 안 됨']].map(([k, d, ok, at, y, nn]) => `<div class="col" style="gap:1px"><div class="between small"><span><span class="teamdot" style="background:${ok ? '#4C9A5F' : '#C8453A'}"></span> <b>${k}</b></span><span class="${ok ? 'sub' : 'minus'}">${ok ? y : nn}${at ? ` · ${esc(String(at).slice(5, 16))}` : ''}</span></div><span class="tiny sub" style="padding-left:14px;line-height:1.5">${d}</span></div>`).join('')}<span class="tiny sub" style="line-height:1.6">초록불이면 정상입니다. 빨간불이어도 누군가 앱을 한 번 쓰면 그때 바로 처리됩니다. 한참 지나도 빨간불이면 앱 담당에게 알려 주세요.</span></div>` : ''}
    <div data-storycheck></div>
    <div data-storypay></div>
    ${ADMIN_MENU.map((g) => `<div class="sec"><div class="t"><h2>${g.title}</h2></div><div class="grid4">${g.items.filter((it) => it[1] !== 'admin').map(([n, hh, k]) => `<a class="ico" href="#${hh}"><span class="b" style="background:#7A1F1A">${svg(ICO[k])}</span><span class="l">${esc(n)}</span></a>`).join('')}</div></div>`).join('')}
    <div class="panel"><div class="between" style="align-items:center"><h2 style="margin:0">최근 운영 기록</h2><a class="btn ghost sm" href="#admin/log">전체 보기</a></div>${h.최근운영.length ? h.최근운영.map((x) => `<div class="between small" style="padding:4px 0;gap:10px"><span><b>${esc(opLabel(x.동작))}</b>${opTarget(x.대상, x.동작) ? ` · ${esc(opTarget(x.대상, x.동작))}` : ''}</span><span class="sub" style="white-space:nowrap">${esc(x.일시)}</span></div>`).join('') : '<span class="small sub">없음</span>'}</div>
    ${h.미접속 && h.미접속.length ? `<div class="panel col"><h2>최근 ${esc((S.boot.설정 || {}).미접속_알림일 || 7)}일 앱 활동 없음 · ${h.미접속.length}명</h2><div class="small" style="line-height:1.9">${h.미접속.map((x) => `${esc(x.이름)} <span class="tiny sub">${x.마지막 ? '마지막 ' + esc(x.마지막.slice(5)) : '기록 없음'}</span>`).join('<br>')}</div><span class="tiny sub">앱을 열어 홈이나 화면을 본 날을 셉니다(12/20부터 기록).</span></div>` : ''}
    <div class="panel col"><button class="btn ghost full" data-rebuild>요약 다시 계산</button><button class="btn ghost full" onclick="S.adminMode=false;LS.set('adminMode',false);go('id')">요원으로 돌아가기</button></div>`;
  // 일시가 지났는데 아직 "모집 중"·"진행 중"인 스토리 알림
  storyList(true).then((ls) => { const box = $('[data-storycheck]', el); if (!box) return; const d = new Date(); const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const late = (ls || []).filter((x) => x.날짜 && x.날짜 < today && x.상태 !== '종료'); if (!late.length) return;
    box.innerHTML = `<div class="panel col" style="gap:6px;border-color:#C8453A"><div class="between" style="align-items:center"><h2 style="margin:0">스토리 상태 확인 필요 · ${late.length}건</h2><a class="btn ghost sm" href="#admin/stories">스토리 관리</a></div><span class="tiny sub">날짜가 지났는데 아직 종료가 아닌 스토리입니다.</span>${late.map((x) => `<div class="between small" style="gap:10px"><span>${esc(x.제목)}</span><span class="sub" style="white-space:nowrap">${esc(x.상태)} · ${storyMD(x.날짜)}</span></div>`).join('')}</div>`;
  }).catch(() => {});
  // 종료했는데 보상을 지급한 표시가 없는 스토리 알림 (지급 표시는 운영진 공용, 서버에 저장)
  const drawPay = async () => { const box = $('[data-storypay]', el); if (!box) return;
    const [ls, pm] = await Promise.all([storyList(true), get('admin.story.paidmap', adminParams({}), { fresh: true })]);
    const paid = (pm && pm.지급) || {}; const due = (ls || []).filter((x) => x.상태 === '종료' && !paid[x.스토리ID]);
    if (!due.length) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="panel col" style="gap:6px;border-color:#C8453A"><div class="between" style="align-items:center"><h2 style="margin:0">스토리 보상 지급 확인 · ${due.length}건</h2><a class="btn ghost sm" href="#admin/grant">운영진 지급</a></div><span class="tiny sub">종료된 스토리 중 보상을 지급한 기록이 없는 것입니다. [스토리에서 고르기]로 지급하면 자동으로 사라지고, 다른 방법으로 이미 지급했다면 [지급 완료]를 눌러 주세요.</span>${due.map((x) => `<div class="between small" style="gap:10px;align-items:center"><span>${esc(x.제목)} <span class="tiny sub">${x.날짜 ? storyMD(x.날짜) : ''}</span></span><button class="btn ghost sm" data-paid="${esc(x.스토리ID)}" style="white-space:nowrap">지급 완료</button></div>`).join('')}</div>`;
    $$('[data-paid]', box).forEach((b) => { b.onclick = async () => { b.disabled = true; try { await AP('admin.story.paid', { 스토리ID: b.dataset.paid, 지급: true }); toast('지급 완료로 표시했습니다.'); drawPay(); } catch (e) { b.disabled = false; fail(e); } }; });
  };
  drawPay().catch(() => {});
  // 인물 명부: 밴드 댓글을 확인한 지 15일이 넘으면 한 번 물어봄 (확인일은 운영진 공용, 서버에 저장)
  (async () => {
    const d = new Date(); const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const days = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
    const mem = LS.get('peopleCheck') || {};
    if (mem.미룸 === today) return;                                     // 오늘은 "다음에"를 눌렀음
    if (mem.확인일 && days(mem.확인일, today) < 15) return;              // 아직 15일 전 → 서버에 묻지 않음
    const r = await get('admin.people.check', adminParams({}), { fresh: true });
    if (!r || !r.확인일) return;
    if (days(r.확인일, today) < 15) { LS.set('peopleCheck', { 확인일: r.확인일 }); return; }
    if (location.hash.replace('#', '') !== 'admin') return;
    const ok = await confirmBox({ title: '인물 명부 댓글 확인', body: `밴드 인물 설정 글의 댓글을 마지막으로 확인한 지 ${days(r.확인일, today)}일이 지났습니다.<br><span class="small sub">새로 붙은 내용이 있으면 [설정 자료 관리 → 인물 명부]에서 해당 인물의 "추가 기록" 칸에 적어 주세요. [확인했어요]를 누르면 두 운영진 모두 15일 뒤에 다시 알려 드립니다.</span><br><a class="btn ghost sm" style="margin-top:8px" href="https://band.us/band/104334278/media/81766078375" target="_blank" rel="noopener">밴드 글 열기</a>`, ok: '확인했어요', cancel: '다음에' });
    if (!ok) { LS.set('peopleCheck', { 확인일: r.확인일, 미룸: today }); return; }
    const done = await AP('admin.people.checked', {});
    LS.set('peopleCheck', { 확인일: done.확인일 }); toast('확인일을 오늘로 기록했습니다');
  })().catch(() => {});
  $('[data-rebuild]', el).onclick = async () => { try { const r = await AP('admin.rebuild'); toast(`${r.다시계산}명 다시 계산 · 합계 ${P(r.합계잔액)}`); } catch (e) { fail(e); } };
});

/* S90-2 운영 기록 전체 (누가 · 언제 · 무엇을 · 자세한 내용) + 운영자별 "여기까지 봤어요" 선 */
function opDetail(x) {
  const c = x.내용 || {}, a = String(x.동작 || '').replace(/^admin\./, '');
  const nm = (no) => { const m = member(no), left = (window.OP_LEFT || {})[String(no)]; return m ? label(m) : left ? left + ' (나간 요원)' : no + '번(나간 요원)'; };
  const sign = (n) => (n > 0 ? '+' : '−') + fmt(Math.abs(n));
  const L = [];
  try {
    if (a === 'grant' && Array.isArray(c.대상)) {
      const amts = [...new Set(c.대상.map((t) => Number(t.금액)))];
      L.push(amts.length === 1 && c.대상.length > 1 ? `${c.대상.length}명에게 각 ${sign(amts[0])}P — ${c.대상.map((t) => nm(t.번호)).join(', ')}` : c.대상.map((t) => `${nm(t.번호)} ${sign(Number(t.금액))}P`).join(', '));
      if (c.항목 || c.메모) L.push([c.항목, c.메모].filter(Boolean).join(' · '));
    } else if (a === 'dong.save' && Array.isArray(c.변경)) {
      L.push(c.변경.map((t) => `${nm(t.번호)} ${t.지움 ? '표시 지움' : t.증감 !== undefined ? sign(Number(t.증감)) + '%p' : '→ ' + t.값 + '%'}`).join(', '));
      if (c.사유) L.push('사유: ' + c.사유);
    } else if (a === 'gift') { L.push([c.대상 !== undefined && c.대상 !== '' ? String(c.대상).split(/\s*,\s*/).map(nm).join(', ') + '에게' : '', c.품목 ? c.품목 + (Number(c.수량) > 1 ? ' ×' + c.수량 : '') : ''].filter(Boolean).join(' ')); if (c.메모) L.push(c.메모);
    } else if (a === 'people.save' || a === 'people.remove') { L.push([c.이름, c.소속, c.팀번호 && c.팀번호 + '팀'].filter(Boolean).join(' · '));
    } else if (a === 'story.save' || a === 'story.remove' || a === 'lore.save' || a === 'lore.remove') { L.push([c.제목, c.상태, c.분류].filter(Boolean).join(' · '));
    } else if (a === 'story.state') { L.push(`${(c.스토리IDs || []).map(opStory).join(', ') || (c.스토리IDs || []).length + '건'} → ${c.상태 || ''}`);
    } else if (a === 'story.paid') { L.push(`${opStory(c.스토리ID || x.대상)} · ${c.지급 === false || c.지급 === 'false' ? '지급 완료 표시를 풀었습니다' : '보상 지급 완료로 표시했습니다'}`);
    } else if (a === 'pet.save') { L.push([c.이름 || '이름 미정', c.종, c.단계, (c.번호 || c.요원번호) && '주인 ' + nm(c.번호 || c.요원번호)].filter(Boolean).join(' · ')); const more = [c.입양일 && '입양 ' + c.입양일, c.부화일 && '부화 ' + c.부화일, c.성장일 && '성장 ' + c.성장일, c.그림단계 && c.그림단계 + ' 단계 그림 올림'].filter(Boolean).join(' · '); if (more) L.push(more);
    } else if (a === 'member.add') { L.push([c.이름, c.팀 && c.팀 + '팀', c.직급, c.가입일 && '가입 ' + c.가입일].filter(Boolean).join(' · '));
    } else if (a === 'member.remove') { L.push(c.이름 ? (c.팀 ? c.팀 + ' ' : '') + c.이름 : nm(c.번호 || x.대상));
    } else if (a === 'member.save') { L.push([c.이름 || nm(c.번호 || x.대상), c.팀 && c.팀 + '팀', c.직급, c.동화율 !== undefined && c.동화율 !== '' && '동화율 ' + c.동화율 + '%'].filter(Boolean).join(' · '));
    } else if (a === 'depot.move') { L.push(`${(c.소지품IDs || []).length}개 → ${c.받는요원 ? nm(c.받는요원) : (c.받는팀 || '') + '팀 창고'}${c.사유 ? ' · ' + c.사유 : ''}`);
    } else if (a === 'imae.done') { L.push(c.이름 || c.소지품ID || '');
    } else if (/^ladder\./.test(a)) { L.push((c.판번호 || x.대상) + '번 판');
    } else if (a === 'cancel') { L.push([c.발급번호 || x.대상, c.사유 && '사유: ' + c.사유].filter(Boolean).join(' · '));
    } else if (a === 'settings.save' && c.값 && typeof c.값 === 'object') { L.push(Object.keys(c.값).map((k) => `${k} = ${String(c.값[k]).slice(0, 40)}`).join(', '));
    }
    if (!L.length) {   // 모르는 동작: 들어 있는 값을 그대로 풀어서
      const flat = (v) => (v === null || v === undefined ? '' : v === true ? '예' : v === false ? '아니오' : typeof v === 'object' ? JSON.stringify(v).replace(/[{}"\[\]]/g, '').replace(/,/g, ', ') : String(v));
      const parts = Object.keys(c).map((k) => { const v = flat(c[k]); return v ? (k === '스토리ID' ? `스토리: ${opStory(v)}` : `${k}: ${k === '번호' || k === '대상번호' || k === '받는요원' ? nm(v) : v}`) : ''; }).filter(Boolean);
      if (parts.length) L.push(parts.join(' · ').slice(0, 240)); else if (x.대상) L.push(opTarget(x.대상, x.동작));
    }
  } catch (e) { if (x.대상) L.push(String(x.대상)); }
  return L.filter(Boolean);
}
screen('admin/log', { title: '운영 기록', admin: true }, async ({ el }) => {
  const r = await A('admin.oplog');
  try { await storyList(false); } catch (e) { /* 제목을 못 받아도 기록은 보여 줌 */ }
  window.OP_LEFT = r.이름표 || {};
  const rows = r.기록, seen = Number(r.봄) || 0, me = String(S.agent);
  const fresh = rows.filter((x) => x.줄 > seen);
  const freshOthers = fresh.filter((x) => String(x.누구) !== me).length;
  let who = '', q = '', kind = ['운영 업무', '앱 관리'].includes(LS.get('oplogKind')) ? LS.get('oplogKind') : '';
  const people = [...new Set(rows.map((x) => String(x.누구)).filter(Boolean))];
  const whoName = (x) => (String(x.누구) === me ? '나' : (x.누구이름 || (x.누구 ? x.누구 + '번' : '운영진')).replace(/\s*\d+$/, ''));
  const item = (x) => { const d = opDetail(x);
    return `<div class="li" style="align-items:flex-start;gap:10px${x.줄 > seen ? ';border-left:3px solid #A8322A' : ''}"><div class="grow col" style="gap:3px;min-width:0">
      <div class="between" style="gap:8px;align-items:baseline"><span class="tt">${esc(opLabel(x.동작))}</span><span class="tiny sub" style="flex:none;white-space:nowrap">${esc(whoName(x))} · ${esc(x.일시)}</span></div>
      ${d.map((t) => `<span class="ss" style="line-height:1.55;white-space:normal;word-break:keep-all">${esc(t)}</span>`).join('')}</div></div>`; };
  const seenLine = `<div class="row" style="gap:10px;align-items:center;padding:12px 2px"><span style="flex:1;height:1px;background:#A8322A"></span><b class="small" style="color:#A8322A">여기까지 봤어요</b><span style="flex:1;height:1px;background:#A8322A"></span></div>`;
  const body = () => {
    const f = rows.filter((x) => (!kind || opKind(x.동작) === kind) && (!who || String(x.누구) === who) && (!q || (opLabel(x.동작) + ' ' + opDetail(x).join(' ') + ' ' + x.일시).includes(q)));
    if (!f.length) return '<p class="small sub" style="padding:16px 2px">기록이 없습니다.</p>';
    let html = '', open = false, lineDone = !seen || !fresh.length;
    f.forEach((x) => {
      if (!lineDone && x.줄 <= seen) { if (open) { html += '</div>'; open = false; } html += seenLine; lineDone = true; }
      if (!open) { html += '<div class="list">'; open = true; }
      html += item(x);
    });
    return html + (open ? '</div>' : '');
  };
  el.innerHTML = `${header('운영 기록', 'OPERATIONS / LOG')}
    <div class="panel col" style="gap:10px">
      <span class="small" style="line-height:1.6">${fresh.length ? `<b style="color:#A8322A">새 기록 ${fresh.length}건</b>${freshOthers !== fresh.length ? ` <span class="sub">(다른 운영자 ${freshOthers}건)</span>` : ''} · 빨간 선 위쪽이 지난번 확인 뒤에 생긴 일입니다.` : '지난번 확인 뒤로 새 기록이 없습니다.'}</span>
      <span class="tiny sub" style="line-height:1.6">이 화면을 열면 지금 맨 위까지 본 것으로 적어 둡니다. 다음에 열면 선이 그 자리로 옮겨져 있습니다. 운영자마다 따로 기억합니다. 최근 ${rows.length}건 · 최신부터.</span>
      <div class="chips">${[['', '전체'], ['운영 업무', '운영 업무'], ['앱 관리', '앱 관리']].map(([k, t]) => `<button class="chip sm ${kind === k ? 'on' : ''}" data-kind="${k}">${t} ${k ? rows.filter((x) => opKind(x.동작) === k).length : rows.length}</button>`).join('')}</div>
      <span class="tiny sub" style="line-height:1.6">운영 업무 = 포인트 지급·선물·취소·동화율·멤버·이매 완성·사다리 판·스토리 보상 표시. 앱 관리 = 스토리·설정 자료·인물 명부·반려 신수 자료와 설정 손보기.</span>
      ${people.length > 1 ? `<div class="chips"><button class="chip sm on" data-who="">전체</button>${people.map((n) => `<button class="chip sm" data-who="${esc(n)}">${esc(n === me ? '내가 한 일' : (rows.find((x) => String(x.누구) === n).누구이름 || n + '번').replace(/\s*\d+$/, ''))}</button>`).join('')}</div>` : ''}
      <input class="inp" data-q placeholder="찾기 (요원 이름, 메모, 날짜 12-28 등)">
    </div>
    <div data-body style="padding:0 16px 40px">${body()}</div>`;
  const redraw = () => { $('[data-body]', el).innerHTML = body(); };
  $$('[data-who]', el).forEach((b) => (b.onclick = () => { who = b.dataset.who; $$('[data-who]', el).forEach((c) => c.classList.toggle('on', c === b)); redraw(); }));
  $$('[data-kind]', el).forEach((b) => (b.onclick = () => { kind = b.dataset.kind; LS.set('oplogKind', kind); $$('[data-kind]', el).forEach((c) => c.classList.toggle('on', c === b)); redraw(); }));
  $('[data-q]', el).oninput = (e) => { q = e.target.value.trim(); redraw(); };
  if (rows.length && rows[0].줄 > seen) A('admin.oplog', { 봄: rows[0].줄 }).catch(() => {});
});

/* S91 멤버·직급 (사진 올리기 없음 · 인원 수 표시 · 여러 명 한 번에 내보내기) */
screen('admin/members', { title: '멤버', admin: true }, async ({ el }) => {
  let multi = false; const sel = new Set(); // 여러 명 내보내기: 고른 번호
  const draw = async () => {
    const r = await A('admin.members');
    const bar = () => { const b = $('[data-outgo]', el), c = $('[data-outn]', el); if (c) c.textContent = sel.size; if (b) b.disabled = !sel.size; };
    el.innerHTML = `${header('멤버·직급', 'OPERATIONS / MEMBERS')}
      <div class="panel col" style="gap:10px"><div class="between"><span class="small sub">전체 인원</span><b class="mono" style="font-size:22px">${r.멤버.length}명</b></div>
        <div class="small sub" style="line-height:1.7">${TEAMS.map((t) => `<span class="teamdot" style="background:${teamColor(t)}"></span> ${t} ${r.멤버.filter((m) => m.팀 === t).length}명`).join(' · ')}</div>
        <div class="row" style="gap:8px"><button class="btn grow" data-add>멤버 추가</button><button class="btn ${multi ? '' : 'ghost'} grow" data-multi>여러 명 내보내기</button></div>
        ${multi ? '<span class="tiny sub" style="line-height:1.6">내보낼 요원을 체크한 뒤 아래 [내보내기]를 누르세요. 운영진 요원은 여기서 고를 수 없습니다.</span>' : ''}</div>
      ${TEAMS.map((t) => { const ms = r.멤버.filter((m) => m.팀 === t); return `<div style="padding:0 16px"><h2 class="date-h"><span class="teamdot" style="background:${teamColor(t)}"></span> ${t} <span class="tiny sub">${ms.length}명</span></h2><div class="list">${ms.map((m) => { const body = `${photo(m, 'sm')}<div class="grow col" style="gap:2px"><span class="tt">${esc(m.이름)} ${m.운영진 ? '<span class="tiny" style="color:#7A1F1A">운영진</span>' : ''}</span><span class="ss">${esc(m.직급)} · No.${esc(m.번호)} · 가입 ${esc(m.가입일)}${m.동화율 !== null && m.동화율 !== undefined ? ` · 동화율 ${m.동화율}%` : ''}</span></div>`;
        return multi ? `<label class="li" style="gap:10px;cursor:${m.운영진 ? 'default' : 'pointer'};${m.운영진 ? 'opacity:.45' : ''}"><input type="checkbox" class="usechk" data-out="${esc(m.번호)}" ${sel.has(m.번호) ? 'checked' : ''} ${m.운영진 ? 'disabled' : ''}>${body}</label>` : `<button class="li" data-m="${esc(m.번호)}">${body}</button>`; }).join('')}</div></div>`; }).join('')}
      ${r.직급변경.length ? `<div class="panel"><h2>직급 변경 이력</h2>${r.직급변경.map((x) => `<div class="small">${esc(x.이름)} · ${esc(x.이전)} → ${esc(x.이후)} (${esc(x.변경일)})</div>`).join('')}</div>` : ''}
      ${multi ? `<div style="height:120px"></div><div class="cartbar"><span><b data-outn>${sel.size}</b>명 선택</span><button class="btn light sm" data-outgo ${sel.size ? '' : 'disabled'} style="color:#A8322A">내보내기</button></div>` : ''}`;
    $('[data-add]', el).onclick = () => edit(null);
    $('[data-multi]', el).onclick = () => { multi = !multi; sel.clear(); draw(); };
    $$('[data-m]', el).forEach((b) => (b.onclick = () => edit(r.멤버.find((m) => m.번호 === b.dataset.m))));
    $$('[data-out]', el).forEach((c) => (c.onchange = () => { c.checked ? sel.add(c.dataset.out) : sel.delete(c.dataset.out); bar(); }));
    const og = $('[data-outgo]', el); if (og) og.onclick = async () => {
      const ms = r.멤버.filter((m) => sel.has(m.번호) && !m.운영진); if (!ms.length) return;
      if (!(await confirmBox({ title: `${ms.length}명을 내보낼까요?`, body: `${ms.map((m) => esc(m.이름)).join(', ')}<br><span class="small sub">멤버 탭에서 줄이 지워집니다. 기록은 남고, 같은 번호로 다시 추가하면 누적이 복구됩니다.</span>`, ok: `${ms.length}명 내보내기`, danger: true }))) return;
      const failed = []; let done = 0;
      for (const m of ms) { try { await AP('admin.member.remove', { 번호: m.번호 }); done += 1; } catch (e) { failed.push(`${m.이름}: ${(e && e.message) || e}`); } }
      multi = false; sel.clear(); S.boot = await get('boot');
      if (failed.length) modal(`<h3>${done}명 내보냄 · ${failed.length}명은 실패</h3><div class="col small" style="gap:6px;line-height:1.6">${failed.map((x) => `<div>${esc(x)}</div>`).join('')}</div><div class="acts"><button class="btn" onclick="this.closest('.modal').close()">확인</button></div>`); else toast(`${done}명을 내보냈습니다.`);
      draw();
    };
  };
  const edit = (m) => {
    const md = modal(`<h3>${m ? esc(m.이름) + ' 수정' : '멤버 추가'}</h3><div class="col">
      <label class="fld">이름 (밴드 표기, 예: 임운택 33)<input class="inp" data-f="이름" value="${esc(m ? m.이름 : '')}"></label>
      <label class="fld">팀<select class="inp" data-f="팀">${TEAMS.map((t) => `<option ${m && m.팀 === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="fld">직급<select class="inp" data-f="직급">${['팀장', '선임 요원', '요원'].map((t) => `<option ${(m ? m.직급 : '요원') === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      ${m ? '<label class="fld">직급 변경일 (직급을 바꿀 때만, 다음 주간 포인트부터 반영)<input class="inp" type="date" data-f="직급변경일"></label>' : ''}
      <label class="fld">가입일<input class="inp" type="date" data-f="가입일" value="${esc(m ? m.가입일 : '')}"></label>
      ${m ? `<label class="fld">동화율 (%) · 비우면 표시 안 함<input class="inp" type="number" min="0" max="100" data-f="동화율" value="${m.동화율 === null || m.동화율 === undefined ? '' : esc(m.동화율)}"></label>` : ''}
      ${m ? '' : '<span class="tiny sub">추가하면 고정 번호가 자동으로 붙고 시작 포인트 150P가 기록됩니다.</span>'}
      </div><div class="acts">${m ? '<button class="btn ghost" data-del style="color:var(--red)">내보내기</button>' : ''}<button class="btn ghost" data-x>닫기</button><button class="btn" data-ok>저장</button></div>`);
    const val = (k) => ($(`[data-f="${k}"]`, md) || {}).value;
    $('[data-x]', md).onclick = () => md.close();
    $('[data-ok]', md).onclick = async () => {
      try {
        if (m) {
          const p = { 번호: m.번호, 이름: val('이름'), 팀: val('팀'), 가입일: val('가입일') };
          if (val('동화율') !== '' && Number(val('동화율')) !== m.동화율) p.동화율 = Number(val('동화율'));
          if (val('직급') !== m.직급) { p.직급 = val('직급'); if (val('직급변경일')) p.직급변경일 = val('직급변경일'); }
          await AP('admin.member.save', p);
        } else await AP('admin.member.add', { 이름: val('이름'), 팀: val('팀'), 직급: val('직급'), 가입일: val('가입일') });
        md.close(); S.boot = await get('boot'); toast('저장했습니다.'); draw();
      } catch (e) { fail(e); }
    };
    const del = $('[data-del]', md); if (del) del.onclick = async () => {
      if (!(await confirmBox({ title: `${m.이름}을(를) 내보낼까요?`, body: '멤버 탭에서 줄이 지워집니다. 기록은 남고, 같은 번호로 다시 추가하면 누적이 복구됩니다.', ok: '내보내기', danger: true }))) return;
      try { await AP('admin.member.remove', { 번호: m.번호 }); md.close(); S.boot = await get('boot'); draw(); } catch (e) { fail(e); }
    };
  };
  await draw();
});
/* S91-2 동화율 한 번에 고치기 (팀별 전원 · 값으로 바꾸기 / 더하기·빼기 · 미리보기 → 한 번에 저장) */
screen('admin/dong', { title: '동화율 관리', admin: true }, async ({ el }) => {
  let mode = 'delta';          // delta: 더하기·빼기(기본 · 스토리 뒤 정산용), set: 값으로 바꾸기
  let list = [];               // 서버 멤버 목록
  const vals = {};             // set: 번호 → 입력한 값(문자열)
  const wipe = new Set();      // set: 표시 지우기(빈칸)로 고른 번호
  const picked = new Set();    // delta: 체크한 번호 (한꺼번에 더할 대상)
  const ds = {};               // delta: 번호 → 그 요원에게 더하거나 뺄 값 (사람마다 다르게 가능)
  let delta = '';              // delta: 더하거나 뺄 값(문자열)
  let memo = '';
  const cur = (m) => (m.동화율 === null || m.동화율 === undefined ? null : Number(m.동화율));
  const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
  const show = (v) => (v === null ? '<span class="sub">표시 안 함</span>' : `<b class="mono" style="${v >= 60 ? 'color:#A8322A' : ''}">${v}%</b>`);
  /** 더하기·빼기 줄의 "지금 → 바뀔 값" 글 */
  const nowText = (m) => { const c = cur(m), d = Math.round(Number(ds[m.번호])); return `${esc(m.직급)} · ${show(c)}${d && !isNaN(d) ? ` <span class="sub">→</span> ${show(clamp((c === null ? 0 : c) + d))} <span class="tiny sub">(${d > 0 ? '+' : '−'}${Math.abs(d)})</span>` : ''}`; };
  const rowRefresh = (no) => { const m = list.find((x) => String(x.번호) === String(no)); const n = $(`[data-now="${no}"]`, el); if (m && n) n.innerHTML = nowText(m); const i = $(`[data-dv="${no}"]`, el); if (i && document.activeElement !== i) i.value = ds[no] ? ds[no] : ''; bar(); };
  /** 지금 입력대로라면 바뀌는 것들: [{m, before, after, send}] */
  const changes = () => {
    const out = [];
    list.forEach((m) => {
      const before = cur(m);
      if (mode === 'set') {
        if (wipe.has(m.번호)) { if (before !== null) out.push({ m, before, after: null, send: { 번호: m.번호, 지움: true } }); return; }
        const raw = String(vals[m.번호] === undefined ? '' : vals[m.번호]).trim();
        if (raw === '' || isNaN(Number(raw))) return;
        const after = clamp(Number(raw));
        if (after !== before) out.push({ m, before, after, send: { 번호: m.번호, 값: after } });
      } else {
        const d = Math.round(Number(ds[m.번호]));
        if (!d || isNaN(d)) return;
        const after = clamp((before === null ? 0 : before) + d);
        if (after !== before) out.push({ m, before, after, send: { 번호: m.번호, 증감: Math.round(d) } });
      }
    });
    return out;
  };
  const bar = () => {
    const n = changes().length, b = $('[data-preview]', el);
    if (b) { b.disabled = !n; b.textContent = n ? `${n}명 미리보기 → 저장` : '바꿀 값을 넣어 주세요'; }
  };
  const draw = () => {
    el.innerHTML = `${header('동화율 관리', 'OPERATIONS / ASSIMILATION')}
      <div class="panel col" style="gap:10px">
        <div class="seg" style="align-self:stretch"><button class="${mode === 'set' ? 'on' : ''}" data-mode="set" style="flex:1">값으로 바꾸기</button><button class="${mode === 'delta' ? 'on' : ''}" data-mode="delta" style="flex:1">더하기·빼기</button></div>
        ${mode === 'set'
    ? '<span class="small sub" style="line-height:1.6">바꿀 요원 칸에만 새 값을 적습니다. 빈칸은 그대로 둡니다. [지우기]를 누르면 그 요원은 동화율이 표시되지 않습니다.</span>'
    : `<span class="small sub" style="line-height:1.6">요원마다 더하거나 뺄 값을 따로 넣을 수 있습니다(−5 · +5 버튼이나 칸에 직접). 여러 명에게 같은 값을 줄 때는 체크하고 아래에서 한꺼번에 더하세요. 한꺼번에 더한 뒤 사람별로 더 고쳐도 됩니다. 동화율이 없던 요원은 0%에서 시작합니다.</span>
          <div class="row" style="gap:8px;align-items:center"><input class="inp" type="number" inputmode="numeric" data-delta placeholder="예: 10 또는 -5" value="${esc(delta)}" style="flex:1">
          <span class="small sub">%p</span><button class="btn sm" data-apply>체크한 요원에게 더하기</button></div>
          <div class="chips"><button class="chip sm" data-clear style="margin-left:auto">증감 모두 지우기</button><button class="chip sm" data-all>${picked.size === list.length && list.length ? '전체 해제' : '전체 선택'}</button></div>`}
        <label class="fld">사유 메모 (동화율 기록에 남습니다)<input class="inp" data-memo maxlength="100" placeholder="예: 12/22 스토리 '선로 아래 그림자' 반영" value="${esc(memo)}"></label>
        <button class="btn ghost sm" data-log style="align-self:flex-start">변경 기록 보기</button>
      </div>
      <div style="padding:0 16px 150px">${TEAMS.map((t) => {
    const ms = list.filter((m) => m.팀 === t); if (!ms.length) return '';
    return `<h2 class="date-h between"><span><span class="teamdot" style="background:${teamColor(t)}"></span> ${t}</span>${mode === 'delta' ? `<button class="chip sm" data-team="${t}">${ms.every((m) => picked.has(m.번호)) ? '팀 해제' : '팀 전체'}</button>` : ''}</h2><div class="list">${ms.map((m) => {
      const c = cur(m);
      return mode === 'set'
        ? `<div class="li" style="gap:8px"><div class="grow col" style="gap:2px;min-width:0"><span class="tt">${esc(m.이름)}</span><span class="ss">${esc(m.직급)} · 지금 ${show(c)}</span></div>
            ${wipe.has(m.번호) ? '<span class="small sub" style="width:76px;text-align:center">지움</span>' : `<input class="inp" type="number" inputmode="numeric" min="0" max="100" data-v="${esc(m.번호)}" value="${esc(vals[m.번호] === undefined ? '' : vals[m.번호])}" placeholder="—" style="width:76px;padding:9px 8px;text-align:center">`}
            <button class="chip sm ${wipe.has(m.번호) ? 'on' : ''}" data-wipe="${esc(m.번호)}" ${c === null && !wipe.has(m.번호) ? 'disabled style="opacity:.35"' : ''}>${wipe.has(m.번호) ? '되돌리기' : '지우기'}</button></div>`
        : `<div class="li" style="gap:8px"><input type="checkbox" class="usechk" data-pick="${esc(m.번호)}" ${picked.has(m.번호) ? 'checked' : ''}><div class="grow col" style="gap:2px;min-width:0"><span class="tt">${esc(m.이름)}</span><span class="ss" data-now="${esc(m.번호)}">${nowText(m)}</span></div>
            <div class="row" style="gap:4px;flex:none"><button class="chip sm" data-step="-5" data-no="${esc(m.번호)}">−5</button><input class="inp" type="number" inputmode="numeric" data-dv="${esc(m.번호)}" value="${esc(ds[m.번호] ? ds[m.번호] : '')}" placeholder="±" style="width:58px;padding:9px 4px;text-align:center"><button class="chip sm" data-step="5" data-no="${esc(m.번호)}">+5</button></div></div>`;
    }).join('')}</div>`;
  }).join('')}</div>
      <div class="cartbar"><span class="small">저장 전에 바뀌는 값을 보여 줍니다</span><button class="btn light sm" data-preview disabled>바꿀 값을 넣어 주세요</button></div>`;
    $$('[data-mode]', el).forEach((b) => (b.onclick = () => { mode = b.dataset.mode; draw(); }));
    $('[data-memo]', el).oninput = (e) => { memo = e.target.value; };
    $$('[data-v]', el).forEach((i) => (i.oninput = () => { vals[i.dataset.v] = i.value; bar(); }));
    $$('[data-wipe]', el).forEach((b) => (b.onclick = () => { const no = b.dataset.wipe; wipe.has(no) ? wipe.delete(no) : wipe.add(no); draw(); }));
    const di = $('[data-delta]', el); if (di) di.oninput = () => { delta = di.value; };
    $$('[data-dv]', el).forEach((i) => (i.oninput = () => { ds[i.dataset.dv] = Number(i.value) || 0; rowRefresh(i.dataset.dv); }));
    $$('[data-step]', el).forEach((b) => (b.onclick = () => { const no = b.dataset.no; ds[no] = (Number(ds[no]) || 0) + Number(b.dataset.step); rowRefresh(no); }));
    const ap = $('[data-apply]', el); if (ap) ap.onclick = () => { const d = Math.round(Number(delta)); if (!d || isNaN(d)) return toast('더하거나 뺄 값을 넣어 주세요.'); if (!picked.size) return toast('요원을 체크해 주세요.'); const y = window.scrollY; picked.forEach((no) => { ds[no] = (Number(ds[no]) || 0) + d; }); draw(); window.scrollTo(0, y); toast(`${picked.size}명에게 ${d > 0 ? '+' : '−'}${Math.abs(d)}을(를) 더했습니다. 저장 전에 사람별로 더 고칠 수 있어요.`, 3000); };
    const cl = $('[data-clear]', el); if (cl) cl.onclick = () => { Object.keys(ds).forEach((k) => delete ds[k]); draw(); };
    $$('[data-d]', el).forEach((b) => (b.onclick = () => { delta = b.dataset.d; draw(); }));
    $$('[data-pick]', el).forEach((c) => (c.onchange = () => { c.checked ? picked.add(c.dataset.pick) : picked.delete(c.dataset.pick); bar(); const a = $('[data-all]', el); if (a) a.textContent = picked.size === list.length ? '전체 해제' : '전체 선택'; }));
    $$('[data-team]', el).forEach((b) => (b.onclick = () => { const ms = list.filter((m) => m.팀 === b.dataset.team); const all = ms.every((m) => picked.has(m.번호)); ms.forEach((m) => (all ? picked.delete(m.번호) : picked.add(m.번호))); draw(); }));
    const all = $('[data-all]', el); if (all) all.onclick = () => { if (picked.size === list.length) picked.clear(); else list.forEach((m) => picked.add(m.번호)); draw(); };
    $('[data-preview]', el).onclick = preview;
    $('[data-log]', el).onclick = showLog;
    bar();
  };
  /** 동화율 변경 기록: 언제 · 누구 · 몇 → 몇 · 사유 (최근 200줄, 같은 시각·사유는 한 묶음) */
  const showLog = async () => {
    let rows;
    try { rows = (await A('admin.dong.log')).기록; } catch (e) { return fail(e); }
    let q = '';
    const pv = (v) => (v === null || v === undefined ? '없음' : v + '%');
    const diff = (r) => { if (r.이후 === null) return '표시 지움'; const d = r.이후 - (r.이전 === null ? 0 : r.이전); return (d > 0 ? '+' : '−') + Math.abs(d); };
    const body = () => {
      const f = rows.filter((r) => !q || (r.이름 + ' ' + r.사유).includes(q));
      if (!f.length) return '<p class="small sub" style="padding:14px 0">기록이 없습니다.</p>';
      const groups = [];
      f.forEach((r) => { const k = String(r.일시).slice(0, 16) + '|' + r.사유; const g = groups[groups.length - 1]; if (g && g.k === k) g.rows.push(r); else groups.push({ k, 일시: r.일시, 사유: r.사유, rows: [r] }); });
      return groups.map((g) => `<div style="padding:10px 0;border-bottom:1px solid var(--line)">
        <div class="between" style="gap:8px;align-items:baseline"><b style="font-size:14px">${esc(g.사유 || '사유 메모 없음')}</b><span class="tiny sub" style="flex:none">${esc(g.일시)} · ${g.rows.length}명</span></div>
        ${g.rows.map((r) => `<div class="between" style="font-size:14px;padding:3px 0"><span>${esc(r.이름)}</span><span class="mono">${pv(r.이전)} <span class="sub">→</span> ${pv(r.이후)} <span class="tiny sub">(${diff(r)})</span></span></div>`).join('')}</div>`).join('');
    };
    const md = modal(`<h3>동화율 변경 기록</h3>
      <span class="small sub" style="line-height:1.6">최근 ${rows.length}건 · 최신부터. 한 번에 저장한 변경은 한 묶음으로 보입니다.</span>
      <input class="inp" data-lq placeholder="요원 이름이나 사유로 찾기" style="margin-top:8px">
      <div data-lb style="max-height:56vh;overflow:auto;margin:6px -4px 0;padding:0 4px">${body()}</div>
      <div class="acts"><button class="btn" data-x>닫기</button></div>`);
    $('[data-x]', md).onclick = () => md.close();
    $('[data-lq]', md).oninput = (e) => { q = e.target.value.trim(); $('[data-lb]', md).innerHTML = body(); };
  };
  const preview = () => {
    const ch = changes(); if (!ch.length) return;
    const over = ch.filter((x) => x.after !== null && x.after >= 60 && !(x.before !== null && x.before >= 60)).length;
    const md = modal(`<h3>${ch.length}명의 동화율을 바꿉니다</h3>
      <div class="col" style="gap:0;max-height:52vh;overflow:auto;margin:0 -4px;padding:0 4px">${TEAMS.map((t) => {
    const rows = ch.filter((x) => x.m.팀 === t); if (!rows.length) return '';
    return `<span class="tiny sub" style="margin-top:10px"><span class="teamdot" style="background:${teamColor(t)}"></span> ${t}</span>${rows.map((x) => `<div class="between" style="padding:7px 0;border-bottom:1px solid var(--line);font-size:14px"><span>${esc(x.m.이름)}</span><span>${show(x.before)} <span class="sub">→</span> ${show(x.after)}</span></div>`).join('')}`;
  }).join('')}</div>
      <div class="small sub" style="line-height:1.6;margin-top:10px">${memo.trim() ? `사유: ${esc(memo.trim())}<br>` : '사유 메모 없음<br>'}${over ? `<span style="color:#A8322A">60% 이상이 되는 ${over}명에게는 도원경 방문 안내가 한 번 뜹니다.</span>` : ''}</div>
      <div class="acts"><button class="btn ghost" data-x>돌아가기</button><button class="btn" data-ok>저장</button></div>`);
    $('[data-x]', md).onclick = () => md.close();
    $('[data-ok]', md).onclick = async () => {
      try {
        const r = await AP('admin.dong.save', { 변경: ch.map((x) => x.send), 사유: memo.trim() });
        md.close(); list = r.멤버; Object.keys(vals).forEach((k) => delete vals[k]); wipe.clear(); picked.clear(); delta = ''; Object.keys(ds).forEach((k) => delete ds[k]);
        toast(`${r.변경.length}명의 동화율을 바꿨습니다.`); draw();
      } catch (e) { fail(e); }
    };
  };
  list = (await A('admin.members')).멤버;
  draw();
});

/** 사진을 브라우저에서 줄여 dataURL로 */
function shrinkImage(file, max) {
  return new Promise((res, rej) => {
    const r = new FileReader(); r.onerror = rej;
    r.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.85)); }; im.onerror = rej; im.src = r.result; };
    r.readAsDataURL(file);
  });
}

/* S92 운영진 지급 (포인트 · 선물 · 이매 완성) */
const GRANT_ITEMS = ['스토리 참여', '까메오', '시나리오 기획·진행', '창작 설정 채택', '메인 스토리 보고서', '이벤트 순위', '이월 조정', '기타'];
screen('admin/grant', { title: '운영진 지급', admin: true }, async ({ el }) => {
  let mode = 'point'; const sel = new Set(); let same = true; let memoV = '', itemV = '', storyV = '', storyObj = null, gmDone = false;
  const draw = async () => {
    const im = mode === 'imae' ? await A('admin.imae.list') : null;
    el.innerHTML = `${header('운영진 지급', 'OPERATIONS / GRANT')}<div class="chips" style="padding:0 16px"><button class="chip ${mode === 'point' ? 'on' : ''}" data-mode="point">포인트</button><button class="chip ${mode === 'gift' ? 'on' : ''}" data-mode="gift">선물</button><button class="chip ${mode === 'imae' ? 'on' : ''}" data-mode="imae">이매 완성</button></div>
    ${mode === 'imae' ? `<div style="padding:10px 16px">${im.제작중.length ? `<div class="list">${im.제작중.map((x) => `<div class="li"><div class="grow col" style="gap:2px"><span class="tt">${esc(x.이름)}</span><span class="ss">${esc(label(x.요원))} · ${esc(x.받은일시)}${x.메모 ? ' · ' + esc(x.메모) : ''}</span></div><button class="btn sm" data-done="${esc(x.소지품ID)}" data-n="${esc(x.이름)}">완성</button></div>`).join('')}</div>` : '<div class="empty">제작 중인 의뢰가 없습니다.</div>'}</div>` : `
    <div class="panel col" style="gap:8px"><button class="btn ghost full" data-story>스토리에서 고르기 (참여 요원·메모 자동)</button>${storyV ? `<span class="small sub" style="line-height:1.5">고른 스토리: <b>${esc(storyV)}</b> · ${gmDone ? '진행자가 체크되었습니다. 금액을 넣어 주세요.' : '참여 요원이 체크되었습니다. 필요하면 더하거나 빼세요.'}</span>` : ''}</div>
    <div class="panel col"><b>받는 요원 (${sel.size}명)</b>${TEAMS.map((t) => `<div class="col" style="gap:4px"><div class="between"><span class="small"><span class="teamdot" style="background:${teamColor(t)}"></span> ${t}</span><button class="btn ghost sm" data-all="${t}">팀 전체</button></div>
      <div class="chips">${S.boot.멤버.filter((m) => m.팀 === t).map((m) => `<button class="chip ${sel.has(m.번호) ? 'on' : ''}" data-s="${esc(m.번호)}">${esc(m.이름.split(' ')[0])}</button>`).join('')}</div></div>`).join('')}</div>
    <div class="panel col">${mode === 'point' ? `<label class="fld">항목<select class="inp" data-item>${GRANT_ITEMS.map((x) => `<option>${x}</option>`).join('')}</select></label>
      <div class="seg" style="align-self:flex-start"><button class="${same ? 'on' : ''}" data-same="1">모두 같게</button><button class="${same ? '' : 'on'}" data-same="0">사람마다 따로</button></div>
      ${same ? '<label class="fld">금액 (회수는 음수)<input class="inp mono" type="number" data-amt step="1"></label>' : [...sel].map((no) => `<label class="fld">${esc(label(member(no)))}<input class="inp mono" type="number" data-each="${esc(no)}" step="1"></label>`).join('')}`
      : `<label class="fld">품목 (공작소 품목 이름이나 직접 입력)<input class="inp" data-gift list="gmlist"><datalist id="gmlist"></datalist></label><label class="fld">수량<input class="inp" type="number" data-qty value="1" min="1"></label>`}
      <label class="fld">메모<input class="inp" data-memo maxlength="100"></label><button class="btn full" data-go>${mode === 'point' ? '미리보기 → 지급' : '선물하기'}</button></div>`}`;
    $$('[data-mode]', el).forEach((b) => (b.onclick = () => { mode = b.dataset.mode; draw(); }));
    const mi = $('[data-memo]', el); if (mi) { mi.value = memoV; mi.oninput = () => { memoV = mi.value; }; }
    const ii = $('[data-item]', el); if (ii) { if (itemV) ii.value = itemV; ii.onchange = () => { itemV = ii.value; }; }
    const sb = $('[data-story]', el); if (sb) sb.onclick = async () => { const st = await pickStory({ title: '어느 스토리 보상인가요?', note: '고르면 참여 요원이 체크되고 메모에 스토리 제목이 들어갑니다.' }); if (!st) return; sel.clear(); (st.참여 || []).forEach((no) => { if (member(no)) sel.add(String(no)); }); storyV = st.제목; storyObj = st; gmDone = false; memoV = `${st.제목} ${mode === 'point' ? '스토리 참여 보상' : '스토리 지급'}`.slice(0, 100); if (mode === 'point') itemV = '스토리 참여'; draw(); if (!(st.참여 || []).length) toast('이 스토리에는 참여 요원이 아직 등록되어 있지 않습니다.'); };
    $$('[data-s]', el).forEach((b) => (b.onclick = () => { sel.has(b.dataset.s) ? sel.delete(b.dataset.s) : sel.add(b.dataset.s); draw(); }));
    $$('[data-all]', el).forEach((b) => (b.onclick = () => { const ms = S.boot.멤버.filter((m) => m.팀 === b.dataset.all); const allOn = ms.every((m) => sel.has(m.번호)); ms.forEach((m) => (allOn ? sel.delete(m.번호) : sel.add(m.번호))); draw(); }));
    $$('[data-same]', el).forEach((b) => (b.onclick = () => { same = b.dataset.same === '1'; draw(); }));
    $$('[data-done]', el).forEach((b) => (b.onclick = async () => { const nm = await promptBox({ title: '완성 처리', body: '완성품 이름을 확인해 주세요 (그대로 두어도 됩니다).', value: b.dataset.n }); if (nm === null) return; try { await AP('admin.imae.done', { 소지품ID: b.dataset.done, 이름: nm }); toast('완성 처리했습니다. 요원에게 알림이 갑니다.'); draw(); } catch (e) { fail(e); } }));
    const dl = $('#gmlist', el); if (dl) get('catalog', { 상점: '공작소' }).then((c) => { dl.innerHTML = c.품목.map((x) => `<option value="${esc(x.이름)}">`).join(''); }).catch(() => {});
    const go2 = $('[data-go]', el); if (go2) go2.onclick = async () => {
      if (!sel.size) return toast('받는 요원을 골라 주세요.');
      const memo = $('[data-memo]', el).value;
      if (mode === 'point') {
        const item = $('[data-item]', el).value;
        const targets = [...sel].map((no) => ({ 번호: no, 금액: parseInt(same ? $('[data-amt]', el).value : $(`[data-each="${no}"]`, el).value, 10) }));
        if (targets.some((t) => !Number.isFinite(t.금액) || t.금액 === 0)) return toast('금액을 모두 적어 주세요.');
        const body = `<div class="list">${targets.map((t) => `<div class="li"><span class="grow">${esc(label(member(t.번호)))}</span><b class="mono">${sgn(t.금액)}P</b></div>`).join('')}</div><p class="small sub">${esc(item)}${memo ? ' · ' + esc(memo) : ''}</p>`;
        if (!(await confirmBox({ title: `${targets.length}명에게 지급합니다`, body, ok: '지급' }))) return;
        try { const r = await AP('admin.grant', { 대상: targets, 항목: item, 메모: memo }); toast(`${r.지급.length}명에게 지급했습니다.`); sel.clear();
          if (storyObj && storyObj.스토리ID) AP('admin.story.paid', { 스토리ID: storyObj.스토리ID, 지급: true }).catch(() => {});   // 이 스토리는 보상을 지급한 것으로 표시
          // 스토리 참여 보상을 준 직후: 진행자에게 기획·진행 보상도 이어서
          const gm = storyObj && !gmDone && item !== '시나리오 기획·진행' ? member(storyGmNo(storyObj.진행자)) : null;
          if (gm && await confirmBox({ title: '진행자 보상도 지급할까요?', body: `<b>${esc(label(gm))}</b>에게 "${esc(storyObj.제목)}" 시나리오 기획·진행 보상을 이어서 지급합니다. 금액은 다음 화면에서 넣습니다.`, ok: '이어서 지급', cancel: '나중에' })) {
            gmDone = true; sel.add(String(gm.번호)); itemV = '시나리오 기획·진행'; memoV = `${storyObj.제목} 시나리오 기획·진행 보상`.slice(0, 100); same = true; draw(); window.scrollTo(0, 0); return;
          }
          memoV = ''; storyV = ''; storyObj = null; itemV = ''; draw(); } catch (e) { fail(e); }
      } else {
        const g = $('[data-gift]', el).value.trim(); if (!g) return toast('품목을 적어 주세요.');
        if (!(await confirmBox({ title: `${sel.size}명에게 선물합니다`, body: `${esc(g)} × ${$('[data-qty]', el).value}`, ok: '선물' }))) return;
        try { await AP('admin.gift', { 대상: [...sel], 품목: g, 수량: Number($('[data-qty]', el).value) || 1, 메모: memo }); toast('선물했습니다.'); sel.clear(); memoV = ''; storyV = ''; storyObj = null; draw(); } catch (e) { fail(e); }
      }
    };
  };
  await draw();
});

/* S93 이벤트·가격 설정 — 항목을 묶어서 알기 쉬운 이름·입력 방식으로 */
const SET_GROUPS = [
  { t: '운영 스위치', d: '누르면 바로 켜지고 꺼집니다. 저장을 눌러야 적용됩니다.', items: [
    ['하루1회제한', '하루·주 횟수 제한', 'on', '끄면 해월당·귀전 하루 1회, 백일몽·식권 하루 1번, 글 보상 주 n회 제한이 모두 풀립니다. 시험할 때만 끄세요.'],
    ['사다리_하루1회', '사다리 하루 한 판', 'on', '한 사람이 하루에 한 판만 넣을 수 있습니다.'],
    ['구내식당_매일열림', '구내식당 매일 열기', 'on', '켜면 특식 요일이 아니어도 식권을 팝니다. 시험용.']] },
  { t: '주간·시작 포인트', items: [
    ['주간_요원', '요원 주간 포인트', 'P', '토요일 0시 지급'], ['주간_선임', '선임 주간 포인트', 'P'], ['주간_팀장', '팀장 주간 포인트', 'P'],
    ['시작_이후', '새 멤버 시작 포인트', 'P', '앱에서 멤버를 추가하면 자동 지급']] },
  { t: '해월당', items: [
    ['해월당_참가비', '이용료', 'P', '카드를 받는 요원이 냅니다'], ['인연_문양수', '인연 문양 종류', '개', '적을수록 같은 문양 짝이 잘 생깁니다']] },
  { t: '귀전 던지기', items: [
    ['귀전_참가비', '이용료', 'P', '첫 이용·무료 기간은 0P'], ['귀전_첫성공', '첫 성공 상금', 'P'], ['귀전_추가성공', '이어 던져 성공할 때마다', 'P'], ['귀전_최대회수', '최대 성공 횟수', '회']] },
  { t: '사다리 타기', items: [
    ['사다리_참가비', '참가비', 'P', '첫 참여 무료'], ['사다리_상금5칸', '칸별 상금', 'list', '', [['신수', 'text'], ['상금', 'P']]]] },
  { t: '카페', items: [
    ['카페_메뉴외가격', '메뉴 외 주문 1개', 'P'], ['카페_VIP33', 'VIP 33 (전 메뉴 한 번씩)', 'P'], ['카페_VIP50', 'VIP 50 (디저트 맛까지 전부)', 'P'],
    ['큰주문기준', '"혈당 스파이크 주의!" 확인창', 'P', '합계가 이 금액 이상이면 띄웁니다']] },
  { t: '백일몽', items: [['바_구분별가격', '구분별 가격', 'list', '같은 구분은 여러 잔이어도 한 번만 받습니다', [['구분', 'text'], ['가격', 'P']]]] },
  { t: '구내식당', items: [
    ['식권가격', '식권 가격', 'P'], ['구내식당_특식요일', '특식 요일', 'days'],
    ['스탬프_필요수', '간식 뽑기권 1장에 필요한 스탬프', '개'],
    ['스탬프_적립방식', '스탬프 적립 방식', 'pick', '', [['특식마다', '특식마다 (식권 1장 = 1개)'], ['효과만', '"적립 필요하세요?"를 쓸 때만']]],
    ['복주머니_최소', '복 주머니 초콜릿 최소', 'P'], ['복주머니_최대', '복 주머니 초콜릿 최대', 'P', '10P 단위로 랜덤']] },
  { t: '도원경', items: [['도원경가격', '이용료', 'P'], ['도원경_최소글자', '초기화 로그 최소 글자', '자', '공백·줄바꿈 포함']] },
  { t: '글 보상', items: [
    ['글보상_로그글기준', '로그(글)', 'list', '글자 수 이상이면 그 포인트', [['글자 이상', '자'], ['보상', 'P']]],
    ['글보상_로그그림', '로그(그림)', 'list', '', [['종류', 'text'], ['보상', 'P']]],
    ['글보상_보고서기준', '보고서·시민 구호·현장 잔재', 'list', '글자 수 이상이면 그 포인트', [['글자 이상', '자'], ['보상', 'P']]],
    ['글보상_팀보너스', '팀 보너스', 'list', '그 게시판에 그 팀이 쓰면 더 줍니다', [['게시판', 'text'], ['팀', 'text'], ['보너스', 'P']]],
    ['주제출한도', '게시판별 주 제출 횟수', '회', '보고서·시민 구호·현장 잔재 각각']] },
  { t: '반려 신수 입양소', items: [
    ['입양_첫알', '첫 알', 'P'], ['입양_두번째알', '두 번째 알부터', 'P'], ['이매_1회', '이매 1회차', 'P'], ['이매_2회', '이매 2회차', 'P', '세 번째부터는 앱에서 막고 운영진 문의'], ['이매_급행', '이매 급행 추가', 'P']] },
  { t: '기타', items: [
    ['취소가능분', '요원 직접 취소 가능 시간', '분'], ['미접속_알림일', '미접속 요원 표시 기준', '일'],
    ['동화율_효과', '동화율을 바꾸는 소지품', 'list', '', [['소지품', 'text'], ['증감(%)', 'num']]],
    ['앱주소', '앱 주소', 'text', '사다리 판 링크에 씁니다']] }
];
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const parseList = (v, n) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean).map((x) => { const p = x.split(':'); while (p.length < n) p.push(''); return p.slice(0, n - 1).concat([p.slice(n - 1).join(':')]); });
const FREE_OPTS = ['해월당', '귀전', '사다리', '카페', '백일몽', '구내식당', '도원경', '특식 날'];
const BONUS_OPTS = ['로그(글)', '로그(그림)', '보고서', '시민 구호', '현장 잔재'];
const CODE2NAME = { SKDAY: '특식 날', HW: '해월당', GJ: '귀전', SD: '사다리', CF: '카페', BM: '백일몽', SK: '구내식당', DW: '도원경', LG: '로그(글)', LD: '로그(그림)', BG: '보고서', GH: '시민 구호', JJ: '현장 잔재' };
screen('admin/settings', { title: '설정', admin: true }, async ({ el }) => {
  const r = await A('admin.settings');
  let evs = r.이벤트.map((e) => ({ 이름: e.이름, 시작: e.시작.slice(0, 16), 종료: e.종료.slice(0, 16), 무료대상: e.무료대상.map((c) => CODE2NAME[c] || c), 글보너스: e.글보너스, 보너스대상: e.보너스대상.map((c) => CODE2NAME[c] || c) }));
  const orig = {}; r.설정.forEach((s) => (orig[s.키] = String(s.값 ?? '')));
  const cur = { ...orig };
  const lists = {}; // 키 → [[..],[..]]
  SET_GROUPS.forEach((g) => g.items.forEach(([k, , type, , cols]) => { if (type === 'list') lists[k] = parseList(cur[k], cols.length); }));
  const unitOf = (u) => (u === 'num' || u === 'text' ? '' : u);
  const field = ([k, label, type, help, extra]) => {
    const h = help ? `<span class="tiny sub" style="line-height:1.5">${esc(help)}</span>` : '';
    const v = cur[k] ?? '';
    if (type === 'on') return `<div class="between" style="gap:12px;padding:6px 0"><div class="col" style="gap:2px"><b class="small">${esc(label)}</b>${h}</div>
      <button class="sw ${v === '켜기' ? 'on' : ''}" data-sw="${esc(k)}" aria-pressed="${v === '켜기'}"><span></span><em>${v === '켜기' ? 'ON' : 'OFF'}</em></button></div>`;
    if (type === 'days') { const on = v.split(',').map((x) => x.trim()); return `<div class="col" style="gap:6px;padding:4px 0"><b class="small">${esc(label)}</b><div class="chips">${DAYS.map((d) => `<button class="chip sm ${on.includes(d) ? 'on' : ''}" data-day="${esc(k)}" data-v="${d}">${d}</button>`).join('')}</div>${h}</div>`; }
    if (type === 'pick') return `<div class="col" style="gap:6px;padding:4px 0"><b class="small">${esc(label)}</b><div class="chips">${extra.map(([val, txt]) => `<button class="chip sm ${v === val ? 'on' : ''}" data-pick="${esc(k)}" data-v="${esc(val)}">${esc(txt)}</button>`).join('')}</div>${h}</div>`;
    if (type === 'list') return `<div class="col" style="gap:6px;padding:4px 0"><b class="small">${esc(label)}</b>${h}
      ${lists[k].map((row, i) => `<div class="row" style="gap:6px;align-items:center">${row.map((c, j) => { const t = extra[j][1]; const isNum = t !== 'text'; return `<label class="row grow" style="gap:4px;align-items:center;min-width:0"><input class="inp" style="min-width:0" ${isNum ? 'type="number" inputmode="numeric"' : ''} data-li="${esc(k)}" data-i="${i}" data-j="${j}" value="${esc(c)}" placeholder="${esc(extra[j][0])}">${unitOf(t) ? `<span class="tiny sub">${unitOf(t)}</span>` : ''}</label>`; }).join('')}
        <button class="btn ghost sm" data-ldel="${esc(k)}" data-i="${i}" aria-label="줄 지우기" style="padding:0 10px">✕</button></div>`).join('')}
      <button class="btn ghost sm" data-ladd="${esc(k)}" style="align-self:flex-start">+ 줄 추가</button></div>`;
    const isNum = type !== 'text';
    return `<label class="between" style="gap:12px;padding:4px 0"><div class="col" style="gap:2px;min-width:0"><b class="small">${esc(label)}</b>${h}</div>
      <span class="row" style="gap:4px;align-items:center;flex:none"><input class="inp" data-set="${esc(k)}" ${isNum ? 'type="number" inputmode="numeric" style="width:96px;text-align:right"' : 'style="width:220px"'} value="${esc(v)}">${unitOf(type) ? `<span class="small sub" style="width:14px">${unitOf(type)}</span>` : ''}</span></label>`;
  };
  const serial = () => { Object.keys(lists).forEach((k) => (cur[k] = lists[k].filter((row) => row.some((c) => String(c).trim() !== '')).map((row) => row.map((c) => String(c).trim()).join(':')).join(','))); };
  const changed = () => { serial(); return Object.keys(cur).filter((k) => String(cur[k]) !== String(orig[k] ?? '')); };
  const bar = () => { const n = changed().length; const b = $('[data-saveset]', el); if (b) { b.disabled = !n; b.textContent = n ? `바뀐 ${n}개 저장` : '바뀐 값 없음'; } };
  const draw = () => {
    el.innerHTML = `${header('이벤트·가격 설정', 'OPERATIONS / SETTINGS')}
      <div class="panel col"><div class="between"><h2 style="margin:0">이벤트</h2><button class="btn sm" data-addev>이벤트 추가</button></div>
      ${evs.length ? '' : '<span class="small sub">진행 중이거나 예정된 이벤트가 없습니다.</span>'}
      ${evs.map((e, i) => `<div class="col" style="border:1px solid var(--line);border-radius:10px;padding:10px;gap:6px"><input class="inp" data-e="${i}" data-k="이름" value="${esc(e.이름)}" placeholder="이벤트 이름">
        <div class="row"><input class="inp" type="datetime-local" data-e="${i}" data-k="시작" value="${esc(e.시작.replace(' ', 'T'))}"><input class="inp" type="datetime-local" data-e="${i}" data-k="종료" value="${esc(e.종료.replace(' ', 'T'))}"></div>
        <span class="small sub">무료로 여는 곳</span><div class="chips">${FREE_OPTS.map((f) => `<button class="chip ${e.무료대상.includes(f) ? 'on' : ''}" data-ef="${i}" data-v="${f}">${f}</button>`).join('')}</div>
        <div class="row"><label class="fld grow">글 보상에 더 줄 포인트<input class="inp" type="number" data-e="${i}" data-k="글보너스" value="${e.글보너스 || 0}"></label></div>
        <div class="chips">${BONUS_OPTS.map((f) => `<button class="chip ${e.보너스대상.includes(f) ? 'on' : ''}" data-eb="${i}" data-v="${f}">${f}</button>`).join('')}</div><span class="tiny sub">하나도 안 고르면 글 보상 전체에 붙습니다.</span>
        <button class="btn ghost sm" data-delev="${i}" style="color:var(--red)">이 이벤트 지우기</button></div>`).join('')}
      <button class="btn full" data-saveev>이벤트 저장</button></div>
      <div class="panel small sub" style="line-height:1.6">메뉴·품목별 가격은 시트 [품목] 탭에서 고칩니다. 아래 값은 바꾼 뒤 맨 아래 <b>저장</b>을 눌러야 적용됩니다.</div>
      ${SET_GROUPS.map((g) => `<div class="panel col" style="gap:4px"><h2 style="margin:0 0 4px">${esc(g.t)}</h2>${g.d ? `<span class="tiny sub" style="margin-bottom:4px">${esc(g.d)}</span>` : ''}${g.items.map(field).join('<hr style="border:0;border-top:1px solid var(--line);margin:4px 0">')}</div>`).join('')}
      <div style="position:sticky;bottom:calc(var(--nav-h,64px) + 8px);z-index:5"><button class="btn full" data-saveset disabled>바뀐 값 없음</button></div>`;
    const sync = () => $$('[data-e]', el).forEach((inp) => { const e = evs[inp.dataset.e]; let v = inp.value; if (inp.dataset.k === '시작' || inp.dataset.k === '종료') v = v.replace('T', ' '); e[inp.dataset.k] = v; });
    const keepScroll = (fn) => { const y = window.scrollY; sync(); fn(); draw(); window.scrollTo(0, y); };
    $('[data-addev]', el).onclick = () => keepScroll(() => evs.push({ 이름: '', 시작: '', 종료: '', 무료대상: [], 글보너스: 0, 보너스대상: [] }));
    $$('[data-delev]', el).forEach((b) => (b.onclick = () => keepScroll(() => evs.splice(+b.dataset.delev, 1))));
    $$('[data-ef]', el).forEach((b) => (b.onclick = () => keepScroll(() => { const a = evs[b.dataset.ef].무료대상; const i = a.indexOf(b.dataset.v); i >= 0 ? a.splice(i, 1) : a.push(b.dataset.v); })));
    $$('[data-eb]', el).forEach((b) => (b.onclick = () => keepScroll(() => { const a = evs[b.dataset.eb].보너스대상; const i = a.indexOf(b.dataset.v); i >= 0 ? a.splice(i, 1) : a.push(b.dataset.v); })));
    $('[data-saveev]', el).onclick = async () => { sync(); try { await AP('admin.event.save', { 이벤트: evs }); S.boot = await get('boot'); toast('이벤트를 저장했습니다.'); } catch (e) { fail(e); } };
    $$('[data-sw]', el).forEach((b) => (b.onclick = () => { const k = b.dataset.sw; cur[k] = cur[k] === '켜기' ? '끄기' : '켜기'; const on = cur[k] === '켜기'; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); $('em', b).textContent = on ? 'ON' : 'OFF'; bar(); }));
    $$('[data-day]', el).forEach((b) => (b.onclick = () => { const k = b.dataset.day; const s = new Set(String(cur[k] || '').split(',').map((x) => x.trim()).filter(Boolean)); s.has(b.dataset.v) ? s.delete(b.dataset.v) : s.add(b.dataset.v); if (!s.size) return toast('하루는 골라야 합니다.'); cur[k] = DAYS.filter((d) => s.has(d)).join(','); b.classList.toggle('on'); bar(); }));
    $$('[data-pick]', el).forEach((b) => (b.onclick = () => { cur[b.dataset.pick] = b.dataset.v; $$(`[data-pick="${b.dataset.pick}"]`, el).forEach((x) => x.classList.toggle('on', x === b)); bar(); }));
    $$('[data-set]', el).forEach((i) => (i.oninput = () => { cur[i.dataset.set] = i.value; bar(); }));
    $$('[data-li]', el).forEach((i) => (i.oninput = () => { lists[i.dataset.li][+i.dataset.i][+i.dataset.j] = i.value; bar(); }));
    $$('[data-ladd]', el).forEach((b) => (b.onclick = () => keepScroll(() => { const k = b.dataset.ladd; const n = SET_GROUPS.flatMap((g) => g.items).find((x) => x[0] === k)[4].length; lists[k].push(Array(n).fill('')); })));
    $$('[data-ldel]', el).forEach((b) => (b.onclick = () => keepScroll(() => lists[b.dataset.ldel].splice(+b.dataset.i, 1))));
    $('[data-saveset]', el).onclick = async () => {
      const ks = changed(); if (!ks.length) return;
      const vals = {}; ks.forEach((k) => (vals[k] = /^-?\d+$/.test(cur[k]) ? Number(cur[k]) : cur[k]));
      const lab = (k) => (SET_GROUPS.flatMap((g) => g.items).find((x) => x[0] === k) || [k, k])[1];
      if (!(await confirmBox({ title: `${ks.length}개를 바꿀까요?`, body: ks.map((k) => `· ${esc(lab(k))}: <s class="sub">${esc(orig[k] ?? '')}</s> → <b>${esc(cur[k])}</b>`).join('<br>'), ok: '저장' }))) return;
      try { await AP('admin.settings.save', { 값: vals }); ks.forEach((k) => (orig[k] = String(cur[k]))); S.boot = await get('boot'); toast(`${ks.length}개를 저장했습니다. 요원 화면에는 5분 안에 반영됩니다.`); bar(); } catch (e) { fail(e); }
    };
    bar();
  };
  draw();
});

/* S94 발급 번호 조회 · 취소 */
screen('admin/lookup', { title: '조회', admin: true }, async ({ el, params }) => {
  const draw = async (no) => {
    const cx = await A('admin.cancels');
    el.innerHTML = `${header('발급 번호 조회', 'OPERATIONS / LOOKUP')}<div class="panel col"><div class="row"><input class="inp mono" data-no placeholder="예: CF-261221-42" value="${esc(no || '')}" style="text-transform:uppercase"><button class="btn" data-go>조회</button></div></div>
      <div data-res></div><div class="panel"><h2>최근 취소</h2>${cx.취소.length ? cx.취소.map((x) => `<div class="small" style="padding:4px 0;border-top:1px solid var(--line)"><b class="mono">${esc(x.원래)}</b> · ${esc(x.누가)} · ${esc(x.대상)}<br><span class="sub">${esc(x.일시)}${x.사유 ? ' · ' + esc(x.사유) : ''}</span></div>`).join('') : '<span class="small sub">없음</span>'}</div>`;
    const run = async () => {
      const v = $('[data-no]', el).value.trim().toUpperCase(); if (!v) return;
      const res = $('[data-res]', el);
      try {
        const r = await A('lookup', { 발급번호: v });
        res.innerHTML = `<div class="panel col"><div class="between"><b class="mono">${esc(r.발급번호)}</b><b style="color:${r.상태 === '정상' ? 'var(--green)' : 'var(--red)'}">${esc(r.상태)}</b></div>
          ${r.doc ? `<div style="display:flex;justify-content:center;overflow:auto"><div data-doc style="cursor:pointer">${renderDoc(r.doc)}</div></div>
          <div class="small">${r.원본.map((o) => `${esc(o.일시)} · ${esc(o.대상)} ${sgn(o.증감)}P${o.잔액 !== null ? ` → ${fmt(o.잔액)}P` : ''} (행위: ${esc(o.행위)})`).join('<br>')}</div>
          ${r.상태 === '정상' && r.doc.코드 !== 'CX' ? '<button class="btn red full" data-cancel>운영자 취소</button>' : ''}` : ''}</div>`;
        const d = $('[data-doc]', res); if (d) d.onclick = () => openDoc(Object.assign({}, r.doc, { 취소가능초: 0 }));
        const cb = $('[data-cancel]', res); if (cb) cb.onclick = async () => {
          const reason = await promptBox({ title: '운영자 취소', body: '반대 금액 줄을 넣어 되돌립니다. 사유를 적어 주세요.', placeholder: '사유', ok: '취소 처리' });
          if (reason === null) return;
          try { await AP('admin.cancel', { 발급번호: v, 사유: reason || '운영자 취소' }); toast('취소했습니다.'); draw(v); } catch (e) { fail(e); }
        };
      } catch (e) { res.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
    };
    $('[data-go]', el).onclick = run; $('[data-no]', el).onkeydown = (e) => { if (e.key === 'Enter') run(); };
    if (no) run();
  };
  await draw(params[0]);
});

/* S95 사다리 판 관리 */
screen('admin/ladder', { title: '사다리 판', admin: true }, async ({ el }) => {
  const draw = async () => {
    const r = await A('admin.ladder');
    el.innerHTML = `${header('사다리 판 관리', 'OPERATIONS / LADDER')}<div style="padding:0 16px">${r.모집.length ? r.모집.map((b) => `<div class="panel" style="margin:12px 0 0"><div class="between"><b>${b.판번호}번 판 · ${b.참가수}/5</b><span class="small sub">${esc(b.연일시)}</span></div>
      <div class="small" style="margin:6px 0">${b.칸.map((s) => `${s.칸}칸 ${s.요원 ? esc(s.요원.이름) : '-'}`).join(' · ')}</div>
      <div class="row"><button class="btn ghost sm grow" data-close="${b.판번호}" style="color:var(--red)">강제 해산 (환불)</button><button class="btn sm grow" data-start="${b.판번호}">지금 인원으로 시작</button></div></div>`).join('') : '<div class="empty">모집 중인 판이 없습니다.</div>'}</div>`;
    $$('[data-close]', el).forEach((b) => (b.onclick = async () => { if (!(await confirmBox({ title: `${b.dataset.close}번 판을 해산할까요?`, body: '참가비를 모두 돌려드립니다.', ok: '해산', danger: true }))) return; try { await AP('admin.ladder.close', { 판번호: b.dataset.close }); draw(); } catch (e) { fail(e); } }));
    $$('[data-start]', el).forEach((b) => (b.onclick = async () => { if (!(await confirmBox({ title: `${b.dataset.start}번 판을 지금 시작할까요?`, body: '빈 칸은 비워 둔 채 결과를 확정합니다.', ok: '시작' }))) return; try { await AP('admin.ladder.start', { 판번호: b.dataset.start }); toast('시작했습니다.'); draw(); } catch (e) { fail(e); } }));
  };
  await draw();
});

/* S96 포인트 현황 (운영진만, 순위 없음) */
screen('admin/board', { title: '포인트 현황', admin: true }, async ({ el }) => {
  const r = await A('admin.board');
  el.innerHTML = `${header('포인트 현황', 'OPERATIONS / BOARD')}<p class="small sub" style="margin:0 20px">운영진만 보는 화면입니다. 줄을 누르면 그 요원의 기록.</p>
    ${TEAMS.map((t) => `<div style="padding:0 16px"><h2 class="date-h"><span class="teamdot" style="background:${teamColor(t)}"></span> ${t}</h2><div class="list">${r.현황.filter((x) => x.요원.팀 === t).map((x) => `<button class="li" data-no="${esc(x.요원.번호)}"><div class="grow col" style="gap:2px"><span class="tt">${esc(x.요원.이름)} ${x.비공개 ? '🔒' : ''}</span><span class="ss">${esc(x.요원.직급)} · 이번 주 받음 ${fmt(x.이번주받음)} · 순변동 ${sgn(x.이번주순변동)}</span></div><b class="mono">${P(x.잔액)}</b></button>`).join('')}</div></div>`).join('')}`;
  $$('[data-no]', el).forEach((b) => (b.onclick = async () => {
    try {
      const l = await A('admin.ledger', { 번호: b.dataset.no });
      modal(`<h3>${esc(label(l.요원))} · ${P(l.잔액)}</h3><div class="list" style="max-height:60vh;overflow:auto">${l.줄.map((x) => `<div class="li"><div class="grow col" style="gap:2px"><span class="tt">${esc(x.항목명)}${x.취소됨 ? ' <span class="cx">취소됨</span>' : ''}</span><span class="ss">${esc(x.한줄)}</span><span class="tiny mute">${esc(x.일시표시)} · <span class="mono">${esc(x.발급번호)}</span> · ${esc(x.행위)}</span></div><span class="col" style="align-items:flex-end"><span class="amt ${x.증감 < 0 ? 'minus' : 'plus'}">${sgn(x.증감)}</span><span class="tiny mono mute">${fmt(x.잔액)}</span></span></div>`).join('')}</div><div class="acts"><button class="btn" onclick="this.closest('.modal').close()">닫기</button></div>`);
    } catch (e) { fail(e); }
  }));
});

/* 동시 접속 시험: 요원 여러 명이 같은 순간에 앱을 쓰면 얼마나 기다리는지 (시트에는 아무것도 쓰지 않음) */
screen('admin/loadtest', { title: '동시 접속 시험', admin: true }, async ({ el }) => {
  let n = 10;
  const draw = () => {
    el.innerHTML = `${header('동시 접속 시험', 'OPERATIONS / LOAD TEST')}
    <div class="panel col small" style="line-height:1.7"><b>요원 여러 명이 같은 순간에 앱을 누르면, 각자 몇 초 기다리는지</b> 미리 봅니다.<br>
      <span class="sub">포인트·기록은 바뀌지 않습니다. 실제로 화면을 여는 것과 같은 부담만 줍니다.</span></div>
    <div class="panel col"><b>몇 명이 동시에 쓴다고 칠까요?</b>
      <div class="chips">${[5, 10, 20, 30].map((x) => `<button class="chip ${n === x ? 'on' : ''}" data-n="${x}">${x}명</button>`).join('')}</div>
      <span class="small sub">이 중 <b>${Math.round(n * 0.7)}명</b>은 화면을 보고(기록·잔액), <b>${n - Math.round(n * 0.7)}명</b>은 결제·뽑기를 합니다.</span>
      <button class="btn full" data-go>시험 시작</button></div>
    <div data-out></div>`;
    $$('[data-n]', el).forEach((b) => (b.onclick = () => { n = +b.dataset.n; draw(); }));
    $('[data-go]', el).onclick = runTest;
  };
  const runTest = async () => {
    const nr = Math.round(n * 0.7), nw = n - nr;
    const out = $('[data-out]', el); const btn = $('[data-go]', el); btn.disabled = true;
    out.innerHTML = `<div class="panel">${n}명이 동시에 누르는 중… (최대 30초)</div>`;
    const ms = S.boot.멤버;
    const one = async (kind, i) => {
      const t = performance.now();
      try {
        if (kind === 'r') await call('ledger', { 요원번호: ms[i % ms.length].번호, 기간: '이번주' }, false);
        else await call('admin.loadtest', adminParams({}), true);
        return { kind, ok: true, ms: performance.now() - t };
      } catch (e) { return { kind, ok: false, ms: performance.now() - t, err: e.message }; }
    };
    const res = await Promise.all([...Array(nr)].map((_, i) => one('r', i)).concat([...Array(nw)].map((_, i) => one('w', i))));
    const sec = (x) => (x / 1000).toFixed(1) + '초';
    const verdict = (x) => x <= 3000 ? ['쾌적', '#2E7D4F', '누르면 바로 됩니다'] : x <= 8000 ? ['보통', '#B7791F', '조금 기다리지만 쓸 만합니다'] : ['느림', 'var(--red)', '답답하게 느낄 수 있습니다'];
    const row = (k, label) => {
      const xs = res.filter((x) => x.kind === k); if (!xs.length) return '';
      const ok = xs.filter((x) => x.ok), t = ok.map((x) => x.ms).sort((a, b) => a - b);
      const avg = t.length ? t.reduce((a, b) => a + b, 0) / t.length : 0, max = t.length ? t[t.length - 1] : 0;
      const [v, c] = verdict(max);
      return `<div class="panel col" style="gap:6px"><div class="between"><b>${label} ${xs.length}명</b><b style="color:${c}">${v}</b></div>
        <div class="between small"><span>보통 기다린 시간</span><b class="mono">${sec(avg)}</b></div>
        <div class="between small"><span>가장 오래 기다린 사람</span><b class="mono">${sec(max)}</b></div>
        ${ok.length < xs.length ? `<div class="between small"><span>실패</span><b style="color:var(--red)">${xs.length - ok.length}명</b></div>${xs.filter((x) => !x.ok).slice(0, 2).map((x) => `<div class="tiny" style="color:var(--red)">${esc(x.err)}</div>`).join('')}` : ''}</div>`;
    };
    const okAll = res.filter((x) => x.ok), maxAll = okAll.length ? Math.max(...okAll.map((x) => x.ms)) : 0;
    const [v, c, msg] = verdict(maxAll);
    out.innerHTML = `<div class="panel col" style="gap:4px;border-color:${c}"><span class="small sub">${n}명 동시 · 결과</span><b style="font-size:22px;color:${c}">${v}</b>
      <span class="small">${okAll.length === res.length ? `${n}명 모두 처리됨` : `${res.length - okAll.length}명 실패`} · 가장 오래 기다린 사람 <b>${sec(maxAll)}</b> · ${msg}</span></div>`
      + row('r', '화면 보기') + row('w', '결제·뽑기')
      + `<div class="panel tiny sub" style="line-height:1.6">결제·뽑기는 장부가 꼬이지 않게 한 명씩 차례로 처리해서, 사람이 많을수록 뒷사람이 조금 더 기다립니다. 한 기기에서 한꺼번에 보내는 시험이라 실제(각자 다른 휴대폰)보다 조금 느리게 나올 수 있습니다. · ${new Date().toLocaleTimeString('ko-KR')}</div>`;
    btn.disabled = false;
  };
  draw();
});
