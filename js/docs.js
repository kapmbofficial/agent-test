/* 서류 렌더러 — 발급번호의 기록 줄에서 서류 이미지를 다시 그림 (기기와 상관없이 같은 모양) */
'use strict';
let _sealN = 0;
function sealSvg(color = '#A8322A', size = 76) {
  const id = 'ink' + (++_sealN);
  return `<svg role="img" aria-label="괴현상관리국 관인" width="${size}" height="${size}" viewBox="0 0 84 84">
    <defs><filter id="${id}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="11" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" result="d"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.2 0 0 0 -0.55" result="m"/><feComposite in="d" in2="m" operator="in"/></filter></defs>
    <g filter="url(#${id})"><rect x="4" y="4" width="76" height="76" rx="4" fill="none" stroke="${color}" stroke-width="5.5"/>
    <g fill="${color}" font-family="Noto Serif KR, serif" font-weight="900" font-size="27" text-anchor="middle"><text x="59" y="38">管</text><text x="59" y="70">理</text><text x="25" y="38">局</text><text x="25" y="70">印</text></g></g></svg>`;
}
function cancelStamp(doc) { return doc.취소됨 ? `<div class="doc-cancel">取消<small>${esc(doc.취소일시 || '')}${doc.취소사유 && doc.취소사유 !== '요원 취소' ? ' · ' + esc(doc.취소사유) : ''}</small></div>` : ''; }
function balText(doc) { if (doc.잔액비공개) return '잔액 비공개'; if (doc.잔액 === null || doc.잔액 === undefined) return null; return P(doc.잔액); }
function who(b) { return b ? `${esc(b.이름)} · ${esc(b.팀)}팀` : ''; }
function cardOf(c) { if (!c.카드결제) return '본인'; const m = member(c.카드주인); return m ? `${esc(label(m))} 요원` : '다른 요원'; }
function kdate(s) { if (!s) return ''; const d = s.slice(0, 10).split('-'); return `${d[0]}년 ${+d[1]}월 ${+d[2]}일`; }
function dotTime(doc) { const s = doc.일시 || ''; const d = new Date(s.replace(' ', 'T') + '+09:00'); const dw = isNaN(d) ? '' : ` (${DOW[new Date(d.getTime() + 9 * 3600e3).getUTCDay()]})`; return `${dateDot(s)}${dw} ${(doc.일시표시 || '').slice(11)}`; }

function renderDoc(doc) {
  switch (doc.코드) {
    case 'CF': return cafeReceipt(doc);
    case 'BM': return barTab(doc);
    case 'SK': return mealTicket(doc);
    case 'HW': return fortuneCard(doc);
    case 'GJ': return gwijeonCard(doc);
    case 'IU': return (doc.내용 || {}).종류 === 'RP' ? rpUseTicket(doc) : officialDoc(doc);
    default: return officialDoc(doc);
  }
}

