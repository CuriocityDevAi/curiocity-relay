// sim/core/shell/flow.js — M3-1212-E: 설계심 흐름 (통과/실패 종료 · 말풍선 종류와 정답). 경로 목록은 library.js.
// 화면 정본 = sim/design/flow-20261212/{Main,Fail}.dc.html · 명세 = specs/screens/simulator.md

const BUBBLE_KINDS = { wrong: '값·동작이 틀림', change: '화면을 바꾸고 싶음', tool: '설계심 도구 문제' };
const ASK_LATER = '오케가 되물을 예정';
// kind 가 없는 옛 말풍선은 틀림으로 읽는다.
const kindOf = (b) => (BUBBLE_KINDS[b?.kind] ? b.kind : 'wrong');
// 시안(제안) 위에 단 말풍선 — 제안에 대한 말이지 이번 경로의 실패가 아니다 (M3-1217-A).
const onProposal = (b) => Array.isArray(b?.targets) && b.targets.length > 0 && b.targets.every((t) => t?.proposal);
// 경로의 실패 판정에 들어가는 말풍선 — 설계심 도구 문제는 제품과 무관하다 · 시안 위 말풍선도 빠진다.
const isJudged = (b) => kindOf(b) !== 'tool' && !onProposal(b);

const mapScreens = () => (Array.isArray(state.actionMap?.screens) ? state.actionMap.screens : []);

const wrongCount = (bubbles) => bubbles.filter((b) => isJudged(b) && kindOf(b) === 'wrong').length;
// 통과로 끝낼 수 없는 경로: 걸은 단계가 없거나, 틀림 말풍선이 하나라도 있다 (보냄·안 보냄 무관 · Kyu 12-12 "막기").
function passBlocked() {
  const { steps, bubbles } = currentWalk();
  return steps.length === 0 || wrongCount(bubbles) > 0;
}

// ─────────────────── 대상 이름 ───────────────────
// 타임라인 대상 (M2-1217-AE) — 화면 박스 = tl-screen · 박스 안 액션 칩 = tl-action (계획서 4(a)).
const isTimelineTarget = (t) => t?.kind === 'tl-screen' || t?.kind === 'tl-action';
function timelineTargetScreenName(t) {
  const s = mapScreens().find((x) => x.id === t.screen_id);
  return s ? (s.name || s.id) : (timelineScreenName(mapScreens(), { app: t.app, screen: t.screen_id }) || t.screen_id || '이름 없는 화면');
}
function targetLabel(t) {
  if (!t) return '';
  if (t.kind === 'screen') return '화면 전체';
  if (t.kind === 'tl-screen') return timelineTargetScreenName(t);
  if (t.kind === 'tl-action') return t.name || timelineActionLabel(mapScreens(), { app: t.app, testid: t.testid }) || timelineHumanizeTestid(t.testid) || '이름 없는 액션';
  const known = t.testid ? state.names[t.app]?.[t.testid]?.ko : null;
  return t.name || known || (t.label ? t.label + ' 박스' : null) || t.testid || '이름 없는 부분';
}
// 고른 요소를 감싼 testid 로 어느 화면인지 찾는다 — 주소가 안 바뀌는 앱도 맞게.
function targetScreenId(t, live = true) {
  if (!t) return null;
  if (isTimelineTarget(t)) return t.screen_id ?? null;
  for (const testid of [t.testid, ...(t.within ?? [])]) {
    const id = testid && resolveScreenIdForStep(mapScreens(), { app: t.app, testid });
    if (id) return id;
  }
  if (!live) return null;
  const screen = state._resolvedScreenByApp?.[t.app] ?? state.currentScreenByApp[t.app];
  return screen ? _resolveScreenObj(mapScreens(), { app: t.app, screen })?.id ?? null : null;
}
function whereOf(targets) {
  const t = (targets ?? [])[0];
  if (!t) return '';
  const apps = [...new Set(targets.map((x) => x.app))];
  if (apps.length > 1 || targets.some(isTimelineTarget)) {
    // 레인별로 묶는다 — "POS · 결제화면 + 손님 · 금액표시". 화면 단위 대상은 화면 이름만, 그 밖의 대상은 이름을 뒤에 붙인다.
    return apps.map((app) => {
      const mine = targets.filter((x) => x.app === app);
      const screens = [...new Set(mine.map((x) => (x.kind === 'tl-screen' ? timelineTargetScreenName(x) : mapScreens().find((s) => s.id === targetScreenId(x))?.name)).filter(Boolean))];
      const names = mine.filter((x) => x.kind !== 'tl-screen').map(targetLabel);
      return [laneLabel(app), screens.join(', '), names.join(', ')].filter(Boolean).join(' · ');
    }).join(' + ');
  }
  const screen = mapScreens().find((s) => s.id === targetScreenId(t));
  return [laneLabel(t.app), screen?.name, (targets.length > 1 ? targets.map(targetLabel).join(', ') : targetLabel(t))].filter(Boolean).join(' · ');
}

// 서버로 보내는 말풍선 모양 — 보내기·승인·실패 저장이 같이 쓴다.
function bubblePayload(b) {
  return {
    id: b.id, step: b.step, text: b.text, targets: b.targets, sent: !!b.sent, dirty: !!b.dirty,
    revisions: b.revisions ?? [], attachments: b.attachments ?? [], channel_id: b.channel_id ?? null,
    kind: kindOf(b), expected: b.expected ?? null, want_proposal: b.want_proposal ?? kindOf(b) === 'change',
  };
}

// ─────────────────── 사진에 손님 번호가 안 찍히게 (M3-1213-V) ───────────────────
// 실패 케이스의 사진은 채널로 올라간다. 찍기 직전의 사본에서만 숫자를 가리고 앱 화면은 건드리지 않는다.
const SHOT_GAP = '[\\s().\\-\\u2010-\\u2015]{0,3}';
const SHOT_PHONE = new RegExp(`(?<![\\p{L}\\d]|\\d[.,])(?:(?:\\+?${SHOT_GAP}62(?:${SHOT_GAP}0)?|0)${SHOT_GAP})?8(?:${SHOT_GAP}\\d){7,12}(?!\\d)`, 'gu');
const isMoney = (t) => /^[1-9]\d{0,2}(?:[.,]\d{3})+$/.test(t);
const hideShotDigits = (t) => t.replace(/\d/g, '•');

function hidePhonesIn(root) {
  const textsOf = (el) => {
    const walker = root.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT), out = [];
    while (walker.nextNode()) out.push(walker.currentNode);
    return out;
  };
  const hide = (nodes) => {
    for (const m of nodes.map((t) => t.data).join('').matchAll(SHOT_PHONE)) {
      if (isMoney(m[0])) continue;
      let at = 0;
      for (const t of nodes) {
        const from = Math.max(0, m.index - at), to = Math.min(t.data.length, m.index + m[0].length - at);
        at += t.data.length;
        if (from < to) t.data = t.data.slice(0, from) + hideShotDigits(t.data.slice(from, to)) + t.data.slice(to);
      }
    }
  };
  for (const t of textsOf(root)) hide([t]);
  // 번호를 조각조각 나눠 그린 칸 — 긴 덩어리까지 이어 보면 상관없는 숫자끼리 붙는다.
  for (const el of [...root.querySelectorAll('*')].reverse()) if (el.childElementCount && el.textContent.length <= 60) hide(textsOf(el));
  for (const el of root.querySelectorAll('input, textarea')) {
    if (el.value.replace(/\D/g, '').length < 7 || isMoney(el.value.replace(/^\D+/, ''))) continue;
    el.value = hideShotDigits(el.value);
    el.setAttribute('value', el.value);
  }
}

// 앱 화면이 다시 열리면 찍는 도구도 새것이라 고를 때마다 확인한다. 못 끼웠으면 그 사진은 채널에 올리지 않는다.
let _shotsGuarded = true;
function guardShots() {
  for (const id of state.appIds) {
    try {
      const win = frameRefs[id]?.iframe?.contentWindow, lib = win?.htmlToImage;
      if (!lib || lib.hidesPhones) continue;
      win.htmlToImage = { ...lib, hidesPhones: true, toJpeg: (node, opts) => { hidePhonesIn(node); return lib.toJpeg(node, opts); } };
      if (!win.htmlToImage.hidesPhones) _shotsGuarded = false;
    } catch (_) { _shotsGuarded = false; }
  }
}

