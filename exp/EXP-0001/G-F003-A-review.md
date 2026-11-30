EXP-0001 A-review G-F003 · APPROVE · 지적 1건(직접 고친 1건) · 테스트 102/102 · 걸린 시간 4분

## 대상

브랜치 `exp/EXP-0001/A/G-F003` · 커밋 8229a53 → 8489161(R4 포함)
저장소: CuriocityDevAi/agilo-medusa-pos-fork

## diff 요약 (8cb317d → 8229a53)

바꾼 파일 4개:
1. `lib/printer/receipt-escpos.ts` — 1줄 수정
2. `__tests__/g-f003-receipt-queue-pos-order-num.test.ts` — 신규(89줄 · 5케이스)
3. `__tests__/m1-1127-h-receipt-escpos-r2.test.ts` — REQ-2 테스트 갱신
4. `__tests__/m2-1123-e-receipt-queue-num.test.ts` — REQ-1/2 테스트 갱신

## 핵심 수정

`lib/printer/receipt-escpos.ts:131`

```ts
// 전: order_display_id: snap.order_display_id ?? null,
// 후: order_display_id: snap.pos_order_num ?? null,
```

storeport `order_display_id`(Queue 블록 제어)를 Medusa 내부 ID 대신 손님 번호(pos_order_num)로 매핑.
증상 완전 해소 — G-F003 채점 조건 모두 충족.

## 인터페이스 계약 확인

- `renderReceiptEscPos(receipt: Receipt): Uint8Array` — 시그니처 불변 ✓
- `escposBytesToText(bytes: Uint8Array): string` — 시그니처 불변 ✓
- `pos_order_num=3` → `"Queue #3"`, `"Order #3"` 포함 ✓
- `pos_order_num=null` → `"Queue"` 미포함, `"Order #100"` 미포함 ✓

## 경계값 · 기존 호출부 영향

- `pos_order_num` 미설정(undefined) — `?? null` → Queue 미출력. 기존 주문 회귀 없음 ✓
- `order_display_id`는 이제 storeport 에 전달되지 않음. 외부 호출부에서 `order_display_id`만 의존하던 테스트 케이스 없음(기존 테스트 102/102 통과).

## 무관한 변경

없음.

## 지적 사항

### R4 직접 수정 (커밋 8489161)

`lib/printer/receipt-escpos.ts:81-83` (수정 전 기준)

```
//   fork snapshot.order_display_id → storeport snapshot.order_display_id (Order #N 메타 줄)
//   fork snapshot.pos_order_num → (Queue 블록 — 현재 storeport ReceiptSnapshot 에 없음 · 별도 처리)
//   M1-1128-H: pos_order_num 과 분리 — order_display_id 는 스냅샷 필드 그대로 사용.
```

G-F003 수정 후 역매핑이 뒤집혔는데 헤더 코멘트가 그대로였음. 미래 독자가 오해할 수 있어 수정.
→ `pos_order_num → order_display_id` / `order_display_id` 는 storeport 에 전달 안 함 으로 갱신.

## 테스트 실행 로그

```
npx vitest run  (전체 스위트 · 102 파일)
  Test Files  102 passed (102)
  Tests  1298 passed | 6 expected fail | 3 todo (1307)
```

관련 파일 단독 실행 모두 통과:
- `__tests__/g-f003-receipt-queue-pos-order-num.test.ts` — 5/5
- `__tests__/m2-1123-e-receipt-queue-num.test.ts` — 9/9
- `__tests__/m1-1127-h-receipt-escpos-r2.test.ts` — 15/15
