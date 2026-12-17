M0-1217-F · 착지 · storeport PR #598 · 마감·Void 겹침 · 기록 없는 현금 main 18회(20판 중) → 가지 0회

쉬운 말 결론
1. 마감 단추와 현금 Void·반품을 거의 동시에 누르면 돈은 나갔는데 서랍 기록이 없던 문제를 고쳤다. 기계 시험에서 main 은 20판 중 18판이 기록 없이 나갔고, 이 가지는 3번 돌려 0판이다.
2. 이제 같은 교대 안에서 둘이 겹치면 하나만 이긴다. Void 가 먼저면 그 현금이 마감 숫자에 들어간 뒤 마감되고, 마감이 먼저면 Void 는 "교대를 먼저 여세요"(400)로 막히고 아무것도 안 바뀐다.
3. 금액·누구 서랍·언제 막는지 규칙(#589)은 그대로다. Kyu 가 실기로 볼 것은 없다(동시 누르기는 사람 손으로 재현이 어려워 기계 시험이 정본). PR 은 열려 있고 머지 안 함.

## 무엇을 했나
- 워크트리 `~/curiocity-live/storeport-wts/M0-1217-F` · 가지 `M0-1217-F` (origin/main ff448df 기준) · 커밋 4000af2
- 고침: 교대 id 로 Postgres advisory lock. 현금 나감(void·return·refund·refund-retry 의 `ensureDrawerOpen` ~ 응답 끝) = 공유 잠금, 마감 = 단독 잠금. 잠금을 잡은 뒤 교대가 열려 있는지 다시 봄. 현금 기록은 잡은 교대에 적음.
- 선택지: (A) 교대 행 SELECT … FOR UPDATE · (B) 마감 조건부 UPDATE · (C) advisory lock(공유/단독). 채택 C. 이유: A 는 마감이 같은 행을 다른 커넥션(모듈 서비스)으로 UPDATE 해서 자기 자신을 기다리며 멈추고, B 는 Void 워크플로 도중의 마감을 못 막음. C 는 행 잠금과 엮이지 않고 현금 나감끼리 안 막으며 커넥션이 끝나면 DB 가 풀어 줌. 대기 한도: 현금 나감 30s(초과 시 400 shift_busy) · 마감 60s(초과 시 409 shift_busy) · 10분 뒤 자동 해제.
- 건드린 파일: `apps/commerce-core/src/api/admin/pos/_shared/drawer-cash-out.ts` · `apps/commerce-core/src/api/admin/register-sessions/[id]/close/route.ts` · 신규 `apps/commerce-core/integration-tests/pos/m0-1217-f-close-void-race.spec.ts` · `docs/feature-map.yaml` 1줄. void/refund/return/refund-retry route 와 `modules/register_session/service.ts` 는 안 건드림 → #596 과 겹침 없음(gh pr view 596 확인 불필요).

## 실측 표 (판마다 마감과 Void 를 동시에 보냄 · 일부 판은 ±5/20/50ms 비켜 양쪽 순서 다 밟음)
| 경우 | main | 가지 1회 | 가지 2회 | 가지 3회 |
|---|---|---|---|---|
| 현금 Void × 마감 | 기록 없음 10 · 막힘 2 (12판) | 막힘 10 · 들어감 2 (12판) | 막힘 20 · 들어감 4 (24판) | 막힘 20 · 들어감 4 (24판) |
| 현금+카드 Void × 마감 | 기록 없음 4 (4판) | 막힘 4 | 막힘 4 | 막힘 4 |
| 현금 반품(전부) × 마감 | 기록 없음 4 (4판) | 막힘 4 | 막힘 4 | 막힘 4 |
| 나쁜 판 | 18 | 0 | 0 | 0 |
"막힘" = Void 400 no_open_shift + 주문 안 취소 · 환불 기록 0 · 서랍 0 · Xendit 호출 0 · Z 기대현금 그대로. "들어감" = 서랍 기록이 이 교대 · Z movements 안 · Z 기대현금 감소.
망가뜨리면 잡나: 잠금 뺀 scratch(커밋 안 함) → 다시 18/20 기록 없음 · 3 failed (빨강). 파일은 고친 판으로 복구 확인(cmp 동일).

## 실제로 친 명령 · 종료 코드 · 합계 · 로그
로그 폴더 = `~/curiocity-live/logs/M0-1217-F/`
- main 빨강: `PORT=23917 TEST_TYPE=integration:pos NODE_OPTIONS=--experimental-vm-modules npx jest --runInBand --forceExit --testPathPattern=/m0-1217-f-close-void-race\.spec` → exit 1 · 3 failed/3 · main-red.log
- 가지 초록 1회(12판): 같은 명령 → exit 0 · 3 passed/3 · branch-green-1.log
- 가지 초록 2·3회(`M0_1217_F_ROUNDS=24`): exit 0 · 3 passed/3 각각 · branch-green-2.log · branch-green-3.log
- 잠금 뺌: exit 1 · 3 failed/3 · mutation-no-lock.log
- `m3-1214-j-yesterday-order-drawer` exit 0 · 56/56 · it-m3-1214-j.log
- `tenders` exit 0 · 99/99 · it-tenders.log
- `p6-e2e` exit 0 · 10/10 · it-p6-e2e.log
- `m0-1213-i-drawer-cash-out`(void/return/refund 서랍 통합) exit 0 · 36/36 · it-m0-1213-i.log
- `m2-1212-l-void-after-partial-return` exit 0 · 47/47 · it-m2-1212-l.log
- 단위 전체 `npm test`(commerce-core) → Test Suites 93 passed · Tests 1136 passed · 1 skipped
- `npx tsc --noEmit -p .`(commerce-core) → exit 0
- `node scripts/feature-map-check.mjs` → exit 0
- `pnpm run check:pr`(커밋 뒤) → exit 0 · PASS=5 FAIL=0 · check-pr.log
- `git push -u origin M0-1217-F` → 성공(pre-push 훅 통과 · --no-verify 안 씀)
- `gh pr create` → https://github.com/CuriocityDevAi/storeport/pull/598
- CI 빠른 체크: changes-filter · check · markers-and-forbidden · route 모두 pass. heavy-cloud = pending(안 기다림 · 미검증).

## 미검증
- heavy-cloud CI 결과(push 시점 pending).
- 실제 POS 기기에서 사람 손 동시 누르기(지시대로 기계 시험이 정본 · 실기 없음).
- 다중 서버 인스턴스 상황(DB 잠금이라 동작해야 하나 실측은 단일 서버).

## 이연 순증감
- 이번에 새로 미룬 것 0 − 이번에 끝낸 미룬 것 1 (plan.json held order 3 "마감 단추와 Void 동시 → 기록 없는 현금") = **−1**
