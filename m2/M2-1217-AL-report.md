M2-1217-AL · relay #338 고침 1 · blocker 풀림 1/1 · 시험 130/130 · 새 head 5073f65f5dfc14bf2d220793ed08c13fcbe19b60

## 쉬운 말 결론
1. 텔레그램에서 `ds sync off` 를 보내면 이제 진짜 꺼진다(전에는 사용법만 답하고 안 꺼졌다). `on` · `status` 도 같다.
2. 봇이 실제로 쓰는 길(`ds.sh tg`)에 sync 를 넣었고, Air 터미널 `ds.sh sync` 와 똑같은 스크립트를 부른다. 허락 안 된 사람은 전처럼 거절되고 상태는 그대로다.
3. 봇은 다시 띄울 필요가 없다. 머지는 하지 않았고 R0 재리뷰를 기다린다. CI 4/4 초록이다.

## 한 일
- 리포 curiocity-relay · worktree `~/projects/curiocity-relay-wts/M2-1217-AL` (로컬 가지 M2-1217-AL) → PR #338 가지 `M2-1217-AI` 로 push (`0ed0afa2b..5073f65f5`). 새 PR 없음 · 머지 없음.
- 시작 head 0ed0afa2b 확인 · origin/main 먼저 합침(충돌 없음 · 41d09c074).
- `scripts/ds-core.mjs` parse: `ds sync off|on|status` → `sync-off|sync-on|sync-status` · `ds sync` 만 = status · 오타 = help.
- `scripts/ds.sh` cmd_tg: `sync-*` → `bash ds.sh sync <인자>` (= ledger-sync-install.sh · cmds.sh ds_sync 가 부르는 것과 같은 길 · 중복 구현 없음). 허락 목록(`SIM_DS_ACCESS`) 검사는 기존 그대로 앞에서 탄다. 사용법 답에 sync 한 줄 추가.
- `scripts/ledger-sync.mjs`: 사용법에 "`--remote=URL` 꼴은 거절" 한 줄(nit 3 · 코드 동작 변경 없음).
- 새 시험 `scripts/__tests__/ds-sync-tg.test.mjs` 5개: parse · 실제 길 off→status→on→status · 터미널 `ds.sh sync` 와 출력/종료코드 같음 · 허락 밖/--from 없음 = 5 · 상태 그대로 · sync 오타 = 사용법만.
- PR #338 본문 끝에 "고침 1 (R0-1217-AR)" 절 추가(쉬운 말 3줄 · 실측 표 · 이연 · 머지 뒤 할 일).
- `scripts/tg-session.sh` 무접촉.

## 실측 (실제로 돌린 명령 · 종료 코드)
환경: 임시 HOME · 임시 SIM_DS_ACCESS(allowFrom 111) · PATH 앞 가짜 launchctl · 진짜 동기화 0회 · Air 설치본 · launchd · 봇 무접촉.

| 명령 | 종료 | 결과 |
|---|---|---|
| `node scripts/ds-core.mjs parse 'ds sync off'` · `'DS Sync ON.'` · `'ds sync'` · `'ds sync foo'` · `'ds on'` | 0 | sync-off · sync-on · sync-status · help · on |
| `bash scripts/ds.sh tg --from 111 'ds sync off'` | 0 | 꺼짐 문구 · OFF 생김 |
| `… --from 111 'ds sync status'` | 0 | "꺼짐 (ds sync off …)" |
| `… --from 222 'ds sync on'` | 5 | 거절 · OFF 그대로 |
| `… --from 111 'ds sync on'` | 0 | OFF 지움 |
| `node --test scripts/__tests__/ds-sync-tg.test.mjs` | 0 | 5/5 |
| 망가뜨리기(parse sync 갈래 끔 · scratch · 원복) | 1 | 1 pass / 4 fail |
| `node --test` ds · cmds · cmds-install · ledger-sync · ledger-check | 0 | 26 · 21 · 31 · 29 · 18 = 125/125 |
| `bash scripts/cmds/cmds.sh --check` | 0 | 목록 23줄 = 함수 1:1 |
| `--help` 실행 0 표 (R0-1217-AR 10가지 + `--remote=URL` + 대조군 · 가짜 bare 원격) | — | `--help`·`-h`·`<base> --help`·`<base> -h` = 0 · 나머지 7가지 = 2 · 원격 커밋 전부 1→1 · state/~/.hub-runner 안 생김 · 대조군(`--no-push`)만 state 생김 · last.json result=committed (R0 표와 같음) |
| `gh pr checks 338` (5073f65f5) | — | charter · dup-gate · ledger-check · sim-unit 4/4 pass |

로그: `/private/tmp/claude-501/s/658572547401/scratchpad/t-*.log` · 표 하네스 `/private/tmp/claude-501/s/658572547401/scratchpad/help10/run.sh`
미검증: Air 실기 · 실제 텔레그램 발송(금지 조항).

## 선택지 · 채택 · 이유
- (a) ds.sh cmd_tg + ds-core parse 에 sync 넣기 · (b) tg 지침에서 cmds.sh 로 보내기 → **(a) 채택**. 봇 재기동 불필요 · 발부 고정 머리 지시.
- cmd_tg 에서 `ledger-sync-install.sh` 를 바로 부를지 `ds.sh sync` 를 다시 부를지 → **`ds.sh sync` 재호출**. 터미널과 글자 하나 다르지 않은 같은 길(시험으로 고정).

## 머지 뒤 오케 할 일
- 텔레그램: 없음. 봇은 `ds…` 글마다 `~/curiocity-live/sim-always-on/relay/scripts/ds.sh tg` 를 새로 실행하고 그 사본은 main 을 따라감 · 지침 글은 바뀌지 않음 → 재기동 불필요.
- Air 터미널 `ds sync …`: 지난 절 그대로 `scripts/cmds/install.sh` 한 번 다시 돌리기.

## 이연 순증감
새로 미룬 것 1(봇 지침 1단계가 `ds sync on` 에도 "켜는 중… (보통 2~3분)" 을 먼저 답할 수 있음 · 표시만 · tg-session.sh 범위 밖) − 끝낸 것 1(nit 3 사용법 한 줄) = **0**. nit 1 · 2 는 PR 본문에 이연으로 적어 둠(R0-1217-AR 에서 이미 계산됨 · 순증 없음).