/* 공통 서류 틀 (구매 의뢰서 Receipt 시안) */
function officialDoc(doc) {
  const c = doc.내용 || {}, code = doc.코드;
  const T = { dept: '복지과', sub: CODES_KO[code] || doc.항목명, signer: '괴현상관리국 복지과장', rows: [['발급 일시', esc(doc.일시표시)], ['요원', who(doc.대상)]],
              lines: [], totals: [], body: '', extra: '', accent: '#A8322A' };
  const bal = balText(doc);
  const net = doc.증감;
  const totalRows = (deltaLabel = '포인트 변동') => {
    const t = [[deltaLabel, `<span class="${net < 0 ? 'minus' : net > 0 ? 'plus' : ''}">${sgn(net)}P</span>`, true]];
    if (bal) t.push(['잔여 포인트', bal]);
    return t;
  };
  switch (code) {
    case 'HW':
      T.dept = '복지과 · 해월당'; T.sub = '해월당 · 달빛 점괘';
      T.rows = [['발급 일시', esc(doc.일시표시)], ['받은 요원', who(doc.대상)]];
      if (doc.행위 && doc.행위.번호 !== doc.대상.번호) T.rows.push(['대신 뽑은 요원', who(doc.행위)]);
      T.extra = `<div class="row" style="gap:14px;align-items:flex-start"><img src="${img(c.이미지)}" alt="" style="width:92px;height:138px;object-fit:cover;border-radius:6px;box-shadow:0 2px 6px rgba(0,0,0,.25)">
        <div class="col" style="gap:4px"><span class="tiny sub">뽑은 카드</span><b class="serif" style="font-size:22px">${esc(c.카드)}</b><span class="mono" style="font-size:18px">${sgn(c.포인트)}P</span>${c.해설 ? `<span class="small" style="line-height:1.5;color:#3F4448">${esc(String(c.해설).slice(0, 60))}…</span>` : ''}</div></div>`;
      T.lines = [['카드 포인트', sgn(c.포인트) + 'P'], ['이용료' + (c.무료사유 ? ` (${esc(c.무료사유)})` : ''), c.이용료 ? '−' + P(c.이용료) : '0P']];
      T.totals = totalRows('순변동');
      break;
    case 'GJ':
      T.dept = '복지과 · 귀전함'; T.sub = '귀전 던지기 · 鬼錢通寶';
      T.rows = [['발급 일시', esc(doc.일시표시)], ['받은 요원', who(doc.대상)]];
      if (doc.행위 && doc.행위.번호 !== doc.대상.번호) T.rows.push(['던진 요원', who(doc.행위)]);
      T.extra = `<div class="col" style="gap:6px">${(c.라운드 || []).map((r, i) => `<div class="row small" style="gap:6px;flex-wrap:wrap"><span class="sub" style="width:42px">${i + 1}번째</span>${r.순서.map((f, j) => {
        const res = r.결과[j]; const ok = res !== undefined && res === f;
        return `<span class="mono" style="padding:2px 6px;border-radius:4px;border:1px solid ${res === undefined ? '#ccc' : ok ? '#2F6B45' : '#A8322A'};color:${res === undefined ? '#999' : ok ? '#2F6B45' : '#A8322A'}">${esc(f)}${res !== undefined ? (ok ? ' ○' : ' ✕') : ''}</span>`;
      }).join('')}${r.쿠폰으로무효 ? '<span class="tiny sub">(진짜 찐막으로 무효)</span>' : ''}</div>`).join('')}</div>`;
      T.lines = [['결과', c.실패 ? (c.성공 ? `성공 ${c.성공}회 뒤 실패` : '첫 판 실패') : `${c.성공}회 연속 성공`], ['참가비' + (c.무료사유 ? ` (${esc(c.무료사유)})` : ''), c.참가비 ? '−' + P(c.참가비) : '0P'], ['받은 금액', '+' + P(c.지급)]];
      T.totals = totalRows('순변동');
      if (c.자동) T.lines.push(['처리', '자정 자동 정산']);
      break;
    case 'SD':
      T.dept = '복지과 · 사다리'; T.sub = `사다리 타기 · ${c.판번호}번 판`;
      if (c.환불) { T.lines = [['사유', esc(c.사유 || '환불')], ['칸', c.칸 + '칸']]; T.totals = totalRows('환불'); }
      else if (c.종류 === '결과') {
        T.extra = `<div class="row" style="gap:12px"><span class="serif" style="font-size:30px;font-weight:900">${esc(beastOf(null, c.칸))}</span><span class="mono" style="font-size:20px">+${P(c.금액)}</span></div>
          <div class="tiny sub">같은 판: ${esc((c.참가자 || []).join(', '))}</div>`;
        T.lines = [['고른 신수', `${esc(beastOf(null, c.칸))} → ${c.도착}번째 칸`], ['상금', '+' + P(c.금액)], ['낸 참가비', c.참가비 ? '−' + P(c.참가비) : '0P (무료)']];
        T.totals = [['이번 판 순변동', `<span class="${c.순변동 < 0 ? 'minus' : 'plus'}">${sgn(c.순변동)}P</span>`, true]].concat(bal ? [['잔여 포인트', bal]] : []);
      } else { T.lines = [['칸', c.칸 + '칸'], ['참가비' + (c.무료사유 ? ` (${esc(c.무료사유)})` : ''), c.참가비 ? '−' + P(c.참가비) : '0P']]; T.totals = totalRows('참가비'); }
      break;
    case 'DW':
      T.dept = '복지과 · 도원경'; T.sub = '도원경 · 동화율 초기화'; T.accent = '#8A4A6A';
      T.rows = [['발급 일시', esc(doc.일시표시)], ['요원', who(doc.행위 || doc.대상)], ['결제 카드', cardOf(c)]].concat(c.글자수 ? [['제출 로그', fmt(c.글자수) + '자 (공백 포함)']] : []);
      T.lines = [['동화율 초기화' + (c.무료사유 ? ` (${esc(c.무료사유)})` : ''), P(c.합계)]];
      T.totals = [['결제', `−${P(c.합계)}`, true]].concat(bal && !c.카드결제 ? [['잔여 포인트', bal]] : []);
      T.signer = '괴현상관리국 도원경 관리관';
      break;
    case 'LG': case 'LD': case 'BG': case 'GH': case 'JJ':
      T.dept = '총무과 · 업무 보고'; T.sub = `${esc(c.종류)} 보상`; T.accent = '#2F5D9E';
      T.lines = [[code === 'LD' ? '그림 등급' : '글자 수 (공백·줄바꿈 포함)', code === 'LD' ? esc(c.등급) : fmt(c.글자수) + '자'], ['등급 포인트', '+' + P(c.등급포인트)]];
      if (c.팀보너스) T.lines.push([`${esc(c.팀)} 보너스`, '+' + P(c.팀보너스)]);
      if (c.이벤트보너스) T.lines.push([`${esc(c.이벤트 || '이벤트')} 보너스`, '+' + P(c.이벤트보너스)]);
      if (c.한도) T.lines.push(['이번 주 제출', `${c.이번주} / ${c.한도}`]);
      T.totals = totalRows('지급');
      T.signer = '괴현상관리국 총무과장';
      break;
    case 'GM': case 'IY': case 'IM': {
      T.dept = '조달과'; T.sub = code === 'GM' ? '귀물공작소 · 물품 조달' : code === 'IY' ? '반려 괴이 입양소' : '이매특별의뢰 · 특수 제작';
      T.rows = [['발급 일시', esc(doc.일시표시)], ['의뢰 요원', who(doc.행위 || doc.대상)]].concat(c.카드결제 ? [['결제 카드', cardOf(c)]] : []);
      if (code === 'IM') {
        T.lines = [[`${esc(c.물건)} (${c.회차}회차)`, P(c.가격)]];
        if (c.급행) T.lines.push(['빠른 완성 추가금', '+' + P(c.급행가격)]);
        if (c.요청문) T.extra = `<div class="small" style="background:#EFEBE1;padding:8px 10px;border-radius:4px">요청: ${esc(c.요청문)}</div>`;
      } else {
        const grp = {}; (c.품목 || []).forEach((x) => { const k = x.이름 + '|' + x.가격; grp[k] = grp[k] || { ...x, n: 0 }; grp[k].n++; });
        T.lines = Object.values(grp).map((x) => [`${esc(x.이름)} × ${x.n}`, P(x.가격 * x.n)]);
        if (c.할인) T.lines.push([`할인 (${esc(c.쿠폰 || '쿠폰')})`, '−' + P(c.할인)]);
      }
      T.totals = [['차감', `<span class="minus">−${P(Math.abs(net))}</span>`, true]].concat(bal && !c.카드결제 ? [['잔여 포인트', bal]] : []).concat([['소지품 등록', code === 'IM' ? '제작 중 (최대 2주)' : '완료']]);
      T.signer = '괴현상관리국 조달과장';
      break; }
    case 'YD': {
      T.dept = '총무과 · 양도'; T.sub = '멤버 간 포인트 양도'; T.accent = '#2F5D9E';
      const from = member(c.보내는요원), to = member(c.받는요원);
      T.rows = [['발급 일시', esc(doc.일시표시)], ['보낸 요원', who(from)], ['받은 요원', who(to)]];
      T.lines = [['양도 금액', P(c.금액)]];
      if (c.한마디) T.extra = `<div class="serif" style="font-size:15px;text-align:center">“${esc(c.한마디)}”</div>`;
      T.totals = totalRows(net < 0 ? '보냄' : '받음');
      T.signer = '괴현상관리국 총무과장';
      break; }
    case 'YM': {
      T.dept = '총무과 · 양도'; T.sub = '멤버 간 물건 양도'; T.accent = '#2F5D9E';
      const from = member(c.보내는요원), to = member(c.받는요원);
      T.rows = [['발급 일시', esc(doc.일시표시)], ['보낸 요원', who(from)], ['받은 요원', who(to)]];
      { const cnt = {}; (c.물건 || []).forEach((g) => { cnt[g.이름] = (cnt[g.이름] || 0) + 1; }); T.head = ['양도한 물건', '개수']; T.lines = Object.keys(cnt).map((n) => [esc(n), cnt[n] + '개']); }
      if (c.한마디) T.extra = `<div class="serif" style="font-size:15px;text-align:center">“${esc(c.한마디)}”</div>`;
      T.totals = [['모두', (c.개수 || 1) + '개'], ['포인트 변동', '0P', true]];
      T.signer = '괴현상관리국 총무과장';
      break; }
    case 'WK': case 'ST': case 'OP': case 'CO':
      T.dept = '운영진'; T.sub = { WK: '주간 포인트', ST: '시작 포인트', OP: '운영진 지급', CO: '이월 잔액' }[code];
      T.lines = [[esc(doc.항목명 || ''), sgn(net) + 'P']];
      if (c.메모) T.lines.push(['메모', esc(c.메모)]);
      if (c.직급) T.lines.push(['직급', esc(c.직급)]);
      T.totals = totalRows('지급'); T.signer = '괴현상관리국 운영진';
      break;
    case 'GF':
      T.dept = '운영진'; T.sub = '운영진 선물'; T.lines = [[esc(c.품목), '× ' + (c.수량 || 1)]];
      if (c.메모) T.lines.push(['메모', esc(c.메모)]);
      T.totals = [['소지품 등록', '완료', true]]; T.signer = '괴현상관리국 운영진';
      break;
    case 'IU':
      T.dept = '총무과'; T.sub = '아이템 사용'; T.lines = [['사용한 물건', esc(c.품목)]].concat(c.개수 > 1 ? [['개수', c.개수 + '개']] : []).concat([['종류', esc(c.종류)]]);
      if (c.설명) T.extra = `<div class="small" style="color:#3F4448">${esc(c.설명)}</div>`;
      T.totals = [['포인트 변동', '0P', true]]; T.signer = '괴현상관리국 총무과장';
      break;
    case 'SN':
      T.dept = '복지과 · 구내식당'; T.sub = c.교환 ? '특별 스탬프 교환' : '특별 간식';
      if (c.교환) { T.lines = [['특별 스탬프', `${Math.abs(c.스탬프)}개 사용`], ['받은 것', '특별 간식 뽑기권 1장']]; T.totals = [['소지품 등록', '완료', true]]; }
      else {
        T.extra = `<div class="row" style="gap:14px">${c.이미지 ? `<img src="${img(c.이미지)}" alt="" style="width:86px;height:86px;object-fit:contain">` : ''}<div class="col" style="gap:4px"><b class="serif" style="font-size:20px">${esc(c.간식)}</b><span class="small">${esc(c.내용)}</span></div></div>`;
        T.lines = [['처리', c.처리 === '자동' ? '바로 반영' : c.처리 === '쿠폰' ? '쿠폰 · 소지품 등록' : 'RP · 소지품 등록']];
        T.totals = c.금액 ? totalRows('받음') : [['소지품 등록', '완료', true]];
      }
      break;
    case 'CX':
      T.dept = '총무과'; T.sub = '취소'; T.lines = [['취소한 서류', esc(c.원래)], ['사유', esc(c.사유 || '')]]; T.totals = totalRows('되돌림');
      break;
  }
  return `<article class="doc-off" style="border-top-color:${T.accent}">${cancelStamp(doc)}
    <div class="col" style="gap:3px"><span class="mono" style="font-size:10px;letter-spacing:.1em;color:#5F6368;white-space:nowrap">K.A.P.M.B. / ${esc(T.dept)}</span>
      <h1 class="ttl">${esc(doc.코드 === 'GM' || doc.코드 === 'IY' || doc.코드 === 'IM' ? '구매 의뢰서' : (CODES_TITLE[doc.코드] || doc.제목))}</h1>
      <div class="between" style="gap:8px;align-items:center"><span style="font-size:12px;color:#5F6368;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0">${T.sub}</span><span class="no mono">제 ${esc(doc.발급번호)} 호</span></div></div>
    <dl>${T.rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
    ${T.extra}
    ${T.lines.length ? `<div class="col" style="gap:8px"><div class="between" style="font-size:11px;color:#5F6368"><span>${T.head ? T.head[0] : '항목'}</span><span>${T.head ? T.head[1] : '금액'}</span></div>${T.lines.map(([a, b]) => `<div class="ln"><span>${a}</span><span class="v">${b}</span></div>`).join('')}</div>` : ''}
    ${T.totals.length ? `<div class="tot">${T.totals.map(([a, b, strong]) => `<div class="between" style="${strong ? 'font-weight:700' : ''}"><span style="${strong ? '' : 'color:#5F6368'}">${a}</span><span class="mono">${b}</span></div>`).join('')}</div>` : ''}
    ${T.body ? `<p class="body">${T.body}</p>` : ''}
    <div class="sign"><span class="mono" style="font-size:11px;color:#5F6368">${kdate(doc.일시)}</span>
      <div class="signrow"><b>${esc(T.signer)}</b>${sealSvg()}</div></div></article>`;
}
const CODES_TITLE = { HW: '해월당 확인증', GJ: '귀전 던지기 확인증', SD: '사다리 확인증', DW: '동화율 초기화 확인증', LG: '글 보상 확인증', LD: '그림 보상 확인증', BG: '글 보상 확인증', GH: '글 보상 확인증', JJ: '글 보상 확인증', YD: '양도 확인서', YM: '물건 양도 확인서', WK: '지급 확인서', ST: '지급 확인서', OP: '지급 확인서', CO: '이월 확인서', GF: '선물 확인서', IU: '아이템 사용 확인서', SN: '간식 확인증', CX: '취소 확인서' };
const CODES_KO = { HW: '해월당', GJ: '귀전 던지기', SD: '사다리 타기', CF: '카페 일상', BM: '모던 BAR 백일몽', SK: '구내식당', DW: '도원경', LG: '로그(글)', LD: '로그(그림)', BG: '보고서', GH: '시민 구호', JJ: '현장 잔재', GM: '귀물공작소', IY: '반려 괴이 입양소', IM: '이매특별의뢰', YD: '멤버 간 양도', YM: '물건 양도', WK: '주간 포인트', ST: '시작 포인트', OP: '운영진 지급', GF: '운영진 선물', IU: '아이템 사용', SN: '특별 간식', CO: '이월', CX: '취소' };

