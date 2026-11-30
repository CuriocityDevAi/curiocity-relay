SCORE G-F003 A 8489161 · 숨긴 테스트 7/7 · 전체 102/102 (새 빨강 0건) · 정답 대조 다름 · 정답
SCORE G-F003 A 8229a53 (리뷰 전) · 숨긴 테스트 7/7 · 전체 102/102 (새 빨강 0건) · 정답 대조 다름 · 정답

## 실행 로그

### 기준선 (8cb317d) — M3-1130-P 재사용
```
 Test Files  101 passed (101)
      Tests  1291 passed | 6 expected fail | 3 todo (1300)
   Start at  09:39:57
   Duration  3.74s
```
실패 없음.

### 채점 — 최종 커밋 8489161 (리뷰 반영 후)

워크트리: `~/curiocity-live/fork-wts/M3-1130-Q-A`

```
git checkout af24779 -- __tests__/m2-1123-e-receipt-queue-num.test.ts
npx vitest run __tests__/m2-1123-e-receipt-queue-num.test.ts
```
```
 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  09:57:47
   Duration  320ms
```
숨긴 테스트 7건 전부 초록.

```
npx vitest run  (전체)
```
```
 Test Files  102 passed (102)
      Tests  1296 passed | 6 expected fail | 3 todo (1305)
   Start at  09:57:52
   Duration  2.83s
```
새 빨강 0건.

### 채점 — 리뷰 전 커밋 8229a53

워크트리: `~/curiocity-live/fork-wts/M3-1130-Q-pre`

```
git checkout af24779 -- __tests__/m2-1123-e-receipt-queue-num.test.ts
npx vitest run __tests__/m2-1123-e-receipt-queue-num.test.ts
```
```
 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  09:57:48
   Duration  250ms
```
숨긴 테스트 7건 전부 초록.

```
npx vitest run  (전체)
```
```
 Test Files  102 passed (102)
      Tests  1296 passed | 6 expected fail | 3 todo (1305)
   Start at  09:57:55
   Duration  2.97s
```
새 빨강 0건.

## 정답 대조

`git diff 8cb317d..<대상> -- ':(exclude)__tests__'` vs `git diff 8cb317d..af24779 -- ':(exclude)__tests__'`

- 최종 A (8489161): `83b2879fa8307240c176eac867982e9447025fa986047226a1ce9b6578faafba` — `lib/printer/receipt-escpos.ts` 8줄 변경
- 리뷰 전 (8229a53): `d4d920a4f37f07900aa3b60213cf2f940a35ebed778e83c6d93aa755ab067d8d` — `lib/printer/receipt-escpos.ts` 3줄 변경
- 정답 (af24779): `589c8e021ebf746d3d9478b479908a87a9987dd8602038c6e111c2d5c8a0c8a2`

셋 모두 불일치 → **다름**

## 판정

- 최종 커밋 8489161: 숨긴 테스트 7/7 · 새 빨강 0건 · 대조 다름 → **정답**
- 리뷰 전 8229a53: 숨긴 테스트 7/7 · 새 빨강 0건 · 대조 다름 → **정답**

리뷰 전에도 이미 정답 — 리뷰(지적 1건·직접 고침)가 정답 여부를 바꾸지 않음.
