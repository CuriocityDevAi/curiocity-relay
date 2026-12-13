M2-1214-F · storeport #585 · blocker 1 닫음 · 새 head 44a8cfa · it.sh 묶음 13개 초록 (draft-orders 1개는 묶음으로 돌리면 빨강 · 따로 돌리면 초록 · 아래 설명)

## 쉬운 말 결론
1. 깨졌던 주문 목록 시험을 고쳤다. 새로 생긴 칸 이름을 기대 목록에 한 줄 더했고 11/11 초록이다.
2. 같은 이유로 깨질 시험은 더 없다. 직전 CI 전체 통합 시험에서도 빨강은 이 시험 하나뿐이었다.
3. 리뷰의 작은 지적 하나도 고쳤다. 지워진 주문의 환불 실패 알림에 500 을 주지 않아서 Xendit 이 헛되이 다시 보내지 않는다.

PR: https://github.com/CuriocityDevAi/storeport/pull/585 · 새 head `44a8cfa3923edd1eaaa08e7d71d6e89170b8a55d` (CI 결과는 기다리지 않음)

## 칸 이름을 고정해 둔 시험 (REQ 2)
경로 앞부분 `apps/commerce-core/` 생략.

| 파일:줄 | 고정한 것 | 이 PR 영향 |
|---|---|---|
| `integration-tests/pos/orders-list.spec.ts:291` | 주문 목록 한 줄의 칸 이름 전부 | **있음 · 고침 (:307)** |
| `integration-tests/pos/draft-orders.spec.ts:103` | 결제 중 목록(draft-orders) 칸 이름 전부 | 없음 · 다른 응답 |
| `integration-tests/pos/tenders.spec.ts:5917`, `:6001` | 영수증 결제수단 줄의 칸끼리 비교 | 없음 |
| `src/workflows/pos-refund/__tests__/pos-refund-workflow.unit.spec.ts:253`, `:269` | 환불 응답 칸 | 없음 |
| `src/workflows/pos-return/__tests__/response-shape.unit.spec.ts:48`, `:53`, `:59`, `:108` | 반품 응답 칸 | 없음 |
| 주문 상세 `GET /admin/pos/orders/:id` | 칸 이름 전부를 고정한 시험을 찾지 못함 | 없음 |
| POS 리포 `agilo-medusa-pos-fork` (`origin/master` 4a10991) | 두 응답의 칸을 고정한 시험을 찾지 못함 | 없음 · 글자 검색만, POS 시험은 안 돌림 |

## 통합 시험 (`bash scripts/it.sh <묶음>` · 흉내 Xendit · 시험용 임시 DB)
| 묶음 | 종료 | 결과 |
|---|---|---|
| orders-list | 0 | 11/11 |
| refund-retry-qris | 0 | 49/49 (새 1) |
| m3-1213-j-same-number | 0 | 11/11 |
| post-pay-link-balance | 0 | 2/2 |
| m0-1212-e-guest-no-earn | 0 | 13/13 |
| refund-qris-tender | 0 | 4/4 |
| m0-1203-f-return-split-qris | 0 | 2/2 |
| m0-1213-i-drawer-cash-out | 0 | 36/36 |
| m2-1212-l-void-after-partial-return | 0 | 47/47 |
| m0-1212-f-metadata-race | 0 | 15/15 |
| pos-qris-simulate | 0 | 12/12 |
| qris-receipt-parity | 0 | 2/2 |
| tenders | 0 | 102/102 (spec 2개: 3 + 99) |
| **draft-orders** | **1** | 6 실패 · 6 통과 |

**draft-orders 가 빨강인 이유**: `it.sh` 가 이 이름으로 `draft-orders` 와 `split-pending-draft-orders` 두 파일을 한 jest 에서 같이 돌린다. 두 번째 파일에서 `Loaders for module Loyalty failed: Method Map.prototype.set called on incompatible receiver` 가 나서 시험이 시작되지 못했다. `draft-orders.spec.ts` 하나만 돌리면 종료 0 · 6/6 (todo 1)이고, 직전 CI(`0da9ccf`)에서도 두 파일 다 초록이었다. 이 PR 이 건드린 파일이 아니라서 `it.sh` 는 고치지 않았다. base 에서 같은 묶음 명령을 돌려 보지는 않았다.

## 그 밖의 검사
- 웹훅 단위 시험 `webhook-route`: 16/16 (새 2)
- 지워진 주문 처리를 빼고 돌리면 통합 1개 · 단위 1개가 빨강이 된다. 확인 뒤 되돌렸다.
- `pnpm run check:pr`: 종료 0 · PASS 5 · FAIL 0
- 로그: `/private/tmp/claude-501/s/877459172051/scratchpad/` (`it-<묶음>.log` · orders-list 최초 실행 `ol.log` · 빨강 확인 `red.log` · `pr.log`). 임시 폴더라 지워질 수 있다.

## nit 표 (REQ 3 · 4)
| nit | 처리 | 이유 |
|---|---|---|
| 1 · 실패 → 성공 순서면 두 상태가 어긋남 | 안 고침 | 이 PR 전부터 있던 것. 경고는 그대로 남는다. 알림의 `updated` 시각을 읽으려면 PR 밖 파일 `src/modules/payment_xendit/lib/webhook.ts` 를 고쳐야 한다 |
| 2 · `business_id` 가 달라도 받음 | 안 고침 · 이미 같음 | 결제 성공 · 만료 · 실패 알림도 가게 번호를 보지 않는다. 모든 알림이 같은 토큰 검사(`src/api/hooks/payment/xendit/route.ts:103`)와 같은 해석 함수(`route.ts:112` → `webhook.ts:119`)를 지나고, `src` 에서 `business_id` 가 나오는 곳은 시험 자료 1곳(`qris-xendit.unit.spec.ts:454`)뿐이다 |
| 3 · 지워진 주문의 실패 알림이 500 | **고침** | 이 PR 이 새로 만든 것. 주문이 없다고 확인될 때만 200 (`route.ts:1049`, `:1161`). DB 오류 같은 다른 저장 실패는 그대로 500 |

## 선택지 (nit 3)
- A 주문을 찾는 SQL 에서 지워진 주문을 뺀다 / B 웹훅에서 못 적은 이유가 "주문 없음"일 때만 200
- 채택 B
- 이유: A 는 PR 밖 파일을 고쳐야 하고 "환불 실패" 서버 로그도 사라진다. B 는 로그가 남는다.

## 미검증
- 새 head 의 CI 결과 · 실제 Xendit 알림 · 실제 Admin 에서 본 색과 위치
- 전체 통합 시험을 새 head 에서 다시 돌리지 않았다. 위 묶음만 돌렸다.

이연 순증감: +2 (새로 미룸 2 = nit 1 · `it.sh` 의 이름 겹침 / 끝낸 미룬 것 0)
