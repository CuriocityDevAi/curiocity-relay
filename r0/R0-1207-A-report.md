PR #197 · APPROVE · 초기화 후 카트 비움 ✓ · 손님 화면 초기화 ✓ · 승인 대기 한 줄 ✓ · 실행 ✓

## 실행 환경
- 브랜치: `feat/sim-path-reset` (088cd56)
- worktree: `~/projects/sim-try` (checkout detach)
- SIM_PORT=8197 · SP_PORT=8093
- 실행: `node sim/core/build/serve.mjs meros-pos-cd-p8197`

## REQ 체크

| REQ | 항목 | 결과 |
|-----|------|------|
| 0 | 변경 파일 7개 모두 sim/core/shell + plans 범위 | ✓ |
| 1 | 초기화 후 칩 0 · iframe 재마운트 | ✓ |
| 2 | 취소 시 칩 유지 | ✓ |
| 3 | 종료 → 승인 대기 한 줄 · 아래 별도 줄 없음 · 승인 → 토스트 + 줄 비움 + spec 생성 | ✓ |
| 4 | 말풍선 경로 → 승인 비활성 · 버리기 동작 | ✓ |
| 5 | 헤더 버튼 locator.click() · 콘솔 에러 0 · R1/R1b/R3 초록 | ✓ |

## 테스트 결과
- M0-1207-A 신규 e2e: **5/5** ✓
- R1 (vlite.playwright.config.mjs): **4/4** ✓
- R1b (vlite-r1b.playwright.config.mjs): **3/3** ✓
- R3 (vlite-r3.playwright.config.mjs): **5/5** ✓
- 총 **17/17** ✓

## 스크린샷
- 초기화 후: `/tmp/m0-1207-a-reset-after.png` — POS · 손님화면 iframe 재마운트, chips — (빈)
- 승인 후: `/tmp/m0-1207-a-approve-after.png` — 토스트 "승인됨 · 테스트 대본 저장", chips 비움, [경로 초기화]·[경로 종료] 복귀
- 버리기 후: `/tmp/m0-1207-a-discard-after.png` — 토스트 "버림", chips 비움

## 비고
신규 e2e spec의 `RELAY_ROOT`는 테스트 파일 위치 기준. serve.mjs와 동일 worktree(sim-try)에서 실행 시 전체 통과. 별도 worktree(M0-1207-A)에서 실행 시 test B specPath 체크 실패하나 코드 결함 아님.
