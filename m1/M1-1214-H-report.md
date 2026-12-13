M1-1214-H · relay #301 · serve-log-mask 흔들림 고침 · 연속 초록 200번 · 같은 꼴 1곳

## 쉬운 말 결론
1. 고장이 아닌데 가끔 빨강이던 시험을 고쳤다. 맥에서 200번, 컴퓨터를 일부러 바쁘게 하고 50번 모두 초록이다.
2. 시험은 약해지지 않았다. 로그가 아예 안 오거나 로그에 폴더 경로가 새면 빨강이 되는 것을 확인했다.
3. 클라우드(우분투)에서는 5번만 돌렸고 모두 초록이다. 예전 빨강이 120번 중 34번이라, 5번은 우연일 수도 있다(약 19%).

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/301 (M1-1214-G 브랜치에 이어서 커밋 `7c2508ec0`) · 체크 3개 초록 · 머지 안 함 · 제품 코드 안 건드림

## 까닭
추정이 맞았다. 서버는 로그를 먼저 찍고 500 을 보낸다(`sim/core/build/routes/index.mjs:54-55`). 로그는 파이프로, 응답은 소켓으로 오기 때문에 응답이 먼저 닿을 수 있다. 시험은 응답을 받자마자 로그를 읽었다(고치기 전 `serve-log-mask.test.mjs:84-85`).

## 고친 것
| 곳 | 고침 |
|---|---|
| `serve-log-mask` 에서 로그가 있어야 하는 6곳 | 올 때까지 최대 5초 기다림. 안 오면 빨강 |
| ✓ 되돌리기 시험 | 그 로그 줄이 온 것을 먼저 확인한 뒤 홈 경로 · 사용자 이름 0개를 검사 |
| 같은 파일에서 줄 수를 세는 곳 · "경로가 없다"를 보는 마지막 시험 | 서버를 끄고 로그를 끝까지 받은 뒤 검사 |
| 기다리기 방법 | `sim/core/build/__tests__/wait-log.mjs` 로 빼서 `serve-bad-url` 과 같이 씀 |

## 같은 꼴 찾기 (`sim/` 의 시험 전부)
| 파일 | 판정 |
|---|---|
| `sim/core/store/__tests__/channel-interrupted.test.mjs:110` | **같은 꼴 · 고침.** 출력이 다 오기 전에 올 수 있는 `exit` 를 기다렸다. `close` 로 바꿈 |
| `sim/core/build/__tests__/serve-bad-url.test.mjs` | M1-1214-G 에서 이미 고침 |
| `sim/verify/serve-double-start.spec.mjs:30` | 괜찮음 (`close` 를 기다림) |
| `serve-img-proxy` · `serve-approval-token` · `serve-static-compress` · `serve-proposals` | 괜찮음 (로그를 검사하지 않음) |
| `sim/core/replay/__tests__/hold-port.test.mjs:19` | 괜찮음 (출력이 올 때까지 기다림) |

## 실측
| 한 일 | 결과 |
|---|---|
| `node --test sim/core/build/__tests__/serve-log-mask.test.mjs` 200번 (4줄로 나란히 50번씩) | 200 초록 · 모두 종료 코드 0 · 12/12 |
| 8코어에 `yes` 16개를 띄우고 50번 (2줄로 25번씩) | 50 초록 · 모두 종료 코드 0 |
| 로그를 50ms 늦게 오게 함 | 옛 시험 6개 빨강 · 새 시험 12/12 |
| 서버가 그 로그를 안 남기게 함 | 새 시험 2개 빨강 |
| 로그에 경로를 일부러 흘림 | 새 시험 3개 빨강 |
| `cd sim && node --test '**/*.test.mjs'` | 215 통과 · 0 실패 · 종료 코드 0 |
| 우분투 CI `sim-unit` 5번 | 5번 모두 215/215 · https://github.com/CuriocityDevAi/curiocity-relay/actions/runs/49161887925 |

로그: `~/.hub-runner/sim-replay/M1-1214-H/` (`normal200.txt` · `busy50.txt` · `olddelay.log` · `newdelay.log` · `nolog.log` · `leak.log` · `unit-all.log`)

## #298 목록 (M0 가 할 일)
#301 이 머지되면 "알려진 빨강" 목록의 두 줄(`serve-bad-url` · `serve-log-mask`)을 모두 뺄 수 있고, 바닥 값은 213 → 215 로 올리면 된다.

## 선택지
- 로그 기다리기: A 시험마다 따로 쓰기 / B 도우미 파일 하나 / C 모든 검사 전에 서버 끄기
- 채택: B. 세는 검사와 "없어야 한다" 검사에만 C 를 더함
- 이유: 있어야 할 줄은 기다리면 되지만, 없어야 할 줄은 로그를 다 받아야 판정할 수 있다.

## 미검증
- 우분투에서 100번 넘게 세기. 이 맥에 docker 가 없고, 워크플로 파일은 M0 의 것이라 손대지 않았다.
- `channel-interrupted` 의 흔들림은 코드를 읽고 찾았다. 실제로 빨강이 난 것을 본 적은 없고, 이 파일만 따로 여러 번 돌리지도 않았다.

이연 순증감: +1 (우분투에서 많이 세기) − 1 (`serve-log-mask` 흔들림) = **0**
