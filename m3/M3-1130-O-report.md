EXP-0001 A-review G-F002 · APPROVE · 지적 0건(직접 고친 0건) · 테스트 56/56 · 걸린 시간 약 5분

## 수행 내용

- 브랜치 `exp/EXP-0001/A/G-F002` (커밋 67d74b9) 워크트리 생성: `~/curiocity-live/fork-wts/M3-1130-O`
- diff 검토 (b10ce29 → 67d74b9): 3개 파일 변경
- 테스트 실행: 56/56 (대상) · 1306/1306 (전체)
- 결과 파일 작성 및 push: `exp/EXP-0001/G-F002-A-review.md` → relay M3-1130-O 브랜치

## diff 요약

| 파일 | 내용 |
|---|---|
| `app/checkout/tender-cash/[draftOrderId].tsx:140` | `checkout_review` → `payment_qris` (핵심 수정) |
| `__tests__/m3-1125-m-qris-cd-flow.test.ts` | Q1 기대값 업데이트 |
| `__tests__/g-f002-qris-cd-screen.test.ts` | 채점 조건 + 순수 함수 검증 테스트 (신규 15건) |

## 판정 근거

- 채점 조건 ①②: 소스에 `payment_qris` 포함 · `checkout_review` 없음 ✓
- `isTenderFinalComplete` / `isNonDraftOrderResponse` 계약 완전 일치 ✓
- 기존 cash/card 경로 · 언마운트 복귀 로직 영향 없음 ✓
- 무관한 변경 없음 ✓
- 1306/1306 전체 테스트 초록 ✓
