// sim/core/shell/state.js
// 설계심 셸 — 상태 · 저장(localStorage) · 경로 기록.
// bridge(sim:ui/sim:do/sim:select) · 스텝 기록 · 점프 · 말풍선 · 제안 · 승인 · ⌘O/⌘A 단축키.
//
// 저장 엔드포인트(serve.mjs 가 ~/curiocity-live/sim-inbox/ 로 디스크에 기록):
//   POST /sim/inbox           { at, trace, selection, bubble, step, pathId }
//   POST /sim/approvals       { at, pathId, version, trace }
//   POST /sim/path-status     { at, pathId, status, trace }
// GET  /sim/proposals?app=<id>   제안 목록(배열)
// GET  /sim-config.json          현재 어댑터 config + names
//
// 테스트 계약(스텝 트레이스 v2): CONTRACT v2 §7 참조.
//   steps: [{ n, app, kind, selector, testid, name, value, screen, viewport, serverState }]

// R-α4 · M0-1201-M: 레인 ID 는 매니페스트(apps[]) 에서 받는다. 코어는 하드코딩 없음.
// R-α5a · M0-1201-P: /sim-config.json 의 selected_lanes · off_lanes 를 읽어 선택된 레인만 그린다.
const SHELL_BUBBLE_STORAGE = '__shell_bubbles__';
const SHELL_STEPS_STORAGE = '__shell_steps__';

// iframe URL 결정: externalUrl > mountPath > 기본 /<id>/index.html.
//   externalUrl: 완전한 외부 URL (견본 앱이나 폰 미리보기용)
//   mountPath: 같은 origin 내 특수 경로 (expo-router baseUrl 등 앱 요구)
//   기본: iframeBase + id + '/index.html' (`iframeBase` 아티팩트 모드용)
function iframeUrlFor(app) {
  if (app && typeof app.externalUrl === 'string' && app.externalUrl.length > 0) {
    return app.externalUrl.endsWith('/') ? app.externalUrl : app.externalUrl;
  }
  if (app && typeof app.mountPath === 'string' && app.mountPath.length > 0) {
    return app.mountPath.endsWith('/') ? app.mountPath : app.mountPath + '/';
  }
  const iframeBase = (typeof window !== 'undefined' && window.__sim_iframe_base__) || '/';
  return iframeBase + app.id + '/index.html';
}

// 레인 라벨 표시 — "<레인 label> 화면 전체" 같은 문구를 쓸 때 사용.
function laneLabel(appId) {
  const app = (state.config?.apps ?? []).find((a) => a.id === appId);
  return app?.label ?? appId;
}

// R-α5a · M0-1201-P: 선택된 레인에 해당하는 app 객체만 반환.
//   state.appIds 가 비어 있으면 (초기화 전) 전체를 반환해 과거 흐름과 호환.
function selectedApps() {
  const all = state.config?.apps ?? [];
  if (!Array.isArray(state.appIds) || state.appIds.length === 0) return all;
  return all.filter((a) => state.appIds.includes(a.id));
}

// R-α5a · M0-1201-P: 꺼진 레인의 app 객체 (OFF placeholder 렌더용).
function offApps() {
  const all = state.config?.apps ?? [];
  const off = state.offLaneIds ?? [];
  if (off.length === 0) return [];
  return all.filter((a) => off.includes(a.id));
}

// 설계심 셸 버전 표식. 같은 브라우저 프로필로 여러 번 연 상태에서 앱이 묵은 토큰·세션
// localStorage 값에 걸려 초기화에서 멈추는 문제. 셸 부팅 때 버전이 바뀌면 매니페스트에
// 선언된 reset_keys 를 비워 앱이 처음 상태로 복귀한다. 어떤 키를 비울지는 매니페스트
// (config.reset_keys) 에만 있다. A4 — 코어는 앱을 모른다.
const SHELL_BOOT_VER = 'M0-1201-M';

// M3-1201-F: 설계 칸(cell) 식별자 → 한국어 라벨.
// 출처 순서: 공식 명칭표(names/*.json spec 역인덱스) → 매니페스트 cell_labels → 원문 식별자(last resort).
// A4 — 코어는 앱을 모른다. 라벨 사전은 sim.config.json 의 cell_labels 블록에만.
function buildCellIndex(names) {
  const idx = {};
  for (const table of Object.values(names || {})) {
    if (!table) continue;
    for (const row of Object.values(table)) {
      if (!row.spec || !row.ko) continue;
      for (const cell of row.spec.split(',').map((s) => s.trim()).filter(Boolean)) {
        if (!idx[cell]) idx[cell] = row.ko;
      }
    }
  }
  return idx;
}

