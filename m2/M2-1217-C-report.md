M2-1217-C · 착지 · relay PR #309 · head e7d61d61946597cc9e5649d800e76898e3bac338 · R0-1217-A blocker 2건 고침 · 재리뷰 준비됨

**쉬운 말 결론**
1. 중복 일감 막힘: 일감을 올린 직후 기록 전에 죽어도, 다시 돌 때 같은 실패 케이스·말풍선으로 일감이 또 생기지 않는다(세 경우 시험 · 고치기 전엔 빨강 재현).
2. 끄는 법 ③을 `sim-channel-watch-install.sh --remove`(plist 삭제)로 바꿨다 → 재부팅해도 다시 켜질 파일이 없다. ①② `ds watch off`/OFF 파일도 파일이라 재부팅 뒤에도 꺼진 채. 실제 launchd·재부팅은 미검증.
3. 남은 것: nit 2(러너 ID 정렬 · 러너 범위 밖) · nit 3(오케 발부 절차 한 줄) · nit 7(텔레그램으로 끄기 없음). R0 재리뷰 → 머지는 오케.

- 멈춘 곳: 없음
- 시작 head 확인: origin/M1-1216-C = `3830763bb2bb03898533c17bea7fc9b70392233b` (지시와 같음) → 그 위에 커밋 1개 `e7d61d6` · `git push origin HEAD:M1-1216-C` (새 PR 없음)
- 작업 폴더: `~/projects/curiocity-relay-wts/M2-1217-C` (로컬 가지 M2-1217-C · M1-1216-C 가지는 M1 워크트리가 잡고 있어 detached 로 받아 같은 원격 가지로 push)
- PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/309#issuecomment-7785033540

## B1 중복 일감 (고친 곳)
- `scripts/sim-channel-watch.mjs:272` — relay 로그에 이미 있는 항목은 `itemIds(it)`(FC + 딸린 말풍선 전부)를 seen 에
- `:287` — 로그 줄 `| … | FC-… (BB-…, …) | …` (다음 차례 `remoteLogged` 가 말풍선 id 도 읽음)
- `:97` — `itemIds` (중복 없음 · 말풍선만 항목에서 `ids` 가 두 번 들어가던 것도 정리)
- 재현 시험 `scripts/__tests__/sim-channel-watch.test.mjs:219` `crashAfterPush`: 가짜 채널 bare + 가짜 relay bare · run 전 state 사본 → 추가 → run(1건) → state 되돌림 → 두 차례 더 run → 일감 수 · relay 커밋 수 증가 0
| 경우 | 고치기 전 | 고친 뒤 |
|---|---|---|
| FC 만 1건 | 통과 | 통과 |
| FC + 말풍선 1건 | **✖ "다시 2차례째에 일감이 또 생김: BB-20261217-0911-aa01 → M2-1217-A"** | 통과 |
| 말풍선만 1건 | 통과 | 통과 |
| (추가) 상태 날아간 뒤 같은 FC 에 새로 붙은 말풍선 | 통과 | 통과 · 1건 냄(막힘 과잉 아님) |
- 고치기 전: `node --test scripts/__tests__/sim-channel-watch.test.mjs` → exit 1 · tests 29 · pass 28 · fail 1
- 고친 뒤: 같은 명령 → exit 0 · 29/29 (기존 로그 형식 어설션 1개를 새 형식으로 갱신)

## B2 끄는 법 ③
- 고친 문구: `sim-channel-watch.mjs:6-10` 머리 · `sim-channel-watch-install.sh:5-6`(+`:12-16` plist 삭제 확인 후 안내) · plist 주석(XML 주석이라 `--` 대신 말로) · `ds.sh:7` 도움말 · `ds watch off` 출력 · PR 본문 끄는 법 칸
- `--remove` 확인 시험 `sim-channel-watch.test.mjs:338` (임시 HOME · PATH 앞에 호출만 적는 가짜 launchctl):
  - 설치만 → plist 있음 · launchctl 호출 0
  - `--remove` → exit 0 · launchctl 호출 = `bootout gui/<uid>/com.curiocity.sim-channel-watch` 1줄 · plist 없음 · `~/.hub-runner/sim-watch` 남음 · 출력 "재부팅 뒤에도 안 켜짐" · 두 번째 `--remove` 도 exit 0
  - 안내문 4파일에 `-w` 없는 `launchctl unload` 를 끄는 법으로 적은 줄 0 (시험으로 고정)
