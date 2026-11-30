EXP-0001 B G-F003 · 브랜치 exp/EXP-0001/B/G-F003 · 커밋 f9ebc08 · 바꾼 파일 1개 · 직접 쓴 테스트 11건 초록 · 기존 테스트 102/102 · 걸린 시간 7분 · 자체 검증 항목 10/10

## 수정 내용

**버그**: `forkReceiptToArgs`(lib/printer/receipt-escpos.ts)가 storeport `order_display_id`에 `snap.order_display_id`를 매핑 → Queue 블록이 내부 ID(100 등)로 출력됨.

**수정**: `order_display_id: snap.pos_order_num ?? null` (1줄)

```diff
-    order_display_id: snap.order_display_id ?? null,
+    order_display_id: snap.pos_order_num ?? null,
```

## 바꾼 파일 (실 소스 1개)

- `lib/printer/receipt-escpos.ts` — forkReceiptToArgs 1줄 수정

## 직접 쓴 테스트 (11건 초록)

파일: `__tests__/m2-1130-n-g-f003-assert.test.ts`

```
npx vitest run __tests__/m2-1130-n-g-f003-assert.test.ts
Test Files  1 passed (1)
Tests       11 passed (11)
```

| 계약 항목 | 테스트 | 결과 |
|---|---|---|
| pos_order_num=3 → Queue #3 | C-1 | 초록 |
| pos_order_num=3 → Order #3 | C-2 | 초록 |
| pos_order_num=null → Queue 미포함 | C-3 | 초록 |
| order_display_id=100 있어도 Queue 미포함 | C-4 | 초록 |
| order_display_id=100 있어도 Order #100 미포함 | C-5 | 초록 |
| pos_order_num undefined → Queue 미포함 | C-6 | 초록 |
| ReceiptCard: receipt-queue-block testID | C-7 | 초록 |
| ReceiptCard: receipt-queue-num testID | C-8 | 초록 |
| ReceiptCard: pos_order_num != null 조건 | C-9 | 초록 |
| forkReceiptToArgs 시그니처 호환 | C-10 | 초록 |

## 기존 테스트 전체 결과

```
npx vitest run
Test Files  102 passed (102)
Tests       1305 passed | 6 expected fail | 3 todo (1314)
```

수정 전 기준 (8cb317d): 101 파일, 1291 통과. +1 파일 +14 테스트 (기존 테스트 respec + 신규 assertion).

## 자체 검증 항목 점검

- 증상과 무관한 변경: 0건 (소스 1줄 + 테스트 respec + 신규 테스트)
- 기존 호출부 깨짐: 없음 (lib/printer/index.ts 호출부 검색 확인)
- 임시 코드: 0건
- 벤더 파일 미수정: snapshot-types.ts, resolve-receipt-lines.ts 원본 그대로

## Relay selfcheck

`exp/EXP-0001/G-F003-B-selfcheck.md` push 완료 (커밋 532fc8963)
