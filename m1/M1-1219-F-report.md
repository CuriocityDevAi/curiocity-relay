M1-1219-F · relay #369 · head 6dfad67 · 시험 32/32 · CI 초록(sim-unit · charter · dup-gate)

1. storeport main 이 초록인데 tower 가 "main CI 실행 없음 · 머지 금지"라고 띄우던 거짓 경보가 사라졌다(실제 GitHub 로 전 · 후 확인).
2. 이제 최신 커밋의 CI 결과를 커밋으로 직접 찾는다. 예약 실행이 쌓여도 초록은 초록, 빨강은 빨강으로 남는다.
3. GitHub 조회가 실패하면 "실행 없음"이라고 단정하지 않고 노랑 "main CI 확인 못 함"으로 띄운다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/369 (머지 안 함 · 충돌 없음)

## 까닭 확인 (gh api)
- storeport main 최근 실행 20개 = 예약 19(runner-watch 9 · light-cloud-fallback 8 · stale-deferred 2) + ci-summary 1. ci.yml 은 0개.
- 커밋 89901d9 에 달린 실행만 23개. 예약 실행도 같은 커밋에 달리므로, 커밋으로 찾아도 20건만 받으면 또 밀릴 수 있다. 그래서 100건을 받고, 넘치면 push 실행만 한 번 더 받는다.

## 바꾼 파일
- scripts/tower.mjs (v1.60 · 이력 한 줄)
- scripts/test/ci-watch-w123.test.mjs (새 시험 10개)

## 명령과 결과
| 명령 | 종료 코드 | 결과 |
|---|---|---|
| node scripts/tower.mjs --once --live (전) | 0 | "storeport main CI 실행 없음 · 89901d9 · 2640분 전 — 다음 PR 머지 금지" 있음 |
| node scripts/tower.mjs --once --live (후) | 0 | main CI 경보 줄 없음 |
| node --test scripts/test/ci-watch-w123.test.mjs (후) | 0 | 32개 중 32 통과 |
| 같은 시험 · 고치기 전 조회 코드 | 1 | 32개 중 8 실패(예약 30개 뒤의 초록 · 빨강 포함) |
| node --test scripts/test/*.test.mjs scripts/__tests__/*.test.mjs (전) | 1 | 1801개 중 1788 통과 · 13 실패 |
| node --test scripts/test/*.test.mjs (후) | 1 | 934개 중 923 통과 · 11 실패 |
| node --test scripts/__tests__/*.test.mjs (후) | 1 | 877개 중 875 통과 · 2 실패 |

- main 에 없던 시험 실패 = 0. 남은 13개는 고치기 전에도 같은 이름으로 실패했다(이 일감에서 고치지 않음).
- "고치기 전 조회 코드" = origin/main 코드에 시험이 부를 수 있게 export 와 가짜 GitHub 넣는 자리만 더한 것.

## GitHub 호출 수 (실측 · 한 번 돌 때)
| 리포 | 전 | 후 |
|---|---|---|
| storeport | 3 | 2 |
| fork | 2 | 2 |
| relay | 2 | 2 |
| tower 전체 | 18 | 17 |

예외: 한 커밋에 실행이 100개를 넘으면 그 리포만 +1.

## 미검증
- 실제 GitHub 에서의 빨강 · 조회 실패 · 실행 100개 초과(가짜 GitHub 시험으로만 확인).
- 상시 서버(8094/8095)에는 손대지 않았다. 머지 뒤 새 코드로 다시 켜야 화면에 반영되는지는 확인하지 않았다.

이연 순증감: 0

## 시험 합계 로그
```
[w123 · 후]
✔ W123-lookup-green-buried: 예약 실행 30개가 앞에 쌓인 초록 → 경보 없음 (0.694458ms)
✔ W123-lookup-red-buried: 예약 실행 30개가 앞에 쌓인 빨강 → 실패 경보 (0.568375ms)
✔ W123-lookup-green-buried: 예약 실행 150개가 앞에 쌓인 초록 → 경보 없음 (0.465208ms)
✔ W123-lookup-red-buried: 예약 실행 150개가 앞에 쌓인 빨강 → 실패 경보 (0.393917ms)
✔ W123-lookup-none: 주 워크플로가 정말 없음(옛 커밋 초록만) → 미실행 경보 (0.169541ms)
✔ W123-lookup-docs-only: docs 만 바뀐 커밋 → 조용함 (0.117208ms)
✔ W123-lookup-failed: 실행 목록 조회 실패 → "실행 없음 · 머지 금지"로 단정하지 않음 (0.106041ms)
✔ W123-lookup-failed: 100건 넘을 때의 둘째 목록 조회 실패 → "실행 없음 · 머지 금지"로 단정하지 않음 (0.096959ms)
✔ W123-lookup-failed: 커밋 파일 조회 실패 → "실행 없음 · 머지 금지"로 단정하지 않음 (0.051167ms)
✔ W123-lookup-fork-worst: fork 워크플로 2개(CI 초록 · Lint 빨강) → 나쁜 쪽이 대표 (0.151625ms)
ℹ tests 32
ℹ pass 32
ℹ fail 0

[w123 · 고치기 전 조회 코드]
ℹ tests 32
ℹ pass 24
ℹ fail 8
✖ W123-lookup-failed: 커밋 파일 조회 실패 → "실행 없음 · 머지 금지"로 단정하지 않음 (0.086333ms)
✖ W123-lookup-failed: 실행 목록 조회 실패 → "실행 없음 · 머지 금지"로 단정하지 않음 (0.154833ms)
✖ W123-lookup-failed: 100건 넘을 때의 둘째 목록 조회 실패 → "실행 없음 · 머지 금지"로 단정하지 않음 (0.099667ms)
✖ W123-lookup-fork-worst: fork 워크플로 2개(CI 초록 · Lint 빨강) → 나쁜 쪽이 대표 (0.1805ms)
✖ W123-lookup-green-buried: 예약 실행 150개가 앞에 쌓인 초록 → 경보 없음 (0.444292ms)
✖ W123-lookup-green-buried: 예약 실행 30개가 앞에 쌓인 초록 → 경보 없음 (1.266125ms)
✖ W123-lookup-red-buried: 예약 실행 150개가 앞에 쌓인 빨강 → 실패 경보 (0.407084ms)
✖ W123-lookup-red-buried: 예약 실행 30개가 앞에 쌓인 빨강 → 실패 경보 (0.690042ms)

[전체 · 전]
ℹ tests 1801
ℹ pass 1788
ℹ fail 13
[scripts/test · 후]
ℹ tests 934
ℹ pass 923
ℹ fail 11
[scripts/__tests__ · 후]
ℹ tests 877
ℹ pass 875
ℹ fail 2
```
