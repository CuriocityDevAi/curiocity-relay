M1-1207-E · PR #205 · 시간당 gh 호출 최대 4,896 → 1,920 · 403 대기 ✓ · 테스트 11/11

## 결과 요약

GitHub API 한도 초과(23회 403) 원인: ci-health 2분 간격(최대 1,200/hr) × 4러너 + collectCiRunnersSync 중복(24/hr) = 최대 4,896/hr (한도 5,000).

## 변경 파일

| 파일 | 변경 내용 |
|---|---|
| `scripts/lib/gh-rate-guard.mjs` (신규) | 싱글턴 rate-limit 가드 · noteRateLimitHit · isThrottled · refreshRateLimit |
| `scripts/lib/ci-health.mjs` | 403 감지 → noteRateLimitHit · fetchCiHealth 진입 throttle 체크 |
| `scripts/lib/gh-runner-watchdog.mjs` | defaultFetchRunnerStatuses 403 감지 + isThrottled 선체크 |
| `scripts/hub-runner-v8.10.mjs` (신규) | CI_MIN_FIRE_INTERVAL_MS 2분→5분 · collectCiRunnersSync 캐시 재사용 |
| `scripts/test/gh-rate-guard.test.mjs` (신규) | 단위 테스트 11개 |

## 호출 수 비교 (러너 1대 기준)

| 호출 지점 | 현재/hr | 개선 후/hr |
|---|---|---|
| collectCiRunnersSync (runners × 2) | 24 | ~0 (캐시) |
| fetchCiHealth (최대 40 · 2분 간격) | 최대 1,200 | 최대 480 (5분 간격) |
| gh-runner-watchdog | 0 (정상) | 0 (+ 403 차단) |
| **4러너 합계 worst** | **4,896** | **1,920** |

## 테스트

- gh-rate-guard: 11/11 pass
- gh-runner-watchdog: 31/31 pass (회귀 없음)
- ci-health: 34/34 pass (회귀 없음)

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/205