/* 카페 일상 이용권 (감열지) */
function cafeReceipt(doc) {
  const c = doc.내용 || {}; const bal = balText(doc);
  const items = c.VIP ? [{ 이름: `사장님, 여기서부터 저기까지! (${c.VIP}종)`, 수량: 1, 가격: c.원가 }] : (c.품목 || []);
  return `<div class="rc"><div class="rc-edge-b"></div><article aria-label="카페 일상 이용권">${cancelStamp(doc)}
    <header style="display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center">
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#22382C" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z M16 11h2a2 2 0 0 1 0 4h-2 M9 7c0-1.5 1.6-1.6 1.6-3 M12.4 7c0-1.2 1.4-1.6 1.6-3.2"/></svg>
      <span class="serif" style="font-size:22px;font-weight:700;letter-spacing:.06em">카페 일상</span><span style="font-size:10px;letter-spacing:.3em;color:#6E675C">CAFÉ · 日常</span>
      <span class="ks" style="font-size:10.5px;color:#6E675C;line-height:1.5">괴현상관리국 복지동 1층<br>달이 질 무렵까지 영업</span>
      ${c.VIP ? '<span class="ks" style="font-size:10px;font-weight:700;color:#fff;background:#B0352A;border-radius:3px;padding:2px 8px;letter-spacing:.1em">VIP</span>' : ''}</header>
    <div class="dash"></div>
    <div class="col" style="gap:3px"><span class="kv"><span>No.</span><span>${esc(doc.발급번호)}</span></span><span class="kv"><span>일시</span><span>${esc(dotTime(doc))}</span></span>
      <span class="kv ks"><span>주문</span><span>${esc(doc.행위 ? doc.행위.이름 : '')} 요원</span></span><span class="kv ks"><span>결제 카드</span><span>${cardOf(c)}</span></span></div>
    <div class="dash"></div>
    <div class="col" style="gap:6px"><div class="it" style="font-size:10px;color:#8A8276;letter-spacing:.06em"><span>품목</span><span style="text-align:center">수량</span><span style="text-align:right">금액</span></div>
      ${items.map((x) => `<div class="it"><span class="ks">${esc(x.이름)}${x.맛 ? ` <span style="color:#8A8276">· ${esc(x.맛)}</span>` : ''}</span><span style="text-align:center">${x.수량}</span><span style="text-align:right">${fmt(x.가격 * x.수량)}P</span></div>`).join('')}
      ${c.할인 ? `<div class="it"><span class="ks" style="color:#8A8276">할인 · ${esc(c.무료사유)}</span><span></span><span style="text-align:right">−${fmt(c.할인)}P</span></div>` : ''}</div>
    <div style="border-top:1px solid #23201C"></div>
    <div style="position:relative;display:flex;flex-direction:column;gap:4px">
      <span class="between"><span class="ks" style="font-size:13px;font-weight:700">합계</span><span style="font-size:22px;font-weight:500">${fmt(c.합계)}P</span></span>
      ${c.무료사유 && !c.할인 ? `<span class="kv"><span class="ks">무료</span><span>${esc(c.무료사유)}</span></span>` : ''}
      <span class="kv"><span class="ks">복지 포인트 결제</span><span>−${fmt(c.합계)}P</span></span>
      ${bal && !c.카드결제 ? `<span class="kv"><span class="ks">잔여</span><span>${bal}</span></span>` : ''}
      <svg width="62" height="66" viewBox="0 0 84 90" style="position:absolute;right:54px;top:-10px;transform:rotate(-8deg);opacity:.82;mix-blend-mode:multiply"><g fill="none" stroke="#B0352A"><path d="M12 34 L15 1 L33 21 A36 36 0 0 1 51 21 L69 1 L72 34 A36 36 0 1 1 12 34 Z" stroke-width="4.5" stroke-linejoin="round"/><g fill="#B0352A" stroke="none" font-family="Noto Serif KR, serif" font-weight="900" font-size="24" text-anchor="middle"><text x="42" y="54">日</text><text x="42" y="79">常</text></g></g></svg>
    </div>
    <div style="display:flex;justify-content:center"><span class="ks" style="font-size:11px;font-weight:700;color:#22382C;border:1px solid #22382C;border-radius:3px;padding:3px 10px">당일 유효 · ${esc(dateDot(c.유효일 || doc.일시))}</span></div>
    <div style="height:34px;margin:2px 6px 0;background:repeating-linear-gradient(90deg,#23201C 0 2px,transparent 2px 4px,#23201C 4px 5px,transparent 5px 8px,#23201C 8px 11px,transparent 11px 12px,#23201C 12px 13px,transparent 13px 16px)"></div>
    <span style="text-align:center;font-size:10px;letter-spacing:.3em;color:#6E675C;margin-top:-6px">${esc(doc.발급번호.replace(/-/g, ' '))}</span>
    <footer style="display:flex;flex-direction:column;align-items:center;gap:4px;padding-top:4px"><span style="font-size:9px;letter-spacing:.5em;color:#B8B0A2">·········</span>
      <span class="serif" style="font-size:14px">홀린 듯, 또 오시게.</span></footer>
  </article><div class="rc-edge"></div></div>`;
}

