M1-1212-M · 진단 완료 · 두 문제 모두 진짜 버그(시험 탓 아님) · 원인 확정 · 추가로 부분 환불 "과다 회수" 발견

## 쉬운 말 결론
1. **취소하거나 전액 환불하면 포인트가 한 번도 회수되지 않습니다(18건 중 18건).** 환불이 끝나면 주문 합계가 0원으로 바뀌는데, 회수 코드가 그 뒤에 합계를 읽고 "0원 주문이니 회수할 것 없음"으로 넘어갑니다. 회수 기능이 처음 들어간 11-16 부터 이랬습니다.
2. **반대로 일부만 환불하면 포인트를 너무 많이 가져갑니다.** 2개 중 1개만 반품해도 640 포인트가 전부 사라집니다(맞는 값은 320). 이쪽은 손님 손해이고, 이번에 새로 찾았습니다.
3. **취소·환불된 주문에 번호를 연결하면 포인트가 새로 쌓입니다(12건 중 12건).** "영수증 번호가 있으면 결제 완료"로만 보고 환불 여부를 안 보기 때문입니다. 고치는 방법은 임시 코드로 시험해 세 가지 모두 바로잡히는 것을 확인했습니다. 실제 수정은 약 2시간, 일감 3개입니다.

막힌 것: 없음. 제품 코드 수정 · 커밋 · PR 없음.

## 가짜 현상인지부터 확인
- R0 의 시험 중 #553 단독 1회(`adv-pr.out`)는 취소·환불 4건이 모두 **PIN 오류(401)로 거절**돼 근거가 못 됩니다. 나머지 R0·M0 시험은 200 성공이었습니다.
- 올바른 PIN 으로, 실제로 취소·환불된 주문(`canceled` / `refunded`)에서 다시 재현했습니다. **진짜 버그입니다.**

## 재현 표
main `c1f8413` · 새 시험 DB · 포트 8090 · 2개 Rp 64,000 · 적립 1% = 640 · QR 은 가짜 Xendit. 칸의 값은 `적립 / 회수 → 남은 포인트`.

| 처리 | 결제 전 캐셔 연결 | 결제 전 손님 화면 확인 | 결제 뒤 손님 화면 확인 | 취소·환불 **뒤** 연결 | 맞는 값 |
|---|---|---|---|---|---|
| 현금 · 취소 | 640 / 0 → **640** | 640 / 0 → **640** | 640 / 0 → **640** | 640 / 0 → **640** | 0 |
| 현금 · 전액 환불 | 640 / 0 → **640** | 640 / 0 → **640** | 640 / 0 → **640** | 640 / 0 → **640** | 0 |
| 현금 · 전부 반품 | 640 / 0 → **640** | 640 / 0 → **640** | 640 / 0 → **640** | 640 / 0 → **640** | 0 |
| 현금 · 절반 환불(금액 지정) | 640 / 640 → **0** | 640 / 640 → **0** | 640 / 640 → **0** | 640 / 0 → **640** | 320 ※1 |
| 현금 · 절반 반품(2개 중 1개) | 640 / 640 → **0** | 640 / 0 → **640** ※2 | 640 / 640 → **0** | 640 / 0 → **640** | 320 |
| 현금 · 1개씩 두 번 반품 | 640 / 640 → 0 ※3 | 640 / 640 → 0 ※3 | 640 / 640 → 0 ※3 | 640 / 0 → **640** | 0 |
| QR · 취소 | 640 / 0 → **640** | 640 / 0 → **640** | 640 / 0 → **640** | 640 / 0 → **640** | 0 |
| QR · 전액 환불 | 640 / 0 → **640** | 640 / 0 → **640** | 640 / 0 → **640** | 640 / 0 → **640** | 0 |
| QR · 전부 반품 | 640 / 0 → **640** | 640 / 0 → **640** | 640 / 0 → **640** | 640 / 0 → **640** | 0 |
| QR · 절반 환불(금액 지정) | 640 / 640 → **0** | 640 / 640 → **0** | 640 / 640 → **0** | 640 / 0 → **640** | 320 ※1 |
| QR · 절반 반품(2개 중 1개) | 640 / 640 → **0** | 640 / 640 → **0** | 640 / 640 → **0** | 640 / 0 → **640** | 320 |
| QR · 1개씩 두 번 반품 | 두 번째 반품이 400 거절 ※4 | 같음 | 같음 | 같음 | — |

