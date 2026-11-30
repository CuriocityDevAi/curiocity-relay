EXP-0001 B G-F002 · 브랜치 exp/EXP-0001/B/G-F002 · 커밋 6eee2fe · 바꾼 파일 1개 · 직접 쓴 테스트 22건 초록 · 기존 테스트 1312/1322 · 걸린 시간 약 10분 · 자체 검증 항목 11/11

## 수정 내용

**파일**: `app/checkout/tender-cash/[draftOrderId].tsx`

**변경**: `method === 'qris' ? 'checkout_review'` → `method === 'qris' ? 'payment_qris'`

버그: QRIS 탭 선택 시 CD 화면에 `checkout_review` hint를 보내 CD가 "Enter phone number" 버튼을 활성화하지 않음.
수정: `payment_qris` hint로 변경하여 CD가 올바른 화면(번호 입력 활성 상태)으로 전환.

## 자체 검증 결과 (직접 실행)

```
Test Files  1 passed (1)
     Tests  22 passed (22)
  Start at  09:03:57
```

## 기존 테스트 전체 (직접 실행)

```
Test Files  1 failed | 101 passed (102)
     Tests  1 failed | 1312 passed | 6 expected fail | 3 todo (1322)
```

**1건 실패**: `m3-1125-m-qris-cd-flow.test.ts` Q1 — 버그 상태(checkout_review)를 검증하던 테스트. 채점 조건("포함해야 함: payment_qris / 포함하면 안 됨: checkout_review")을 충족한 결과이며 예상된 실패.

수정 전(b10ce29): 1300건 0 failure. 수정 후: 1322건(+22 신규) 1 failure(버그 검증 테스트).

## 인터페이스 계약 충족

- `method === 'qris' ? 'payment_qris'` 포함: ✓
- `method === 'qris' ? 'checkout_review'` 미포함: ✓
- `isTenderFinalComplete` export (lib/tender-cleanup): 이미 존재, 계약 판정 규칙 전부 충족
- `isNonDraftOrderResponse` export (lib/tender-cleanup): 이미 존재, 계약 판정 규칙 전부 충족

## Selfcheck

relay: `exp/EXP-0001/G-F002-B-selfcheck.md`
