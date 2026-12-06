PR #205 · APPROVE · 시간당 호출 안전 ✓ · 감지 지연 최대 5분 · 403 대기 ✓

## REQ 1 — 호출 목록·주기 표 vs 코드 대사 · 1,920/hr 안전성

| 지점 | PR 본문 | 코드 확인 |
|---|---|---|
| `CI_MIN_FIRE_INTERVAL_MS` | 5분 | `5 * 60_000` ✓ |
| `collectCiRunnersSync` 캐시 재사용 | ci-health 캐시 | `getLatestCi()` + `ageMs < CI_RUNNERS_MIN_INTERVAL_MS` ✓ |
| `fetchCiHealth` budget 40 · 5분 | 480/hr(1대) | 12호출 × 40 = 480 ✓ |
| **4대 worst** | 1,920/hr | 480 × 4 = 1,920 ✓ |

계정 한도 5,000/hr 대비 38.4% 사용 → 여유 3,080/hr. `isThrottled()` 20% guard + 403 guard 이중 보호.

## REQ 2 — 감지 지연 최대값

| 감지 항목 | 변경 전 | 변경 후 |
|---|---|---|
| CI 경보 | 최대 2분 | 최대 5분 (+3분) |
| 허브 착지 | pane 모니터링 (CI 무관) | 동일 — 영향 없음 |
| 러너 멈춤 watchdog | 8분 임계치 · 30분 쿨다운 | 동일 · 403 차단 중 skip (최대 ~1시간) |

watchdog 403 skip: runners API 자체가 막혀 있으므로 skip은 올바른 동작. 403 해제 후 다음 watchdog 주기에 감지됨.

**감지 지연 최대 5분** (CI 경보 기준).

## REQ 3 — 403 rate-limit → reset 대기 · 다른 기능 영향

- `noteRateLimitHit(resetEpochSec?)`: reset epoch 없으면 기본 1시간 차단 ✓
- ci-health / watchdog 각자 `isRateLimitError(e)` → `noteRateLimitHit()` 즉시 호출 ✓
- 싱글턴 모듈 공유 → 한 쪽에서 403 뜨면 양쪽 모두 차단 ✓
- `noteRateLimitHit` 중복 호출 시 더 긴 pause 유지 (T11 검증) ✓
- claim push는 git → GitHub REST API 한도와 완전 무관 ✓

## REQ 4 — #200(342fc7a) 충돌 · 테스트 재실행

PR #200 변경: `scripts/__tests__/hub-runner-guards.test.mjs`, `scripts/hub-runner.mjs`, `scripts/sim-try.sh`
PR #205 변경: `scripts/hub-runner-v8.10.mjs`, `scripts/lib/{ci-health,gh-rate-guard,gh-runner-watchdog}.mjs`, `scripts/test/gh-rate-guard.test.mjs`

겹치는 파일 없음 → 충돌 없음 ✓

로컬 재실행 결과:
- gh-rate-guard:   11/11 pass ✓
- ci-health:       34/34 pass ✓
- gh-watchdog:     31/31 pass ✓

## REQ 5 — PR #205 판정

**APPROVE** · PR에 COMMENT 판정 코멘트 등록 완료 (동일 계정 self-review 제한으로 APPROVE 이벤트 대신 COMMENT 사용).