// ─────────────────── 떠 있는 말풍선 팝업 (M3-1217-I · 계획서 3-3) ───────────────────
// 화면 흐름 밖(position:fixed)에 떠서 두 앱 화면을 밀지 않는다. 고른 대상 옆(다른 대상을 덜 가리는 쪽 · M3-1217-S)에 뜨고, 머리줄을 끌면 옮겨진다.
// 끈 자리는 이번 열림 동안만 기억한다 (다른 대상에서 엉뚱한 곳에 뜨지 않게). 바깥 클릭으로 닫지 않는다 — Shift+클릭으로 대상을 더 고르니까.
let _panelSig = null;
let _popWasOn = false;
let _popDragged = null;   // { left, top } — 이번 열림 동안 끈 자리
let _escSnap = null;      // Esc · [닫기] 를 누른 순간 쓰던 글 { key, snap }
// 닫으며 남긴 글 — 같은 단계 · 같은 대상 묶음을 다시 고르면 되살린다 (M0-1217-Z · 백로그 7 · #325 nit 4).
//   다른 단계 · 다른 대상이면 빈 칸 — 남긴 글은 버리지 않고 원래 묶음으로 돌아오면 되살아난다.
//   (state.draft 에 두면 대상 없는 말풍선이 저장된다)
let _keptDraft = new Map(); // 묶음 열쇠 → 쓰던 글
const POP_KEPT_MAX = 20;    // 남겨 두는 묶음 수 — 넘으면 가장 오래된 것부터 버린다

// 대상 하나의 열쇠 — 같은 것을 다시 고르면 같은 값 (좌표는 화면 크기 · 스크롤에 따라 바뀌니 쓰지 않는다).
function popTargetKey(t) {
  if (isTimelineTarget(t)) return tlKey(t);
  return [t?.app, t?.kind, t?.testid ?? '', t?.css ?? '', t?.label ?? '', (t?.within ?? []).join('>')].join('|');
}
// 묶음 열쇠 = 단계 + 대상들(순서 무관).
const popDraftKey = (sel) => JSON.stringify([state.currentStep ?? null, sel.map(popTargetKey).sort()]);
function keepDraft(k) {
  _keptDraft.delete(k.key);
  _keptDraft.set(k.key, k.snap);
  while (_keptDraft.size > POP_KEPT_MAX) _keptDraft.delete(_keptDraft.keys().next().value);
}

function snapDraft() {
  const v = (id) => document.getElementById(id)?.value;
  const snap = { draft: v('draft-popover') ?? state.draft, draftKind: state.draftKind, draftExpected: v('draft-expected') ?? state.draftExpected, draftAttachments: state.draftAttachments };
  return snap.draft.trim() || snap.draftExpected.trim() || snap.draftAttachments.length ? { key: popDraftKey(state.sel), snap } : null;
}
function closePopoverKeepDraft() {
  _escSnap = snapDraft();
  clearSel();
}
// app.js 의 Esc 처리(clearSel → resetDraft)보다 먼저 쓰던 글을 집어 둔다 — 닫는 것은 그대로 app.js 가 한다.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && state.sel.length > 0 && _popWasOn) _escSnap = snapDraft();
}, true);

