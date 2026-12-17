M0-1217-I · 착지 · storeport PR #602 · 결제 전 입력 중 화면 지키기 + 결제 전 Reset · main 빨강 6 → 가지 0

## 쉬운 말 결론
1. 손님이 결제 전에 번호를 넣는 중이면 캐셔가 다른 장바구니를 열거나 결제 화면으로 가도 손님 화면이 그 손님 키패드에 남는다. 그동안 다른 주문의 결제 버튼은 막히고 옆의 Reset 으로 풀 수 있다.
2. 손님이 확인·Skip 하면 바로 기다리던 주문이 화면을 가져가고 결제 버튼이 풀린다. 같은 주문으로 돌아오면 넣던 번호가 그대로 남는다(기록을 새로 만들지 않음).
3. 범위 밖 파일 1개를 고쳤다: #588 시험(`m1-1214-m-order-switch.spec.ts`)의 준비 단계가 "A 입력 중이면 화면은 B" 를 전제로 해 결정 1 과 정면으로 어긋났다. 준비만 새 규칙에 맞췄고(별도 커밋 87f02a6) 리뷰에서 따로 봐야 한다.

막힌 것 없음. 머지 안 함. 실기는 미검증(Kyu 실기 절차는 PR 본문에 있음).

## 한 일
- 가지 `M0-1217-I` (base main 238e8ec · #600 은 이미 머지돼 rebase 필요 없었음 — `gh pr view 600` = MERGED 2026-12-17T00:40:20Z)
- 워크트리 `~/curiocity-live/storeport-wts/M0-1217-I`
- 커밋 393318e `fix(cd)` (lifecycle.ts · service.ts · 새 통합 시험 · feature-map 1줄) / 87f02a6 `test(cd)` (#588 시험 준비 맞춤)
- PR https://github.com/CuriocityDevAi/storeport/pull/602

### 고친 것
- `lifecycle.ts`: `isPrePayEntryInProgress`(결제 전 · 입력 중 entering/first_visit/confirming · 미해제) 새 함수. `pickBestSnapshot` 에서 맨 앞(rank 0.5 · 둘이면 먼저 만든 주문). `findCdOccupant` 가 이 주문을 `in_progress` 점유자로 돌려준다 → POS 결제 버튼 잠금이 결제 뒤와 같은 칸 · 같은 모양(`cd_occupant`). 결제 전 주문끼리는 마지막 POS 신호(`signal_at`, 둘 다 있을 때만)로 고른다.
- `service.ts`: `upsertSnapshotLocked` — 화면에 다른 주문이 떠 있어도 같은 주문의 살아 있는 결제 전 기록을 이어 쓴다 · 입력 중인 주문은 떠난 것으로 적지 않는다. `releaseCdForRegister`(Reset) — 결제 전 입력 중 주문이면 그 기록을 내리고(expired) 넣던 번호를 지운다.
- `patchSnapshotReceiptByOrder` · `markSnapshotPaid` 안 건드림. 손님 화면 앱 · POS 앱 · 포인트/PIN 규칙 안 건드림. 타이머 없음.

### 선택지 · 채택 · 이유
- 화면 순서: 결제 전 입력 중 주문을 (A) 결제 전 주문보다만 앞 / (B) 결제된 주문보다도 앞 → **B**. A 로 하면 잠금을 우회한 결제가 입력 중 손님 화면을 뺏어 #584 순서 시험(`link-pin-sequences`)이 깨졌다. B 는 결제 뒤 규칙 B(입력 중이면 새 결제 주문은 차례 대기)와 같다.
- 결제 전 Reset: (A) `cd_released_at` 표시 / (B) 기록 내림(expired) → **B**. A 는 그 주문으로 돌아와 결제할 때 번호 입력이 `cd_released` 로 막힌다.
- 기다리던 주문 복귀: `updated_at` 대신 POS 신호 시각 → 손님 입력·Skip 이 `updated_at` 을 바꿔 끝난 주문이 화면을 다시 잡는 문제를 막음.

## 실측 (명령 · 종료 코드 · 합계) — 로그는 `/private/tmp/claude-501/s/738695341718/scratchpad/logs/`
| 명령 | 종료 | 합계 | 로그 |
|---|---|---|---|
| main(고침 stash) `PORT=24871 bash scripts/it.sh m0-1217-i` | 1 | 6 failed / 6 | red-main-final.log |
| 가지 `bash scripts/it.sh m0-1217-i` × 10 | 0 ×10 | 6/6 ×10 | loop-1..10.log |
| 망가뜨리기: lifecycle 보호만 되돌림 `it.sh m0-1217-i` (scratch · 복구함) | 1 | 4 failed / 6 | mutation.log |
| `it.sh m1-1214-m` (#588) | 0 | 3/3 (시험 준비 맞춘 뒤 · 맞추기 전 3 failed) | rel-m1-1214-m.log |
| `it.sh m0-1216-b` | 0 | 2/2 | rel-m0-1216-b.log |
| `it.sh cd-occupancy-server` | 0 | 15/15 | rel-cd-occupancy-server.log |
| `it.sh m0-1213-ah` (#584 PIN) | 0 | 112/112 | rel-m0-1213-ah.log |
| `PORT=24873 bash scripts/test-integration-pos.sh` (pos+loyalty 전체 89 spec) | 0 | 1100 passed · 8 skipped · 0 failed | full-pos-loyalty.log |
| `pnpm test` (commerce-core 단위) | 0 | 93 suites · 1138 passed · 1 skipped | unit.log |
| `npx tsc --noEmit` (commerce-core) | 0 | 에러 0 | — |
| `pnpm run check:pr` | 0 | PASS=5 FAIL=0 | check-pr.log |
| CI 빠른 체크 (PR #602) | — | check · changes-filter · markers-and-forbidden · route · fork e2e-cd-pos 트리거 = pass · heavy-cloud = 리포트 쓸 때 pending | `gh pr checks 602` |

main 빨강 사유: (a) 화면이 B 로 넘어감 · (b) A 기록 2개 · (b') 새 기록 · (c) Reset `released_order_id=null` · Skip/OK = 결제 버튼 막힘 자체가 없음.

## 미검증
- 실제 iPad 2대 · POS 앱 화면(결제 버튼 잠김 · Reset 표시)은 안 봄 — 서버 값(`cd_occupant`)에 POS 판정식을 적용해 시험함. 개발 서버 배포 없음.
- heavy-cloud CI 결과(리포트 시점 pending).

## 남은 것 · 이연
- 새로 미룸 1: POS 에서 다른 주문에도 `Ask phone` 을 눌러 두 주문이 다 결제 전 입력 중일 때 뒷 주문의 `start_entry` 를 `phone_entry_busy` 로 거절하는 것(orchestrator 소관 · 범위 밖). 지금은 먼저 연 주문이 화면을 지키므로 남의 주문에 붙지는 않는다.
- 끝낸 미룸 1: M3-1214-H 고칠 계획 2·3(결정 1 · 돌아왔을 때 번호 잇기 + 결제 전 화면 지키기 + 결제 전 Reset).
- **이연 순증감 0** (+1 − 1). 결정 2(꺼진 화면 30초 풀기)는 원래 다음 PR 로 잡혀 있던 것이라 셈에 넣지 않음.