- ※1 금액 지정 환불은 API 로만 됩니다(POS 앱은 전액 환불과 품목 반품만 보냄). 환불은 절반인데 주문은 `canceled` 가 됩니다.
- ※2 이 한 칸은 원인이 다릅니다. 적립 표시가 지워져 회수가 건너뛰었습니다(원인 표 4번).
- ※3 마지막 값은 맞지만 첫 반품에서 이미 640 을 모두 가져갔습니다.
- ※4 `qris_refund_rejected`. 가짜 Xendit 탓인지 실제 제한인지 조사하지 않았습니다.
- 4개를 1개씩 반품하면 1280 → 854 → 214 → 0 → 0 입니다. 맞는 값은 960 → 640 → 320 → 0 입니다.
- "뒤에 연결" 칸은 캐셔 연결입니다. 현금 취소 · 전액 환불 · 전부 반품은 **매니저 PIN 나중 연결**과 **손님 화면 확인**으로도 6건 모두 640 적립됐습니다.

**#553 합본에서도 같습니다**(main + `9358f0c`, 현금 18건). 전액은 회수 0, 절반은 전부 회수, 뒤에 연결하면 640 적립입니다. #553 은 `recover.ts` 를 바꾸지 않습니다.

## 원인 표 (경로 앞부분 `apps/commerce-core/src/` 생략)
| # | 현상 | 기대 | 실제 코드 | 위치 |
|---|---|---|---|---|
| 1 | 취소·전액 환불 뒤 회수 0 | 자동 회수(명세 2.2) | 환불이 끝난 뒤 `order.total` 을 읽음 → 0 → `order_total_zero` 로 건너뜀. 경고 로그 없음 | `lib/loyalty/recover.ts:179-193` |
| 2 | 부분 환불 때 과다 회수 | 환불액 비례(M0-1116-B 발부문 REQ 3) | 같은 줄. 나누는 값이 "원래 합계"가 아니라 "환불하고 남은 합계" | `lib/loyalty/recover.ts:179-203` |
| 3 | 취소·환불 뒤 연결하면 적립 | 명세에 조건이 없음(빈 곳) | `receipt_no` 만 있으면 완료로 판정. 적립 함수도 취소·환불을 보지 않음 | `lib/link-customer-order.ts:223, 513-535` · `lib/loyalty/earn.ts:157` |
| 4 | 가끔 회수가 통째로 빠짐(54건 중 1건) | 회수 | 장부에 적립이 있어도 주문의 `loyalty_earn` 표시가 지워졌으면 `no_earn` 으로 건너뜀. 지워지는 쪽은 #553 이 줄임 | `lib/loyalty/recover.ts:148` |
| 5 | 환불 재시도는 회수를 부르지 않음(코드로만 확인) | 회수 | 회수 호출이 없음 | `api/admin/pos/orders/[id]/refund-retry/route.ts:573` |

**합계가 0 이 되는 이유:** Medusa `refundPaymentWorkflow` 가 환불액만큼 "크레딧 라인"을 만들어 `total` 에서 뺍니다(core-flows 2.17.2 `refund-payment.js:100-140`). DB 에서 크레딧 라인 64,000 / 32,000 을 확인했습니다.

**직접 증거:** 임시 복사본에 로그를 넣어 취소와 전액 환불 모두 `refundAmount 64000 · total 0 · item_subtotal 64000 · earn 640` → `SKIP order_total_zero` 를 확인했습니다.

