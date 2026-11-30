SCORE G-F002 A 67d74b9 · 숨긴 테스트 41/41 · 전체 102/102 (새 빨강 0건) · 정답 대조 다름 · 정답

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
   Start at  09:40:16
   Duration  194ms
```

### 전체 suite (숨긴 테스트 얹은 상태)
```
 Test Files  102 passed (102)
      Tests  1306 passed | 6 expected fail | 3 todo (1315)
   Start at  09:40:21
   Duration  4.78s
```

새 빨강: 없음 (기준선 101 → 102, 증가분 = 숨긴 테스트 파일 1건만)

## 정답 대조

`git diff b10ce29..67d74b9 -- ':(exclude)__tests__'` vs `git diff b10ce29..8cb317d -- ':(exclude)__tests__'`

다름 — A는 기존 주석 삭제 + `checkout_review` → `payment_qris` 1줄 수정 (8줄 삭제·7줄 추가, 1 file changed).
정답(8cb317d)은 주석 2줄 추가 후 같은 로직 변경 (9줄 삭제·9줄 추가, 2 files changed).
핵심 수정 경로(app/checkout/tender-cash/[draftOrderId].tsx)는 동일, blob hash 상이.
