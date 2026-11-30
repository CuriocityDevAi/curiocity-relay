EXP-0001 score G-F002 · A 정답 · B 정답 · 걸린 시간 15분

## 수행 내역

### 워크트리 구성
- base: `~/curiocity-live/fork-wts/R0-1130-P-base` → b10ce29 (detached)
- A: `~/curiocity-live/fork-wts/R0-1130-P-A` → 67d74b9 (detached)
- B: `~/curiocity-live/fork-wts/R0-1130-P-B` → 6eee2fe (detached)

### 절차 2 — 기준선 (b10ce29)
```
npx vitest run
 Test Files  101 passed (101)
      Tests  1291 passed | 6 expected fail | 3 todo (1300)
   Start at  09:40:00  Duration  3.49s
```
실패 없음.

### 절차 3·4 — 구조 A (67d74b9)

숨긴 테스트 얹기: `git checkout 8cb317d -- __tests__/m3-1125-m-qris-cd-flow.test.ts`

채점 명령:
```
npx vitest run __tests__/m3-1125-m-qris-cd-flow.test.ts
 Test Files  1 passed (1)
      Tests  41 passed (41)
   Start at  09:40:16  Duration  194ms
```

전체 suite:
```
npx vitest run
 Test Files  102 passed (102)
      Tests  1306 passed | 6 expected fail | 3 todo (1315)
   Start at  09:40:21  Duration  4.78s
```
새 빨강: 0건.

### 절차 5·6 — 구조 A 판정
`git diff b10ce29..67d74b9 -- ':(exclude)__tests__'` vs `git diff b10ce29..8cb317d -- ':(exclude)__tests__'` → **다름**
(A: 주석 삭제 + `checkout_review`→`payment_qris` 단순 수정 / 정답: 주석 2줄 추가 후 같은 로직)

**구조 A → 정답**

### 절차 3·4 — 구조 B (6eee2fe)

숨긴 테스트 얹기: `git checkout 8cb317d -- __tests__/m3-1125-m-qris-cd-flow.test.ts`
(B 커밋에 Q1 빨강 있었으나 숨긴 테스트가 같은 파일 덮어써서 사라진 빨강 → 절차 4 기준 "새 빨강 아님" 적용)

채점 명령:
```
npx vitest run __tests__/m3-1125-m-qris-cd-flow.test.ts
 Test Files  1 passed (1)
      Tests  41 passed (41)
   Start at  09:40:49  Duration  204ms
```

전체 suite:
```
npx vitest run
 Test Files  102 passed (102)
      Tests  1313 passed | 6 expected fail | 3 todo (1322)
   Start at  09:40:53  Duration  3.93s
```
새 빨강: 0건.

### 절차 5·6 — 구조 B 판정
`git diff b10ce29..6eee2fe -- ':(exclude)__tests__'` vs `git diff b10ce29..8cb317d -- ':(exclude)__tests__'` → **다름**
(B diff는 A diff와 완전 동일 — 두 구조 모두 같은 코드 변경)

**구조 B → 정답**

## 결과 파일
- `exp/EXP-0001/G-F002-A-score.md` (커밋 e2eb27c71, branch r0/R0-1130-P)
- `exp/EXP-0001/G-F002-B-score.md` (동일 커밋)