**다른 적립 경로는 막혀 있음:** 결제 이벤트 적립은 환불 흔적이 있으면 적립하지 않습니다(`subscribers/loyalty-earn-on-paid.ts:70-76`). 번호 연결 경로에만 이 검사가 없습니다.

**POS 화면에서 닿는 범위(코드로만 확인):** 주문 상세의 Link customer 버튼은 취소된 주문에서 숨겨집니다. 전부 반품한 주문은 `pending` 상태라 버튼이 보입니다. 서버는 어느 경우도 막지 않습니다.

## 언제부터
| 문제 | 시작 | 근거 |
|---|---|---|
| 환불·반품 회수 | **2026-11-16 #289(`2d650f6`) 처음부터** | 그때도 환불을 먼저 하고 회수했고 같은 `total` 을 읽음. Medusa 는 처음부터 2.17.2 |
| 취소 회수 | 11-17 #347(`c659350`) 전에는 회수 호출 자체가 없었고, 뒤로는 위 버그로 0 | git 기록 |
| 뒤에 연결 시 적립 | **2026-11-15 #271(`1ff9e82`) 처음부터** | `receipt_no` 판정이 이때 들어옴 |

**#552 의 영향(직전 `062e467` 을 돌려 비교):**
- 회수가 안 되는 문제(①②)는 #552 와 무관합니다. 직전 코드에서도 같습니다.
- 뒤에 연결(③)은 **#552 뒤에 손님에게 실제로 지급되기 시작했습니다.** 전에는 적립이 주인 없는 게스트 계좌에 남았고, 손님 장부는 0 인데 응답만 "640 적립"이라고 했습니다.
- 예외로 절반 반품 뒤 연결은 #552 전에도 손님에게 640 이 갔습니다.

**왜 시험이 못 잡았나:** `refund-recover.spec.ts` 는 실제 환불 없이 회수 함수만 부릅니다. 그래서 합계가 줄지 않아 통과합니다.
**명세 정정 필요:** `loyalty-points.md` 6절의 "환불 자동 회수 · 실기 완료(M2-1116-D)"는 근거가 약합니다. 그 리포트는 시험 파일 수정 기록이고, M0-1116-B 리포트의 실기 칸은 비어 있습니다.

## 수정안
| 안 | 내용 | 판단 |
|---|---|---|
| **A (권장)** | 나누는 값을 "실제 받은 돈(captures 합)"으로 바꾸고, 환불 누적액으로 비례 계산. 적립 함수에는 취소·환불 검사 추가 | 임시 코드로 확인함 |
| B | 환불마다 "남아 있어야 할 포인트"를 장부에서 다시 계산해 차이만 회수 | 4·5번 원인까지 한 번에 잡지만 바꾸는 범위가 큼. 시험 안 함 |
| C | 회수를 환불보다 먼저 실행 | 환불이 실패하면 포인트만 사라짐. 권하지 않음 |

