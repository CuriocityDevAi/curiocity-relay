M0-1217-M · 착지 · storeport PR #602 head 28c86050dfe8 · 결제 전 입력 중이면 다른 주문 번호 입력 시작 거절

## 쉬운 말 결론
1. 손님이 결제 전에 번호를 넣는 중이면, 다른 주문에서 "Ask phone" 을 눌러도 이제 "다른 손님 입력 중"(`phone_entry_busy`)으로 거절된다. 그래서 앞 손님 번호가 다른 주문에 붙던 구멍(R0-1217-Y blocker)이 막혔다.
2. 리뷰 시나리오 X 를 시험으로 넣었다: 고치기 전 빨강(화면이 B 로 넘어감 · 리뷰 실측과 같음) → 고친 뒤 초록, 10번 반복 모두 초록. 기존 시험(#584 · #588 · 화면 점유 · 넘겨주기)도 모두 초록.
3. PR #602 에 이어서 push 했다(새 PR 없음 · 머지 안 함). main 이 3커밋 앞서 있어 충돌 없이 main 을 가지에 머지했다. 빠른 CI 검사는 초록, 무거운 검사는 진행 중.

막힌 것 없음.

## 한 일
- 새 worktree `~/curiocity-live/storeport-wts/M0-1217-M` (시작 head = 87f02a6aeb15 확인 · `git merge-tree` origin/main(f7029a1) 충돌 없음 → rebase 안 함).
- 커밋 37a1619 `fix(cd): M0-1217-M — 결제 전 입력 중인 주문이 있으면 다른 주문의 번호 입력 시작을 거절`
  - `apps/commerce-core/src/lib/customer-flow/orchestrator.ts` — `start_entry` busy 검사 1곳에 `isPrePayEntryInProgress` 인 다른 주문 형제 추가(같은 주문 기록 제외).
  - `apps/commerce-core/src/modules/register_session/lifecycle.ts` — 주석만(nit ②: 별도 시간 제한 없음 · 단 기존 active 10분 TTL 로 expired).
  - `apps/commerce-core/integration-tests/pos/m0-1217-i-pre-pay-entry-guard.spec.ts` — 시나리오 X 추가.
  - `apps/commerce-core/integration-tests/pos/m1-1214-m-order-switch.spec.ts` — `setCustomerFlow` 우회 줄 주석만(nit ③ · PR #602 가 이미 건드린 파일).
  - `service.ts` · `docs/feature-map.yaml` 은 고칠 필요 없었음(orchestrator.ts 는 feature-map 에 이미 등록). `patchSnapshotReceiptByOrder` · `markSnapshotPaid` 미변경.
- 머지 커밋 28c8605 (origin/main f7029a1 반영 · check:pr "뒤처짐" FAIL 해소 · 강제 push 피하려 rebase 대신 머지).
- `git push origin HEAD:M0-1217-I` (87f02a6..28c8605 · fast-forward) · PR #602 본문에 "R0-1217-Y 고침" 절 추가 · Kyu 실기 항목 갱신 · "남은 것" 에서 해결된 1줄 삭제.

## 선택지 · 채택 · 이유
- (가) start_entry busy 검사에 결제 전 입력 중 형제 추가 / (나) 결제 뒤 화면 입력 중을 rank 0.5 앞에 / 둘 다.
- (가)만 채택: 입구에서 막으면 "결제 전 두 주문이 다 입력 중" 상태 자체가 안 생긴다. (나)는 화면 순서를 또 바꿔 기존 순서 시험을 흔들 위험.

## 실제로 친 명령 (apps/commerce-core 에서)
| 명령 | 종료 | 합계 |
|---|---|---|
| `bash scripts/it.sh m0-1217-i` (X 추가 · 고치기 전) | 1 | 1 failed(X) / 7 |
| scratch 화면만 X · 가지 head | 1 | 화면 B (기대 A) — 리뷰와 같음 |
| scratch 화면만 X · main lifecycle/service 로 바꿈 | 0 | 1/1 — 리뷰와 같음 |
| (참고) 전체 m0-1217-i · main lifecycle/service | 1 | 7 failed / 7 (main 엔 이 PR 기능 없음) |
| `bash scripts/it.sh m0-1217-i` (고친 뒤) | 0 | 7/7 |
| scratch 화면만 X · 고친 뒤 | 0 | 1/1 |
| `it.sh m0-1217-i` ×10 반복 | 0 ×10 | 10/10 매번 7/7 |
| `it.sh m1-1214-m` (#588) | 0 | 3/3 |
| `it.sh m0-1216-b` | 0 | 2/2 |
| `it.sh cd-occupancy-server` | 0 | 15/15 |
| `it.sh m0-1213-ah` (#584) | 0 | 112/112 |
| `npx tsc --noEmit` | 0 | 에러 0 |
| `pnpm test` (commerce-core 단위) | 0 | 93 suites · 1138 passed · 1 skipped |
| 망가뜨리기 ① 새 busy 검사 뺌 (scratch · 복구) | 1 | X 빨강 1/7 |
| 망가뜨리기 ② rank 0.5 줄 뺌 (scratch · 복구) | 1 | (a) 빨강 1/7 · X 는 초록 |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 |
| `pnpm run check:pr` (머지 전) | 1 | FAIL 1: origin/main 3커밋 뒤처짐 |
| `pnpm run check:pr` (main 머지 뒤) | 0 | PASS=5 FAIL=0 · 단위 94 suites · 1145 passed · 1 skipped |
| `it.sh m0-1217-i` (main 머지 뒤) | 0 | 7/7 |
| `gh pr checks 602` (push 약 4분 뒤) | — | changes-filter · check · markers-and-forbidden · route pass / heavy-cloud · fork e2e-cd-pos 트리거 pending |

- scratch 화면만 X 시험 파일은 커밋 전에 지움. 망가뜨리기는 커밋하지 않음.
- 로그: `/Users/kyu.lee/.hub-runner/reports/m0/M0-1217-M/logs/` (before.log · main-swap.log · scratchx-*.log · after.log · rep-1..10.log · repeat-summary.txt · it-*.log · unit.log · tsc.log · mut1.log · mut2.log · checkpr.log · checkpr2.log · after-merge.log)

## nit 처리
1. 망가뜨리기: rank 0.5 줄 삭제는 여전히 (a) 만 잡는다. 고친 뒤 X 는 B 가 입력을 시작하지 못해 rank 0.5 에 기대지 않기 때문. 대신 X 는 새 busy 검사를 잡는다(①). PR 본문에 적음.
2. 주석 정정 완료 · PR 본문 1줄.
3. m1-1214-m 우회 줄 주석 정정(동작 그대로 · 3/3).

## 미검증
- 실제 iPad · POS 앱 화면(Kyu 실기 항목은 PR 본문에).
- heavy-cloud · fork e2e-cd-pos 결과(리포트 시점 pending).

## 이연
- 순증감 **−1**: 새로 미룬 것 0 · 끝낸 미룬 것 1 (PR #602 첫 판이 미뤘던 "결제 전 두 주문이 다 입력 중" — 이제 입구에서 거절). "꺼진 화면 30초"(M0-1217-J)는 원래 다음 PR 몫이라 변동 없음.