// 고른 대상의 화면 좌표 — 앱 화면 안 좌표(rect)를 iframe 자리로 옮긴다. 화면 전체면 그 프레임.
function targetBox(t) {
  if (isTimelineTarget(t)) { // 타임라인 박스·칩 옆
    const el = document.querySelector('[data-tl-key="' + CSS.escape(tlKey(t)) + '"]');
    return el ? el.getBoundingClientRect() : null;
  }
  const f = laneView(frameRefs[t?.app])?.getBoundingClientRect();
  if (!f) return null;
  if (!t.rect) return { left: f.left, top: f.top, right: f.right, bottom: f.top + 40 };
  const k = t.view?.w ? f.width / t.view.w : 1;
  return { left: f.left + t.rect.x * k, top: f.top + t.rect.y * k, right: f.left + (t.rect.x + t.rect.w) * k, bottom: f.top + (t.rect.y + t.rect.h) * k };
}
const POP_GAP = 8;
const POP_TIE_ABS = 0.5, POP_TIE_REL = 0.15; // 자리 값이 이만큼 안쪽이면 '비슷함' — 예전 자리를 고른다
// M3-1217-S · 창 자리는 '고를 수 있는 다른 대상'을 덜 가리는 쪽으로 — 창을 띄운 채 옆 대상을 Shift+클릭 해 더 고를 수 있게(계획서 3-3).
//   고를 수 있는 대상 = 타임라인 박스·칩(data-tl-key) + 앱 화면(iframe) 안 후보 요소(testid · 조작 요소 · 글자 · 그림). 레인 수 · 레인 이름은 보지 않는다 — 있는 화면을 다 돈다.
//   안을 못 보는 화면(다른 출처)은 화면 전체를 대상 하나로 친다.
const POP_PICKABLE = '[data-testid],button,a[href],input,textarea,select,summary,[role="button"],[role="link"],[role="tab"],[role="checkbox"],[role="radio"],[role="option"]';
const POP_PICKABLE_MAX = 4000; // 한 화면에서 보는 요소 상한 — 자리 고르기가 느려지지 않게
// bridge 는 testid · 조작 요소뿐 아니라 글자 · 그림 상자도 고른다 — 제 글자를 가진 요소 · 그림도 대상으로 친다.
const popPickable = (el) => el.matches(POP_PICKABLE) || el.tagName === 'IMG' || el.tagName === 'svg'
  || [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
function popClip(r, c) {
  const b = c ? { left: Math.max(r.left, c.left), top: Math.max(r.top, c.top), right: Math.min(r.right, c.right), bottom: Math.min(r.bottom, c.bottom) } : r;
  return b.right - b.left >= 1 && b.bottom - b.top >= 1 ? b : null;
}
function pickableBoxes() {
  const out = [];
  const add = (r, clip) => { const b = popClip(r, clip); if (b) out.push(b); };
  for (const el of document.querySelectorAll('[data-tl-key]')) add(el.getBoundingClientRect(), { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight });
  for (const ref of Object.values(frameRefs)) {
    const iframe = ref?.iframe;
    const f = laneView(ref)?.getBoundingClientRect();
    if (!f || f.width < 1 || f.height < 1) continue;
    let doc = null, win = null;
    try { doc = iframe.contentDocument; win = iframe.contentWindow; } catch (_) { /* 다른 출처 */ }
    if (!doc?.body || !win) { add(f); continue; }
    const k = f.width / (win.innerWidth || f.width); // 앱 화면이 줄여 그려져도 화면 좌표로
    const whole = 0.95 * (win.innerWidth || 1) * (win.innerHeight || 1); // 화면을 거의 덮는 요소는 [화면 전체] 몫 (bridge PICK_MAX_AREA 와 같은 선)
    let n = 0;
    for (const el of doc.body.querySelectorAll('*')) {
      if (++n > POP_PICKABLE_MAX) break;
      if (!popPickable(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || r.width * r.height >= whole) continue;
      add({ left: f.left + r.left * k, top: f.top + r.top * k, right: f.left + r.right * k, bottom: f.top + r.bottom * k }, f);
    }
  }
  // 모으는 순서를 화면 좌표 순으로 고정 — 같은 화면이면 늘 같은 값이 나온다(R0-1217-AX nit 5).
  return out.sort((a, b) => a.top - b.top || a.left - b.left || a.bottom - b.bottom || a.right - b.right);
}
// 설계심 셸 자기 단추(막대 단추 · 레인 머리줄 기기 선택 · [화면 전체] …) — 창이 덮으면 셸을 못 쓰니 감점한다(R0-1217-AX nit 2).
//   이름 · 레인 수를 보지 않고 모양(조작 요소)으로만 찾는다. 타임라인 박스·칩(data-tl-key)은 위에서 대상으로 따로 센다 · 창 자신은 뺀다.
const POP_SHELL_CTL = 'button,select,input,textarea,a[href],summary,[role="button"],[role="tab"]';
function shellControlBoxes(pop) {
  const vw = window.innerWidth, vh = window.innerHeight, out = [];
  for (const el of document.querySelectorAll(POP_SHELL_CTL)) {
    if (pop?.contains(el) || el.closest('[data-tl-key]')) continue;
    const b = popClip(el.getBoundingClientRect(), { left: 0, top: 0, right: vw, bottom: vh });
    if (b) out.push(b);
  }
  return out.sort((a, b) => a.top - b.top || a.left - b.left || a.bottom - b.bottom || a.right - b.right);
}
// 창 자리 후보 하나의 값 — 가리는 대상마다 '가린 몫(0~1)'을 더한다. 고른 대상에 가까운 것일수록 무겁게(다음에 고를 것은 대개 바로 옆).
//   고른 대상 자체를 가리면 크게 깎는다 — 창은 대상 '옆'에 있어야 한다.
const POP_SHELL_W = 10;  // 셸 단추 하나를 다 덮으면 10 — 셸 값은 ② 단계에서만 견준다(비슷함 0.5 = 단추 5%)
// M0-1217-AB · 값을 [가까운 몫, 먼 몫] 둘로 나눠 돌려준다 — 고른 대상 · 바로 옆(틈 POP_NEAR_D 이내) 대상이 가까운 몫, 나머지가 먼 몫.
//   자리 고르기는 가까운 몫 → 머리줄 단추 → 레인 가림 → 먼 몫 → 셸 단추 순으로 견준다(placePopover).
const POP_NEAR_D = 48;
function popoverSpotCosts(spot, w, hgt, box, others, picked, shell = []) {
  const area = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const r = { left: spot.left, top: spot.top, right: spot.left + w, bottom: spot.top + hgt };
  let near = 0, far = 0;
  for (const o of others) {
    const cover = area(r, o) / ((o.right - o.left) * (o.bottom - o.top));
    if (!cover) continue;
    const holds = o.left <= box.left && o.top <= box.top && o.right >= box.right && o.bottom >= box.bottom; // 대상을 품은 바깥 상자(목록 등)
    const d = Math.max(0, o.left - box.right, box.left - o.right) + Math.max(0, o.top - box.bottom, box.top - o.bottom);
    const c = cover * (holds ? 1 : 1 + 12 * Math.exp(-d / 30)); // 바로 옆(틈 몇 px) ≈ 13배 · 200px 넘게 떨어지면 ≈ 1배
    if (!holds && d <= POP_NEAR_D) near += c; else far += c;
  }
  for (const p of picked) near += 10 * area(r, p) / Math.max(1, (p.right - p.left) * (p.bottom - p.top));
  for (const c of shell) far += POP_SHELL_W * area(r, c) / Math.max(1, (c.right - c.left) * (c.bottom - c.top));
  return [near, far];
}
function popoverSpotCost(spot, w, hgt, box, others, picked, shell = []) {
  const [near, far] = popoverSpotCosts(spot, w, hgt, box, others, picked, shell);
  return near + far;
}
// M0-1218-B · 머리줄에서 창이 덮으면 안 되는 것 — 누를 수 있는 것(단추 · 체크칸과 그 글 · 링크)과 펼친 안내만. 머리줄 빈 자리는 창이 써도 된다.
//   영역째 피하면 창이 아래로 내려와 앱 화면을 더 가린다(#357 리뷰 blocker 1). 이름을 적지 않고 모양으로 찾으니 단추가 새로 생겨도 된다.
//   머리줄 = 지도(타임라인) 칸 위에 놓인 칸들 + 그 높이에 떠 있는 셸 단추(사이드바 [≡] 등). 화면 밖(스크롤로 올라감)은 없는 것.
const POP_HEAD_FENCE = '[data-slot="map"]';
function headControlBoxes(pop) {
  const main = document.querySelector('[data-testid-sim-main]');
  const fence = main?.querySelector(':scope > ' + POP_HEAD_FENCE);
  if (!fence) return [];
  const view = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight }, out = [];
  const add = (el) => { const b = el && popClip(el.getBoundingClientRect(), view); if (b) out.push(b); };
  for (const slot of main.children) {
    if (slot === fence) break;
    for (const el of slot.querySelectorAll(POP_SHELL_CTL)) {
      add(el.closest('label') ?? el); // 체크칸은 옆 글까지가 누르는 자리
      if (el.getAttribute('aria-expanded') === 'true') add(document.getElementById(el.getAttribute('aria-controls') ?? '')); // 펼친 안내
    }
  }
  const low = Math.max(0, ...out.map((b) => b.bottom));
  for (const c of shellControlBoxes(pop)) if (c.top < low && c.bottom <= low) out.push(c);
  return out;
}
// 창이 앱 화면(레인)을 가리는 몫 — 레인마다 가린 비율(0~1)의 합. 레인 수 · 이름을 보지 않는다.
function laneCoverOf(s, w, hgt) {
  let sum = 0;
  for (const ref of Object.values(frameRefs)) {
    const f = laneView(ref)?.getBoundingClientRect();
    if (!f || f.width < 1 || f.height < 1) continue;
    sum += Math.max(0, Math.min(s.left + w, f.right) - Math.max(s.left, f.left)) * Math.max(0, Math.min(s.top + hgt, f.bottom) - Math.max(s.top, f.top)) / (f.width * f.height);
  }
  return sum;
}
const POP_AWAY_W = 0.05;    // 비켜 선 거리 값 — 200px 옮김 = 셸 단추 하나를 다 덮음. 창이 대상에서 멀리 날아가지 않게
const POP_LANE_TIE = 0.002; // 레인 가림이 이만큼(0.2%) 안쪽이면 같은 것으로 친다
function placePopover(el) {
  const w = el.offsetWidth, hgt = el.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
  const clampX = (x) => Math.max(POP_GAP, Math.min(x, vw - w - POP_GAP));
  const clampY = (y) => Math.max(POP_GAP, Math.min(y, vh - hgt - POP_GAP));
  let left, top;
  if (_popDragged) ({ left, top } = _popDragged);
  else {
    const box = targetBox(state.sel[state.sel.length - 1]) ?? { left: vw / 2, top: 80, right: vw / 2, bottom: 80 };
    // 후보 = 대상 오른쪽 · 왼쪽 × (아래 · 위 · 윗줄 맞춤 · 아랫줄 맞춤). 첫 후보가 예전 자리(오른쪽 아래 · 자리 없으면 왼쪽 아래) — 값이 같으면 예전 자리.
    const right = box.right + POP_GAP, leftSide = box.left - POP_GAP - w;
    const sides = right + w <= vw - POP_GAP ? [right, leftSide] : [leftSide, right];
    const rows = [box.bottom + POP_GAP, box.top - POP_GAP - hgt, box.top, box.bottom - hgt];
    // 줄마다 끝에 대상 옆 그대로 화면 맨 아래 · 맨 위로 민 후보 — 바로 옆이 막혔을 때 세로로 비켜 선다(R0-1217-AX nit 2). 창은 늘 대상 옆 세로 띠에 있다.
    const base = sides.flatMap((x) => [...rows, vh, 0].map((y) => ({ left: clampX(x), top: clampY(y) })));
    const head = headControlBoxes(el);
    const hits = (s) => head.filter((c) => s.left < c.right && s.left + w > c.left && s.top < c.bottom && s.top + hgt > c.top);
    // 머리줄 단추를 덮는 자리마다 비켜 선 자리를 더 낸다 — 같은 높이에서 단추 왼쪽 · 오른쪽으로, 그리고 단추 바로 아래 · 앱 화면 바로 위로. 많이 옮긴 것일수록 뒤.
    const laneTop = Math.min(...Object.values(frameRefs).map((f) => laneView(f)?.getBoundingClientRect()).filter((f) => f?.width >= 1 && f.height >= 1).map((f) => f.top));
    const moved = base.flatMap((s) => {
      const hit = hits(s);
      if (!hit.length) return [];
      const under = Math.max(...hit.map((c) => c.bottom));
      const xs = head.flatMap((c) => [c.left - POP_GAP - w, c.right + POP_GAP]).map(clampX);
      return [...xs.map((x) => ({ left: x, top: s.top })), { left: s.left, top: clampY(under + POP_GAP) }, ...(laneTop - hgt - 2 >= under ? [{ left: s.left, top: clampY(Math.floor(laneTop - hgt - 2)) }] : [])]
        .filter((m) => !hits(m).length).map((m) => ({ ...m, far: Math.abs(m.left - s.left) + Math.abs(m.top - s.top) }));
    }).sort((a, b) => a.far - b.far);
    // 화면 가장자리에 밀려 대상 줄(세로 띠) 위로 올라온 자리는 '옆'이 아니다 — 옆에 설 자리가 하나라도 있으면 뺀다. 비켜 선 자리는 대상 위 · 아래로 떨어져 있어도 된다.
    const beside = (s) => s.left >= box.right || s.left + w <= box.left;
    const apart = (s) => beside(s) || s.top >= box.bottom || s.top + hgt <= box.top;
    const uniq = (list) => list.filter((s, i, a) => a.findIndex((o) => o.left === s.left && o.top === s.top) === i);
    const spots = uniq(base.some(beside) ? [...base.filter(beside), ...moved.filter(apart)] : [...base, ...moved]);
    const picked = state.sel.map(targetBox).filter(Boolean);
    const others = pickableBoxes(), shell = shellControlBoxes(el);
    // 단계로 고른다(각 단계는 '비슷하면 다 남김') — ① 고른 대상 · 바로 옆 대상을 덜 가리는 자리 ② 머리줄 단추를 안 덮는 자리 ③ 앱 화면(레인)을 덜 가리는 자리(M0-1218-B)
    //   ④ 먼 대상을 덜 가리는 자리 ⑤ 셸 단추를 덜 덮고 덜 비켜 선 자리 · 또 비슷하면 앞 후보 = 예전 자리(아래 → …).
    //   비슷함 = 가장 낮은 값 + 작은 차이 이내 — 앱 화면이 조금 달라도 자리가 판마다 튀지 않게(R0-1217-AX blocker 1).
    //   셸 단추보다 옆 대상을 먼저 지킨다: 창을 띄운 채 옆 대상을 더 고르는 것이 이 창의 할 일이다.
    const near = (c, min) => c <= min + Math.max(POP_TIE_ABS, POP_TIE_REL * min);
    const costs = spots.map((s) => popoverSpotCosts(s, w, hgt, box, others, picked));
    const narrow = (alive, val) => { const min = Math.min(...alive.map((a, i) => (a ? val(i) : Infinity))); return alive.map((a, i) => a && near(val(i), min)); };
    let alive = narrow(spots.map(() => true), (i) => costs[i][0]);
    const clear = alive.map((a, i) => a && !hits(spots[i]).length);
    if (clear.some(Boolean)) alive = clear;
    const lane = spots.map((s) => laneCoverOf(s, w, hgt));
    const laneMin = Math.min(...lane.filter((_, i) => alive[i]));
    alive = alive.map((a, i) => a && lane[i] <= laneMin + POP_LANE_TIE);
    alive = narrow(alive, (i) => costs[i][1]);
    const ok = spots.map((s, i) => (alive[i] ? popoverSpotCost(s, w, hgt, box, [], [], shell) + (s.far ?? 0) * POP_AWAY_W : Infinity));
    const shellMin = Math.min(...ok);
    ({ left, top } = spots[ok.findIndex((c) => near(c, shellMin))]);
  }
  el.style.left = Math.round(clampX(left)) + 'px';
  el.style.top = Math.round(clampY(top)) + 'px';
}
// 창이 열려 있는 동안 창 크기 바꾸기 · 스크롤(레인 줄 안 스크롤 포함) 때 자리를 다시 잡는다 (M0-1217-Z · 백로그 8 · #325 nit 5).
//   같은 프레임에 여러 번 와도 한 번만(requestAnimationFrame) · 창을 닫으면 구독을 푼다. 자리 규칙은 placePopover 그대로.
let _popFollowOff = null;
function followPopover(on) {
  if (on && !_popFollowOff) {
    let raf = 0;
    const kick = (e) => {
      if (e?.target?.closest?.('[data-testid-bubble-popover]')) return; // 창 안 글칸 스크롤은 자리와 무관
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const el = document.querySelector('[data-testid-bubble-popover]');
        if (el && state.sel.length) placePopover(el);
      });
    };
    window.addEventListener('resize', kick);
    document.addEventListener('scroll', kick, { capture: true, passive: true });
    _popFollowOff = () => {
      window.removeEventListener('resize', kick);
      document.removeEventListener('scroll', kick, { capture: true });
      if (raf) cancelAnimationFrame(raf);
    };
  } else if (!on && _popFollowOff) {
    _popFollowOff();
    _popFollowOff = null;
  }
}

