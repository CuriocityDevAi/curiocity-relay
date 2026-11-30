계약 보강 3/3 · tasks 만 보고 풀어 초록 확인 3/3 · 증상 정정 3건

## 기술 선택지·채택·이유

- **선택지**: resolve-receipt-lines.ts 의 `resolveTopOrderNumber` 함수 수정 vs receipt-escpos.ts 의 `forkReceiptToArgs` 필드 매핑 수정
- **채택**: `receipt-escpos.ts` 에서 `order_display_id: snap.pos_order_num ?? null` 로 매핑
- **이유**: 답안 diff 가 `lib/printer/receipt-escpos.ts` 단일 파일 수정이라 명시; resolve-receipt-lines 는 범용 렌더러라 건드리면 파급 범위 큼

## 과제별 계약 추가 항목 수

| 과제 | 추가 항목 |
|---|---|
| G-F001 | 모듈 경로·export 이름·함수 시그니처·변환 규칙 4항 |
| G-F002 | 수정 파일·소스 텍스트 조건 2항·isTenderFinalComplete 시그니처+판정 5항·isNonDraftOrderResponse 시그니처+판정 5항 |
| G-F003 | 모듈 경로·export 2개·Receipt 타입 필드 2항·채점 조건 3항·ReceiptCard testID 2항 |

## 확인 실행 로그 (마지막 10줄씩)

### G-F001 (12 passed)
```
 RUN  v5.1.0 /Users/kyu.lee/curiocity-live/fork-wts/M2-1130-J-f001

 Test Files  1 passed (1)
      Tests  12 passed (12)
   Start at  08:48:07
   Duration  181ms (transform 34%, import 32%, tests 18%, worker 16%)
```
수정: `lib/loyalty-snapshot.ts` 말미에 `maskPhonePartial` 함수 추가 (12줄)

### G-F002 (41 passed)
```
 RUN  v5.1.0 /Users/kyu.lee/curiocity-live/fork-wts/M2-1130-J-f002

 Test Files  1 passed (1)
      Tests  41 passed (41)
   Start at  08:48:08
   Duration  170ms (import 40%, tests 28%, transform 24%, worker 7%)
```
수정: `app/checkout/tender-cash/[draftOrderId].tsx` 1줄 — `checkout_review` → `payment_qris`

### G-F003 (7 passed)
```
 RUN  v5.1.0 /Users/kyu.lee/curiocity-live/fork-wts/M2-1130-J-f003

 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  08:48:09
   Duration  242ms (import 52%, transform 27%, tests 19%, worker 3%)
```
수정: `lib/printer/receipt-escpos.ts` 1줄 — `snap.order_display_id` → `snap.pos_order_num`

## relay push

SHA: 36c38ad5a — `docs(golden): M2-1130-J — G-F001~003 인터페이스 계약 추가 + contract_verified`
