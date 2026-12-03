PR #166 · 화면 박스 ✓ · 액션 줄 3단 ✓ · 자식 박스 ✓ · 토글 삭제 ✓ · e2e ✓

# M1-1203-R — 액션 지도 2라운드 (R-β1 · 화면 박스 + 액션 줄)

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/166 · 브랜치 `feat/sim-action-map-render` · 커밋 6eaba895e
- 스샷: `map.png`(지도만), `full.png`(1440×900 뷰포트)

## 결과

| REQ | 상태 | 증거 |
|---|---|---|
| 1. 화면 박스 · 박스 머리 "번호 이름" · 액션 줄 "번호 명세 이름" · 3단 들여쓰기 | ✓ | `[data-testid-map-screen]` 24개 · 머리 `1 INITIAL SCREEN` · 액션 `1.1 Choose Sell → 2` (padding-left:16px) · 자식 `3.3.1 Adjust product count` (padding-left:32px) |
| 2. 자식 화면("3A") 지원 · 부모 끝 `→ 3A` · 자식 아래 `↩ 3` · POS/손님 화면 레인 구분 | ✓ | `parentScreenNumber()` 로직 + `.map-screen-back` CSS · 두 레인 컬럼 `[data-testid-map-lane=pos]` / `[data-testid-map-lane=cd]` 렌더(스샷 좌/우) · 현 데이터엔 letter-suffix 번호 없음 — 로직만 준비 |
| 3. 단계/화면 토글(mapMode) 완전 삭제 | ✓ | `grep -rE "mapMode\|map-mode" sim/core/` 0줄 · `state.mapMode` 제거 · 토글 seg 제거 · dead-code `coverage.mjs` 삭제 |
| 4. 기존 말풍선·＋ 비파괴 | ✓ | `state.bubbleSidePanelStep` · `state.insertMenuAt` · `renderBubbleSidePanel()` · `renderEventPicker()` 모두 보존 — 액션 단위 이전은 다음 라운드 |
| 5. 다른 포트로 기동 · 앞 세 화면 스샷 · 기존 e2e green | ✓ | alt 포트 18095(Kyu 포트 8093/8095 미사용) · 스샷 `map.png` 에 1 INITIAL · 2 SELL · 3 CART 박스와 각 액션 줄 확인 · shell e2e 6/6 pass |

## 바꾼 파일

```
sim/core/build/serve.mjs                           |   4 +
sim/core/model/coverage.mjs                        |  45 ---
sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs |  73 +++--
sim/core/shell/app.js                              | 358 ++++++++-------------
sim/core/shell/index.html                          |  64 ++++
5 files changed, 249 insertions(+), 295 deletions(-)
```

- `serve.mjs`: `/sim-config.json` 응답에 `action_map` 블록 추가(APP_DIR/build/action-map.json 을 그대로 전달 — A4 유지, 코어는 앱 구조 모름).
- `app.js`:
  - 새 `renderScreenBox()` · `renderActionTree()` · `renderActionLine()` · `parentScreenNumber()` · `targetNumberFor()` 유틸.
  - `renderMap()` 를 화면 박스 레이아웃으로 교체(path picker · testMode seg · collapse 는 유지).
  - `state.mapMode` 삭제 · `state.actionMap` 추가 · `loadConfig()` 가 `cfg.action_map` 을 저장.
  - **셸 머리 배지 블록(data-source · build-badge 등) 손대지 않음** — M3 #164 영역 회피.
- `index.html`: `.map-lanes` · `.map-screen-box` · `.map-screen-head` · `.map-action-line` · `.map-action-num` · `.map-action-arrow` · `.map-screen-back` 등 신규 CSS.
- `__tests__/shell.m3-1201-f.e2e.spec.mjs`: R-β1 어설션 6종으로 교체.
- `coverage.mjs`: mapMode 매개변수에 의존하는 미사용 유틸 삭제.

## 어설션 — shell 자체 e2e (6/6 pass · 4.1s)

```
Running 6 tests using 1 worker
  ✓  R-β1 map-title — 지도 제목이 "시나리오" (855ms)
  ✓  R-β1 lanes — POS · 손님 화면 레인 2개 (503ms)
  ✓  R-β1 screen-box — 화면 박스 1개 이상 · 박스 머리 "<번호> <이름>" (484ms)
  ✓  R-β1 action-line — 액션 줄 3단 들여쓰기 (depth 1=16px, depth 2=32px) (538ms)
  ✓  R-β1 goes_to — goes_to 가 다음 화면 번호(→ N) 로 보인다 (461ms)
  ✓  R-β1 toggle-removed — 단계/화면 토글(data-testid-map-mode) 0개 (416ms)
  6 passed (4.1s)
```

실행 명령:

```
SIM_OUT=/tmp/sim-m1-1203-r-dist node sim/core/build/assemble.mjs sim/apps/meros-pos-cd
SIM_OUT=/tmp/sim-m1-1203-r-dist SIM_APP_DIR=sim/apps/meros-pos-cd SIM_PORT=18095 SIM_CHANNEL=off \
  node sim/core/build/serve.mjs &
cd sim/core/shell/__tests__ && npx playwright test --config=./playwright.config.mjs
```

## 스샷 요약 (map.png)

- 상단: `시나리오` 제목 · 자유/시나리오 토글 · 경로 드롭박스 · ⌃ 접기 (단계/화면 seg 제거됨).
- 좌 레인: **POS · 11개 화면**
  - `1 INITIAL SCREEN` · `1.1 Choose Sell → 2` · `1.2 Choose Orders → 9` · `1.3 Settings → 11`
  - `2 SELL` · `2.1 Add product → 3` … `2.9 Add to cart (product detail) → 3`
  - `3 CART` · `3.1 New order` · `3.2 Add customer (Ask phone) → C3` · `3.3 Adjust product order` + 자식 `3.3.1 Adjust product count`
- 우 레인: **손님 화면 · 13개 화면**
  - `C1 WELCOME`, `C2 ORDER LIST`, `C3 ENTER PHONE` + 키패드 액션 13개(`C3.12 OK → C4, C5` — `goes_to_any` 다중 타겟 정상 표시)

## 선택지 · 권장

- **권장**: 이 PR 바로 머지 — Kyu 예시 재현 확인됨.
- 다음 라운드(R-β2 제안): (a) 액션 줄과 상태 머신 step 매핑 → walked 하이라이트, (b) 액션 줄 옆 💬·＋ 재배치, (c) 생성기에 `label_actual` 채우기.

## 금지 규칙 체크

- Kyu 포트 8093/8095 미사용(18095) ✓
- 셸 머리 배지 블록 손 안 댐 ✓ (`.hdr-left .*-badge` CSS · `state.appBuild`·`state.storeportBuild`·`state.dataSource` 그대로)
- 커밋 메시지 느낌표 0개 ✓
- 러너 폴더(`~/projects/curiocity-relay`)에 쓰기 0회(모든 작업 `~/projects/curiocity-relay-wts/M1-1203-R` 안에서) ✓
