storeport#503 APPROVE · 최신 main(e749aac8) 기준 CI 초록 (필수 5잡 전부 pass)

# R0-1130-A — storeport#503 리뷰 리포트

## 판정

**APPROVE** (자기 계정 제한으로 GitHub COMMENT 이벤트로 제출)
- PR: https://github.com/CuriocityDevAi/storeport/pull/503
- branch: `feat/M0-1129-K-cd-occupancy-finished` → head `dae7eb14` (main `e749aac8` 머지 후)

---

## 1. diff 정독 — 규칙 3·4·7·9 대사

### 핵심 변경

**신설: `derivePaymentLocked(occupant, snapshotOrderId)` (`lifecycle.ts:431-463`)**

```ts
if (!occupant) return false;
if (occupant.state !== "in_progress") return false;   // 규칙 4 자동 해제
if (occId != null && snapId != null && occId === snapId) return false;  // 자기 자신
return true;
```

**라우트 교체 (`snapshot/route.ts`)**

| 위치 | 수정 전 | 수정 후 |
|---|---|---|
| snapshot 없음 (line 80) | `payment_locked: Boolean(occupant)` | `payment_locked: derivePaymentLocked(occupant, null)` |
| snapshot 있음 (line 97-100) | `occupant != null && order_id mismatch` | `derivePaymentLocked(occupant, withEarn.order_id ?? null)` |

### 규칙 대사 결과

| 규칙 | 케이스 | 판정 |
|---|---|---|
| **규칙 3** (입력 중/확정 대기 → 잠금) | `in_progress + order_id mismatch` → `true` | ✓ |
| **규칙 4** (5초 경과·Skip → 해제) | `finished` → `state !== 'in_progress'` → `false` | ✓ 핵심 flip |
| **규칙 7** (입력 중 시간 무관 잠금) | entering 계열 → `deriveCdOccupancy` 즉시 `in_progress` → 잠금 | ✓ |
| **규칙 9** (Skip 뒤 5초 끝남 / 다시 입력 = 진행 중) | `skipped ≥5s` → `finished` → `false` / 재진입 → `in_progress` → `true` | ✓ |
| 자기 자신 조회 | `occId === snapId` → `false` | ✓ |

### tenders 가드 정합 확인

`tenders/route.ts:445-448` 가드:
```ts
occupant.state === "in_progress" && occupant.snapshot.order_id !== order_id
```
`derivePaymentLocked`와 동일 조합 → "화면은 풀렸는데 서버가 거절" 상황 없음 ✓

---

## 2. CI — 최신 main 기준 잡별 표

`gh pr update-branch` → base `76ad49c9` → `e749aac8` (#500 이후 main) 업데이트 완료.

| 잡 | 결과 | 시간 | 비고 |
|---|---|---|---|
| route | **pass** | 19s | 필수 |
| markers-and-forbidden | **pass** | 24s | 필수 |
| changes-filter | **pass** | 18s | 필수 |
| **heavy-mac-pos** | **pass** | 15m0s | 필수 (신규 잡, #500 이후) |
| **heavy-mac-cd** | **pass** | 2m30s | 필수 (신규 잡, #500 이후) |
| check | pass | 29s | 비필수 |
| fork e2e-cd-pos 트리거 | pass | 14s | — |
| heavy-cloud | skipping | — | unchanged 패키지 |

**실패 없음** · `route.perf.unit.spec.ts:155` 타이밍 flaky(R0-1129-AB 관찰) — 이번 실행에서 미발생.

---

## 3. 로컬 직접 실행 로그

### 단위 (TEST_TYPE=unit, `apps/commerce-core`)

```
Test Suites: 78 passed, 78 total
Tests:       942 passed, 942 total
Snapshots:   18 passed, 18 total
Time: 7.669s
```

### 신규 단위 `m0-1129-k-payment-locked.unit.spec.ts` (15/15 PASS)

```
✓ confirmed + earned_at 6s 전 → finished
✓ confirmed + earned_at 4s 전 → in_progress
✓ skipped + 6s 전 → finished (규칙 9)
✓ skipped + 4s 전 → in_progress (규칙 9)
✓ entering 60분 경과 → in_progress (규칙 7)
✓ occupant=null → payment_locked = false
✓ in_progress + 다른 order → true
✓ in_progress + snapshot 없음 → true
✓ [핵심 flip] finished + 다른 order → false (규칙 4)
✓ finished + snapshot 없음 → false (규칙 4)
✓ in_progress + 자기 order → false
✓ findCdOccupant([A finished, B empty]) → A
✓ [핵심 flip] 같은 배치 payment_locked → false (규칙 4)
✓ A 4s in_progress + B empty → true
(+ 타이머 삭제 뒤 derive = now 기준 케이스)
```

### 통합 `bash scripts/it.sh cd-occupancy-server` (12/12 PASS)

```
✓ A1 · in_progress 중 request-cd-release (9921ms)
✓ A2 · finished + request-cd-release → 즉시 released (7034ms)
✓ B1 · release-cd 즉시 해제 (527ms)
✓ B2 · occupant 없음 → silent (447ms)
✓ C · CD_OCCUPANCY_PAYMENT_GUARD=on → 409 거절 (527ms)
✓ C2 · env=off → 통과 (648ms)
✓ D · released snapshot start_entry → 거절 (459ms)
✓ E · 두 대기 카트 공존 (503ms)
✓ G1 · finished occupant + paid(B) → payment_locked=false (Rule 4) (472ms)
✓ G2 · in_progress occupant 4s → payment_locked=true (Rule 3) (477ms)
✓ G3 · entering 60분 → in_progress (Rule 7) (554ms)
✓ F · 5초 경계 넘으면 released 자동 승격 (533ms)
```

### 통합 `bash scripts/it.sh cd-` (12 spec, 86 테스트 전부 PASS)

| spec | 테스트 |
|---|---|
| cd-full-flow | 8/8 |
| cd-occupancy-server | 12/12 |
| cd-parallel-pay | 15/15 |
| cd-pos-screen-sync | 7/7 |
| cd-pos-sync-m0-1129-c-race | 2/2 |
| cd-pos-sync-v3 | 3/3 |
| cd-pos-sync-v4 | 20/20 |
| cd-pos-sync-v4-next-customer | 4/4 |
| cd-pos-sync-v4-pos-chip-skipped | 3/3 |
| cd-done-new-balance | 3/3 |
| cd-phone-partial | 2/2 |
| cd-snapshot-skip | 7/7 |

**기존 CD 회귀 없음.**

---

## 증거

`curiocity-relay` `feat/R0-1130-A` 브랜치 커밋 `5de810330`:
- `r0/evidence/R0-1130-A/unit-test-log.txt`
- `r0/evidence/R0-1130-A/integration-test-log.txt`
- `r0/evidence/R0-1130-A/ci-checks.txt`
