EXP-0001 B G-S1 · 브랜치 exp/EXP-0001/B/G-S1 · 커밋 a270232a · 바꾼 파일 2개 · 직접 쓴 테스트 12건 초록 · 기존 테스트 927/927 · 걸린 시간 22분 · 자체 검증 항목 12/12

## 버그 요약

POS Payment 버튼이 CD 점유 occupant 가 "finished" 상태(Points earned 5초 경과 / Skipped 5초 경과)인데도 `payment_locked: true` 를 반환해 잠겨 있었다.

**원인**: `route.ts` 에서
- snapshot 없는 경우: `Boolean(occupant)` — finished 도 true
- snapshot 있는 경우: `occupant != null && order_id !== occupant.order_id` — state 무관

**수정**: `derivePaymentLocked(occupant, snapshotOrderId): boolean` 추가
- `occupant === null` → false
- `occupant.state !== "in_progress"` → false
- `occupant.state === "in_progress"` → true

## 변경 파일

| 파일 | 변경 내용 |
|---|---|
| `apps/commerce-core/src/modules/register_session/lifecycle.ts` | `derivePaymentLocked` 함수 추가(12줄) |
| `apps/commerce-core/src/api/admin/pos/registers/[id]/snapshot/route.ts` | `derivePaymentLocked` import + 두 군데 호출 교체 + 헤더 주석 갱신 |

새 파일: `apps/commerce-core/src/modules/register_session/__tests__/derive-payment-locked.unit.spec.ts`

## 직접 실행 로그

```
# 자체 테스트 (12건)
Test Suites: 1 passed, 1 total
Tests:       12 passed, 12 total
Time:        0.172 s

# 전체 기존 테스트 (수정 후)
Test Suites: 78 passed, 78 total
Tests:       939 passed, 939 total   ← 기존 927 + 신규 12
Time:        31.976 s
```

## 자체 검증 결과

| 항목 | 결과 |
|---|---|
| 인터페이스 계약 C1(null) | 2건 초록 |
| 인터페이스 계약 C2(finished) | 2건 초록 |
| 인터페이스 계약 C3(in_progress) | 2건 초록 |
| 경계값(null/빈/긴) | 6건 초록 |
| 증상 무관 변경 | 0건 |
| 기존 호출부 깨짐 | 없음(route.ts 2곳 모두 교체) |
| 임시 코드 | 0건 |

## Relay selfcheck

`exp/EXP-0001/G-S1-B-selfcheck.md` · 브랜치 `feat/M2-1130-N-selfcheck` · 커밋 724faa1c0 · push 완료