// 한 번에 담는 대상 상한 (M0-1217-Z · 백로그 12 · #346 nit 3) — 설정 bubble_max_targets 가 있으면 그것 · 없으면 기본값.
//   넘으면 먼저 고른 것부터 상한만큼 담고, 창 '대상' 줄 아래에 'N개 중 M개만 담음' 을 적는다(조용히 빠지지 않게).
const POP_SEL_MAX_DEFAULT = 20;
function popSelMax() {
  const n = Number(state.config?.bubble_max_targets);
  return Number.isInteger(n) && n > 0 ? n : POP_SEL_MAX_DEFAULT;
}
let _selDropped = new Set(); // 이번 열림 동안 상한에 걸려 빠진 대상 열쇠
function capSelection() {
  const max = popSelMax();
  for (const t of state.sel) _selDropped.delete(popTargetKey(t));
  if (state.sel.length <= max) return false;
  for (const t of state.sel.slice(max)) _selDropped.add(popTargetKey(t));
  state.sel = state.sel.slice(0, max);
  return true;
}
// 안을 못 보는 화면(다른 출처)의 레인 — 그 안 부분은 고를 수 없고 [화면 전체]만 된다 (#346 nit 4).
function crossOriginLanes() {
  const out = [];
  for (const [app, ref] of Object.entries(frameRefs)) {
    const iframe = ref?.iframe;
    if (!iframe?.isConnected) continue;
    let doc = null;
    try { doc = iframe.contentDocument; } catch (_) { /* 다른 출처 */ }
    if (!doc?.body) out.push(app);
  }
  return out;
}

// 머리줄 끌기 — pointer capture 라 앱 화면(iframe) 위를 지나가도 놓치지 않는다.
function dragHandle(el) {
  return (e) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    e.preventDefault();
    const start = { x: e.clientX, y: e.clientY, left: el.offsetLeft, top: el.offsetTop };
    const handle = e.currentTarget;
    handle.setPointerCapture?.(e.pointerId);
    el.classList.add('dragging');
    const move = (m) => {
      _popDragged = { left: start.left + m.clientX - start.x, top: start.top + m.clientY - start.y };
      placePopover(el);
    };
    const up = () => {
      el.classList.remove('dragging');
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  };
}