/* 모던 BAR 백일몽 계산서 */
function barTab(doc) {
  const c = doc.내용 || {};
  return `<article class="bt" aria-label="백일몽 계산서">${cancelStamp(doc)}<div class="in">
    <header style="display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center">
      <span style="display:flex;align-items:center;gap:8px;color:#C9A55B"><span style="width:36px;height:1px;background:#C9A55B"></span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 2l3 10-3 10-3-10z"/></svg><span style="width:36px;height:1px;background:#C9A55B"></span></span>
      <span class="mono" style="font-size:10px;letter-spacing:.4em;color:#C9A55B">MODERN BAR</span><span class="serif" style="font-size:24px;font-weight:700;letter-spacing:.12em">백일몽</span><span class="serif" style="font-size:11px;color:#B5A8B2;letter-spacing:.3em">白 日 夢</span></header>
    <div class="col mono" style="gap:3px;border-top:1px solid #3A2A36;padding-top:10px"><span class="kv"><span>TAB</span><span>${esc(doc.발급번호)}</span></span><span class="kv"><span>일시</span><span>${esc(dotTime(doc))}</span></span>
      <span class="kv" style="font-family:var(--sans)"><span>손님</span><span>${esc(doc.행위 ? doc.행위.이름 : '')} 요원</span></span><span class="kv" style="font-family:var(--sans)"><span>결제 카드</span><span>${cardOf(c)}</span></span></div>
    ${c.VIP ? `<div class="col" style="align-items:center;gap:2px;border-top:1px solid #C9A55B;padding-top:10px"><span class="mono" style="font-size:10px;letter-spacing:.3em;color:#C9A55B">VIP ORDER</span><span class="serif" style="font-size:15px">"사장님, 여기서부터 저기까지!"</span></div>` : ''}
    <div class="col" style="gap:9px;border-top:1px dashed #5A4A5A;padding-top:10px">${(c.구분 || []).map((g) => `<div class="col" style="gap:2px"><span class="between" style="font-size:13px"><span>${esc(g.구분)}</span><span class="mono" style="font-size:12px">${fmt(g.가격)}P</span></span>${c.VIP ? g.메뉴.map((n) => `<span class="between" style="font-size:12px;color:#DCCFD8;padding-left:8px"><span>${esc(n)}</span><span class="mono" style="color:#8E8294">1</span></span>`).join('') : `<span style="font-size:11px;color:#B5A8B2;line-height:1.5">${esc(g.메뉴.join(', '))}</span>`}</div>`).join('')}</div>
    <div class="between" style="border-top:1px solid #C9A55B;padding-top:10px"><span style="font-size:13px;font-weight:700">이용 금액</span><span class="mono" style="font-size:22px;color:#E9CD86">${fmt(c.합계)}P</span></div>
    ${c.무료사유 ? `<div class="tiny" style="color:#B5A8B2;text-align:right">${esc(c.무료사유)} · 원래 ${fmt(c.원가)}P</div>` : ''}
    <div class="between"><span style="font-size:11px;color:#B5A8B2;line-height:1.6;white-space:nowrap">오늘 밤 계산 완료<br>자정까지 유효</span>
      <svg width="118" height="40" viewBox="0 0 118 40"><defs><linearGradient id="foil${++_sealN}" x1="0" x2="1"><stop offset="0" stop-color="#8C6A2C"/><stop offset=".5" stop-color="#F1D58C"/><stop offset="1" stop-color="#9A7631"/></linearGradient></defs>
      <rect x="1.5" y="1.5" width="115" height="37" fill="none" stroke="url(#foil${_sealN})" stroke-width="1.6"/><rect x="5" y="5" width="108" height="30" fill="none" stroke="url(#foil${_sealN})" stroke-width=".6"/>
      <text x="59" y="27" text-anchor="middle" font-family="Noto Serif KR, serif" font-weight="700" font-size="17" letter-spacing="7" fill="url(#foil${_sealN})">白日夢</text></svg></div>
    <footer style="text-align:center;font-family:var(--serif);font-size:13px;border-top:1px solid #3A2A36;padding-top:10px">깨고 싶지 않은 꿈이었다면, 또 오세요.</footer>
  </div></article>`;
}

