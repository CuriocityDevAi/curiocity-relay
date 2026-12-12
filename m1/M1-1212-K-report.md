M1-1212-K · receipt_no 유실 4/40 · 원인 = 확정 결제 처리와 포인트 적립이 주문 정보를 동시에 저장해 한쪽이 지워짐 · #552 뒤 = 정상(결제→확인 0/40) · 단 번호를 먼저 확인하는 순서는 7/40 유실 그대로 · 권장 수정 = 두 쪽 모두 "바뀐 항목만 DB 에서 합쳐 쓰기" + 결제 완료 판정 보강

## 쉬운 말 결론
1. 사실입니다. 주문에 적힌 영수증 번호가 지워지고, 그러면 번호를 확인해도 포인트 320 이 손님에게 안 갑니다(게스트에 남음). 원인은 두 저장이 0.1ms 차이로 겹치는 것이고 DB 기록으로 잡았습니다.
2. #552 를 넣으면 "결제 → 번호 확인" 순서에서는 안 생겼습니다. 하지만 "번호 확인 → 결제" 순서에서는 여전히 7/40 이 지워졌습니다(포인트는 들어감). 만약 확인 전에 지워지면 손님 적립은 0 입니다(강제로 지워 확인).
3. 영수증 자체는 영수증 테이블에 남아 있어 복구할 수 있습니다. 지워지는 것은 주문과 영수증을 잇는 표시입니다. 같은 충돌로 "적립했음" 표시가 지워지는 경우도 나왔습니다(2/40).

막힌 것: 없음. 제품 코드 수정 · PR 없음(진단만).

## 1 · 재현율 (새 시험 DB · 현금 32,000 / 시험용 QR)
| 순서 | 결제 | 지금(main 062e467) | #552(M0-1212-E a294d10) |
|---|---|---|---|
| 결제 → 번호 확인 | 현금 | **4/20 유실** | 0/20 |
| 결제 → 번호 확인 | QR | 0/20 | 0/20 |
| 번호 확인 → 결제 (1차) | 현금·QR | 0/10 | 0/10 |
| 번호 확인 → 결제 (2차) | 현금 | **8/40 유실** | **7/40 유실** |

| 유실 주문의 적립 결과 | 게스트 | 손님 |
|---|---|---|
| 지금 · 결제 → 확인 (자연 유실 4건) | 320 잔류 | 0 |
| 지금 · 번호 먼저 (8건) | 0 | 320 (결제 때 이미 적립) |
| #552 · 번호 먼저 (7건) | 0 | 320 |
| 지금 · 확인 직전에 강제 삭제 (5건: 현금 3 · QR 2) | 320 잔류 | 0 |
| #552 · 확인 직전에 강제 삭제 (5건: 현금 3 · QR 2) | 0 | **0 (아예 미적립)** |

- QR 자연 유실은 이번에 안 나왔습니다(0/20). R0 는 2/10 을 봤습니다. QR(웹훅) 경로의 자연 겹침은 **미검증**.
- QR 은 이 기기에 Xendit 시험 키가 없어 가짜 Xendit(시험 서버에만 주입)으로 돌렸습니다. 실제 Xendit 타이밍은 **미검증**.
- 두 서버를 동시에 돌렸고 DB 에 기록용 트리거를 달았습니다. 비율은 운영과 다를 수 있습니다.

## 2 · 원인 (확정 · 현금)
DB 기록 (지금 main · 주문 …3VY6AR1D):
```
tx=63938 시작 21.475921  +receipt_id, receipt_no
tx=63939 시작 21.476012  +loyalty_earn  -receipt_id, receipt_no   ← 앞 저장을 지움
```
- 겹치는 두 저장 (storeport `apps/commerce-core/src`)
  - ① 결제 라우트의 영수증 번호 저장: `api/admin/pos/orders/[id]/tenders/route.ts:1765-1781` (읽기 → `updateOrders`)
  - ② 적립: `lib/loyalty/earn.ts:192` 읽기 → `:281`/`:369` 저장. 실행 계기는 `subscribers/loyalty-earn-on-paid.ts` (`payment.captured`, 라우트 `:1404` 의 capture 가 발생시킴)
