SCORE G-F002 B 6eee2fe · 숨긴 테스트 41/41 · 전체 102/102 (새 빨강 0건) · 정답 대조 다름 · 정답

## 실행 로그

### 기준선 (b10ce29)
```
 Test Files  101 passed (101)
      Tests  1291 passed | 6 expected fail | 3 todo (1300)
   Start at  09:40:00
   Duration  3.49s
```

### 채점 명령 (숨긴 테스트만)
```
npx vitest run __tests__/m3-1125-m-qris-cd-flow.test.ts
 Test Files  1 passed (1)
      Tests  41 passed (41)
   Start at  09:40:49
   Duration  204ms
```
참고: 과제 파일에 명시된 대로 B 작성자 실행에서 Q1이 빨강이었으나, 숨긴 테스트가 같은 파일을 덮어쓰므로 절차 4 기준 "숨긴 테스트 파일이 기존 파일을 덮어써서 사라진 빨강은 새 빨강이 아님" 적용.

### 전체 suite (숨긴 테스트 얹은 상태)
```
 Test Files  102 passed (102)
      Tests  1313 passed | 6 expected fail | 3 todo (1322)
   Start at  09:40:53
   Duration  3.93s
```

새 빨강: 없음 (기준선 101 → 102, 증가분 = 숨긴 테스트 파일 1건만)

## 정답 대조

`git diff b10ce29..6eee2fe -- ':(exclude)__tests__'` vs `git diff b10ce29..8cb317d -- ':(exclude)__tests__'`

다름 — B diff 내용은 A(67d74b9)와 완전히 동일(A=B). 기존 주석 삭제 + `checkout_review` → `payment_qris` 1줄 수정.
정답(8cb317d)은 주석 2줄 추가 형식으로 diff 상이. 핵심 수정 경로 동일, blob hash 상이.