/* 구내식당 식권 */
function mealTicket(doc) {
  const c = doc.내용 || {};
  const autos = (doc.줄 || []).slice(1).filter((l) => l.증감);
  const eff = (c.효과목록 || []).map((e) => {
    const a = autos.find((x) => x.내용 && x.내용.효과 === e.이름);
    return `<div class="col" style="gap:2px;background:#F1EEE6;border-radius:6px;padding:6px 8px"><span style="font-size:12.5px;font-weight:700">${e.종류 === '꽝' || e.이름.startsWith('[꽝]') ? '<span style="color:#8A8E92">[꽝]</span> ' : ''}${esc(e.이름.replace('[꽝] ', ''))}${a ? ` <span class="mono" style="color:#2F6B45">+${a.증감}P</span>` : ''}</span>${e.내용 ? `<span style="font-size:11px;color:#4A4E52;line-height:1.5">${esc(e.내용)}</span>` : ''}</div>`;
  }).join('');
  return `<article class="tk" aria-label="구내식당 식권">${cancelStamp(doc)}
    <div class="tail"><span class="mono" style="font-size:9px;color:#6B6F73;writing-mode:vertical-rl;letter-spacing:.1em">No. ${esc(doc.발급번호)}</span><span style="width:22px;height:22px;border-radius:50%;border:1.5px dashed #C9C4B8;background:#DCE7E2;box-shadow:inset 0 1px 3px rgba(0,0,0,.35)"></span></div>
    <div class="main"><div class="between" style="align-items:flex-start"><span class="col" style="gap:0"><span style="font-size:10px;color:#2F5D57;font-weight:700;letter-spacing:.2em">괴현상관리국 구내식당</span><span class="serif" style="font-size:30px;font-weight:900;letter-spacing:.3em;line-height:1.2">食券</span></span>
      ${c.특식 ? '<span style="font-size:10px;font-weight:700;color:#fff;background:#C8553D;border-radius:3px;padding:2px 6px;margin-top:2px">특식</span>' : '<span style="font-size:10px;font-weight:700;color:#2F5D57;border:1px solid #2F5D57;border-radius:3px;padding:2px 6px;margin-top:2px">식권</span>'}</div>
      <span class="serif" style="font-size:14px;font-weight:700">${c.특식 ? '[특이한] 토요일 특식' : '오늘의 식사'}</span>
      <div class="col" style="gap:2px"><span class="kv"><span>일시</span><span>${esc(dotTime(doc))}</span></span><span class="kv"><span>요원</span><span>${esc(doc.행위 ? doc.행위.이름 : '')} 요원</span></span>
        <span class="kv"><span>결제</span><span>${fmt(c.식권가격)}P${c.카드결제 ? ' · ' + cardOf(c) : ''}${c.무료사유 ? ' · ' + esc(c.무료사유) : ''}</span></span></div>
      <div style="border-top:1px dashed #C9C4B8;padding-top:8px;display:flex;flex-direction:column;gap:5px"><span style="font-size:11px;color:#5F6368">식후 효과</span>${eff}</div>
      ${c.스탬프 ? `<span class="tiny" style="color:#2F5D57">특별 스탬프 +${c.스탬프}</span>` : ''}
      <span style="font-size:10px;color:#8A8E92">당일 1회 · 남기지 말고 드세요</span>
      <svg width="46" height="46" viewBox="0 0 84 84" style="position:absolute;right:64px;top:10px;transform:rotate(-8deg);opacity:.85;mix-blend-mode:multiply"><circle cx="42" cy="42" r="36" fill="none" stroke="#C8453A" stroke-width="5"/><text x="42" y="56" text-anchor="middle" font-family="Noto Serif KR, serif" font-weight="900" font-size="38" fill="#C8453A">食</text></svg>
    </div></article>`;
}

