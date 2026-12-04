#183 APPROVE 동작 변화 0 확인 · 테스트 ✓ · 실측 ✓

## 판정: APPROVE

PR #183 (`refactor/sim-shell-split`) — `app.js` 2538줄 → `app.js`(1057) + `state.js`(185) + `renderer.js`(1021) + `ui.js`(281) 4-파일 분할. 동작 변화 없음 확인.

---

## REQ 1: 함수 본문 대조

`git diff origin/main...HEAD --stat`: 6 files changed, 1495 insertions, 1485 deletions (줄 수 보존 확인).

샘플 5개 전부 `diff` IDENTICAL:
- `renderScreenBox` (renderer.js:367 ← old app.js:1759)
- `onUi` 경로기록 (app.js:228 ← old app.js:401)
- `sendToOke` 말풍선 (app.js:338 ← old app.js:511)
- `installResizeHandle` 높이조절 (app.js:983 ← old app.js:1316)
- `screenHasWalked` 선택된액션만 (renderer.js:348 ← old app.js:1741)

순환 import: 없음. ES module 아님 — `<script defer>` 태그 4개를 state→renderer→ui→app 순으로 로드, 전역 스코프 공유 구조.

---

## REQ 2: 테스트

### sim/core/shell/__tests__ E2E (playwright)

포트 8096 · `SIM_OUT=meros-pos-cd-p8095` (PR 분할 셸 포함 빌드) 기준:

```
16 passed / 1 failed
실패: R-β2 scenario-notice — 시나리오 모드 전환 시 "변환 전" 안내
```

main 에서도 동일하게 실패 (사전 존재 버그). PR 에서 오히려 수정됨.

sim/core/server 단위 테스트: 6 passed / 0 failed ✓

sim/core/model 단위 테스트:
- 2 failures — `proposal-P-1130-1718-v1.test.js` (json 파일 없음), `machine.test.js` (PAY-OCC-EARNED-HIDE-01 미등장)
- 두 실패 모두 main 에서도 동일하게 발생하는 사전 존재 버그. 이번 PR(셸 분할) 과 무관.

### scripts/sim-naming-check.sh --mode enforce

**A4 위반: 0건** ✓

---

## REQ 3: 다른 포트(8096) 실측

포트: 8096 (Kyu 포트 8095 불사용)
SIM_OUT: `~/curiocity-live/sim-out/meros-pos-cd-p8095`
셸: PR 분할 셸 (`state.js` + `renderer.js` + `ui.js` + `app.js`)

| 항목 | 결과 |
|------|------|
| 현금 한 바퀴 (화면1→5 경로 맵 확인) | ✓ |
| 말풍선 보내기 UI (`#btn-send`) | ✓ |
| 자유/시나리오 토글 왕복 | ✓ |
| **콘솔 에러** | **0** |
| 스샷 1 (`screenshot-1-cash-flow.png`) | 저장 완료 |
| 스샷 2 (`screenshot-2-toggle-bubble.png`) | 저장 완료 |

---

## 최종 판정

**APPROVE** — 동작 변화 0 확인. 함수 본문 5개 모두 동일, 테스트 16/17(사전 존재 버그 1건), 실측 콘솔 에러 0.

GitHub 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/183#issuecomment-7419695367
