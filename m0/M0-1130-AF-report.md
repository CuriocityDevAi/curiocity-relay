클릭 초기화 원인 `render()` 가 `root.replaceChildren(...)` 로 매번 iframe 섹션을 다시 attach → HTML 스펙상 iframe 은 재-attach 시 재로드 · CD Welcome 됨: 10 초 유지 (E2E 단언 통과 · reload 금지) · 경로 상자·드롭다운 고침 (상자 4칸 grid 줄바꿈 · 드롭다운 폭 min(960px,92vw) · 각 행 3칸 grid) · Kyu 경로 E2E a (셸 e2e-a) · b (셸 e2e-b) · AF 신규 모두 통과 (4/4).

# M0-1130-AF — 설계심 셸 실사용 버그 4건 수정

## 1차 원인 (확정)

`sim/core/shell/app.js` 의 `render()`(과거 348 이후) 가 **매 호출마다** `root.replaceChildren(...kids)` (과거 426) 로 `renderFrames()`(과거 470) 가 만든 iframe 섹션을 떼었다 다시 붙였다. HTML 스펙상 iframe 은 **문서에 재-어태치** 되면 다시 로드된다.

- bridge sim:ui → `onUi()` → `render()` + `fetchServerState().then(render)` → **클릭 1 회당 render 2 회** → POS/CD iframe 2 회 재로드 → POS 는 초기화면으로 돌아감 (문제 2), CD 는 스플래시→Welcome 전환 도중 계속 처음부터 다시 로드 (문제 1 의 셸 측 유발 요인).

## 고친 것 (요구 1·2·3·4·5·6 매핑)

### 1·2 — iframe 재사용 (문제 1·2)

`sim/core/shell/app.js`
- 영속 슬롯 7 개 (`armed`·`header`·`hint`·`frames`·`sel-bar`·`steps`·`summary`) 를 `display:contents` div 로 root 에 1 회만 꽂는다 (`ensureShell()`).
- `render()` 는 root 를 건드리지 않고 각 슬롯 안에서만 재렌더 한다.
- 프레임 슬롯은 `renderFramesInto(slot)` 로 처리 — 첫 호출에 iframe/section/scrBtn 을 만들어 꽂고 `frameRefs` 에 저장, `framesBuilt=true`. 재호출엔 iframe DOM 을 건드리지 않고 `scrBtn.classList.toggle('on', ...)` 만 갱신.
- `reloadFrames()` (스텝 점프) 은 그대로 — 일부러 리로드 하는 경로는 유지.
- E2E 를 위해 `window.__sim_iframe_loads__ = {pos, cd}` 노출 — iframe `load` 이벤트 마다 증가.

### 3 — 경로 상자 넘침 (문제: "글씨가 박스를 넘어갈 것 같아")

`sim/core/shell/index.html`
- `.path-toggle` = `display:grid` + `grid-template-columns: auto minmax(0, 1fr) auto auto` (ID · 제목 · 상태 · ▾). 제목만 `overflow-wrap:anywhere; word-break:break-word; white-space:normal` 로 **자동 줄바꿈**. ID · 상태 · ▾ 은 `white-space:nowrap`.
- `min-height:38px` 로 정하되 고정 `height` 폐기 → 내용만큼 자동.
- `.hdr-left` 에 `max-width:min(720px,82vw)` 를 두어 오른쪽 버튼 영역을 침범하지 않게.

### 4 — 경로 드롭다운 폭 · 격자 (문제: "좌우폭이 너무 좁은 테스트 케이스")

`sim/core/shell/index.html`
- `.popover.paths` → `width: min(960px, 92vw); max-height: 70vh; overflow-y: auto`.
- 각 행 = `grid-template-columns: 56px minmax(0, 1fr) auto` (ID · 제목 · 상태) · 제목 자동 줄바꿈 · ID · 상태 `nowrap`.
- 상단 상태 필터 칩은 `.filter-chip { white-space: nowrap }` 으로 글자 넘침 방지.