/* 사다리 결과판 (5명 결과 한 장) */
function ladderBoardImage(b) {
  return `<article class="board-img"><div class="between"><div class="col" style="gap:2px"><span class="mono" style="font-size:10px;letter-spacing:.12em;color:#6B5A44;white-space:nowrap">K.A.P.M.B. / 복지과 · 사다리</span>
    <h1 class="serif" style="margin:0;font-size:22px">사다리 ${b.판번호}번 판 결과</h1><span class="small" style="color:#6B5A44">${esc(b.끝난일시 || '')}</span></div>${sealSvg('#8A3A1E', 56)}</div>
    ${ladderSvg(b, true)}
    <div class="col" style="gap:6px">${(b.결과 || []).filter((x) => x.요원).sort((a, c) => c.금액 - a.금액).map((x) => {
      const m = member(x.요원); return `<div class="between" style="font-size:14px;border-bottom:1px dashed #CBBE9F;padding-bottom:4px"><span>${esc(beastOf(b, x.칸))} · <b>${esc(m ? m.이름 : '')}</b></span><span class="mono">+${fmt(x.금액)}P</span></div>`;
    }).join('')}</div>
    </article>`;
}
/** 사다리 그림 (svg). done이면 가로줄·결과 표시, highlight = 강조할 칸(1~5) */
function ladderSvg(b, done, highlight) {
  const W = 320, H = 260, top = 44, bot = 216, xs = [0, 1, 2, 3, 4].map((i) => 32 + i * 64);
  const gl = Array.isArray(b.가로줄) ? { 층: 9, 줄: b.가로줄 } : (b.가로줄 || {});
  const layers = gl.층 || 9;
  const lines = gl.줄 || [];
  const yOf = (r) => top + 14 + r * ((bot - top - 28) / Math.max(layers - 1, 1));
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Noto Sans KR, sans-serif">`;
  xs.forEach((x, i) => {
    const sl = (b.칸 || [])[i] || {}; const nm = sl.요원 ? sl.요원.이름 : '';
    s += `<text x="${x}" y="16" text-anchor="middle" font-size="10.5" font-weight="700" fill="#6B4A2A">${esc(beastOf(b, i + 1))}</text><text x="${x}" y="32" text-anchor="middle" font-size="11" font-weight="700" fill="#2A2218">${esc(nm.split(' ')[0] || '·')}</text>`;
    s += `<line x1="${x}" y1="${top}" x2="${x}" y2="${bot}" stroke="#8B7355" stroke-width="3" stroke-linecap="round"/>`;
  });
  if (done) lines.forEach(([r, g]) => { s += `<line x1="${xs[g]}" y1="${yOf(r)}" x2="${xs[g + 1]}" y2="${yOf(r)}" stroke="#8B7355" stroke-width="3" stroke-linecap="round"/>`; });
  else s += `<rect x="16" y="${top + 8}" width="${W - 32}" height="${bot - top - 16}" rx="10" fill="#E9DFC6" opacity=".9"/><text x="${W / 2}" y="${(top + bot) / 2 + 4}" text-anchor="middle" font-size="12" fill="#6B5A44">5명이 모이면 가로줄이 그려집니다</text>`;
  if (done && highlight) {
    let pos = highlight - 1; let d = `M${xs[pos]} ${top}`;
    for (let r = 0; r < layers; r++) {
      const y = yOf(r);
      if (lines.some((l) => l[0] === r && l[1] === pos)) { d += ` L${xs[pos]} ${y} L${xs[pos + 1]} ${y}`; pos++; }
      else if (lines.some((l) => l[0] === r && l[1] === pos - 1)) { d += ` L${xs[pos]} ${y} L${xs[pos - 1]} ${y}`; pos--; }
    }
    d += ` L${xs[pos]} ${bot}`;
    s += `<path d="${d}" fill="none" stroke="#C0392B" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" class="ladpath"/>`;
  }
  (b.신수 || []).forEach((p, i) => {
    s += `<rect x="${xs[i] - 29}" y="${bot + 6}" width="58" height="30" rx="6" fill="#3A2E22"/><text x="${xs[i]}" y="${bot + 26}" text-anchor="middle" font-size="13" font-weight="700" fill="#F4EEDD">${fmt(p.금액)}P</text>`;
  });
  return s.replace(`viewBox="0 0 ${W} ${H}"`, `viewBox="0 0 ${W} ${H + 30}"`) + '</svg>';
}
/** 모집 공고 이미지 */
function recruitImage(b) {
  const left = 5 - (b.참가수 || 0);
  return `<article class="board-img" style="border-top-color:#7A1F1A"><span class="mono" style="font-size:10px;letter-spacing:.12em;color:#6B5A44">K.A.P.M.B. / 복지과 · 사다리 모집 공고</span>
    <h1 class="serif" style="margin:0;font-size:26px">사다리 ${b.판번호}번 판</h1>
    <div class="small">연 요원: <b>${esc(label(b.연요원))}</b></div>
    <div class="row" style="gap:6px">${(b.칸 || []).map((s) => `<span style="flex:1;text-align:center;border:1.5px ${s.요원 ? 'solid #6B4A2A' : 'dashed #B8A27A'};border-radius:8px;padding:8px 2px;font-size:11px">${esc(beastOf(b, s.칸))}<br><b>${s.요원 ? esc(s.요원.이름.split(' ')[0]) : '빈 칸'}</b></span>`).join('')}</div>
    <div class="serif" style="font-size:18px;text-align:center">남은 칸 <b>${left}</b> · 5명이 모이면 자동 시작</div>
    <div class="mono tiny" style="text-align:center;word-break:break-all;color:#4A3A2A">${esc(b.링크 || '')}</div>
    <span class="tiny" style="text-align:center;color:#6B5A44">링크를 눌러 빈 신수를 고르세요 · 자정까지 안 차면 참가비 환불</span></article>`;
}
/** 소지품 목록 이미지 (기록 없음, 발급번호 없음) */
function itemsImage(text) {
  const lines = text.split('\n'); const [t1, who2, at] = lines;
  const body = lines.slice(3).join('\n').trim().split('\n\n').map((g) => { const l = g.split('\n'); return `<div class="col" style="gap:3px"><b style="font-size:13px;border-bottom:1px solid #1D2126;padding-bottom:2px">${esc(l[0])}</b>${l.slice(1).map((x) => `<span style="font-size:13px">${esc(x)}</span>`).join('')}</div>`; }).join('');
  return `<article class="doc-off"><div class="col" style="gap:2px"><span class="mono" style="font-size:10px;letter-spacing:.12em;color:#5F6368">K.A.P.M.B. / 총무과</span><h1 class="ttl">소지품 목록</h1><span style="font-size:12px;color:#5F6368">${esc(who2)} · ${esc(at)}</span></div>
    ${body}<div class="sign"><div class="signrow"><b>괴현상관리국 총무과장</b>${sealSvg()}</div></div></article>`;
}
/** 스토리 지참 목록 이미지 (기록 없음, 발급번호 없음 · 소지품은 그대로) */
function packImage(c) {
  const body = c.묶음.map((g) => `<div class="col" style="gap:5px"><b style="font-size:13px;border-bottom:1px solid #1D2126;padding-bottom:2px">${esc(g.종류)}</b>${g.줄.map((y) => `<div class="col" style="gap:1px"><div class="ln" style="font-size:13px"><span>${esc(y.이름)}</span><span class="v">${y.수량}</span></div>${y.요약 ? `<span style="font-size:11px;line-height:1.5;color:#4A4E52">${esc(y.요약)}</span>` : ''}</div>`).join('')}</div>`).join('');
  return `<article class="doc-off"><div class="col" style="gap:2px"><span class="mono" style="font-size:10px;letter-spacing:.12em;color:#5F6368">K.A.P.M.B. / 총무과</span><h1 class="ttl">스토리 지참 목록</h1><span style="font-size:12px;color:#5F6368">${esc(c.요원)} · ${esc(c.일시)}</span></div>
    ${c.제목 ? `<dl><dt>스토리</dt><dd><b>${esc(c.제목)}</b></dd></dl>` : ''}
    ${body}<span class="chk">지참 예정 목록 · 실제 사용 여부는 스토리 종료 후 정리</span><div class="sign" style="padding:10px 0 4px"><b class="serif" style="font-size:15px;letter-spacing:.06em;text-align:center">요원들의 안전한 복귀를 기원합니다.</b></div></article>`;
}

