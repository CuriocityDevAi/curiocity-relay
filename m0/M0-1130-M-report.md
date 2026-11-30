EXP-0001 A G-F003 · 브랜치 exp/EXP-0001/A/G-F003 · 커밋 8229a53 · 바꾼 파일 4개 · 직접 쓴 테스트 9건 초록 · 기존 테스트 102/102 · 걸린 시간 약 10분

## 작업 요약

G-F003: 영수증 ESC/POS 출력에서 Queue 블록이 `pos_order_num` 대신 `order_display_id` 를 사용하던 버그 수정.

## 수정 내용

**버그**: `lib/printer/receipt-escpos.ts` 의 `forkReceiptToArgs` 가 storeport 의
`order_display_id` 필드에 `snap.order_display_id` 를 그대로 전달. storeport 는 이 값으로
Queue #N 블록과 Order #N 메타 줄을 생성하므로, 손님 번호(`pos_order_num`)가 없어도
내부 ID(`order_display_id`)가 있으면 Queue #N 이 출력됐다.

**수정**: `forkReceiptToArgs` 에서 `snap.order_display_id` → `snap.pos_order_num` 으로
1줄 변경. `pos_order_num` 이 null/undefined 이면 `order_display_id = null` 로 storeport에
전달되어 Queue 블록 미출력.

## 채점 조건 충족 확인

- `pos_order_num = 3` → ESC/POS 에 "Queue #3" 포함, "Order #3" 포함 ✓
- `pos_order_num = null`, `order_display_id = 100` → "Queue" 미포함, "Order #100" 미포함 ✓

## 테스트 결과

**기준 (수정 전)**: 101 파일, 1291 passed, 6 expected fail, 3 todo
**수정 후**: 102 파일, 1298 passed (+7 신규), 6 expected fail, 3 todo

```
 Test Files  102 passed (102)
      Tests  1298 passed | 6 expected fail | 3 todo (1307)
   Start at  09:30:41
   Duration  2.47s
```

## 바꾼 파일 (4개)

1. `lib/printer/receipt-escpos.ts` — 버그 수정 1줄
2. `__tests__/m2-1123-e-receipt-queue-num.test.ts` — `order_display_id` 기준 → `pos_order_num` 기준 테스트 갱신
3. `__tests__/m1-1127-h-receipt-escpos-r2.test.ts` — fixture 및 REQ-2 테스트 갱신
4. `__tests__/g-f003-receipt-queue-pos-order-num.test.ts` — G-F003 채점 조건 직접 어설션 (신규 · 5건)

## relay

- 작성자 파일: `exp/EXP-0001/G-F003-A-author.md` → relay 브랜치 `M0-1130-M` push 완료