function cellLabel(cellId) {
  const idx = buildCellIndex(state.names);
  const appLabels = (state.config && state.config.cell_labels) || {};
  return idx[cellId] || appLabels[cellId] || cellId;
}
function resetBootStorage(resetKeys) {
  const out = { ver: SHELL_BOOT_VER, prevVer: null, reset: false, cleared: [], error: null };
  try {
    const prev = window.localStorage.getItem('__shell_boot_ver__');
    out.prevVer = prev;
    if (prev !== SHELL_BOOT_VER) {
      for (const k of (resetKeys || [])) {
        if (window.localStorage.getItem(k) != null) {
          out.cleared.push(k);
          window.localStorage.removeItem(k);
        }
      }
      window.localStorage.setItem('__shell_boot_ver__', SHELL_BOOT_VER);
      out.reset = true;
    }
  } catch (e) {
    out.error = e.message || String(e);
  }
  return out;
}

// ─────────────────────────── 상태 ─────────────────────────────────────────
// R-α4: 레인 ID 가 매니페스트에서 올 때까지 state 는 최소 뼈대만. loadConfig 가 레인별
// device/frame/viewport/names 테이블을 채운다.
const state = {
  config: null,
  appIds: [],       // R-α5a: 선택된 레인만 (꺼진 레인 제외)
  allLaneIds: [],   // R-α5a: 매니페스트의 전체 레인 (badge · off placeholder 용)
  offLaneIds: [],   // R-α5a: 꺼진 레인 (셸이 "진짜 API 로 대신 움직임" 안내 1칸)
  names: {},      // appId → { testid → { ko, code, screen } }
  steps: [],
  currentStep: 0,
  sel: [],
  draft: '',
  bubbles: [],
  pathOpen: false,
  propOpen: false,
  paths: [],
  pathId: null,
  pathStatuses: {},
  proposals: [],
  propVer: 0,
  approved: false,
  armed: null,
  mapOpen: true,
  // R-β1 · M1-1203-R: 액션 지도 — 화면 박스 + 액션 줄.
  //   actionMap 은 build/action-map.json 을 serve.mjs 가 /sim-config.json 응답에 실어 보낸 것.
  //   null 이면 옛 구성(단계/화면 토글)은 폐지했으므로 "지도 데이터 없음" 안내만.
  actionMap: null,
  // R-β3 · M1-1203-U: 가로 흐름 배치 · 접기/펼치기 상태.
  //   mapExpandedParents: Set<actionId> — 레벨 3 자식 펼친 부모 액션.
  //   mapExpandedMore: Set<screenId> — "+N 개 더" 펼친 화면.
  mapExpandedParents: new Set(),
  mapExpandedMore: new Set(),
  screenExpanded: new Set(),  // R062: 화면 들어간 순간 펼침. Set<screenId>.
  testidToScreenId: null,    // R062: (app:testid) → screenId 역인덱스. loadConfig 후 채워짐.
  testMode: 'free',  // V-2 (M3-1202-F): 'free' | 'scenario'
  // R060: 맵 레인 바디 최대 높이(px) · 손잡이 끌기로 조절 · localStorage 저장.
  mapBodyHeight: 320,
  // R060: [선택된 액션만/전체] 토글 · localStorage 저장.
  showSelectedOnly: false,
  editingBubbleId: null,
  editKind: 'wrong',
  editExpected: '',
  editFiles: [],
  editDraft: '',
  undoBubble: null,
  // V-1 (M3-1202-D): 지도 노드 💬 클릭으로 열리는 말풍선 사이드 패널의 대상 스텝.
  //   null = 닫힘. 숫자 = 그 step 의 말풍선 목록을 사이드 패널에 띄움.
  bubbleSidePanelStep: null,
  // V-1 (M3-1202-D): 지도 노드 사이 ＋ 클릭으로 열리는 EVENT 선택 메뉴 위치.
  //   null = 닫힘. 숫자 i = boxes[i] 와 boxes[i+1] 사이.
  insertMenuAt: null,
  // device = 기기 원본 크기 (config apps[].size) · frame = 보이는 프레임 크기.
  // 앱은 device 크기로 렌더 · transform:scale 로 frame 에 맞춰 축소/확대 (비율 유지 · 잘림 없음).
  device: {},
  frame:  {},
  viewport: {},
  serverState: null,
  laneStatus: {},       // appId → 사용자 안내 문구 (옵션)
  laneLoading: {},      // appId → true/false
  missingNames: {},
  shellFit: 1.0,
  propIframeVer: 0,
  // R066: 미매핑 카드 스택.
  unmappedCards: [],       // {id, testid, app, screen, step, count, suggestedLabel, capture, renaming}
  unmappedCardPopup: null, // card.id — 컴포넌트 보기 팝업 열린 카드
  // M0-1206-E §[REQ 6]: 기본 접힘 · 뱃지만 노출. 토글로 펼침.
  unmappedExpanded: false,
  nonActionResolved: new Set(), // 'app:testid' — 이번 세션 비액션 처리
  pendingCapture: {},      // app → 마지막 pointerdown 캡처 ({testid, visibleText, elementKind, normRect, screen, captureUrl?})
  nonActionIndex: new Map(), // app → Set<testid> (action_map non_action_testids)
  // R4 (M2-1204-I) · R067/R068
  pathHistory: {},          // pathId → [{endedAt, savedAs, steps, bubbles}]
  pathEnded: false,         // 경로 종료 후 true → 승인 활성
  endSuggest: false,          // "한 바퀴 끝났어요" 바 표시 여부
  pendingEndSuggest: false,   // sim:done 수신 후 복귀 화면 대기
  endPathReturnScreen: null,  // 앱 설정(end_path.return_screen) — null 이면 종료 제안 없음
  switchDialog: null,       // { intent:'mode'|'path', pending:{testMode?,pathId?} }
  // R-γ2: 자유 경로 종료 시 기존 시나리오와 일치 감지.
  scenarioMatchDialog: null, // { pathId, pathTitle } — Yes/No 팝업
  scenarioMatchToast: null,  // string — 성공 토스트 (3초 자동 소멸)
  // M0-1205-B: 승인 파일 → 경로별 슬림 trace (app+testid 배열). loadConfig 에서 채워짐.
  approvedTraces: {},
  // M0-1205-B: 경로 종료 시 기준이 없을 때 힌트 토스트.
  scenarioNoRefHint: false,
  _noRefHintTimer: null,
  // v-lite R3 §[REQ 3·4]: 활성 변경 건 · 보기 모드 · 생성 모달.
  //   activeChange = { id, title, screens:[{n, dirName, screens:[screenId...]}], impls:[{n, branch}], in_progress_ids:[] } | null
  //   changeView = 'code' | { kind:'proposal', n } | { kind:'impl', n }
  //   changeMenuOpen = bool  (변경 건 ▾ 드롭다운 열림 여부)
  //   newChangeOpen = bool  ("변경 건 만들기" 입력 폼 열림 여부)
  //   changeToast = string | null  (에러·안내)
  activeChange: null,
  changeView: 'code',
  changeMenuOpen: false,
  newChangeOpen: false,
  newChangeTitle: '',
  changeToast: null,
  _changeToastTimer: null,
  // M0-1207-A: 경로 승인·버리기 완료 토스트.
  pathToast: null,
  _pathToastTimer: null,
  // M0-1207-G: 말풍선 카드 스샷 · 카드↔타임라인 연결.
  bubbleShots: {},         // bubbleId → { url, w, h }
  highlightBubbleId: null, // 타임라인 단계 깜빡임용
  scrollToBubbleId: null,  // 타임라인 ● 클릭 → 카드로 스크롤
  lightboxBubbleId: null,  // 썸네일 크게 보기
  // M0-1207-O: testid 기반 resolved screen id 추적 (R057 CD 대응).
  _resolvedScreenByApp: {},  // appId → resolved action-map screen id
  // R084 · M0-1207-O: 선택 순간 스샷 임시 저장 (saveBubble 에서 소비).
  _pendingSelShot: null,     // { appId, dataUrl, w, h } | null
  // M0-1207-B: 화면 단위 타임라인.
  currentScreenByApp: {},    // appId → last screen id (R057 fix)
  // M0-1207-B: 보내기 상태 머신.
  sendState: 'idle',         // 'idle' | 'sending' | 'sent' | 'failed'
  sendSentAt: null,          // ISO string — 성공 시각
  sendSentCount: 0,          // 마지막 전송 말풍선 수
  sendError: null,           // 실패 사유
  sentBubbleIds: new Set(),  // 이미 전송된 bubble id (idempotency)
  ackBubbleIds: new Set(),   // 오케 확인된 bubble id
  _ackPollTimer: null,
  // M0-1207-P §A: 앱별 후보 목록 (/sim-config.json > expected_candidates) · step 당 값 수집.
  //   expectedCandidates = { candidates: [{key,testid,app,label_ko,assert_type}, ...] } | null
  //   stepCandidateValues[n] = { "<app>:<testid>": { text, visible } }
  expectedCandidates: null,
  stepCandidateValues: {},
  // M3-1212-C: 지금 기록의 근거. 경로를 끝내면 takeEvidence() 가 기록에 묶고 비운다.
  runId: 1,                   // 이전 기록에 대한 늦은 응답을 거르는 번호
  stepAlerts: {},             // n → [{ app, text }] 화면에 뜬 오류 문구
  stepShots: {},              // "<n>:<app>" → dataUrl
  stepScreenAfter: {},        // n → { app: pathname } 그 단계 뒤의 화면
  walkReplay: {},             // 다시 걸을 재료 { start, customer } (M3-1213-C)
  stepMarks: {},              // n → [예외 설명] (타임라인 빨간 점)
  stepChanges: {},            // n → [{ app, label, from, to }] 직전과 달라진 값
  shotExceptions: new Set(),  // 사진을 이미 부탁한 예외 id
  standinOff: false,
  // 말풍선 첨부 · 보이기
  draftKind: 'wrong',         // M3-1212-E: wrong | change | tool
  draftExpected: '',          // "여기 뭐가 나와야 해?" — 비면 null 로 저장
  failPanel: null,            // 실패로 종료 팝업 { showAuto, submitting, error, proposal }
  pathList: null,             // 경로 목록 { tab, loading, approved, failed, detail }
  draftAttachments: [],       // [{ id, name, type, url }]
  bubblesVisible: true,
  zoom: null,                 // { url, name, type } 크게 보기
  sentBubbles: null,          // 보낸 말풍선 다시 보기 목록 (열렸을 때만)
  // M0-1207-P §B: [이 경로 승인] → 확인 패널 열림 상태.
  //   approvalPanel.open = bool, rowChecks = { "<예외 id>": '✓'|'✕' },
  //   expectedPrior = GET /sim/expected/:pathId 응답 (없으면 null), approvalToast = string|null
  approvalPanel: { open: false, rowChecks: {}, expectedPrior: null, loading: false, submitting: false, toast: null, showAuto: false, showNotes: false },
  // M0-1207-P §C (Q2): 해결 처리된 말풍선에 "absent 단언 추가?" 안내 수락 기록.
  //   bubbleAbsentAsk[bubbleId] = { added:bool, dismissed:bool }
  bubbleAbsentAsk: {},
  // M0-1207-P §D: 셸 HTML 에 주입된 세션 토큰. 없으면 postJson 이 x-sim-token 헤더 생략 (호환).
  sessionToken: null,
};
const shellBoot = resetBootStorage([]);
if (typeof window !== 'undefined') window.__shell_boot__ = shellBoot;

// R060: localStorage 에서 맵 높이 · 보기 모드 복원.
try {
  const _mh = window.localStorage.getItem('__shell_map_body_height__');
  if (_mh) { const _n = parseInt(_mh, 10); if (_n >= 60 && _n <= 2000) state.mapBodyHeight = _n; }
  if (window.localStorage.getItem('__shell_map_view_mode__') === 'selected') state.showSelectedOnly = true;
  if (window.localStorage.getItem('__shell_bubbles__') === 'off') state.bubblesVisible = false;
} catch (_) {}

// R060: localStorage 저장 헬퍼.
function saveMapBodyHeight(h) {
  state.mapBodyHeight = Math.max(60, Math.min(2000, h));
  try { window.localStorage.setItem('__shell_map_body_height__', String(state.mapBodyHeight)); } catch (_) {}
}
function saveShowSelectedOnly(v) {
  state.showSelectedOnly = v;
  try { window.localStorage.setItem('__shell_map_view_mode__', v ? 'selected' : 'all'); } catch (_) {}
}