- 실제 HOME 무접촉 확인: `ls ~/.hub-runner/sim-watch` → 없음 · `ls ~/Library/LaunchAgents | grep sim-channel` → 0줄
- `plutil -lint scripts/launchd/com.curiocity.sim-channel-watch.plist` → OK
- **미검증**: 실제 launchd bootout · 실제 재부팅 뒤 안 켜지는지 (launchd load 금지)

## nit 처리
| nit | 처리 |
|---|---|
| 1 상태 파일 지우면 새 항목 유실 | 고침 — `state.json.bak` 유지 · 없으면 bak 으로 (시험) |
| 2 ID Z→AA · 러너 정렬 | 남김 — `hub-runner.mjs` 금지 범위 |
| 3 오케와 ID 충돌 | 남김 — 덮어쓰기 없음 · 오케 발부 절차 문구는 오케 소관 |
| 4 잠금 경합 | 고침 — pid 못 읽으면 나이만으로 · 남의 잠금 안 지움 (시험) |
| 5 한국형 번호 | 고침 — 감시 장치 쪽 가림 추가(`sim/**` 무접촉 · 시험) |
| 6 `{{HUB}}` 치환 | 해당 없음 확인 — replace 콜백은 넣은 글을 다시 안 훑음 · 시험으로 고정 |
| 7 텔레그램으로 못 끔 | 남김 — `ds tg` 는 범위(도움말만) 밖 · 설치 일감 확인 항목 |

## 시험 합계 (실제로 친 명령)
| 명령 (worktree `~/projects/curiocity-relay-wts/M2-1217-C`) | 종료 · 합계 |
|---|---|
| `node --test scripts/__tests__/sim-channel-watch.test.mjs` (고치기 전 · 새 시험만 넣은 상태) | exit 1 · 28 pass / 1 fail |
| `node --test scripts/__tests__/sim-channel-watch.test.mjs` (최종) | exit 0 · 34 pass / 0 fail |
| `node --test scripts/__tests__/ds.test.mjs` | exit 0 · 26 pass / 0 fail |
| 합계 | 60 pass / 0 fail |
| `gh pr edit 309 --body-file …` · `gh pr comment 309 …` | 둘 다 성공(URL 반환) |
- 로그: `/private/tmp/claude-501/s/592799916250/scratchpad/{b1-red.log,b1-green.log,all.log,ds.log}` (임시 폴더 · 지워질 수 있음)

## 건드린 파일 (relay · 가지 M1-1216-C)
- `scripts/sim-channel-watch.mjs` · `scripts/sim-channel-watch-install.sh` · `scripts/__tests__/sim-channel-watch.test.mjs` · `scripts/ds.sh`(도움말 1줄) · `scripts/launchd/com.curiocity.sim-channel-watch.plist`(주석만 · PR #309 가 넣은 파일)
- 따로 있는 감시 장치 문서는 리포에 없음(grep) → 문서 = 스크립트 머리 · plist 주석 · PR 본문으로 갈음
- 무접촉: `scripts/hub-runner.mjs` · `sim/**` · `ledger/**` · `queue/**` · 실제 채널 · relay main · launchd · 러너 폴더(`git fetch` 만) · `$AO_HOME/channel`

## 선택지 · 채택 · 이유
- B1: (A) seen 에 말풍선 id (B) 로그에 말풍선 id (C) 상태 먼저 저장 → A+B · A 로 재현 경로가 막히고 B 는 상태가 통째로 날아갈 때 2중 안전 · C 는 push 실패 때 유실
- B2: (A) `--remove` (B) `unload -w` → 둘 다 적고 `--remove` 1순위 · 이미 있는 스크립트 · plist 자체를 없앰
- nit 1: (A) `.bak` (B) init 때 relay 로그 대조 → A · 변경 작음

## 이연 순증감: −1
- 새로 미룬 것 0 (nit 2·3·7 은 R0 가 이미 적은 것 · 이번에 새로 만든 이연 아님)
- 이번에 끝낸 것 1 (R0-1217-A 의 B1·B2 = 이 PR 착지를 막던 이연 1묶음) · nit 1·4·5·6 정리