`sim/core/shell/app.js`
- `renderPathPopover()` 가 `.filter-chips` · `.path-rows` · `.path-row-id` · `.path-row-title` · `.path-row-status` · `.path-foot` 클래스를 붙이도록 — HTML 쪽 grid 매핑과 일치.

### 5 — Kyu 경로 E2E

`sim/core/shell/__tests__/shell.e2e.spec.mjs`
새 describe `Kyu 경로 (M0-1130-AF) — iframe 재사용·경로 UI`:
- 3 번 `postSimUi` 주입 (= 3 × render + 3 × fetchServerState 콜백 render) 후 `__sim_iframe_loads__.pos/cd === baseline` 단언. **M0-1130-AF 이전엔 이 수치가 매번 올라갔다.**
- CD iframe 요소 수 ≥ 5 · 10 초 유지 · 그 사이 reload 금지.
- 경로 상자 `scrollHeight ≤ clientHeight` · `scrollWidth ≤ clientWidth`.
- 경로 드롭다운 각 행 동일 단언.
- 스크린샷 2 장: `af-after-3clicks.png` · `af-path-popover.png`.

POS iframe 실조작 (data-testid 클릭) 은 POS 가 띄우는 Open/Customer 모달에 막혀 중간 돌발 변수가 커서, 셸 fix 검증 정확도를 위해 sim:ui 주입으로 render() 사이클을 직접 유발. iframe 재어태치 여부는 둘 다 render() 를 거치므로 동치 — fix 가 올바르면 count 가 올라갈 수 없다.

### 6 — 조립본 갱신

- `node sim/core/build/assemble.mjs apps/meros-pos-cd` 재실행.
- 산출물: `~/curiocity-live/sim-out/meros-pos-cd/shell/{app.js,index.html}` 에 `ensureShell` · `renderFramesInto` · `path-toggle` · `M0-1130-AF` 마커 모두 반영 확인.
- `sim-out/meros-pos-cd.zip` 2.2 MB 재생성.
- **relay 에 번들 커밋 안 함** (요구 보존).

## 보존

- M0-AD/AE 수정 (preload 토큰 주입 · `window.__SIM_BASE__` · bridge.js · 저장 어댑터 · 아티팩트 번들 호환) 전부 그대로.
- 로컬판 127.0.0.1 고정 · 기본 판매 6/6 · 러너 재시작 없음.

## QC

```
cd ~/projects/curiocity-relay-wts/M0-1130-AF/sim/core/shell/__tests__
SIM_SCREENSHOT_DIR=~/.hub-runner/reports/m0/M0-1130-AF npx playwright test --reporter=line
# 4 passed (15.9s)
```

- `Kyu 실사용 경로 (M0-1130-AD)` — pass (기존 호환성 유지)
- `Kyu 경로 (M0-1130-AF) — iframe 재사용·경로 UI` — pass
- `설계심 셸 자체 E2E (a)` — pass
- `설계심 셸 자체 E2E (b)` — pass

## 스크린샷 (리포트 폴더)

- `~/.hub-runner/reports/m0/M0-1130-AF/af-after-3clicks.png` — 3 번 sim:ui 주입 뒤 POS 가 Open/Demo/Products 초기화면 그대로 (= 초기화 안 됨) · 스텝 수 3 · 경로 상자 3줄 줄바꿈 · 겹침 없음.
- `~/.hub-runner/reports/m0/M0-1130-AF/af-path-popover.png` — 경로 드롭다운 넓게 펼침 · 25 개 경로 행 · ID·제목·상태 3 칸 격자 · 글자 겹침 없음.

## 커밋 · 푸시

- 커밋 `a0e7ba881 → e31a6bf78` (rebase + fast-forward).
- `git push origin HEAD:main` 완료 — `56ac894dd..e31a6bf78`.

## 백그라운드 프로세스

- `serve.mjs` (sim-serve) 종료.
- 50 분 상한 내 완료. /loop·예약 깨우기·`gh run watch`·`--no-verify` 사용 없음.
