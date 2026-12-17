R0-1217-AU · relay #338 APPROVE · blocker 0 nit 1 · 지난 blocker 풀림 1/1 · 본 head 5073f65f5dfc14bf2d220793ed08c13fcbe19b60

## 쉬운 말 결론
1. 텔레그램으로 꺼지나 → **꺼진다.** 봇이 실제로 쓰는 길(`ds.sh tg`)로 `ds sync off` → status → on → status 를 차례로 쳤다. OFF 파일은 생겼다가 지워졌고, 출력과 종료 코드는 터미널 `ds.sh sync` 와 한 글자도 다르지 않았다.
2. 잘못된 명령이 실행되지 않나 → **실행되지 않는다.** 허락 밖 사람(222 · 999 · id 없음)은 종료 5로 거절되고 상태는 그대로다. `ds sync foo` · `ds sync --help` 는 사용법만 답한다. `ledger-sync.mjs --help` · `-h` 는 가짜 원장에 커밋 0, 상태 폴더도 만들지 않았다.
3. 머지해도 되나 → **된다(APPROVE).** 시험 130/130, CI 4/4 초록, main 과 충돌 없음. 남은 nit 1은 표시 문구뿐이다.

## PR 리뷰
- 대상: CuriocityDevAi/curiocity-relay #338. 올리기 전에 리포와 번호를 두 번 확인했다(gh pr view → 338 · head 5073f65f5…, 시작할 때와 올리기 직전 둘 다 같음).
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/338#pullrequestreview-6388892053 (state COMMENTED · commit_id 5073f65f5… · 주소에 curiocity-relay/pull/338 확인)
- APPROVE 는 "Can not approve your own pull request"(422)로 막혔다. 그래서 COMMENT 리뷰로 올리고 본문 첫 줄을 `판정: APPROVE` 로 썼다.

## 실제로 친 명령 · 종료 코드
환경: relay worktree ~/projects/curiocity-relay-wts/R0-1217-AU(head 5073f65f5 로 detach) · 임시 HOME · 임시 SIM_DS_ACCESS(allowFrom 111) · PATH 앞 가짜 launchctl. 하네스 /private/tmp/claude-501/s/898002384745/scratchpad/au/run.sh · help.sh, 로그 run.log · help.log · t1.log · t2.log (같은 폴더)

| 명령 | 종료 | OFF |
|---|---|---|
| `bash scripts/ds.sh tg --from 111 'ds sync off'` | 0 | 생김 |
| `… --from 111 'ds sync status'` | 0 | 그대로("꺼짐 (ds sync off …)") |
| `… --from 222 'ds sync on'` · `--from 999 'ds sync off'` | 5 | 그대로 |
| `… --from 111 'ds sync foo'` · `'ds sync --help'` · `'ds sync off now'` | 0 | 그대로 · 사용법만 |
| `… --from 111 'ds sync on'` | 0 | 지움 |
| `… --from 111 'ds sync status'` · `'ds sync'` | 0 | 없음("켜짐 · 10분마다") |
| `bash scripts/ds.sh tg 'ds sync on'` (--from 없음) | 5 | 그대로 |
| 켜진 상태에서 `--from 222 'ds sync off'` | 5 | 그대로(없음) |
| tg 길 off/status/on/status ↔ 터미널 `ds.sh sync` 같은 순서, diff | — | 8줄 모두 같음 |
| launchctl 호출 | — | `print` 만 |

ledger-sync (가짜 bare 원격 · main 의 ledger/plan.json 으로 씨앗 · GIT_ALLOW_PROTOCOL=file · 가짜 gh)

| `node scripts/ledger-sync.mjs …` | 종료 | 원격 커밋 | state · ~/.hub-runner |
|---|---|---|---|
| `--help` · `-h` | 0 | 1→1 | 안 생김 |
| `<base> --help` · `<base> -h` | 0 | 1→1 | 안 생김 |
| `<base> --hepl` · `<base> --dryrun` | 2 | 1→1 | 안 생김 |
| 대조군 `<base> --no-push` | 0 | 1→1 | state 생김 · last.json committed |

시험 · CI
- `node --test scripts/__tests__/ds-sync-tg.test.mjs` → 5/5 · exit 0
- `node --test` ds-sync-tg · ds · cmds · cmds-install · ledger-sync · ledger-check → tests 130 · pass 130 · fail 0 · exit 0
- `bash scripts/cmds/cmds.sh --check` → 목록 23줄 = 함수 1:1 · exit 0
- `gh pr checks 338` → charter · dup-gate · ledger-check · sim-unit 4/4 pass
- `git merge-tree --write-tree origin/main 5073f65f5` (origin/main 4d7a0f287) → exit 0 · 충돌 없음

미검증: Air 실기 · 실제 텔레그램 발송 · 봇 재기동 불필요 주장(금지 조항 때문에 돌리지 않음)

## nit 1 (막지 않음)
- 텔레그램 사용법 답의 첫 줄이 아직 "쓸 수 있는 말은 세 가지예요"인데, 아래에 sync 줄이 하나 더 붙는다. 표시 문구만의 문제다.

## 건드리지 않은 것
코드 수정 · 커밋 · push 는 0이다. Air 설치본 · launchd · 텔레그램 봇 · 실제 원장은 건드리지 않았고, 진짜 동기화도 0회다. 러너 폴더에서는 fetch 와 worktree add 만 했다.

## 이연 순증감
새로 미룬 것 1(nit 1 문구) − 끝낸 것 0 = **+1**. 지난 blocker 는 이연이 아니었으므로 셈에서 뺐다. 지난 nit 1 · 2 와 M2 의 tg-session 이연은 그대로라 순증이 없다.
