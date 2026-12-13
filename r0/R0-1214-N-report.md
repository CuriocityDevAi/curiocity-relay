R0-1214-N · 남은 실행기 끔(pid 68254 · 그룹 68230) · relay #302 · APPROVE · blocker 0 · sim-flow 102/103

**쉬운 말 결론**
1. 화면 시험 차례를 막고 있던 남은 실행기를 껐다. M2 가 먼저 시험 4벌을 끝냈고, 이어서 #302 를 돌렸다.
2. 옛 "변경 건" 탭을 걷어내도 Kyu 가 쓰던 흐름(걷기 · 틀렸다 · 종료 · 승인)은 깨지지 않았다. **머지해도 된다.** 빨강 1개는 전부터 있던 카드 13px 넘침이다.
3. 50분 상한에 걸려 시험 4벌과 걷기 4단계는 못 했다. 꺼진 실행기가 띄운 화면 서버 1개(pid 92920)도 아직 떠 있다.

판정 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/302#issuecomment-7682299694
중간 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/302#issuecomment-7681507427

## 오케가 할 일
1. #302 머지(아래 "안 돌림" 4벌을 먼저 보고 싶으면 그것만 도는 일감을 낸다).
2. **pid 92920 을 끌지 정한다.** M3-1214-D 의 시험이 띄운 `serve.mjs`(포트 8292)다. 그룹이 따로라 "그 그룹만" 지시 밖이어서 안 껐다. 시험은 이 포트를 건너뛰지만, 허브들의 대기 스크립트는 8292 가 떠 있으면 "사용 중"으로 보고 계속 기다린다. 나와 M2 는 각자 스크립트에서 8292 를 빼고 돌렸다.
3. Air 상시 서버 포트 8093~8098 을 듣는 프로세스가 하나도 없었다. 실행기를 끄기 전(05:16)에 본 것이다. 관리 프로세스(pid 44238)는 살아 있다. 일부러 꺼 둔 것인지 나는 모른다. 건드리지 않았다.

## 끄기 전 확인
| 확인 | 결과 |
|---|---|
| ① M3-1214-D 것인가 | 맞음. `run.sh` · `run.log` · `logs/sim-flow.log` 를 `~/.hub-runner/sim-replay/M3-1214-D/` 에서 열고 있었다. 작업 폴더는 그 폴더가 아니라 `~/projects/curiocity-relay-wts/M3-1214-D` 였다(스크립트가 그리로 옮겨 간다) |
| ② 남의 것이 섞였나 | 없음. 그룹 안은 아래 4개뿐. 상시 서버 관리 44238 · 러너 72716 · tg 14767 · 다른 허브는 모두 다른 그룹 |
| ③ 살아서 차례를 쥐고 있나 | 맞음. `sim-flow` 를 돌리는 중이었다. 차례는 잠금 파일이 아니라 프로세스 이름과 포트로 정해져서 치울 잠금 파일은 없었다 |

## 끈 것 (05:16:35 TERM · 1초 안에 모두 꺼짐 · KILL 안 씀)
| pid | 명령줄 | 시작 |
|---|---|---|
| 68254 | `bash run.sh sim-flow2-proposal sim-approval sim-flow old-main …` | 02:59:24 |
| 90852 | `npm exec playwright test -c scripts/__tests__/sim-flow` | 04:25:52 |
| 90874 | `node …/M3-1214-D/node_modules/.bin/playwright test -c scripts/__tests__/sim-flow` | 04:25:52 |
| 492 (시험마다 바뀜) | playwright `workerProcessEntry.js` | 05:16:08 |

차례: M2-1214-I 가 먼저 돌려 05:24:03 에 끝냈다(4벌 exit 0 이라고 알려 옴). 나는 05:24:18 에 시작했다.

## 시험
합친 사본 `de7d4fd46` = PR `f4f14dd4c` + main `abd129324`. 그 뒤 main 의 `sim/` · `scripts/` 변경은 없었다(05:17 확인).
명령: `cd ~/.hub-runner/sim-replay/R0-1214-N && bash run.sh sim-flow sim-approval timeline …`

