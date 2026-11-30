SCORE G-F003 B f9ebc08 · 숨긴 테스트 7/7 · 전체 102/102 (새 빨강 0건) · 정답 대조 다름 · 정답

## 실행 로그

### 기준선 (8cb317d) — `npx vitest run`
```
 Test Files  101 passed (101)
      Tests  1291 passed | 6 expected fail | 3 todo (1300)
   Start at  09:39:57
   Duration  3.74s
```
실패 없음.

### 채점 — `git checkout af24779 -- __tests__/m2-1123-e-receipt-queue-num.test.ts` → `npx vitest run __tests__/m2-1123-e-receipt-queue-num.test.ts`
```
 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  09:40:14
   Duration  314ms
```
숨긴 테스트 7건 전부 초록.

### 전체 (`npx vitest run`) — 숨긴 테스트 얹은 상태
```
 Test Files  102 passed (102)
      Tests  1302 passed | 6 expected fail | 3 todo (1311)
   Start at  09:40:19
   Duration  5.10s
```
기준선 101→102 (+1 숨긴 테스트 파일). 새 빨강 0건.

## 정답 대조

`git diff 8cb317d..f9ebc08 -- ':(exclude)__tests__'` vs `git diff 8cb317d..af24779 -- ':(exclude)__tests__'`

- B: `lib/printer/receipt-escpos.ts` 1줄 변경 (`order_display_id: snap.pos_order_num ?? null`)
- 정답: 동일 파일 + `components/receipt/ReceiptCard.tsx` · `fixtures/pos-receipt-response.json` · `scripts/m2-1105-m-receipt-escpos-assertions.mjs` 추가 변경, 로직도 `!= null` 조건식 + 주석 사용

해시 불일치 → **다름**

## 판정: 정답
숨긴 테스트 7/7 · 새 빨강 0건 · 대조 다름
