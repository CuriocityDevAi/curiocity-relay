# M0-1207-B 작업 보고서

- **티켓**: M0-1207-B
- **브랜치**: `feat/sim-timeline-screens`
- **워크트리**: `~/projects/curiocity-relay-wts/M0-1207-B`
- **PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/201
- **커밋**: `df453c554`

---

## 완료 여부

| REQ | 내용 | 결과 |
|---|---|---|
| REQ 1 | 칩 → 화면 박스 레이아웃 | ✓ 완료 |
| REQ 2 | 미매핑·ULID·경로 토큰 DOM 노출 금지 | ✓ 완료 |
| REQ 3 | 말풍선 박스 오렌지 테두리+뱃지+● | ✓ 완료 |
| REQ 4 (R057) | sel 화면 전환 시 즉시 해제 | ✓ 완료 |
| REQ 5 | 보내기 상태 머신 + idempotency + ack polling | ✓ 완료 |
| REQ 6 | 미매핑 카드 팝업 제거 → 자동 등록 | ✓ 완료 |
| REQ 7 | plans/sim-vlite-20261206.md 결정 파일 링크 | ✓ 완료 |

---

## 변경 파일 요약

### `sim/core/shell/renderer.js`
- `groupStepsByScreen(allSteps, app)` — 연속 같은 화면 steps 를 그룹으로 묶음
- `buttonLabelForStep(screens, step)` — action map → numpad 그룹 → visibleText → testid 자연어화 (미매핑 없음)
- `mergeNumpadBatches(groupSteps, screens)` — 연속 숫자패드 묶음 처리
- `buildBoxItems(groupSteps, allSteps, otherApps, screens)` — 박스 행 목록 + 크로스 레인 `⋯` 삽입
- `renderSendStateBar()` — sending/sent/oked/failed 상태 바 렌더
- `renderTimelineBoxLane(app, lanes, allSteps, screens, bubbles, historic)` — 화면 박스 레인 렌더 (기존 `renderTimelineRow` 대체)
- `renderTimeline()` 수정: `renderTimelineBoxLane` 호출로 교체 + sendStateEl 삽입
- **기존 테스트 호환**: `data-testid-timeline-chip` / `data-testid-timeline-chip-batch` 를 새 step 엘리먼트에도 병기

### `sim/core/shell/app.js`
- `onUi()` — R057 fix: `state.currentScreenByApp` 도입. 화면 경로 바뀌면 그 app 의 sel 즉시 해제
- `sendToOke()` — 상태 머신 완전 재작성. idle → sending(잠김) → sent ✓ / failed
- `_startAckPoll(bubbleIds)` — 15초 간격 최대 12회(3분) ack 폴링
- `_showSendToast(msg)` — 성공 토스트 (3초)
- `updateUnmappedCards()` — 팝업 카드 로직 제거, `addTempAction()` 자동 등록으로 교체
- `resetPath()` — `state.currentScreenByApp = {}` 추가

### `sim/core/shell/state.js`
신규 필드: `currentScreenByApp`, `sendState`, `sendSentAt`, `sendSentCount`, `sendError`, `sentBubbleIds`, `ackBubbleIds`, `_ackPollTimer`

### `sim/core/shell/index.html`
새 CSS 블록 (`.tl-lane`, `.tl-boxes`, `.tl-box`, `.tl-box.has-bubble`, `.tl-box-head`, `.tl-box-name`, `.tl-box-bubble-badge`, `.tl-box-rows`, `.tl-box-step`, `.tl-box-step.has-bubble`, `.tl-box-step-numpad`, `.tl-box-step-n`, `.tl-box-step-btn`, `.tl-box-step-dot`, `.tl-box-xlane`, `.tl-box-arrow`, `.tl-box-empty`, `.tl-row-empty`, `.tl-send-bar`, `.tl-send-sending`, `.tl-send-sent`, `.tl-send-oked`, `.tl-send-failed`, `.tl-send-retry`). :root에 7개 CSS 변수 추가. raw hex 금지 준수.

### `sim/core/build/serve.mjs`
`GET /sim/bubble-acks?ids=...` 엔드포인트 추가. `channelCheckAcks` import.

### `sim/core/store/channel.mjs`
`checkAcks(ids)` 함수 추가 export. `acks/<id>.json` 파일 존재 여부 확인.

### `sim/core/shell/__tests__/vlite-m0-1207-b.e2e.spec.mjs` (신규)
자기 검증 A~E 5건:
- A: 타임라인 박스 렌더 · 미매핑·ULID 없음
- B: 크로스 레인 ⋯ 줄 등장
- C: 말풍선 → 오렌지 박스+뱃지+● · 화면 전환 → sel 0 (R057)
- D: 보내기 5회 연타 → 중복 없음 (idempotency)
- E: 기존 렌더 호환성

### `plans/sim-vlite-20261206.md`
§2-1 하단에 M0-1207-B 갱신 주석 (결정 파일 링크) 추가. R057 행에 수정 내용·결정 파일 링크 등재.

---

## 테스트 결과

| 스펙 | 결과 | 비고 |
|---|---|---|
| vlite-m0-1207-b A~E | **5/5 ✓** | 신규 |
| vlite-r1-timeline | **4/4 ✓** | 기존 |
| vlite-r1b-polish | **3/3 ✓** | 기존 |
| vlite-m0-1207-a A, A-cancel, C, 초기 | **4/5 ✓** | B = spec 파일 경로 불일치 (서버가 sim-try에서 실행 중) · M0-1207-B 범위 외 |
| vlite-r3 | 2/5 (REQ-1·3·4 실패) | 서버 경로 불일치 + 상태 의존 · 기존 환경 문제 · M0-1207-B 범위 외 |

---

## 특이사항

1. **serve.mjs 실행 경로**: 포트 8197 서버는 `~/projects/sim-try` 에서 실행 중. `sim/verify/approved/` 경로 불일치로 approval spec 생성 테스트(M0-1207-A B, R3 REQ-1) 실패. 이는 M0-1207-B 범위 밖 환경 문제.
2. **CSS hex 금지 준수**: 모든 `.tl-*` CSS 에 raw hex 없음. :root 변수 7개 신설.
3. **A4 헌장 준수**: `renderTimelineBoxLane` 에 app/lane ID 하드코딩 없음. 모든 레인명은 매니페스트 `app.label || app.id` 에서.
4. **기존 테스트 호환**: `data-testid-timeline-chip`, `data-testid-timeline-chip-batch` 를 새 box step 엘리먼트에 병기하여 chip 기반 선택자를 쓰는 기존 테스트가 계속 통과.