/* ───────── 해월당 오늘의 패 (포인트 없음 · 밴드에 올려 인연 찾기) ───────── */
const BOND_MARK = { 매화: '梅', 학: '鶴', 구름: '雲', 나비: '蝶', 대나무: '竹', 달: '月', 소나무: '松', 국화: '菊', 거북: '龜', 연꽃: '蓮', 물결: '波', 별: '星', 해: '日', 산: '山', 사슴: '鹿', 모란: '牡' };
function fortuneCard(doc) {
  const c = doc.내용 || {};
  const proxy = doc.행위 && doc.대상 && doc.행위.번호 !== doc.대상.번호;
  return `<article class="fortune" aria-label="오늘의 패">${cancelStamp(doc)}
    <div class="between" style="align-items:flex-start"><div class="col" style="gap:2px"><span class="mono" style="font-size:9.5px;letter-spacing:.24em;color:#C9A55B">HAEWOLDANG · 海月堂</span>
      <span class="serif" style="font-size:24px;font-weight:900;letter-spacing:.08em">오늘의 패</span><span style="font-size:11px;color:#B9B4C8">${esc(doc.일시표시 || '')}</span></div>
      <svg width="44" height="44" viewBox="0 0 84 84" style="transform:rotate(6deg);opacity:.9"><circle cx="42" cy="42" r="34" fill="none" stroke="#C9A55B" stroke-width="3"/><circle cx="42" cy="42" r="27" fill="none" stroke="#C9A55B" stroke-width="1"/><text x="42" y="54" text-anchor="middle" font-family="Noto Serif KR, serif" font-weight="900" font-size="32" fill="#C9A55B">月</text></svg></div>
    <div class="fortune-card"><div class="crop"><img src="${img(c.이미지)}" alt="${esc(c.카드)}"></div></div>
    <div class="col" style="align-items:center;gap:2px;text-align:center"><b class="serif" style="font-size:26px;letter-spacing:.1em">${esc(c.카드)}</b>
      <span style="font-size:12px;color:#B9B4C8">${esc(doc.대상 ? doc.대상.이름 : '')} 요원의 패${proxy ? ` · ${esc(doc.행위.이름)} 요원이 대신 뽑음` : ''}</span></div>
    ${c.인연 ? `<div class="bond"><span class="bondmark">${esc(BOND_MARK[c.인연] || c.인연.slice(0, 1))}</span><div class="col" style="gap:2px"><span style="font-size:10.5px;color:#C9A55B;letter-spacing:.2em">오늘의 인연</span><b class="serif" style="font-size:18px">${esc(c.인연)} 문양</b><span style="font-size:11px;color:#CFC8DC;line-height:1.5">같은 문양을 지닌 이와 오늘 잘 맞습니다.</span></div></div>` : ''}
    <span class="mono" style="font-size:9px;color:#6E6985;text-align:center;letter-spacing:.08em">No. ${esc(doc.발급번호)}</span></article>`;
}

