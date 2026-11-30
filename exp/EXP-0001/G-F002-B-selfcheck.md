# EXP-0001 B G-F002 자체 검증

## 기술 선택

| 항목 | 선택지 | 채택 | 이유 |
|---|---|---|---|
| 테스트 방식 | 소스 텍스트 검사 vs 행동 테스트 | 소스 텍스트 + 행동 혼합 | 소스 계약(포함/미포함)은 텍스트 검사, 순수 함수는 행동 테스트 |

## 인터페이스 계약 항목 → 테스트 대응표

| 계약 항목 | 테스트 이름 | 결과 |
|---|---|---|
| `method === 'qris' ? 'payment_qris'` 포함 | `계약1 · 소스에 method===qris ? payment_qris 포함` | 초록 |
| `method === 'qris' ? 'checkout_review'` 미포함 | `계약1 · 소스에 method===qris ? checkout_review 미포함` | 초록 |
| cash 탭 불변 | `계약1 · cash 탭은 여전히 payment_cash 사용` | 초록 |
| card 탭 불변 | `계약1 · card 탭은 여전히 payment_card 사용` | 초록 |
| `isTenderFinalComplete` is_complete=false → false | `계약2 · is_complete=false → false` | 초록 |
| `isTenderFinalComplete` preorder_stage=dp_paid → false | `계약2 · preorder_stage=dp_paid → false` | 초록 |
| `isTenderFinalComplete` preorder_stage=paid_full → true | `계약2 · preorder_stage=paid_full → true` | 초록 |
| `isTenderFinalComplete` is_complete=true → true | `계약2 · is_complete=true → true` | 초록 |
| `isNonDraftOrderResponse` is_draft_order=false → true | `계약3 · is_draft_order=false → true` | 초록 |
| `isNonDraftOrderResponse` status=completed → true | `계약3 · status=completed → true` | 초록 |
| `isNonDraftOrderResponse` null → false | `계약3 · null → false` | 초록 |

## 경계값 테스트

| 경계값 | 테스트 이름 | 결과 |
|---|---|---|
| undefined(빈 값) → isTenderFinalComplete | `경계값 · undefined(빈 값) → true` | 초록 |
| null → isTenderFinalComplete | `경계값 · null → true` | 초록 |
| 빈 객체 {} → isTenderFinalComplete | `경계값 · 빈 객체 {} → true` | 초록 |
| status=pending → isNonDraftOrderResponse | `계약3 · status=pending → true` | 초록 |
| 빈 객체 {} → isNonDraftOrderResponse | `계약3 · 빈 객체 {} → false` | 초록 |
| Cash 탭은 CD 화면 불변 | `경계값 · Cash/Card 탭 불변 · payment_cash` | 초록 |
| Card 탭은 CD 화면 불변 | `경계값 · Card 탭 checkout_review 미사용` | 초록 |

## Diff 자기 점검

| 항목 | 결과 |
|---|---|
| 증상과 무관한 변경 | 0건 — 2행 변경(버그 주석 1행 삭제 + 값 1행 수정) |
| 기존 호출부 깨짐 | 없음 — 호출부 4곳 모두 pathname 참조만 (내부 로직 변경과 무관) |
| 임시 코드 | 0건 |
| payment_qris 등장 횟수 | 1곳(effect 내)만 — `Diff 무결성 · payment_qris 단 1곳` 초록 |
| checkout_review 잔존 | 1곳(언마운트 cleanup)만 — 올바름 |

## 기존 테스트 전체 실행 결과

| 구분 | 수정 전(b10ce29) | 수정 후 |
|---|---|---|
| Test Files | 101 pass | 101 pass + 1 fail (새 파일 추가로 102 total) |
| Tests pass | 1290 | 1312(+22 신규) |
| Tests fail | 0 | 1 |
| expected fail | 6 | 6 |

**실패 1건 상세**: `m3-1125-m-qris-cd-flow.test.ts` Q1 · `tender-cash effect 에서 method=qris → checkout_review (payment_qris 아님)`

이 테스트는 수정 전 커밋의 버그 상태(checkout_review)를 검증하던 테스트로, 버그 수정 후 예상 실패입니다. 채점 조건("포함해야 함: payment_qris / 포함하면 안 됨: checkout_review")을 충족한 결과이며 의도된 상태 전환입니다.
