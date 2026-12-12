고침 완료 · 머지 대기 — PR #565 (https://github.com/CuriocityDevAi/storeport/pull/565 · HEAD 4cc6cba) · 무거운 CI 는 기다리지 않음(작성 시점 진행 중)

## 쉬운 말 결론
1. QRIS 로 산 주문도 이제 1개 반품한 뒤 나머지를 반품하거나 환불할 수 있습니다. 1개씩 4번도 되고, 합계는 받은 돈을 넘지 않습니다.
2. 예전에 한 번 환불돼 막혀 있던 주문도 데이터를 고치지 않고 나머지를 환불할 수 있습니다. 단, QRIS 환불은 결제 후 7일까지이고 그 뒤에는 현금으로 줘야 합니다.
3. 모두 모의 결제사로 확인했습니다. 실제 Xendit 과 실제 POS 로는 아직 해 보지 않았고, **머지 전에 판단할 것이 2개** 있습니다(바로 아래).

## 판단이 필요한 것 2개 (고치지 않음)
1. **현금+QR 주문을 `method: "cash"` 로 반품하면 서랍 기록이 틀립니다.** 원래 있던 결함이지만 이번 수정으로 오차가 커집니다.
   - `return/route.ts:364-365` 가 현금 몫이 아니라 반품 전액을 서랍에서 뺍니다.
   - 현금 20,000 + QR 44,000 주문: 첫 반품에서 서랍 −32,000(실제 현금 20,000). 두 번째 반품은 전부 QR 인데 −32,000 이 또 적혀 합계 −64,000 이 됩니다. 전에는 두 번째가 막혀 −32,000 에서 멈췄습니다.
   - 손님에게 나가는 돈은 맞습니다. 마감 때 서랍 금액이 어긋납니다.
   - 이번 파일 주인 범위(결제 값)가 아니라서 두었습니다. 권장: `refund_distribution` 의 현금 몫만 적는 작은 후속 작업.
2. **실제 Xendit 환불이 되는지 문서상 의심스럽습니다.** Xendit 문서의 `POST /v3/refunds` 는 "결제 요청 번호(`payment_request_id`)가 아니라 결제 번호(`payment_id`)를 쓰라"고 합니다. 우리 코드는 `payment_request_id` 를 보냅니다(`xendit-client.ts` `createRefund`). 첫 환불부터 해당되는 문제이고 이번에 바꾼 부분이 아닙니다. 실제 호출은 금지라 확인하지 못했습니다.

## 재현 표 (새 시험 DB · 실제 라우트 호출 · Xendit 모의)
64,000 주문 → 1개 반품(32,000 성공) → 나머지. 첫 환불 뒤 `payment.data` 는 수정 전 키 8개 → null, 수정 후 8개 그대로.

| 주문 | 나머지를 | 수정 전 | 수정 후 | 장부 합계(전 → 후) |
|---|---|---|---|---|
| QR | 반품 | 400 `payment_request_id not found` | 200 · 32,000 | 32,000 → 64,000 |
| QR | /refund | 400 `qris_refund_missing_request_id` | 200 · 32,000 | 32,000 → 64,000 |
| QR | 취소 | 200 · 32,000(서랍 현금) | 같음 | 64,000 → 64,000 |
| 현금+QR | 반품 | 400 | 200 · 32,000 | 32,000 → 64,000 |
| 현금+QR | /refund | 400 | 200 · 32,000 | 32,000 → 64,000 |
| 현금+QR | 취소(API) | 200 · QR 몫은 장부에만 | 같음 | 64,000 → 64,000 |

현금으로 대신 주기: 실패한 반품에 대한 `/refund-retry` 의 `cash_fallback` 은 번호가 없는 주문에서 수정 전에도 200 이었습니다. 다만 `/return` 의 QR 거절 400 응답에는 `return_id` 가 없고, 이 리포의 앱 코드에서는 `/refund-retry` 를 부르는 곳을 찾지 못했습니다. QR 주문에 `/refund` 를 현금으로 보내면 "맞는 결제 없음" 400 이 되는 것은 코드로만 확인했습니다(`refund/route.ts:317`).

## 원인
- `xendit-qris-provider.ts` 의 `refundPayment` 가 `{ data }` 가 아니라 값을 그대로 반환했습니다(지시서의 227번 줄 추정이 맞음).
- Medusa 코어 `payment-module.js:463` 은 환불 뒤 `payment.data = 반환값.data` 로 저장합니다. 그래서 null 로 덮어써집니다.
- 다음 환불은 `xendit-refund.ts` 의 `extractPaymentRequestId` 가 번호를 못 찾아 400 이 됩니다.

## 합계 초과 시도
| 시도 | 결과 |
|---|---|
| QR 4개(44,444) 1개씩 4번 + 다섯 번째 | 11,111 × 4 · 다섯 번째 400 |
| 임의 금액 7,777 / 30,001 / 20,000 / 50,000 / 1 | 마지막 성공은 6,222 로 깎임 · 그다음 409 |
| 두 번째 환불 동시 2개(반품+반품 · 환불+환불 · 반품+환불, 각 3회) | 매번 1개만 성공 · 장부와 Xendit 합계 64,000 |
| 끝난 뒤 다시 환불 요청 | 409 `nothing_left_to_refund` |
| 두 번째 반품 실패 → 다시 시도 / 현금으로 주기 | 둘 다 32,000 한 번만 · 거듭 눌러도 `already_complete` |