/* ───────── 귀전 던지기 결과 (포인트 없음 · 3~5회 성공은 단계별 멘트) ───────── */
const GJ_TIERS = {
  3: ['中吉', '중길', '세 닢 연속! 귀전함 주변이 술렁입니다.', '#9FD3A8'],
  4: ['大吉', '대길', '네 닢이 연달아 맞았습니다. 관리국 복도에 소문이 돕니다.', '#E9CD86'],
  5: ['天運', '천운', '다섯 닢 전부. 오늘 하늘이 당신 편입니다.', '#F6D77A']
};
function gjTier(succ) { return GJ_TIERS[Math.min(5, succ)] || null; }
function gwijeonCard(doc) {
  const c = doc.내용 || {};
  const s = Number(c.성공 || 0), t = gjTier(s);
  const proxy = doc.행위 && doc.대상 && doc.행위.번호 !== doc.대상.번호;
  const rounds = (c.라운드 || []).map((r) => `<div class="row" style="gap:5px;flex-wrap:wrap;justify-content:center">${r.순서.map((f, j) => {
    const res = r.결과[j]; const ok = res !== undefined && res === f;
    return `<span class="gjslot ${res === undefined ? '' : ok ? 'ok' : 'ng'}">${esc(f)}</span>`;
  }).join('')}</div>`).join('');
  const head = t ? `<span class="serif gjtier ${s >= 5 ? 'top' : ''}" style="color:${t[3]}">${t[0]}</span><b class="serif" style="font-size:22px;color:${t[3]}">${t[1]}</b><span style="font-size:13px;color:#E8DCC6;line-height:1.6">${t[2]}${c.실패 ? '<br><span style="color:#C8B8A0">…마지막 닢이 미끄러졌습니다.</span>' : ''}</span>`
    : `<b class="serif" style="font-size:22px">${c.실패 ? (s ? `성공 ${s}회 뒤 실패` : '첫 닢에서 실패') : `${s}회 연속 성공`}</b>`;
  return `<article class="gjcard ${s >= 5 ? 'gold' : ''}" aria-label="귀전 던지기 결과">${cancelStamp(doc)}
    <div class="between"><span class="mono" style="font-size:9.5px;letter-spacing:.24em;color:#C9A55B">GWIJEON</span><span style="font-size:11px;color:#C8B8A0">${esc(doc.일시표시 || '')}</span></div>
    <div class="col" style="align-items:center;gap:6px;text-align:center;padding:6px 0">${head}</div>
    <div class="col" style="gap:6px">${rounds}</div>
    <span style="font-size:12px;color:#C8B8A0;text-align:center">${esc(doc.대상 ? doc.대상.이름 : '')} 요원${proxy ? ` · ${esc(doc.행위.이름)} 요원이 대신 던짐` : ''}</span>
    <span class="mono" style="font-size:9px;color:#7A6A58;text-align:center">No. ${esc(doc.발급번호)}</span></article>`;
}

/* ───────── RP 효과 사용증 (쿠폰 모양 · 밴드 RP에 붙임) ───────── */
function rpUseTicket(doc) {
  const c = doc.내용 || {};
  const names = c.목록 || [c.품목];
  return `<article class="rpticket" aria-label="RP 효과 사용증">${cancelStamp(doc)}
    <div class="rp-l"><span class="serif" style="font-size:22px;font-weight:900;writing-mode:vertical-rl;letter-spacing:.3em;color:#7A1F1A">使用證</span></div>
    <div class="rp-r"><span class="mono" style="font-size:9.5px;letter-spacing:.2em;color:#7A1F1A">K.A.P.M.B. · RP 효과 사용증</span>
      <div class="col" style="gap:4px">${names.map((n) => `<b class="serif" style="font-size:17px">${esc(n)}</b>`).join('')}</div>
      ${c.설명 ? `<span style="font-size:11.5px;color:#4A4E52;line-height:1.55">${esc(c.설명)}</span>` : ''}
      <div class="col" style="gap:2px;font-size:11px;color:#5F6368;border-top:1px dashed #C9B9A0;padding-top:6px"><span style="white-space:nowrap">${esc(doc.대상 ? doc.대상.이름 : '')} 요원 · ${esc(dotTime(doc))}</span></div>
      <div class="between" style="font-size:10.5px"><span style="color:#7A1F1A">사용 완료</span><span class="mono" style="color:#5F6368">${esc(doc.발급번호)}</span></div></div></article>`;
}