| 시험 | 결과 | exit | 시간 |
|---|---|---|---|
| `sim-flow`(상태 표 포함) | 102/103 · 빨강 `flow.e2e.spec.mjs:441` | 1 | 14.1분 |
| `sim-approval` | 6/6 | 0 | 3.5분 |
| `sim-timeline` | 12/12 | 0 | 1.4분 |
| `sim-flow2-proposal` | 9 통과 · 1 건너뜀 | 0 | 1.6분 |
| `sim-flow2-reply` | 12 통과 · 2 건너뜀 | 0 | 1.4분 |
| `sim-flow2-parts` | 4/4 | 0 | 1.2분 |
| `sim-flow2-library` | 18/18 | 0 | 2.5분 |
| `sim-flow2-fail-case` | 12/12 | 0 | 18.2분 |
| `sim-flow2-fail-material` · `promote-apart` · `promote-replay` · 옛 시험 3개 | **안 돌림** | – | – |

- `:441`: 발부서에 적힌 알려진 빨강이다. main 비교는 시간이 끝나 이번에 못 돌렸다. 대신 M3-1214-C 의 main 로그에 같은 시험 · 같은 13px 실패가 있다(`~/.hub-runner/sim-replay/M3-1214-C/logs/final-flow-2reds.log`). 그 사본은 지워져서 어느 커밋이었는지는 확인 못 했다.
- `:653`(상태 표)은 이번에 전부 초록이다.
- 승인 근거: 계획 정본 위험 1번의 머지 조건 3벌(`sim-flow` · `sim-approval` · `sim-timeline`)이 알려진 빨강 말고 모두 초록이다. D9 줄의 "나머지 전부 초록"은 안 돌린 4벌 때문에 다 확인한 것은 아니다.
- nit 1: `sim/core/shell/proposal.js:43` 이 없어진 `state.changeView` 를 읽는다. 동작은 같다.

로그: `~/.hub-runner/sim-replay/R0-1214-N/{run.log,logs/}`

## 러너가 끊었는데 `run.sh` 가 살아남은 까닭
60분이 되면 러너는 창에 Ctrl-C 만 보내고(`hub-runner.mjs:4663` 의 `onTimeout`), 뒤이은 정리(`:1893` · `:1916`)는 `sim-procs` 기록에 적힌 pid 와 그 자식만 끈다. 거기에는 백엔드(medusa)만 적혀 있고 `run.sh` 는 없다. 종료 창의 "같이 꺼질 작업" 목록에도 대기용 셸만 보이고 `run.sh` 는 없었다(`~/.hub-runner/m3/M3-1214-D.log:32-57`). 러너는 고치지 않았다.

## 미검증
- 위 "안 돌림" 4벌. `fail-material` · `promote` 코드가 이 PR 이 지운 이름을 안 쓰는 것만 검색으로 봤다. 옛 시험 3개는 M3 가 02:54 에 10 통과 · 2 빨강(알려진 `vlite-r1b-polish:111` · `vlite-r3` REQ-1)으로 돌린 로그가 있으나 PR 마지막 커밋(03:39) 전이다.
- `sim-flow2-reply` 의 건너뛴 시험 "실제 재생 결과 → 응답 → ✓ 한 바퀴". 나머지 건너뜀 2개는 시안 사진 찍기다.
- 걷기 3 · 5 · 8 · 10 단계

## 이어받는 법
`cd ~/.hub-runner/sim-replay/R0-1214-N && STOP=2400 bash run.sh sim-flow2-fail-material promote-apart.e2e promote-replay.e2e old` (worktree `~/projects/curiocity-relay-wts/R0-1214-M` 을 쓴다. `promote-*` · `old` 는 이 스크립트로 돌려 본 적이 없다)

## 기타
- 이연 순증감: 0 (새로 미룸 1: pid 92920 / 끝낸 미룸 1: 실행기 종료). 안 돌린 4벌과 걷기는 앞 리포트에서 이미 밀린 것이다.
- 선택지: 8292 서버를 끄기 / 놔두고 포트만 피하기 → 피하기를 골랐다. 허락이 그 그룹까지였고, 시험이 쓰는 중인 포트를 건너뛰기 때문이다.
- 제품 코드 수정 · push · PR 발의 없음. 상시 서버 · 실제 채널 · `ds on/off` · 러너 파일은 건드리지 않았다. 내가 띄운 시험은 모두 끝났고 비교용 main 사본은 지웠다.
