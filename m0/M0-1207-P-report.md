M0-1207-P · PR #216 · 값 수집 ✓ · 패널 ✓ · 정답 갱신 ✓ · absent 추가 ✓ · 토큰 보호 ✓ · 실측 스샷 ✓ · 테스트 58/58

## 위치
- 브랜치: `feat/sim-expected-r2` (CuriocityDevAi/curiocity-relay)
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/216
- 워크트리: `~/projects/curiocity-relay-wts/M0-1207-P`
- 실측 서버: SIM_PORT=8197 (이 워크트리의 serve.mjs) · 8093 (storeport) 미기동 — 패널은 UI 경로만, 서버 통신은 모의/직접 확인

## 커밋 (4개)
1. `9e1099e7` feat(sim/serve): A+D session token + expected-candidates — serve.mjs 토큰 생성·주입·403 게이트, 9개 후보 파일, /sim-config.json 응답에 `session_token` + `expected_candidates`
2. `67535872` feat(sim/bridge+shell): A+D2 후보 값 수집 + COLOR 토큰 — bridge `sim:request-candidate-values` 핸들러, `COLOR` 상수 1벌 (#FFD600 등 raw hex 집중), shell postJson 에 x-sim-token 자동 포함, step 당 후보 값 질의
3. `d722f3f6` feat(sim/shell): B+C 패널 + 말풍선 absent — openApprovalPanel · confirmApproval · bumpExpectedFromPanel · acceptAbsentAssertForBubble, renderApprovalPanel (단계 묶음 · ✓/✕ · 💬 · 정답 갱신 분기), index.html 스타일 (:root 변수만)
4. `5f395ac9` test — serve-approval-token.test.mjs (7), approval-panel-rows.test.mjs (6), vlite-m0-1207-p.e2e.spec.mjs (4) · 기존 vlite-r3 에 x-sim-token 추가

## 변경 파일
- **신규**: `sim/apps/meros-pos-cd/expected-candidates.json` (9 후보)
- **신규**: `sim/core/build/__tests__/serve-approval-token.test.mjs`
- **신규**: `sim/core/shell/__tests__/approval-panel-rows.test.mjs`
- **신규**: `sim/core/shell/__tests__/vlite-m0-1207-p.e2e.spec.mjs` + playwright.config
- **수정**: `sim/core/build/serve.mjs` (토큰 · 셸 HTML 주입 · 후보 config 전달 · 403)
- **수정**: `sim/core/bridge/bridge.js` (COLOR 토큰 묶음 · candidate-values 핸들러)
- **수정**: `sim/core/shell/app.js` (패널 로직 · Q1 bump · Q2 absent · 토큰 헤더 · 테스트 훅)
- **수정**: `sim/core/shell/state.js` (expectedCandidates · stepCandidateValues · approvalPanel · bubbleAbsentAsk · sessionToken)
- **수정**: `sim/core/shell/renderer.js` (renderApprovalPanel · 말풍선 카드 absent-ask · [이 경로 승인] onClick → openApprovalPanel)
- **수정**: `sim/core/shell/index.html` (.ap-* · .bc-absent-* 스타일 — :root 변수만, raw hex 없음)
- **수정**: `sim/core/shell/__tests__/vlite-r3-change-model.e2e.spec.mjs` (기존 REQ-2 테스트에 토큰 헤더 추가)

## 실측
- `curl http://127.0.0.1:8197/` → `window.__sim_session_token__ = "..."` 주입 확인
- `curl .../sim-config.json` → `session_token` 있음, `expected_candidates.candidates.length === 9`
- `curl -X POST .../sim/approvals` 토큰 없음 → `403 session_token_required`
- `curl -X POST .../sim/approvals -H "x-sim-token: $TOK"` → `200 ok:true`
- 패널 스크린샷 3장 `/tmp/m0-1207-p-shots/{1,2,3}-*.png` — 시안대로 묶음·✓/✕·"N 중 M 확인"·[최종 승인] 활성 조건

## 테스트
- node:test (concurrency=1): **54/54 pass** · 포함된 신규 13 (토큰 7 + 패널 6)
- Playwright e2e `vlite-m0-1207-p.playwright.config.mjs`: **4/4 pass** (1.1s · 0.96s · 1.1s · 0.73s)
- 합계 58/58

## 헌장
- `CHARTER_VIOLATIONS: 23 30 0 0 0 TOTAL:53` — origin/main 과 동일 (신규 위반 0)
- sim/core 에 앱 이름·testid·한국어 화면명 신규 등장 없음 (후보는 `sim/apps/meros-pos-cd/expected-candidates.json` 으로 격리)

## Kyu 실기 확인 필요 (PR 본문 체크리스트)
- [이 경로 승인] 클릭 → 패널 열림 · 바로 승인 안 됨
- 각 줄 ✓ 토글 · 카운트 · [최종 승인] 활성 조건
- ✕ → 💬 말풍선 → 그 단계로 jump + 대상 자동 선택
- 말풍선 해결 후 absent-ask 수락 → 다음 승인에 포함
- 두 번째 승인에서 값 다르면 [정답 갱신] 분기 뜸 → `expected.v<n>.json` 보관
- 셸 밖 `curl POST /sim/approvals` → 403

## 메모
- 실측 서버 포트 8093 (storeport) 은 기동 안 됨 — 실 QRIS 결제 등 full E2E 는 그 보트가 떠야 하므로 Kyu 실기 때 확인 필요. 서버/셸 통신 자체는 모의/직접 curl 로 모두 통과.
- 작업 시작 시 포트 8197 에 떠 있던 `sim-try` 워크트리의 서버는 종료 후, 이 워크트리에서 재기동 (M0-1207-P 코드 반영).
- scripts/ci-watch-v2.mjs mode 변경(파일 내용 아님)이 워크트리에 있음 — 이 PR 범위 아님, 커밋 안 함.