- 왜 합치기가 있는데도 지워지나: Medusa `updateOrders` 는 저장 안에서 현재 값을 읽고 → 합치고 → metadata 칸 전체를 씁니다(`@medusajs/utils 2.17.2 · medusa-internal-service.js:233-241`). 둘 다 상대가 저장하기 전 값을 읽으면, 나중 저장이 앞의 것을 덮습니다.
- 반대 방향도 관측: ②가 먼저, ①이 나중이면 `loyalty_earn` 표시가 지워집니다(지금 2/40 · #552 2/40). 적립 돈은 그대로 있습니다.
- #552 가 "결제 → 확인"에서 0 인 이유: 게스트 적립이 없어져 ②의 저장 자체가 없습니다. 번호를 먼저 확인한 손님은 ②가 있어 그대로 겹칩니다.

## 3 · 유실의 다른 피해 (코드 검색 · 화면/실행은 미검증)
| 기능 | 위치 | 영향 |
|---|---|---|
| 번호 확인 시 회수·이전·적립 | `lib/link-customer-order.ts:223` | "결제 전"으로 판정. 10분 초과 PIN 판정과 적립 창(`link_open_until`) 검사도 빠짐 |
| POS 주문 상세 영수증·재출력 | POS `app/orders/[orderId].tsx:681` | "Sale" 영수증 항목이 안 뜸 |
| 취소·환불·반품 영수증 | `void/route.ts:638` · `pos-refund/steps/mint-receipt.ts:151` · `pos-return/steps/mint-receipt.ts:158` | 원본 영수증 연결이 빈 값 |
| 인도(fulfill) 영수증 | `pos-fulfill/steps/mint-sale-receipt.ts:187` | 원본 연결 빈 값 |
| QR 중복·늦은 결제 방어 | `api/hooks/payment/xendit/route.ts:180, 641, 947` | "영수증 없음"으로 보고 재발행할 수 있음 |
| POS QR 성공 화면 대체 조회 | POS `app/checkout/tender-qris/[draftOrderId].tsx:194` | 영수증 대신 주문 상세로 이동 |
| 환불 때 포인트 회수 (`loyalty_earn` 표시 유실) | `lib/loyalty/recover.ts:132-150` | 표시가 없으면 회수 0 |
| 중복 적립 방지 (같은 표시) | `lib/loyalty/earn.ts:192-194` | 다시 호출되면 두 번 적립 가능(**추정**) |

- 정산·주문 목록이 `metadata.receipt_no` 에 기대는 코드는 검색에서 못 찾았습니다.
- 유실 주문은 모두 `receipt` 테이블에 번호가 있었습니다(지금 17/17 · #552 12/12, 강제 삭제 5건 포함).

## 4 · #552 적용 뒤
- 결제 → 확인: 유실 0/40, 손님 +320, 게스트 0.
- 번호 확인 → 결제: 유실 7/40. 포인트는 들어가지만 3번 표의 영수증 피해는 남습니다.
- 유실된 뒤에 번호를 확인하면: 게스트 잔류가 아니라 **아예 미적립**(강제 삭제 5/5). 자연 상태에서 이 순서가 나는 경우는 40건 중 0건이었습니다.

## 5 · 고칠 방법
| 안 | 내용 | 파일 · 크기 | 위험 |
|---|---|---|---|
| **A (권장)** | 공용 함수 1개: `UPDATE "order" SET metadata = COALESCE(metadata,'{}') \|\| <바뀐 항목>, updated_at=now()` 로 바뀐 항목만 저장 | 새 lib 1 + `earn.ts`(281·369) · `tenders/route.ts`(1174·1376·1496·1779) · `xendit/route.ts`(607·808·985·1149) · 약 100~150줄 | Medusa 모듈을 거치지 않음. 한쪽만 바꾸면 안 고쳐짐. `tenders` 배열 안쪽의 동시 수정은 별개 |
| B | 주문 단위 잠금을 잡고 읽기→`updateOrders` (적립의 advisory lock 방식) | 저장 지점 전부 · 중간 | 한 곳이라도 빠지면 재발 · 지연 |
| C | 결제 완료 판정을 `receipt` 테이블(또는 결제 상태)로 | `link-customer-order.ts` · 약 10~20줄 | 포인트만 고침. 영수증 피해는 남음 |
| D | 영수증 번호를 별도 컬럼으로 | 마이그레이션 + 읽는 곳 전부 · 큼 | 적립 표시 유실은 남음 |

- 권장: **A + C**, 그리고 이미 유실된 주문은 `receipt` 테이블에서 되채우기.
- 필요한 테스트: ① 두 저장을 동시에 100회 → 두 항목 모두 남음 ② 번호 먼저·나중 각 40주문 → 유실 0 · `loyalty_earn` 유실 0 ③ `receipt_no` 없고 영수증 행은 있는 주문에서 확인 → 게스트 회수·손님 적립 ④ 환불 → 회수.
- 판정 SQL(결과 0 이어야 함): `select count(*) from "order" o where o.metadata->>'receipt_no' is null and exists(select 1 from receipt r where r.order_id=o.id and r.kind='sale' and r.deleted_at is null);`
- 테스트 파일은 넣지 않았습니다(진단만 · PR 없음). 수정 작업에 위 항목을 넣어야 합니다.

## 6 · Air 상시 서버 시험 DB (SELECT 만 · 읽기 전용 세션)
- `storeport_sim_8094_1797048226`: 주문 2 · 판매 영수증 있는 주문 2 · **유실 0**. 표본이 2건뿐입니다.
- J 가 본 8092 계열 DB 는 지금 없습니다. 8091·8093 DB 는 다른 허브의 임시 DB 라 보지 않았습니다. 개발·운영 DB 는 **미검증**.

## 실측 증거
- 부팅: `SIM_APP_ID=meros-pos-cd bash scripts/sim-boot-storeport.sh --port 8090|8096 --db-tag m1k|m1ke --ref origin/main|origin/M0-1212-E` (seed = relay `M0-1212-D`, `NODE_OPTIONS=--require xmock.cjs`) → `READY 8090 062e467` · `READY 8096 a294d10`
- 실행: `python3 -I repro.py <port> <DB> after:cash:20,after:qris:20,before:cash:5,before:qris:5` · 2차 `inject:cash:3,inject:qris:2,before:cash:40` (종료 확인은 로그의 SUMMARY 합계: 서버당 50 + 45)
- 로그 `/private/tmp/claude-501/s/434680935299/scratchpad/`: `run-main.log` · `run-e.log` · `run2-main.log` · `run2-e.log` · `mdlog-main.tsv`(691행) · `mdlog-e.tsv`(597행) · `repro.py` · `xmock.cjs` · `boot-8090.log` · `boot-8096.log` (임시 폴더라 재부팅 시 사라질 수 있음)
- 정리: 내 서버 2개(8090·8096)와 시험 DB 삭제 확인 · relay worktree 삭제. 다른 포트(8091·8094·8095)는 건드리지 않음.

## 선택 기록
- QR 시험: (A) QR 생략 (B) 가짜 Xendit 주입 (C) 실제 시험 키 대기 → **B** → 키가 없고, 시험 서버에만 넣으면 제품 코드를 안 고치고 웹훅 경로까지 돌릴 수 있음.

## 이연
- 새로 미룸 2 (유실 수정 A+C 구현 · QR 자연 유실 실측) − 끝낸 이연 1 (R0 의 "동시 쓰기 추정" 확정) = **+1**
