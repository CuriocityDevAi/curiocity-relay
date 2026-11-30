APPROVE · 지적 1건(직접 고친 1건) · 추가 수정 요청 없음

# G-S1-A 코드 리뷰 (R0-1130-R)

## 판정

APPROVE

직접 수정 commit: `274518ad` (exp/EXP-0001/A/G-S1)

---

## diff 요약 (e749aac8 → 8adf1db0)

변경 파일 3개:

| 파일 | 내용 |
|------|------|
| `lifecycle.ts` | `derivePaymentLocked` 순수 함수 추가 |
| `snapshot/route.ts` | 두 경로의 `payment_locked` 계산을 `derivePaymentLocked` 로 교체 |
| `__tests__/m0-1130-o-payment-locked.unit.spec.ts` | 계약 규칙 + G-S1 버그 재현 테스트 9건 |

---

## 증상 고쳐졌는가

YES.

- **snapshot 없을 때**: `Boolean(occupant)` → finished occupant 도 true → 잠금 (버그)
  → `derivePaymentLocked(occupant, null)` → state만 본다 → finished이면 false
- **snapshot 있을 때**: `occupant != null && order_id 불일치` → finished occupant 도 order_id 다르면 잠금 (버그)
  → `derivePaymentLocked(occupant, withEarn.order_id)` → state만 본다 → finished이면 false

인터페이스 계약 판정 규칙(null→false, finished→false, in_progress→true)과 정확히 일치.

---

## 인터페이스 계약

`derivePaymentLocked` 시그니처 · export 이름 · 판정 규칙 모두 G-S1.md 명세와 일치.  
`findCdOccupant` 는 기존 함수 — 변경 없음, 계약 유지 확인.

---

## 경계값

| 케이스 | 기대 | 실제(테스트) |
|--------|------|-------------|
| occupant null | false | PASS |
| state=finished, order_id 불일치 | false | PASS |
| state=finished, order_id 일치 | false | PASS |
| state=in_progress | true | PASS |
| CD released → findCdOccupant null | false | PASS |

---

## 기존 호출부 영향

route.ts 두 경로 모두 교체 완료. 다른 호출부 없음(grep 확인).

---

## 무관한 변경

없음.

---

## 지적 목록

### [직접 수정] `snapshot/route.ts:19` 주석 불일치

- **파일:줄**: `src/api/admin/pos/registers/[id]/snapshot/route.ts:19`
- **내용**: 주석이 구 로직 `snapshot.order_id !== occupant.order_id` 를 기술하고 있었음. 신규 로직은 `occupant.state === "in_progress"` 판정이므로 불일치.
- **동작 영향**: 없음 (주석만)
- **직접 수정**: commit `274518ad` 에서 state 기반 판정 설명으로 교체.

---

## 테스트 결과

직접 실행:

```
cd ~/curiocity-live/R0-1130-R/apps/commerce-core
TEST_TYPE=unit NODE_OPTIONS=--experimental-vm-modules npx jest --silent=false --runInBand --forceExit
```

결과: **78 suites · 936 tests · 0 fail**  
(기존 927 + 신규 9 — m0-1130-o-payment-locked.unit.spec.ts)

---

## 비고

- `derivePaymentLocked` 의 `snapshotOrderId` 파라미터가 함수 본문에서 사용되지 않음.
  G-S1.md 인터페이스 계약이 이 시그니처를 명시하므로 삭제 대상 아님.
  주석에 "POS 클라 로컬 판정으로 위임" 근거 있음 — 의도적 설계.
- `customer-display.ts` 310-311, 321-323 줄에도 구 order_id 비교 설명이 남아 있음.
  이번 diff 범위 밖(해당 파일 미수정)이므로 별도 과제로 처리 권장.
