APPROVE

diff 2행(버그 주석 삭제 + `checkout_review` → `payment_qris`)이 계약 조건을 정확히 충족함.
실패 1건(`m3-1125-m-qris-cd-flow.test.ts` Q1)은 버그 상태를 검증하던 기존 테스트가 수정 후 예상 반전된 것 — 수정 전(b10ce29)에서 직접 실행해 해당 테스트가 GREEN이었음 확인함.
6 expected fail + 3 todo 는 수정 전부터 동일하게 존재.
