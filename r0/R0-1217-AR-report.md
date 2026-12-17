R0-1217-AR · relay #338 CHANGES · blocker 1 nit 3 · 실행 0 확인 10/10 · 본 head 0ed0afa2b6a138af916b7cdc0adf5b4d47a15ca1

## 쉬운 말 결론
1. `--help` 로 진짜 돌지 않나 → **고쳐졌다.** `--help` · `-h` 는 사용법만 보여 준다. 오타나 값이 빠진 옵션은 종료 2로 끝나고 아무것도 하지 않는다. 손으로 친 10가지 모두 가짜 원격 커밋 0, 상태 폴더도 생기지 않았다.
2. ds sync 로 끄고 켤 수 있나 → **Air 터미널은 된다. 텔레그램은 안 된다.** 봇은 `ds…` 로 시작하는 글을 모두 `ds.sh tg` 로 보내는데, 그쪽은 `ds sync off` 를 못 알아듣고 사용법만 답한다(종료 0). PR 의 텔레그램 시험은 봇이 쓰지 않는 길(`cmds.sh tg`)만 확인한다.
3. 머지해도 되나 → **아직 안 된다(CHANGES).** 텔레그램 경로를 고치고, 실제 경로(`ds.sh tg`)로 시험을 넣은 뒤 다시 리뷰해야 한다. `--help` 사고를 막는 부분만 보면 문제는 없다.

## PR 리뷰
- 대상: CuriocityDevAi/curiocity-relay #338 (리포와 번호를 올리기 전에 두 번 확인 · head 를 시작할 때와 올리기 직전에 확인 = 0ed0afa2b, 바뀌지 않음)
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/338#pullrequestreview-6387464228 (state COMMENTED · commit_id 0ed0afa2b… · 주소에 curiocity-relay/pull/338 확인)
- 같은 계정이라 request-changes 가 막힘("Can not request changes on your own pull request") → COMMENT 리뷰로 올리고 본문 첫 줄을 `판정: CHANGES` 로 씀

## blocker 1 — 텔레그램 `ds sync off|on|status` 가 안 먹음
- `scripts/tg-session.sh` write_ds_prompt: `ds` 로 시작하는 글은 모두 `bash $ds tg …` (= `ds.sh tg`) 로 간다. `cmds.sh tg` 로 가는 건 cmds · air 뿐이다.
- `node scripts/ds-core.mjs parse 'ds sync off'` → `help` (on · status 도 help)
- `HOME=<임시> SIM_DS_ACCESS=<임시> bash scripts/ds.sh tg --from 77 'ds sync off'` → "쓸 수 있는 말은 세 가지예요: ds on … ds status" · exit 0 → 동기화는 꺼지지 않음
- 제안: (a) ds.sh cmd_tg 와 ds-core parse 에 sync 를 넣는다(봇 재기동 불필요) 또는 (b) tg 지침에서 `ds sync` 를 cmds.sh 로 보낸다(재기동 필요). 어느 쪽이든 시험은 실제 경로로.

## 실제로 친 명령 · 종료 코드
환경: HOME=scratchpad 임시 · 가짜 bare 원격(main 의 ledger/plan.json 으로 씨앗) · GIT_ALLOW_PROTOCOL=file(GitHub 접근 원천 차단) · LEDGER_SYNC_GH=가짜 gh(echo OPEN) · relay worktree ~/projects/curiocity-relay-wts/R0-1217-AR (head 0ed0afa2b 로 detach)
`<base>` = `--remote <bare> --state-dir <임시> --channel-remote <없는 경로>`

| 명령 (`node scripts/ledger-sync.mjs …`) | 종료 | 원격 커밋 | state · ~/.hub-runner |
|---|---|---|---|
| `--help` | 0 | 1→1 | 안 생김 |
| `-h` | 0 | 1→1 | 안 생김 |
| `--state-dir` (값 없음) | 2 | 1→1 | 안 생김 |
| `<base> --help` | 0 | 1→1 | 안 생김 |
| `<base> -h` | 0 | 1→1 | 안 생김 |
| `<base> --dryrun` | 2 | 1→1 | 안 생김 |
| `<base> --hepl` | 2 | 1→1 | 안 생김 |
| `<base> --gh` (맨 끝) | 2 | 1→1 | 안 생김 |
| `<base> --work-dir --no-push` | 2 | 1→1 | 안 생김 |
| `<base> --no-push --dry-run x` | 2 | 1→1 | 안 생김 |
| 대조군 `<base> --no-push` | 0 | 1→1 | state 생김 · last.json result=committed |

(처음엔 zsh 가 `$B` 를 나누지 않아 `<base>` 경우가 "모르는 옵션: <base 통째>" 로 거절됐다. 이건 내 하네스 실수이고 PR 문제가 아니다. 그 시도도 실행 0이었고, bash 로 다시 돌린 결과가 위 표다.)

- `node --test scripts/__tests__/ledger-sync.test.mjs scripts/__tests__/cmds.test.mjs` → tests 50 · pass 50 · fail 0 · exit 0
- 망가뜨리기(worktree 에서 sed · 커밋 안 함 · `git checkout --` 로 원복, status 깨끗 확인): 모르는 옵션 거절 → `continue` → ledger-sync 29개 중 25 pass / 4 fail(parseArgs · --dryrun · --hepl · 대조군) · exit 1
- `bash scripts/cmds/cmds.sh --check` → "목록 23줄 = 함수 1:1" · exit 0
- `gh pr checks 338` → charter · dup-gate · ledger-check · sim-unit 4/4 pass
- `git merge-tree --write-tree origin/main 0ed0afa2b` → exit 0 (origin/main dc064eeeb 기준 충돌 없음)
- launchd plist `scripts/launchd/com.curiocity.ledger-sync.plist` 는 인자 없이 실행 → 정기 회차 동작은 바뀌지 않음
- Air 터미널 경로(cmds.sh ds_sync → ~/.peer-watch-relay/scripts/ds.sh sync → ledger-sync-install.sh) · 맥북프로 거부 · 미설치 안내 문구(가리키는 ledger-sync-install.sh 실제로 있음)는 시험과 코드를 읽어 맞다고 확인함. 실제 Air 에서는 **미검증**(금지 조항)

## nit 3 (막지 않음 · 이연)
1. `-` 로 시작하는 값은 "값 빠짐"이 됨
2. 같은 옵션이 두 번 오면 첫 값 대신 마지막 값을 씀
3. `--remote=URL` 형태는 거절됨(전에는 무시하고 기본 원격으로 진짜 실행 → 지금이 더 안전) · 사용법에 한 줄 적기 권장

## 요구 5 — "머지 뒤 오케 할 일" 의견
Air 터미널 install.sh 다시 돌리기는 맞다(install.sh 가 ~/.curiocity-cmds 에 파일을 복사함). 텔레그램은 blocker 때문에 지금 상태로는 재기동해도 먹지 않는다. 고칠 때 (a)면 재기동 불필요, (b)면 필요하다.

## 건드리지 않은 것
코드 수정 · 커밋 · push 0. relay ledger/** · ~/.peer-watch-relay · ~/.curiocity-cmds · launchd · 러너 폴더(fetch 와 worktree add 만) 무접촉. 진짜 동기화 0회. relay worktree 에 로컬 가지 R0-1217-AR 가 실수로 생겼지만 커밋 · push 는 없음(HEAD 는 PR head 로 detach).

## 이연 순증감
+3 (nit 3 새로 이연) − 0 (끝낸 이연) = **+3**