**A안 임시 시험(main + #553 위 · 24건):**
- 취소 · 전액 환불 · 전부 반품 → 0, 절반 → 320, 1개씩 두 번 → 320 씩 회수. 4개를 1개씩 → 960 / 640 / 320 / 0.
- 뒤에 연결: 취소·전액 환불은 0, 절반 반품은 320.
- 절반 반품 뒤 번호를 A → B 로 변경: A 0, B 320.
- 남는 차이: 금액 지정 절반 환불은 주문이 `canceled` 라 뒤에 연결하면 0 입니다. 미리 연결한 손님은 320 이 남습니다.

### 일감 나누기 — #553 머지 뒤 순서대로
| 일감 | 시간 | 파일 | 겹침 |
|---|---|---|---|
| ① 회수 계산 | 45분 | `recover.ts` · `preview-recover.ts`(같은 계산이 195-198 줄에 있음) · `link-customer-order.ts:395-412`(번호 변경 때 "남은 것 전부" 회수) · 실제 취소/환불/반품 API 를 부르는 시험 | `recover.ts:288` 통째 저장을 이때 #553 의 새 저장 함수로 교체. `link-customer-order.ts` 는 #553 과 겹침 |
| ② 취소·환불 주문 적립 차단 | 30분 | `earn.ts` · `link-customer-order.ts`(사유 코드) · 시험 | 두 파일 모두 #553 과 겹침 |
| ③ 빠진 회수 채우기 | 30~45분 | `refund-retry/route.ts` · `recover.ts`(표시가 없으면 장부로 판단 · 건너뛰면 경고 로그) | ①과 같은 파일이라 ① 뒤. `refund-retry/route.ts:848` 통째 저장 |

- `persist-refund-metadata.ts:99` 와 `void/route.ts:676` 은 이번 원인이 아니며 A안에서 고칠 필요가 없습니다. 다만 `void/route.ts:676` 은 회수 기록이 저장된 **뒤** 통째로 저장하므로, 22곳 전환 때 우선 대상으로 권합니다.
- #554 와는 겹치는 파일이 없습니다.

## Kyu 가 정해야 할 것
**1. 일부만 환불할 때 포인트를 얼마나 회수할까요?** 명세에는 없고, 11-16 발부문과 코드 주석에만 "환불액 비례"라고 적혀 있습니다.
- **(가) 환불한 만큼만 — 권장.** 2개 중 1개 반품이면 640 중 320 회수. 손님에게 설명하기 쉽고 원래 의도와 같습니다.
- (나) 일부라도 환불하면 전부 회수. 지금 절반 반품의 동작과 비슷하지만 손님 불만이 생길 수 있습니다.
- (다) 전액 환불 때만 회수. 간단하지만 나눠서 환불하면 가게가 손해입니다.

**2. 이미 잘못 남은 포인트는 어떻게 할까요?** 먼저 아래 방법으로 건수만 세고 정하기를 권합니다. 잘못 **빼앗긴** 손님에게는 돌려주고, 잘못 **남은** 포인트는 금액을 본 뒤 결정하면 됩니다.

## 이미 생긴 피해 세기 (SELECT 초안 · 어디에서도 실행하지 않음)
```sql
WITH pts AS (
  SELECT split_part(t.reference_id, ':', 2) AS order_id,
         MAX(t.amount) FILTER (WHERE t.type = 'credit') AS earned,
         SUM(CASE WHEN t.type = 'credit' THEN t.amount ELSE -t.amount END) AS kept,
         BOOL_OR(c.phone IS NOT NULL OR c.metadata ? 'phone_e164') AS has_phone
  FROM store_credit_account_transaction t
  JOIN store_credit_account a ON a.id = t.account_id
  LEFT JOIN customer c ON c.id = a.customer_id
  WHERE t.deleted_at IS NULL AND t.reference IN ('order_earn', 'refund_recover')
  GROUP BY 1
), debt AS (          -- 잔액이 모자라 빚으로 넘긴 회수분
  SELECT source_order_id AS order_id, SUM(amount) AS amount
  FROM loyalty_negative_event
  WHERE deleted_at IS NULL AND kind = 'refund_shortfall' GROUP BY 1
), pay AS (
  SELECT opc.order_id,
         SUM((SELECT COALESCE(SUM(x.amount), 0) FROM capture x WHERE x.payment_id = p.id AND x.deleted_at IS NULL)) AS paid,
         SUM((SELECT COALESCE(SUM(r.amount), 0) FROM refund  r WHERE r.payment_id = p.id AND r.deleted_at IS NULL)) AS refunded
  FROM order_payment_collection opc
  JOIN payment p ON p.payment_collection_id = opc.payment_collection_id AND p.deleted_at IS NULL
  WHERE opc.deleted_at IS NULL GROUP BY 1
), chk AS (
  SELECT pts.order_id, pts.has_phone,
         pts.kept - COALESCE(debt.amount, 0) AS kept,
         FLOOR(pts.earned * GREATEST(pay.paid - pay.refunded, 0) / NULLIF(pay.paid, 0)) AS should_keep
  FROM pts JOIN pay USING (order_id) LEFT JOIN debt USING (order_id)
  WHERE pay.refunded > 0
)
SELECT has_phone,
       COUNT(*) FILTER (WHERE kept > should_keep) AS left_over_orders,
       SUM(kept - should_keep) FILTER (WHERE kept > should_keep) AS left_over_points,
       COUNT(*) FILTER (WHERE kept < should_keep) AS over_taken_orders,
       SUM(should_keep - kept) FILTER (WHERE kept < should_keep) AS over_taken_points
FROM chk GROUP BY has_phone;
```
- `has_phone = false` 는 주인 없는 게스트 포인트입니다(#552 전 주문).
- `left_over` 는 가게 손해, `over_taken` 은 손님 손해입니다.
- 비례 회수(1번 (가)) 기준입니다. 포인트 부족분을 현금에서 뺀 환불과 1포인트 반올림은 따로 봐야 합니다.

## 실측 증거
| 명령 | 결과 |
|---|---|
| `sim-boot-storeport.sh --port 8090 --db-tag m1m --ref origin/main` | `c1f8413` · 시드 데이터 모드(개발 DB 복사 아님) |
| `matrix.py` · main 전체 표 | 48칸 · 스크립트 오류 0 · exit 0. 전액 18/18 회수 안 됨 · 뒤에 연결 12/12 적립 · 절반 12건 중 11건 과다 회수 |
| `matrix.py` · PIN 나중 연결 / 손님 화면 | 6건 · 모두 640 적립 |
| `matrix.py` · #552 직전 `062e467` | 8건 · 오류 0 |
| `matrix.py` · main + #553 로컬 합본 | 18건 · 오류 0 |
| `matrix.py` · A안 임시 코드 | 24건 · 오류 0 |
| `q4.py` · 4개 반품 / 번호 변경 | 합본과 A안 각 1회 |

- main 48칸과 6건은 `recover.ts` 에 **로그 2줄만** 더한 상태로 돌렸습니다. 로그 없는 main 에서도 취소·환불 각 1건이 같은 결과였습니다.
- 첫 줄 외 실행의 종료 코드는 따로 기록하지 않았고, 결과 줄 수와 오류 줄 0 으로 확인했습니다.
- 로그: `/private/tmp/claude-501/s/894593083550/scratchpad/` 의 `main.jsonl` · `pre552.jsonl` · `with553.jsonl` · `poc.jsonl` (임시 폴더 · 지워질 수 있음)
- 정리: 서버 8090 · 시험 DB · 임시 worktree 2개 삭제 확인. Air 상시 서버와 개발/운영 DB 는 접속하지 않음.

## 미검증
- 실제 Xendit · 실제 POS 앱 화면 조작(POS 가 부르는 API 를 같은 순서로 호출함)
- 카드 결제 · 분할 결제 · 할인 · PB1/서비스료 · 예약 선금 · 이미 인도한 주문의 환불
- A안의 기존 시험 · 타입 검사 통과 여부(임시 코드는 버림)
- 환불 재시도의 회수 누락(원인 5)은 코드로만 확인
- 포인트가 부족한 손님의 환불: 부족분을 현금에서 빼면서 빚으로도 올리는 것처럼 보입니다(`recover.ts:238-262`). 이중 차감인지 ① 일감에서 확인이 필요합니다
- 위 SELECT 의 문법과 운영 피해 건수

## 이연 순증감
**+3** (새로 미룬 것 4 = 수정 일감 ①②③ · 피해 건수 세기 − 끝낸 미룬 것 1 = R0-1212-R 의 "취소/환불 주문 적립 확인")
