EXP-0001 score G-F003 · A 정답 · B 정답(M3-1130-P) · 걸린 시간 10분

## 수행 내용

채점 대상: G-F003 구조 A (`8489161`, 브랜치 `exp/EXP-0001/A/G-F003`, 리뷰 반영 후)
추가 채점: 리뷰 전 커밋 `8229a53`
수정 전 커밋: `8cb317d`
정답 커밋: `af24779`

## 절차 실행 로그

### 1. 워크트리 생성
- `~/curiocity-live/fork-wts/M3-1130-Q-A` ← `8489161` (detached)
- `~/curiocity-live/fork-wts/M3-1130-Q-pre` ← `8229a53` (detached)
- 각 워크트리에 `node_modules` → `~/curiocity-live/agilo/node_modules` 심볼릭 링크
- 기준선 워크트리 `M3-1130-P-base` (8cb317d) 재사용

### 2. 기준선 — M3-1130-P 결과 재사용 (8cb317d)
```
 Test Files  101 passed (101)
      Tests  1291 passed | 6 expected fail | 3 todo (1300)
   Start at  09:39:57
   Duration  3.74s
```
실패 0건.

### 3·4. 최종 커밋 8489161 — 숨긴 테스트 얹기 + 전체

채점 명령:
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
전체:
```
 Test Files  102 passed (102)
      Tests  1296 passed | 6 expected fail | 3 todo (1305)
   Start at  09:57:52
   Duration  2.83s
```
새 빨강 0건.

### 3·4. 리뷰 전 커밋 8229a53 — 숨긴 테스트 얹기 + 전체

```
 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  09:57:48
   Duration  250ms
```
전체:
```
 Test Files  102 passed (102)
      Tests  1296 passed | 6 expected fail | 3 todo (1305)
   Start at  09:57:55
   Duration  2.97s
```
새 빨강 0건.

### 5. 정답 대조

- 최종 A (8489161): `83b2879f...` — 정답 `589c8e02...` → **다름**
- 리뷰 전 (8229a53): `d4d920a4...` — 정답 `589c8e02...` → **다름**

### 6. 판정

- 최종 8489161: 정답
- 리뷰 전 8229a53: 정답 — 리뷰가 정답 여부를 바꾸지 않음

## 결과 파일

`exp/EXP-0001/G-F003-A-score.md` push 완료 (커밋 `7fa46a1fd`, 브랜치 `M3-1130-Q`)
