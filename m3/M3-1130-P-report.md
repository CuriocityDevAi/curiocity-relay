EXP-0001 score G-F003 · A 미채점 · B 정답 · 걸린 시간 3분

## 수행 내용

채점 대상: G-F003 구조 B (`f9ebc08`, 브랜치 `exp/EXP-0001/B/G-F003`)
수정 전 커밋: `8cb317d`
정답 커밋: `af24779`

구조 A는 리뷰 진행 중으로 채점하지 않음.

## 절차 실행 로그

### 1. 워크트리 생성
- `~/curiocity-live/fork-wts/M3-1130-P-base` ← `8cb317d` (detached)
- `~/curiocity-live/fork-wts/M3-1130-P-B` ← `f9ebc08` (detached)
- 각 워크트리에 `node_modules` → `~/curiocity-live/agilo/node_modules` 심볼릭 링크

### 2. 기준선 (M3-1130-P-base, `npx vitest run`)
```
 Test Files  101 passed (101)
      Tests  1291 passed | 6 expected fail | 3 todo (1300)
   Start at  09:39:57
   Duration  3.74s
```
실패 0건.

### 3. 숨긴 테스트 얹기 + 채점 명령 (구조 B)
```
git checkout af24779 -- __tests__/m2-1123-e-receipt-queue-num.test.ts
npx vitest run __tests__/m2-1123-e-receipt-queue-num.test.ts
```
```
 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  09:40:14
   Duration  314ms
```
숨긴 테스트 7/7 초록.

### 4. 전체 테스트 (숨긴 테스트 얹은 상태)
```
 Test Files  102 passed (102)
      Tests  1302 passed | 6 expected fail | 3 todo (1311)
   Start at  09:40:19
   Duration  5.10s
```
기준선 대비 +1 파일(숨긴 테스트). 새 빨강 0건.

### 5. 정답 대조
`git diff 8cb317d..f9ebc08 -- ':(exclude)__tests__'` vs `git diff 8cb317d..af24779 -- ':(exclude)__tests__'`

- sha256 B: `acd1606e...`
- sha256 정답: `589c8e02...`

**다름** — B는 `receipt-escpos.ts` 1줄(`?? null`), 정답은 같은 파일 + 3파일 추가, 로직도 `!= null` 조건식.

### 6. 판정
숨긴 테스트 7/7 · 새 빨강 0건 · 대조 다름 → **정답**

## 결과 파일
`exp/EXP-0001/G-F003-B-score.md` push 완료 (커밋 `2d61662c0`)