// M0-1217-AB · 창 접기 — [접기] 를 누르면 창이 한 줄(대상 · 쓴 글 첫 줄 · [펼치기])로 줄어 손님 화면을 거의 안 가린다.
//   접힘 여부는 이 브라우저에 기억해 창을 다시 열 때도 그대로(설정 키 하나). 창은 떠 있는 채 · 자리 규칙은 placePopover 그대로.
//   Enter · Space 는 keydown 에서 바로 처리 — <button> 은 Space 를 keyup 에 click 으로 바꾸므로 그 사이 다시 그리기가 돌면 눌림이 사라진다(R0-1217-BB).
const POP_FOLDED = 'sim.bubblePopover.folded';
function popFolded() { try { return window.localStorage.getItem(POP_FOLDED) === '1'; } catch (_) { return false; } }
let _popFoldKeyAt = -1e9;
function togglePopFold() {
  try { window.localStorage.setItem(POP_FOLDED, popFolded() ? '0' : '1'); } catch (_) { /* 저장 못 해도 이번 화면만 */ }
  render();
  document.querySelector('[data-testid-bubble-popover-fold]')?.focus({ preventScroll: true });
}
function popFoldButton(folded) {
  return h('button', {
    type: 'button', class: 'bp-fold', 'data-testid-bubble-popover-fold': folded ? 'unfold' : 'fold', 'aria-expanded': String(!folded),
    title: folded ? '펼치기 — 창을 원래대로' : '접기 — 창을 한 줄로 줄여 화면을 덜 가리기',
    onKeyDown: (e) => {
      if ((e.key !== 'Enter' && e.key !== ' ') || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      _popFoldKeyAt = performance.now();
      togglePopFold();
    },
    onClick: (e) => {
      if (e.detail === 0 && performance.now() - _popFoldKeyAt < 1000) return; // 방금 keydown 으로 처리한 키보드 click
      togglePopFold();
    },
  }, folded ? '펼치기' : '접기');
}
// 접힌 창에서도 ⌘Enter = 말풍선 달기 (글칸이 없어 app.js 의 입력칸 단축키가 안 받는다). Esc 는 app.js 가 그대로 닫는다.
document.addEventListener('keydown', (e) => {
  if (!(e.metaKey || e.ctrlKey) || e.key !== 'Enter' || !_popWasOn || !popFolded() || !state.sel.length) return;
  const tag = e.target?.tagName || '';
  if (tag === 'TEXTAREA' || tag === 'INPUT') return;
  e.preventDefault();
  e.stopImmediatePropagation(); // ⌘O 보내기 대기 중이면 app.js 의 Enter(오케에게 보내기)까지 이어지지 않게 (#357 리뷰 nit 1)
  saveBubble();
}, true);
// 접힌 채 C = 펼치고 글 칸으로 (#357 리뷰 nit 2) — 여기서는 펼쳐 두기만 하고, 글 칸에 포커스를 주는 것은 app.js 의 C 단축키가 그대로 한다.
document.addEventListener('keydown', (e) => {
  if ((e.key !== 'c' && e.key !== 'C') || e.metaKey || e.ctrlKey || !_popWasOn || !popFolded() || !state.sel.length) return;
  const tag = e.target?.tagName || '';
  if (tag === 'TEXTAREA' || tag === 'INPUT') return;
  togglePopFold();
}, true);
// 창 폭 — CSS 변수 --bubble-pop-w 가 기본값(popover.css). 설정 bubble_popover_width(px) 가 있으면 그 값.
function popWidthOverride() {
  const n = Number(state.config?.bubble_popover_width);
  return Number.isFinite(n) && n >= 200 ? n + 'px' : null;
}

function renderBubblePopover(slot) {
  if (state.sel.length > 0 && capSelection()) queueMicrotask(render); // 다른 그림(타임라인 표시 등)도 담긴 대상으로 다시
  const on = state.sel.length > 0;
  if (on) { // 지난번 Esc 로 닫으며 남긴 글 — 같은 단계 · 같은 대상 묶음이고 칸이 비었을 때만
    const k = popDraftKey(state.sel);
    if (_keptDraft.has(k) && !state.draft && !state.draftExpected && !state.draftAttachments.length) {
      Object.assign(state, _keptDraft.get(k));
      _keptDraft.delete(k);
    }
  }
  if (!on && _popWasOn) { _popDragged = null; _selDropped = new Set(); if (_escSnap) keepDraft(_escSnap); }
  _escSnap = null;
  _popWasOn = on;
  followPopover(on);
  if (on) guardShots();
  const crossLanes = on ? crossOriginLanes() : [];
  const folded = on && popFolded();
  const sig = JSON.stringify([on, state.sel, state.draftKind, state.draftAttachments, state.currentStep, !!state.failPanel, _selDropped.size, crossLanes, folded]);
  const field = (id) => document.getElementById(id);
  if (sig === _panelSig) { // 쓰던 글자 조합이 끊기지 않게 칸을 다시 만들지 않는다
    if (on && field('draft-popover') && field('draft-popover').value !== state.draft) field('draft-popover').value = state.draft;
    return;
  }
  _panelSig = sig;
  const active = document.activeElement;
  const inPanel = slot.contains(active); // 칸 안 버튼을 누르면 그 버튼이 새로 그려지며 포커스가 빠진다
  const typing = active?.id === 'draft-popover' || active?.id === 'draft-expected' ? { id: active.id, at: [active.selectionStart, active.selectionEnd] } : null;
  if (!on) {
    window.__popover_focused__ = false;
    slot.replaceChildren();
    return;
  }
  const popClass = 'bubble-panel bubble-popover' + (state.failPanel ? ' above-modal' : '');
  if (folded) {
    const first = (state.draft.split('\n').find((l) => l.trim()) ?? '').trim();
    const pop = h('aside', { class: popClass + ' folded', 'data-testid-bubble-popover': 'bubble-popover', 'data-folded': '1', role: 'dialog', 'aria-label': '말풍선 달기 (접힘)' }, [
      h('div', { class: 'bp-handle bp-fold-line', 'data-testid-bubble-popover-handle': '1', title: '끌어서 옮기기' }, [
        h('span', { class: 'bp-fold-target', 'data-testid-bubble-target': '1' }, whereOf(state.sel)),
        h('span', { class: 'bp-fold-draft', 'data-testid-bubble-popover-first-line': '1' }, first || '(쓴 글 없음)'),
        popFoldButton(true),
      ]),
    ]);
    const wv = popWidthOverride();
    if (wv) pop.style.setProperty('--bubble-pop-w', wv);
    pop.querySelector('.bp-handle').addEventListener('pointerdown', dragHandle(pop));
    slot.replaceChildren(pop);
    placePopover(pop);
    if (inPanel || !window.__popover_focused__) {
      pop.querySelector('.bp-fold').focus({ preventScroll: true });
      window.__popover_focused__ = true;
    }
    return;
  }
  const last = state.sel[state.sel.length - 1];
  const grow = (by, label, key, can) => h('button', {
    class: 'bp-grow', disabled: !can, title: key, ['data-testid-bubble-' + (by > 0 ? 'wider' : 'narrower')]: '1', onClick: () => resizeSelection(by),
  }, label);
  const pop = h('aside', {
    class: popClass, 'data-testid-bubble-popover': 'bubble-popover', role: 'dialog', 'aria-label': '말풍선 달기',
  }, [
    h('div', { class: 'bp-title bp-handle', 'data-testid-bubble-popover-handle': '1', title: '끌어서 옮기기' }, [
      h('span', {}, '말풍선 달기'),
      h('span', { class: 'bp-head-tools' }, [popFoldButton(false), h('span', { class: 'bp-grip', 'aria-hidden': 'true' }, '⠿')]),
    ]),
    typeof proposalPopoverHead === 'function' ? proposalPopoverHead(state.sel) : null, // 시안 위 말풍선 머리 (proposal.js · M0-1217-RA)
    h('div', { class: 'bp-target' }, [
      h('span', { class: 'bp-sub', 'data-testid-bubble-target': '1' }, '대상: ' + whereOf(state.sel)),
      last.kind === 'screen' || isTimelineTarget(last) ? null : h('span', { class: 'bp-grows' }, [grow(1, '넓히기', '⌥↑', last.wider), grow(-1, '좁히기', '⌥↓', last.narrower)]),
    ]),
    _selDropped.size ? h('div', { class: 'bp-sub bp-cap', 'data-testid-bubble-target-cap': '1', role: 'status' },
      `${state.sel.length + _selDropped.size}개 중 ${state.sel.length}개만 담음 (한 번에 ${popSelMax()}개까지)`) : null,
    crossLanes.length ? h('div', { class: 'bp-sub bp-cross', 'data-testid-bubble-cross-origin': crossLanes.join(' ') },
      `${crossLanes.map(laneLabel).join(', ')} 화면은 안의 부분을 고를 수 없어요 — [화면 전체] · 타임라인으로 골라 주세요.`) : null,
    unpickableLanes().length ? h('div', { class: 'bp-sub bp-cross', 'data-testid-bubble-unpickable': unpickableLanes().join(' ') }, lanePickWhy(unpickableLanes())) : null,
    h('div', { class: 'bp-label', id: 'bp-kind-label' }, '종류'),
    h('div', { class: 'bp-kinds', role: 'group', 'aria-labelledby': 'bp-kind-label' }, Object.entries(BUBBLE_KINDS).map(([kind, label]) => h('button', {
      class: 'bp-kind ' + kind + (state.draftKind === kind ? ' on' : ''), 'data-testid-bubble-kind': kind, 'aria-pressed': String(state.draftKind === kind),
      onClick: () => { state.draftKind = kind; render(); },
    }, label))),
    h('label', { class: 'bp-label', for: 'draft-popover' }, '무엇이 이상해?'),
    h('textarea', {
      id: 'draft-popover', 'data-testid-bubble-popover-input': 'bubble-popover-input', value: state.draft,
      onPaste: (e) => attachFromPaste(e, state.draftAttachments),
      onInput: (e) => { state.draft = e.target.value; },
    }),
    renderAttachments(state.draftAttachments, (id) => removeAttachment(state.draftAttachments, id)),
    ...(state.draftKind === 'tool' ? [h('div', { class: 'bp-sub' }, '설계심 도구 문제는 이 경로의 통과·실패와 정답지에 영향을 주지 않아요.')] : [
      h('label', { class: 'bp-label expected', for: 'draft-expected' }, '이렇게 됐어야 함'),
      h('textarea', {
        id: 'draft-expected', class: 'bp-expected', 'data-testid-bubble-expected': '1', value: state.draftExpected,
        placeholder: state.sel.some(isTimelineTarget) ? '다음 화면은 ~ 가 떠야 함' : '금액 또는 규칙 한 줄',
        onInput: (e) => { state.draftExpected = e.target.value; },
      }),
      h('div', { class: 'bp-sub' }, '비워도 돼요. 비우면 오케가 명세서에서 찾아 "이게 맞아?" 하고 되물어요. 적은 값은 고친 뒤 자동 테스트의 정답이 돼요.'),
    ]),
    h('div', { class: 'bp-row' }, [
      h('span', { class: 'bp-sub' }, '사진 붙여넣기 ⌘V'),
      h('span', { class: 'bp-grows' }, [
        h('button', { class: 'bp-cancel', 'data-testid-bubble-popover-cancel': 'bubble-popover-cancel', title: 'Esc · 쓰던 글은 다음에 열 때 남아 있어요', onClick: () => closePopoverKeepDraft() }, '닫기'),
        h('button', { class: 'bp-save', 'data-testid-bubble-popover-save': 'bubble-popover-save', title: '⌘Enter', onClick: () => saveBubble() }, '말풍선 달기'),
      ]),
    ]),
  ]);
  const wv = popWidthOverride();
  if (wv) pop.style.setProperty('--bubble-pop-w', wv);
  pop.querySelector('.bp-handle').addEventListener('pointerdown', dragHandle(pop));
  slot.replaceChildren(pop);
  placePopover(pop);
  if (inPanel && active?.matches?.('[data-testid-bubble-popover-fold]')) {
    pop.querySelector('.bp-fold').focus({ preventScroll: true }); // [펼치기] 를 눌러 펼친 뒤엔 [접기] 에 포커스
  } else if (typing && field(typing.id)) {
    field(typing.id).focus({ preventScroll: true });
    field(typing.id).setSelectionRange(...typing.at);
  } else if (inPanel || !window.__popover_focused__) {
    field('draft-popover').focus({ preventScroll: true });
    window.__popover_focused__ = true;
  }
}

// ─────────────────── 접히는 말풍선 줄 (M3-1217-I) ───────────────────
// 단 말풍선 카드 목록은 두 화면 아래 "▸ 말풍선 N개" 로 접어 둔다 (기본 접힘 · 열림 여부는 이 브라우저에 기억).
// 방금 말풍선을 달면 펼친다 — 접힌 채면 사라진 줄 안다.
// 그 펼침은 이 화면에서만(_bubbleListShown) — 저장된 선택(sim.bubbleList.open)은 사용자가 줄을 누를 때만 바꾼다.
// 예전에는 펼치면서 '1' 을 저장까지 해서, 사용자가 접어 둔 선택이 새로고침 뒤에 풀렸다 (M2-1217-AC · #325 리뷰 nit 3).
const BUBBLE_LIST_OPEN = 'sim.bubbleList.open';
let _bubbleListCount = null;
let _bubbleListShown = false;
function bubbleListOpen() { try { return window.localStorage.getItem(BUBBLE_LIST_OPEN) === '1'; } catch (_) { return false; } }
const bubbleListVisible = () => _bubbleListShown || bubbleListOpen();
function renderBubbleListFold(bubbles) {
  const section = renderBubbleCardSection(bubbles);
  const n = section ? bubbles.length : 0;
  const grew = _bubbleListCount != null && n > _bubbleListCount;
  _bubbleListCount = n;
  if (!section) { _bubbleListShown = false; return null; } // 줄이 사라지면(새 길) 이번 펼침도 끝
  if (grew && !bubbleListOpen()) _bubbleListShown = true;
  // 열고 닫기는 누른 순간 바로 적는다 — toggle 이벤트는 늦게 와서, 그 사이 다시 그린 줄이 옛 값으로 열린다.
  // 보이는 대로 뒤집는다 — 펼쳐 보인 채에서 누르면 접힌다.
  const flip = (e) => {
    e.preventDefault();
    const open = !bubbleListVisible();
    _bubbleListShown = false;
    try { window.localStorage.setItem(BUBBLE_LIST_OPEN, open ? '1' : '0'); } catch (_) {}
    fold.open = open;
  };
  const fold = h('details', { class: 'bubble-fold', 'data-testid-bubble-list': String(n), ...(bubbleListVisible() ? { open: true } : {}) }, [
    h('summary', { class: 'bubble-fold-sum', 'data-testid-bubble-list-toggle': '1', onClick: flip }, '말풍선 ' + n + '개'),
    section,
  ]);
  return fold;
}

// 타임라인 대상 말풍선의 단계 · 사진 (M2-1217-AE) — 앱 화면 사진을 찍지 않고 그 단계의 __step__ 사진을 붙인다.
//   단계 = 첫 타임라인 대상의 단계 (화면 단위면 그 화면의 첫 단계) · 사진이 없으면 null (사진 없이 저장 · 막지 않음).
function timelineTargetStep(targets) {
  const t = (targets ?? []).find(isTimelineTarget);
  if (!t) return null;
  return t.kind === 'tl-action' ? t.step ?? null : (t.steps ?? [])[0] ?? null;
}
function timelineStepShot(targets) {
  const shots = currentWalk().evidence?.shots ?? state.stepShots ?? {};
  for (const t of (targets ?? []).filter(isTimelineTarget)) {
    for (const n of (t.kind === 'tl-action' && !t.steps?.length) ? [t.step] : (t.steps ?? [])) {
      if (shots[n + ':' + t.app]) return shots[n + ':' + t.app];
    }
  }
  return null;
}
// saveBubble 이 부른다 — 타임라인 대상이면 단계 사진을 붙이고 true (사진이 없어도 true · 앱 화면은 찍지 않는다).
function attachTimelineShot(bubbleId, targets) {
  if (!(targets ?? []).some(isTimelineTarget)) return false;
  const url = timelineStepShot(targets);
  if (url) _saveWebpShot(bubbleId, url);
  return true;
}

function resizeSelection(by) {
  const last = state.sel[state.sel.length - 1];
  if (last && last.kind !== 'screen' && !isTimelineTarget(last)) frameRefs[last.app]?.iframe?.contentWindow.postMessage({ type: 'sim:resize-sel', by }, '*');
}

// 단 뒤에 고치는 칸: 종류와 정답.
function renderEditIntent(b) {
  return [
    h('div', { class: 'bp-kinds', role: 'group', 'aria-label': '종류' }, Object.entries(BUBBLE_KINDS).map(([kind, label]) => h('button', {
      class: 'bp-kind ' + kind + (state.editKind === kind ? ' on' : ''), 'data-testid-edit-kind': kind, 'aria-pressed': String(state.editKind === kind),
      onClick: (e) => { e.stopPropagation(); state.editKind = kind; render(); },
    }, label))),
    state.editKind === 'tool' ? null : h('textarea', {
      id: 'bubble-edit-expected-' + b.id, class: 'bc-edit-ta', 'data-testid-edit-expected': String(b.id), value: state.editExpected,
      placeholder: '여기 뭐가 나와야 해? (정답)', 'aria-label': '나와야 하는 값',
      onInput: (e) => { state.editExpected = e.target.value; },
    }),
  ];
}

// ─────────────────── 지금 다루는 경로 (M3-1212-G) ───────────────────
// 경로는 늘 하나다: 끝냈지만 아직 안 정한 경로가 있으면 그것, 없으면 걷는 중인 경로.
// 단계와 말풍선을 읽고 쓰는 곳은 모두 walkRecord() 를 거친다 — 목록이 둘이면 말풍선이 한쪽에서 빠진다.
function pendingRecord() {
  const hist = state.pathEnded ? _lastApprovalHist() : null;
  if (!hist?.steps?.length) return null;
  hist.bubbles ??= [];
  return hist;
}
const walkRecord = () => pendingRecord() ?? state;

// 경로 기록의 근거 이름 → 걷는 중일 때의 state 이름
const EVIDENCE = {
  values: 'stepCandidateValues', alerts: 'stepAlerts', shots: 'stepShots',
  marks: 'stepMarks', changes: 'stepChanges', screens: 'stepScreenAfter', lanes: 'stepLaneScreen', replay: 'walkReplay',
};
const liveEvidence = () => Object.fromEntries(Object.entries(EVIDENCE).map(([name, key]) => [name, state[key]]));

function currentWalk() {
  const { steps, bubbles, evidence } = walkRecord();
  const pending = !!pendingRecord();
  return { pending, steps, bubbles, evidence: pending ? evidence ?? {} : liveEvidence() };
}

// 종료를 취소하고 더 걸으면 끝내지 않은 것이다 — 같은 경로를 이어 걷는다 (단계 번호·말풍선·근거 그대로).
// 새로고침 뒤 되살린 경로였으면 true.
function resumeWalk() {
  const hist = pendingRecord();
  state.pathEnded = false;
  if (!hist) return false;
  popRecord();
  Object.assign(state, { steps: hist.steps, bubbles: hist.bubbles, armed: null });
  for (const [name, key] of Object.entries(EVIDENCE)) state[key] = hist.evidence?.[name] ?? {};
  return !!hist.restored;
}
function popRecord() {
  const list = state.pathHistory?.[state.pathId];
  if (!Array.isArray(list)) return;
  list.pop();
  if (list.length === 0) delete state.pathHistory[state.pathId];
}

// 종료 팝업이 떠 있는 동안에는 경로가 바뀌지 않는다.
const isDeciding = () => !!(state.failPanel || state.approvalPanel?.open || state.unsentApproveConfirm);

// ─────────────────── 새로고침해도 말풍선이 남게 (M3-1212-G) ───────────────────
// 말풍선이 달린 경로만 이 브라우저에 적어 둔다. 앱 화면은 새로고침하면 처음으로 돌아가므로 "끝낸 경로"로 되살린다.
const WALK_STORAGE = '__shell_walk__';
let _walkRestored = false; // 되살리기 전에 그리면 빈 경로가 저장된 것을 덮는다
function persistWalk() {
  if (!_walkRestored) return;
  const { steps, bubbles, evidence } = currentWalk();
  try {
    if (bubbles.length === 0) { window.localStorage.removeItem(WALK_STORAGE); return; }
    const walk = { pathId: state.pathId, steps, bubbles, bubbleShots: state.bubbleShots, sentBubbleIds: [...state.sentBubbleIds] };
    try {
      window.localStorage.setItem(WALK_STORAGE, JSON.stringify({ ...walk, evidence: { ...evidence, shots: {} } })); // 단계 사진은 저장 한도를 넘는다
    } catch (_) {
      window.localStorage.setItem(WALK_STORAGE, JSON.stringify(walk));
    }
  } catch (e) { console.warn('[shell] 경로 임시 저장 실패', e.message); }
}
function restoreWalk() {
  _walkRestored = true;
  let walk = null;
  try { walk = JSON.parse(window.localStorage.getItem(WALK_STORAGE)); } catch (_) {}
  if (!walk?.bubbles?.length || !state.paths.some((p) => p.id === walk.pathId)) return;
  Object.assign(state, { pathId: walk.pathId, bubbleShots: walk.bubbleShots ?? {}, sentBubbleIds: new Set(walk.sentBubbleIds) });
  if (walk.steps.length === 0) state.bubbles = walk.bubbles;
  else {
    state.pathHistory[walk.pathId] = [{ endedAt: Date.now(), savedAs: '미승인', steps: walk.steps, bubbles: walk.bubbles, evidence: walk.evidence ?? {}, restored: true }];
    state.pathEnded = true;
  }
  _showPathToast('새로고침 전 경로를 되살렸어 · 말풍선 ' + walk.bubbles.length + '개');
}

// ─────────────────── 종료 3버튼 ───────────────────

// "틀림 2개 · 바꿀 곳 1개" — 정답지가 되면 안 되는 말풍선 수. 없으면 빈 글자.
function judgedCountText(bubbles) {
  const count = (kind) => bubbles.filter((b) => kindOf(b) === kind).length;
  return [['틀림 ', count('wrong')], ['바꿀 곳 ', count('change')]].filter(([, n]) => n).map(([label, n]) => label + n + '개').join(' · ');
}

// 승인 팝업의 [실패로 종료로 바꾸기]
function switchToFail() {
  closeApprovalPanel();
  openFailPanel();
}

function renderEndButtons() {
  const walk = currentWalk();
  const none = walk.steps.length === 0;
  const fail = walk.bubbles.some(isJudged);
  const wrong = wrongCount(walk.bubbles);
  const btn = (cls, label, attrs) => h('button', { class: 'end-btn ' + cls, disabled: none, ...(none ? { title: '걸은 단계가 없어요' } : {}), ...attrs, ...(appResetting() ? { disabled: true, title: '앱을 처음으로 돌리는 중이에요' } : {}) }, label);
  return [
    btn(fail ? 'muted' : 'pass', '통과로 종료', {
      [walk.pending ? 'data-testid-timeline-approve' : 'data-testid-end-path']: walk.pending ? '1' : 'end-path-btn',
      'data-unsent-count': String(walk.bubbles.filter((b) => isJudged(b) && !b.sent).length),
      ...(wrong && !none ? { disabled: true, title: '틀림 말풍선이 있어 통과로 끝낼 수 없어요' } : {}),
      onClick: () => openUnsentApproveConfirm(),
    }),
    btn(fail ? 'fail' : '', '실패로 종료', { 'data-testid-end-fail': fail ? 'default' : '1', onClick: () => openFailPanel() }),
    freshStart(walk) ? btn('', '새 길 시작', {
      // 승인·실패 저장 뒤 — 지울 것이 없다. "버리기"라 하면 방금 저장한 길이 지워지는 줄 안다 (Kyu 12-17).
      disabled: false, title: FRESH_NOTE, 'data-testid-new-path': '1', 'data-testid-reset-path': 'reset-path-btn',
      onClick: () => startFreshPath(),
    }) : btn('', '버리기', {
      // 걷지 않고 말풍선만 남은 경로(시안 위 말풍선 등)도 언제나 비울 수 있다 (M3-1217-A).
      ...(none && walk.bubbles.length ? { disabled: false, title: '화면의 말풍선 기록을 비워요 · 보낸 말풍선은 오케에게 남아요' } : { title: '이번 기록(걸은 단계 · 안 보낸 말풍선)을 지우고 처음부터 · 보낸 말풍선은 오케에게 남아요' }),
      [walk.pending ? 'data-testid-timeline-discard' : 'data-testid-reset-path']: walk.pending ? '1' : 'reset-path-btn',
      onClick: () => discardPath(),
    }),
  ];
}

// ─────────────────── 승인 뒤 [새 길 시작] (M3-1217-I) ───────────────────
// 승인·실패 저장으로 경로를 마치면 기록은 이미 비었다. 그 뒤 아무것도 안 걸었을 때 단추는 "새 길 시작" — 앱 화면만 처음으로 돌린다.
// 걷기 시작하면(단계·말풍선이 생기면) 다시 "버리기".
const FRESH_NOTE = '앱 화면만 처음으로 돌려요 · 승인한 길과 보낸 말풍선은 그대로 남아요';
const freshStart = (walk) => !!state.lastDecided && walk.steps.length === 0 && walk.bubbles.length === 0;
function startFreshPath() {
  state.lastDecided = null;
  resetApp('새 길 시작 · 앱 화면을 처음으로 돌렸어');
  render();
}

// 늘 한 줄을 차지한다 — 말풍선을 달 때 화면이 아래로 밀리지 않게.
function renderEndNote() {
  const { bubbles } = currentWalk();
  const n = bubbles.filter(isJudged).length;
  const wrong = wrongCount(bubbles);
  return h('div', { class: 'end-note' + (n ? ' on' : ''), 'data-testid-end-note': String(n) }, wrong
    ? '틀림 말풍선이 ' + wrong + '개 있어 통과로 끝낼 수 없어요. [실패로 종료]를 누르거나 틀림 말풍선을 삭제하세요.'
    : n
    ? '말풍선이 ' + n + '개 달려 있어 기본값이 "실패로 종료"예요. 실패 경로는 정답지에 넣지 않아요.'
    : bubbles.some(onProposal)
    ? '시안에 단 말풍선은 제안에 대한 말이라 이번 경로의 실패로 치지 않아요. [버리기]는 화면 기록만 비워요 (보낸 말풍선은 오케에게 남아요).'
    : freshStart(currentWalk())
    ? '방금 경로는 저장됐어요. [새 길 시작]은 앱 화면만 처음으로 돌려요 (승인한 길과 보낸 말풍선은 남아요).'
    : '틀린 곳이 있으면 Shift + 클릭으로 짚은 뒤 "실패로 종료"를 눌러요.');
}

// 경로 하나가 끝나면 다음 경로의 말풍선 번호가 1 부터 다시 시작한다 — 보냄 기록도 비운다 (R077).
function resetSendState() {
  Object.assign(state, { sentBubbleIds: new Set(), ackBubbleIds: new Set(), sendState: 'idle', sendSentAt: null, sendSentCount: 0, sendError: null });
  if (state._ackPollTimer) { clearInterval(state._ackPollTimer); state._ackPollTimer = null; }
}

// ─────────────────── 실패로 종료 팝업 ───────────────────
function openFailPanel() {
  flushDrafts();
  const walk = currentWalk();
  if (walk.steps.length === 0) return;
  state.failPanel = { showAuto: false, submitting: false, error: null, proposal: walk.bubbles.some((b) => kindOf(b) === 'change') };
  render();
}
function closeFailPanel() {
  if (state.failPanel?.submitting) return;
  state.failPanel = null;
  render();
}

const nowValueOf = (b) => b.now ?? (b.targets ?? []).map((t) => t.value ?? t.text).filter(Boolean).join(' / ') ?? '';

// 자동 확인 — 짝이 맞아 기계가 일치라고 본 값만. parts = 그 값이 떠 있던 화면 부품.
function matchedValues(walk) {
  const spec = state.expectedCandidates;
  const { auto, rows } = judgeWalk({ steps: walk.steps, values: walk.evidence.values ?? {}, alerts: walk.evidence.alerts ?? {}, spec });
  return auto.filter((a) => !a.eye).map(({ label, text, from, to }) => {
    const group = (spec?.match_groups ?? []).find((g) => label.startsWith(g.label + ' · '));
    const mine = ({ stepN, candidate: c }) => stepN >= from && stepN <= to && (group ? group.keys.includes(c.key) : c.label_ko === label);
    const parts = new Map(rows.filter(mine).map(({ app, candidate: { testid } }) => [app + ':' + testid, { app, testid }]));
    return { label, text, from, to, parts: [...parts.values()] };
  });
}
const stepRange = (a) => '단계 ' + a.from + (a.to !== a.from ? '~' + a.to + ' 동일' : '');

// 사진 + 짚은 자리 테두리. rect 는 화면 픽셀이라 찍을 때의 화면 크기(view)로 나눈다.
function renderShot(shotUrl, target, label) {
  if (!shotUrl) return h('div', { class: 'fp-noshot' }, '사진 없음');
  const { rect, view } = target ?? {};
  const pct = (v, of) => (100 * v / of).toFixed(2) + '%';
  return h('button', {
    class: 'fp-shot', 'aria-label': label + ' 사진 크게 보기',
    onClick: () => { state.zoom = { url: shotUrl, type: 'image/webp', name: label }; render(); },
  }, [
    h('img', { src: shotUrl, alt: '' }),
    rect && view ? h('span', { class: 'fp-rect', style: { left: pct(rect.x, view.w), top: pct(rect.y, view.h), width: pct(rect.w, view.w), height: pct(rect.h, view.h) } }) : null,
  ]);
}

// 말풍선 한 장 — 실패 팝업과 경로 목록 다시 보기가 같이 쓴다.
function renderBubbleCase(b, shotUrl) {
  const kind = kindOf(b);
  const title = [b.step ? '단계 ' + b.step : null, b.where || whereOf(b.targets)].filter(Boolean).join(' · ');
  return h('div', { class: 'fp-card ' + kind, 'data-testid-fp-card': String(b.id) }, [
    h('div', { class: 'fp-card-head' }, title + (kind === 'wrong' ? '' : ' · ' + BUBBLE_KINDS[kind])),
    h('div', { class: 'fp-card-body' }, [
      h('div', { class: 'fp-photo' }, [h('div', { class: 'fp-cap' }, '그 순간 화면'), renderShot(shotUrl, (b.targets ?? [])[0], title)]),
      h('div', { class: 'fp-values' }, [
        h('div', { 'data-testid-fp-now': '1' }, [h('b', {}, '지금 값'), ' · ' + (nowValueOf(b) || '—')]),
        kind === 'tool' ? null : h('div', { 'data-testid-fp-expected': b.expected ? 'given' : 'ask' }, [h('b', { class: 'fp-want' }, '나와야 하는 값'), ' · ' + (b.expected || ASK_LATER)]),
        b.text ? h('div', { class: 'fp-text' }, '"' + b.text + '"') : null,
        renderAttachments(b.attachments),
      ]),
    ]),
    ...underBubble(b, 'case'),
  ]);
}

function shotUrlOf(b, walk) {
  const app = (b.targets ?? [])[0]?.app;
  return state.bubbleShots?.[b.id]?.url ?? walk.evidence.shots?.[b.step + ':' + app] ?? null;
}

function renderFailPanel() {
  const panel = state.failPanel;
  if (!panel) return null;
  const walk = currentWalk();
  failDirectSync(panel, walk); // 바로 쓴 말풍선을 고른 단계로 먼저 맞춘다 — 카드(renderBubbleCase)가 첫 그림부터 고른 단계로 보이게 (M3-1217-OA · nit 1)
  const judged = walk.bubbles.filter(isJudged);
  const wrong = judged.filter((b) => kindOf(b) === 'wrong').length;
  const matched = matchedValues(walk);
  const radio = (proposal, label) => h('label', { class: 'fp-radio' }, [
    h('input', { type: 'radio', name: 'fp-send', 'data-testid-fp-send': proposal ? 'proposal' : 'issue', ...(panel.proposal === proposal ? { checked: 'checked' } : {}), onChange: () => { panel.proposal = proposal; } }),
    label,
  ]);
  return h('div', { class: 'ap-backdrop', 'data-testid-fail-panel': '1', onClick: (e) => { if (e.target === e.currentTarget) closeFailPanel(); } },
    h('div', { class: 'ap-modal fp-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': '실패 케이스로 저장' }, [
      h('div', { class: 'fp-head' }, [
        h('div', { class: 'fp-title' }, '실패 케이스로 저장'),
        wrong ? h('span', { class: 'fp-badge' }, '틀림 ' + wrong) : null,
        judged.length > wrong ? h('span', { class: 'fp-badge change' }, '바꿀 곳 ' + (judged.length - wrong)) : null,
      ]),
      h('div', { class: 'fp-body' }, [
        h('div', { class: 'fp-sub' }, '이 경로는 정답지에 넣지 않아요. 걸은 순서와 입력값은 그대로 저장되고, 고친 뒤 기계가 같은 경로를 다시 걸어서 아래 정답과 비교해요.'),
        // 말풍선이 없으면 막지 않고 여기서 바로 쓴다 — 걸은 단계를 골라 떠 있는 팝업으로 (M3-1217-MA · fail-direct.js)
        ...judged.map((b) => renderBubbleCase(b, shotUrlOf(b, walk))),
        renderFailDirect(panel, walk, judged.length > 0),
        h('div', { class: 'fp-auto' }, [
          h('b', { class: 'fp-want' }, matched.length ? '자동 확인 ' + matched.length + '건 일치' : '자동으로 확인한 값 없음'),
          matched.length ? h('span', { class: 'fp-auto-sum' }, matched[0].label + ' ' + matched[0].text + ' · ' + stepRange(matched[0])) : null,
          matched.length ? h('button', { class: 'fp-more', 'data-testid-fp-auto': String(matched.length), 'aria-expanded': String(panel.showAuto), onClick: () => { panel.showAuto = !panel.showAuto; render(); } }, panel.showAuto ? '접기' : '펼치기') : null,
        ]),
        panel.showAuto ? h('div', { class: 'ap-auto-list' }, matched.map((a) => h('div', {}, a.label + ' ' + a.text + ' · ' + stepRange(a) + ' ✓'))) : null,
        h('div', { class: 'bp-label' }, '보낼 때'),
        radio(false, '이슈만 보내기 — 원인을 찾아 고치고, 전후 화면으로 답해요'),
        radio(true, '화면 제안도 받기 — 눌러볼 수 있는 시안이 제안 1, 2로 와요'),
        h('div', { class: 'fp-sub' }, '종류가 "값·동작이 틀림"이면 이슈만, "화면을 바꾸고 싶음"이면 제안 받기가 미리 골라져 있어요.'),
      ]),
      panel.error ? h('div', { class: 'ap-toast', role: 'alert', 'data-testid-fp-error': '1' }, panel.error) : null,
      h('div', { class: 'fp-foot' }, [
        h('button', { class: 'end-btn', 'data-testid-fp-cancel': '1', disabled: panel.submitting, onClick: closeFailPanel }, '취소'),
        h('button', { class: 'end-btn fail', 'data-testid-fp-save': '1', disabled: panel.submitting || judged.length === 0, onClick: saveFailure }, panel.submitting ? '저장하는 중…' : '실패로 저장하고 보내기'),
      ]),
    ]));
}

async function saveFailure() {
  const panel = state.failPanel;
  if (!panel || panel.submitting) return;
  if (!pendingRecord()) _noteLastScreens(); // 마지막 단계 뒤에 무엇이 떠 있었는지 — 걷는 중에 바로 저장할 때
  const walk = currentWalk();
  if (state.sendState === 'sending') { panel.error = STILL_SENDING; render(); return; }
  const anyChange = walk.bubbles.some((b) => kindOf(b) === 'change');
  panel.submitting = true;
  panel.error = null;
  render();
  const r = await postJson('/sim/failures', {
    at: new Date().toISOString(), pathId: state.pathId, trace: walk.steps, want_proposal: panel.proposal,
    flow: flowText(walk.steps, mapScreens(), walk.evidence, walk.bubbles), auto: matchedValues(walk),
    replay: { start: walk.evidence.replay?.start ?? null, customer_seen: walk.evidence.replay?.customer ?? null, screens_after: walk.evidence.screens ?? {} },
    shots_guarded: _shotsGuarded,
    bubbles: walk.bubbles.filter((b) => isJudged(b) || !b.sent).map((b) => ({
      ...bubblePayload(b), where: b.where || whereOf(b.targets), screen_id: b.screen_id ?? null, now: nowValueOf(b), shot: state.bubbleShots?.[b.id]?.url ?? null,
      // 제안은 바꾸고 싶다고 한 말풍선에. 하나도 없는데 제안을 골랐으면 전부에.
      want_proposal: isJudged(b) && panel.proposal && (kindOf(b) === 'change' || !anyChange),
    })),
  });
  panel.submitting = false;
  if (!r?.ok) {
    panel.error = '저장 실패 — ' + (r?.error ?? '서버 응답 없음') + '. 경로는 그대로 남아 있어요.';
    render();
    return;
  }
  state.failPanel = null;
  dropWalk();
  _showPathToast('오답지에 저장했어 · ' + (r.pushed === false ? '올리기 대기 중' : '오케에게 보냄 ✓'));
}

// 보내는 중인 말풍선을 또 보내면 저장소에 두 장이 된다.
const STILL_SENDING = '말풍선을 보내는 중이에요. 잠시 뒤 다시 눌러 주세요';

// 경로의 처리가 끝났다 (승인·실패 저장·버리기) — 기록에서 빼고, 화면을 처음으로 돌려 새로 걸을 준비.
// 이 경로에 딸린 것(말풍선·쓰던 글·되돌리기)은 다음 경로로 넘어가지 않는다.
// how = 'decided'(승인·실패 저장 — 다음 단추는 [새 길 시작]) | 'discarded'(버리기)
function dropWalk(how = 'decided') {
  state.lastDecided = how === 'discarded' ? null : how;
  _keptDraft = new Map();
  if (!pendingRecord()) endPath();
  popRecord();
  state.bubbles = [];
  state.sel = [];
  state.approved = false;
  state.pathEnded = false;
  state.undoBubble = null;
  state.editingBubbleId = null;
  state.editDraft = '';
  state.bubbleShots = {};
  state._pendingSelShot = null;
  resetDraft();
  resetSendState();
  resetApp();
}

// 한 번이라도 저장소에 올라간 말풍선 — 화면에서 지워도 오케에게는 남는다.
const onChannel = (b) => !!(b.sent || b.channel_id);

// 버리기 — 말풍선이 있으면 몇 개가 같이 사라지는지 먼저 묻는다.
function discardPath() {
  flushDrafts(); // 쓰던 말풍선도 세어서 묻는다
  const walk = currentWalk();
  if (walk.steps.length === 0 && walk.bubbles.length === 0) return; // 걷지 않았어도 말풍선이 남았으면 비울 수 있다 (M3-1217-A)
  const n = walk.bubbles.length;
  const sent = walk.bubbles.filter(onChannel).length;
  const lines = [
    walk.pending ? '이 경로를 버릴까?' : '이번 기록을 지우고 처음부터 다시 할까?',
    n ? '말풍선 ' + n + '개도 함께 버려요.' + (sent ? ' (오케에게 보낸 ' + sent + '개는 오케에게 남아요)' : '') + ' 남기려면 [취소]를 누르고 [실패로 종료]를 눌러 주세요.' : null,
  ].filter(Boolean);
  if ((n || !walk.pending) && !window.confirm(lines.join('\n'))) return;
  dropWalk('discarded');
  _showPathToast('버림');
}
