M1-1222-B · relay #408 · head 88ae2c920 · 막힘 경보 18=18 · 타임라인 42=42 · 시험 61/61 · CI 초록(charter · dup-gate · sim-unit)

1. tower 주의 칸이 이제 최근 48시간에 멈춘 18건을 모두 보여 준다(고치기 전 0건).
2. 오늘 타임라인도 번호가 아니라 시작 시각으로 골라 42건이 다 나온다(고치기 전 6건). 진행 중 수는 1=1.
3. PR 은 머지 전이다. 머지되고 웹 tower 가 새 코드로 다시 켜져야 화면에 보인다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/408

## 배경 확인 (REQ 1) — 맞음
`node <scratchpad>/bg.mjs` · 종료 코드 0 · 고치기 전 코드
```
now 2026-12-22T04:46:45.823Z
blocked at<=48h (비 stale-auto) 18 · tower 0
started claims 1 M1-1222-B 2026-12-22T04:46:03.199Z
pipeline 오늘 started 42 { m0: 12, m1: 7, m2: 11, r0: 12 } 번호 오늘 것 { M1: 1 }
```
프롬프트의 41건보다 1건 많은 것은 04:46Z 에 시작한 이 일감이다.

## 바꾼 것
- `gh-truth.mjs`: `claimOriginMs` 에서 번호 날짜 후보를 뺐고, 쓰는 곳이 없어진 `idDateEndMs` 를 지웠다. 48시간 · stale-auto · `원 at=` · `elapsed=` 숨김은 그대로다.
- `server.mjs`: `buildTodayTimeline` 은 started 시각의 WIB 날짜로 고른다. `countStartedClaims` 는 번호를 보지 않고 started 를 세되 48시간 넘은 것은 뺀다. 두 함수가 쓰는 도우미(파일 기억 · pipeline 읽기)를 더했고, 시험에서 부르려고 두 함수를 export 했다.
- `tower.mjs`: 버전 1.63 → 1.64(설명 주석 1줄 포함).
- 시험: `tower-gh-truth.test.mjs` 수정, `ci-watch-web-today.test.mjs` 새로 만듦.

선택지: ① 번호 날짜를 아예 뺀다 ② `at` 보다 뒤일 때만 뺀다
채택: ①
이유: 이번 사고는 번호 날짜(12-19)가 `at`(12-21)보다 앞이라 ② 로는 안 고쳐진다.

## 진짜 자료로 돌린 새 코드
`node <scratchpad>/real.mjs` · 종료 코드 0, 이어서 `bg.mjs`
```
첫 틱   타임라인 64.1ms 합계 42 {"m0":12,"m1":7,"m2":11,"r0":12} · 진행 중 1 76.5ms
둘째 틱 타임라인 11.4ms 합계 42 · 진행 중 1 13.0ms
셋째 틱 타임라인 10.2ms 합계 42 · 진행 중 1 12.5ms
blocked at<=48h (비 stale-auto) 18 · tower 18
pipeline 오늘 started 42 { m0: 12, m1: 7, m2: 11, r0: 12 }
```
줄 끝의 ms 는 두 함수 합계다. 고치기 전 코드는 같은 자료에서 합계 6 · 76.2 / 70.6 / 71.6ms 였다.
기억 방식: 크기나 mtime 이 달라진 파일만 다시 읽는다. mtime 은 바뀌었는지 확인에만 쓰고 시각 근거로는 쓰지 않는다.

## 시험
| 명령 | 결과 | 종료 코드 |
|---|---|---|
| `node --test scripts/__tests__/tower-gh-truth.test.mjs` (커밋 88ae2c920) | 54/54 | - |
| `node --test scripts/__tests__/ci-watch-web-today.test.mjs` (커밋 88ae2c920) | 7/7 | - |
| 위 두 파일 함께 (커밋 직전 같은 코드) | 61/61 | 0 |
| 옛 gh-truth + 새 시험 | 53/54 · "오늘 새벽 멈춘 옛 번호 → 경보에 나옴" 실패 | 1 |
| 옛 server(export 만 추가) + 새 시험 | 1/7 · 6개 실패 | 1 |
| `tower*` · `ci-watch*` 전체 | 314/315 | 1 |

- 빨강 1건 = `tower-v4.test.mjs` 의 plan.json 초기값 시험. 바탕 커밋 e628e3108 에서도 같게 실패한다. plan.json 의 `changes[].kind` 여러 개가 허용된 값이 아니고 `held[21].req_ids` 가 빠져 있다. 범위 밖이라 고치지 않았다.
- 위 시험들은 GitHub CI 에서 돌지 않는다. CI 초록은 charter · dup-gate · sim-unit 만 뜻한다.

## 알아 둘 것
- 옛 claim 을 오늘 손으로 닫으면서 note 에 `원 at=` 이나 `elapsed=` 를 안 적으면 48시간 동안 경보에 보인다. 번호로 숨기던 기존 시험 1개는 이 규칙에 맞춰 바꿨다.
- 18건은 "48시간 안에 멈춘 채 blocked 로 남은 claim" 수다. 다른 번호로 이미 다시 한 일인지는 가리지 않는다.

## 미검증
- 실제 웹 tower 화면(Air 설치본 · 7700 포트)에서의 표시. 함수만 진짜 자료로 돌렸다.

이연 순증감: +1 (plan.json 초기값 시험 빨강)
