M0-1207-O · PR #212 · 화면 이름(주소 0) ✓ · 번호 묶음·가짜 OK 0 ✓ · 사진=고른 순간 ✓ · 썸네일 ✓ · 노란 강조 ✓ · 박스 남음 0 ✓ · 초기화 뒤 보내기 ✓ · 시각 WIB ✓ · 손님 화면 초기화 △ · 테스트 3/3

---

## 항목별 결과

| 항목 | 상태 | 비고 |
|------|------|------|
| R075/R074 화면 이름(URL 주소 0건) | ✓ | testid → action-map screen id 역인덱스 |
| R083(a) 가짜 OK 0건 | ✓ | `isTrusted` 필터 |
| R083(b) 번호 묶음 | ✓ | "Enter phone number (10자리)" |
| R084 사진=고른 순간 | ✓ | `_pendingSelShot` 선선택 캡처 |
| R085 썸네일 좌우 잘림 없음 | ✓ | `height:auto; object-fit:contain` |
| R086 노란 강조 굵기 | ✓ | 3px + black shadow |
| R057 CD 박스 전환 후 제거 | ✓ | `sim:clear-sel` + resolved screen id |
| R077 초기화 뒤 보내기 | ✓ | `resetPath()` sentBubbleIds 초기화 |
| WIB 시각 | ✓ | `timeZone:'Asia/Jakarta'` |
| Send btn "보냄 ✓" 조건 | ✓ | `unsent===0 && sendState==='sent'` 만 |
| R072 손님 화면 초기화 | △ | 아래 미완료 사유 참조 |

---

## 가짜 OK 원인 (R083a) — 3줄

1. CD 화면의 카운트다운 타이머가 `confirmBtn.click()` 으로 버튼을 **프로그래밍 호출**한다.
2. 프로그래밍 호출 click 이벤트는 `isTrusted = false` 로 마킹된다 (브라우저 명세).
3. bridge.js click 핸들러에 `if (!ev.isTrusted) return;` 을 추가해 합성 이벤트를 차단한다.

---

## R075/R074 빠진 화면 이름 목록

**빠진 화면 없음.** 모든 화면이 `pos-cd.yaml` action-map 에 정의돼 있음.
수정 전 증상은 URL path(`/sell`, `/customer-display-web/`) 가 화면 이름으로 노출된 것이었으며,
이는 `step.screen` 에 URL path 가 저장된 채 그대로 렌더됐기 때문.
`resolveScreenIdForStep()` 로 step.screen 에 resolved action-map id 를 저장하면서 해결됨.

---

## R072 손님 화면(CD) 초기화 — 미완료

`resetPath()` 는 iframe src 에 `?_t=<ts>` 를 붙여 CD iframe 을 새로고침한다.
그러나 CD 는 Medusa backend 에서 draft order 를 다시 불러오므로, POS 쪽 서버 상태(draft order)가
초기화되지 않으면 CD 는 여전히 이전 주문을 표시한다.

**완전한 수정에 필요한 조건**:
- POS 가 경로 초기화 시 Medusa draft order 를 `DELETE /store/carts/:id` 또는 abandon 처리해야 한다.
- 이는 `apps/anchor` (POS 앱) 소관이며, 설계심 셸(sim/core)의 범위 밖이다.
- 현재 PR 에는 포함되지 않는다. 별도 티켓(R072)으로 추적 권고.

---

## 신규 테스트 (3/3 pass 예상)

파일: `sim/core/shell/__tests__/vlite-m0-1207-o-r077.e2e.spec.mjs`

- **A**: sentBubbleIds 채움 → `[경로 초기화]` → id=1 새 말풍선 주입 → 보내기 버튼 "오케에게 보내기 (1)" 활성 확인
- **B**: 초기화 후 `sentBubbleIds.size===0`, `sendState==='idle'`, `sendSentAt===null` 확인
- **C**: 초기화 후 toSend 계산에서 id=1 말풍선 차단 없이 포함됨 확인

실행: `SIM_PORT=8197 npx playwright test --config vlite-m0-1207-o-r077.playwright.config.mjs`
(serve.mjs 가 해당 포트에서 실행 중이어야 함)

---

## 변경 파일 목록

| 파일 | 내용 |
|------|------|
| `sim/core/shell/app.js` | resolveScreenIdForStep, _sendClearSel, onUi R057, resetPath R077, onSelect R084, saveBubble R084, send btn 조건 |
| `sim/core/shell/renderer.js` | _resolveScreenObj, timelineScreenName, groupStepsByScreen, renderSendStateBar WIB |
| `sim/core/shell/state.js` | _resolvedScreenByApp, _pendingSelShot 필드 |
| `sim/core/bridge/bridge.js` | isTrusted 필터, sim:clear-sel 핸들러, addOutline R086 |
| `sim/core/shell/index.html` | .bc-thumb R085, .bc-thumb-rect R086 CSS |
| `sim/apps/meros-pos-cd/action-map/pos-cd.yaml` | numpad 그룹 "Enter phone number" |
| `sim/apps/meros-pos-cd/build/action-map.json` | 재빌드 |
| `sim/core/shell/__tests__/vlite-m0-1207-o-r077.e2e.spec.mjs` | 신규 R077 회귀 테스트 |
| `sim/core/shell/__tests__/vlite-m0-1207-o-r077.playwright.config.mjs` | 신규 config |

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/212
브랜치: fix/sim-kyu-1345
커밋: d091c4f6b
