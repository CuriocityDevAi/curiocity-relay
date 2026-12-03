fork PR #340 · 실패 잡 playwright · 원인 #334(M2-1203-A) · CI 초록 ✓

## 조사 결과

- **실패 커밋**: 264f0d8 (#338 M2-1203-G) 뿐 아니라 그 이전 2a1d532 (#334 M2-1203-A) 에서도 동일 패턴 실패
- **실패 하네스**: `m3-1105-d-playwright.mjs` · 26/27 passed · 1 failed
- **실패 테스트**: `(5L-a) receipt-no 줄 분리 · "No. R-261107-0001"`
- **원인**: #334 (M2-1203-A) 에서 `ReceiptCard.tsx` 의 `receipt-no` testID 를 삭제 (R-... 노출 금지) 했으나 m3-1105-d 테스트가 미갱신 → `receipt-no` count=0 이므로 `receiptNoText === "No. R-261107-0001"` 항상 실패
- **플레이크 여부**: 아님 — #334 이후 모든 push 에서 동일 1-fail 재현 (일관 실패)

## 수정

**`scripts/m3-1105-d-playwright.mjs`**
- `(5L-a)`: `receipt-no` 미노출(count===0) 어설션으로 교체 → R- 노출 금지를 양성 확인
- `(5L-a2)` 추가: `receipt-queue-num === "#42"` (fixture `snapshot.pos_order_num=42`)
- `(5L-b)`: receipt-date WIB 패턴 그대로 유지

## PR · CI

- PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/340
- Branch: `fix/m2-1203-i-master-ci`
- CI (run 47059289100): **success** (Lint + CI 모두 통과)
- master master CI 초록 확인: 오케(머지 후) 소관
