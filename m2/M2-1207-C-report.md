M2-1207-C · PR #348 · 카드 0원 가드 ✓ · 테스트 1372/1372

## 변경 내용

- `app/checkout/split-tender/[draftOrderId].tsx` — `onConfirmFirstCard` 첫 줄에 `if (firstAmount <= 0) return;` 추가 (현금 `onProcessFirst`와 같은 규칙)
- `components/payment/CardTenderPanel.tsx` — ConfirmButton `disabled` 조건: `!allValid` → `!allValid || total <= 0`
- `__tests__/split-tender.test.ts` — M2-1207-C 블록 7케이스 추가 (버튼 비활성 4 · 핸들러 조기반환 3)

## 결과

- 테스트: 1372 pass / 6 expected fail / 0 신규 fail (106 파일)
- TS: 신규 에러 없음 (기존 16개는 pre-existing · 수정 파일 무관)
- 커밋: 913e80e · `fix/split-zero-and-qris-pending-msg` → origin 푸시 완료