## 이미 한 번 환불된 옛 주문
- 같은 값이 결제 세션(`payment_session.data`)에 남아 있어 거기서 읽습니다. 위 표의 반품·환불·취소와 다시 시도·현금으로 주기를 옛 주문 상태로도 돌려 모두 통과했습니다.
- 결제 세션에도 번호가 없으면 400 `missing_payment_request_id` 와 "현금으로" 안내(`fallback: "cash"`)가 나가고, `cash_fallback` 으로는 돌려줄 수 있습니다.
- 결제 후 7일이 지난 주문은 400 `outside_7d_window` → 현금(기존 규칙, 이번에 따로 돌리지 않음).
- 데이터 수정 스크립트는 필요 없습니다. 운영 DB 에 그런 주문이 몇 건인지는 보지 않았습니다.

## 포인트
QR 2개를 1개씩 반품 = 640 → 320 → 0 (기대값과 같음).

## 정상 경로
- QR 전액 환불 · QR 취소 · 현금 · 카드 · 현금+카드 반품: 기존 시험 모두 통과.
- R088(QR 대기 취소 → 현금 결제): 시험을 새로 넣어 두 번 반품까지 확인. 64,000 환불, Xendit 환불 0건.

## 건드린 파일
- `src/modules/payment_xendit/services/xendit-qris-provider.ts:218 · :231` — `{ data }` 로 반환(`capturePayment` 도 같은 모양이라 함께)
- `src/modules/payment_xendit/lib/xendit-refund.ts:178 · :199` — 번호가 없으면 결제 세션에서 읽음
- `src/api/admin/pos/orders/[id]/refund-retry/route.ts` — #559 의 "지워진 값 되돌려 놓기" 우회 13줄 삭제
- 시험: `integration-tests/pos/m2-1212-l-void-after-partial-return.spec.ts`(+22건), `xendit-refund-simulate.unit.spec.ts`(+1건)
- #564 의 파일과 포인트 회수(`lib/loyalty/recover*.ts`)는 건드리지 않음

선택지: A 결제 세션에서 읽기 · B Xendit 재조회 · C `order.metadata.tenders` 에서 읽기
채택: A
이유: 원본과 같은 값이고(테스트 결제 표시 포함) 외부 호출이 없으며, 환불 3경로가 모두 지나는 한 곳에서 끝남

## 실측
- `bash scripts/it.sh m2-1212-l`: 수정 전 18 실패 / 28 통과(46) → 수정 후 46/46 → R088 추가 뒤 47/47
- `bash scripts/it.sh <이름>` 모두 종료 코드 0: m0-1203-f 2 · refund-retry-qris 7 · refund-qris-tender 4 · m2-1201-g 6 · m2-1201-h 2 · void-refund-restock 6 · refund-decision-bc 3 · partial-refund-anytime 3 · qris-receipt-parity 2 · tenders 99 · fulfilled-order 4 · split-pending 6 · refund-recover 6 · m0-1212-i 30
- `pnpm run check:pr`: 종료 코드 0 · PASS 5 / FAIL 0 · 단위 1,066 통과 · 1 건너뜀. 이 검사는 R088 시험을 추가하기 전 커밋(0634379)에서 돌렸고, 그 뒤 바뀐 것은 시험 파일 1개뿐입니다(추가 뒤 타입 오류 0).

## 고치지 않고 적는 것
- **현금+QR 을 API 로 취소**: 재현됨. Xendit 에는 앞선 반품의 12,000 만 가고 나머지 32,000 은 장부에만 환불됩니다.
- **처리 중이던 QR 환불이 나중에 실패로 바뀜**(코드로만 확인 · `hooks/payment/xendit/route.ts`): 반품 기록은 `qris_refund_failed` 로 바뀌지만 장부의 환불은 그대로 남습니다. 남은 돈이 0 으로 계산되고 다시 시도도 "이미 완료"가 되어, 손님은 못 받았는데 다시 줄 방법이 없습니다.
- **Xendit 문서**(호출 없이 문서만 · docs.xendit.co/docs/qris, /apidocs/create-a-refund): QRIS 는 부분 환불과 여러 번 부분 환불을 지원하고 기간은 7일입니다. **GoPay 는 부분 환불 불가**라 1개 반품부터 거절됩니다. 횟수 제한 오류 코드는 있으나 숫자는 없습니다. 앞 환불이 처리 중이면 새 환불을 거절합니다(`REFUND_IN_PROGRESS`).
- **현금 · 카드 provider 도 같은 모양으로 반환**(`cash-provider.ts:101`, `edc-manual-provider.ts:111 · :115` 등): `payment.data` 가 지워집니다. 환불은 이 값을 쓰지 않아 막히지 않지만, 카드 승인번호 같은 기록이 결제 행에서 사라집니다.

## 미검증
실제 Xendit 환불 · 실제 POS 화면 · 운영의 옛 주문 · 무거운 CI 결과.

Kyu 실기(개발 서버가 Xendit 테스트 모드일 때): QRIS 로 2개 결제 → 1개 반품 → 나머지 1개 반품 → 두 번 다 환불되는지.

## 이연 순증감
**+2** = 새로 미룸 3(분할 반품 서랍 기록 · Xendit 환불에 보내는 번호 종류 · 현금/카드 결제 값 지워짐) − 끝냄 1(QR 두 번째 환불 400)
