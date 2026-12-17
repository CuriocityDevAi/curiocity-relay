M2-1217-AI · relay PR #338 · --help/-h 실행 0 · 모르는 옵션 exit 2 · ds sync 위임 · 시험 50/50 · head 0ed0afa2b

## 쉬운 말 결론
1. 원장 자동 동기화에 `--help`·`-h` 를 치면 이제 사용법만 보여 주고 끝납니다. 진짜 동기화는 돌지 않습니다(지난번 H-1217-04 를 닫아 버린 사고의 원인).
2. 철자가 틀린 옵션(`--dryrun`·`--hepl`)이나 값이 빠진 옵션은 오류 한 줄과 사용법을 찍고 종료 코드 2로 끝나며, 아무것도 하지 않습니다.
3. `ds sync off|on|status` 가 Air 터미널과 텔레그램에서 먹습니다. 단, Air 터미널 쪽은 머지 뒤 cmds 설치를 한 번 다시 돌려야 합니다(아래).

## 한 일
- 리포 curiocity-relay · 가지 `M2-1217-AI` (origin/main df29ff00c 에서) · 워크트리 `~/projects/curiocity-relay-wts/M2-1217-AI` · PR https://github.com/CuriocityDevAi/curiocity-relay/pull/338 (머지 안 함)
- `scripts/ledger-sync.mjs`: `parseArgs` 추가(아는 옵션 표 = 값 옵션 6개 · 깃발 4개). `--help`/`-h` 는 사용법만 찍고 exit 0. 모르는 옵션이나 값 빠짐은 stderr 에 한 줄 + 사용법을 찍고 exit 2. 두 경우 모두 runOnce 를 부르지 않으므로 mkdir·clone·push 가 없음. 아는 옵션의 동작은 전과 같음(대조군 시험). 머리 주석과 사용법 문자열도 갱신.
- `scripts/cmds/cmds.sh`: `ds_sync` 를 `~/.peer-watch-relay/scripts/ds.sh sync <인자>` 로 넘김(ds_watch 와 같은 모양). 사본이 없으면 설치 안내 한 줄을 찍고 종료 1. `do_ds_sync_on/off/status` 추가.
- `scripts/cmds/commands.txt`: 3줄 추가(자리 = air telegram).
- `scripts/__tests__/ledger-sync.test.mjs`: parseArgs 단위 시험 1개. CLI 7경우(--help · -h · --help 만(HOME=임시) · --dryrun · --hepl · 맨 끝 --gh · `--work-dir --no-push`)마다 종료 코드, 가짜 bare 원격 커밋 0, state 폴더 안 생김, 기본 ~/.hub-runner 안 생김을 확인. 대조군 1개(아는 옵션 + --no-push 면 실제로 돌고 last.json=committed · 원격 커밋 0).
- `scripts/__tests__/cmds.test.mjs`: ds sync 시험 4개(Air 위임과 종료 코드 전달 · 텔레그램 tg 분기와 허용 밖 차단 · 미설치 안내와 맥북프로 거부 · 안내 문구가 가리키는 길이 실제로 있는지). 기존 텔레그램 시험의 ds 줄 필터에서 sync 를 제외.
- `docs/cmds.md`: `ds sync` 3줄.

## 실측
| 명령 | 종료 | 결과 |
|---|---|---|
| `node --test scripts/__tests__/ledger-sync.test.mjs scripts/__tests__/cmds.test.mjs` | 0 | tests 50 · pass 50 · fail 0 |
| `node --test scripts/__tests__/ledger-sync.test.mjs` | 0 | 29/29 |
| `node --test scripts/__tests__/cmds.test.mjs` | 0 | 21/21 |
| `bash scripts/cmds/cmds.sh --check` | 0 | 목록 23줄 = 함수 1:1 |
| 망가뜨리기(scratch · 커밋 안 함): `return { error: 모르는 옵션 }` → `continue` | 1 | 25 pass / 4 fail (parseArgs · --dryrun · --hepl · suite) → 원복하니 29/29 |
| 진짜 동기화 | — | 0회. 시험은 모두 HOME=임시 · 가짜 bare 원격 · --no-push. `~/.hub-runner/ledger-sync/last.json` 07:21:44Z 는 launchd 정기 회차(`~/.peer-watch-relay` 스크립트)이고 내 시험과 무관 |

## 선택지 · 채택 · 이유
- A = `node:util parseArgs(strict)` · B = 직접 만든 옵션 표 → **B 채택**. 값 자리에 옵션(`--work-dir --no-push`)이 오는 경우를 "값 빠짐"으로 잡고, 오류 문구를 한국어 한 줄로 고정하려고.
- `ds sync` 가 먹는 자리 = air telegram (ds watch 는 air 만). 요구 2 가 텔레그램 `ds sync off` 를 명시했기 때문.

## 요구 4 확인 (안내 문구)
plist(`com.curiocity.ledger-sync.plist` 5줄 "끄기 = ds sync off"), ledger-sync-install.sh(21 · 27 · 44줄), ledger-sync.mjs(12 · 209줄)의 `ds sync …` 는 머지와 cmds 재설치 뒤 실제로 먹는 명령이 됨. 텔레그램 쪽은 머지 뒤 바로 맞음. 고칠 문구는 없음.

## 머지 뒤 오케 할 일 (Air)
- `~/.peer-watch-relay`: peer-watch 가 회차마다 main 으로 reset(peer-watch.mjs 250~251줄) → ledger-sync 고침은 **다시 설치할 필요 없음**.
- 텔레그램: `~/curiocity-live/sim-always-on/relay` 사본의 cmds.sh 를 씀. 이 사본도 main 을 따라감(작성 시점에 2분 전 갱신 실측). 봇 세션 재기동이 필요 없는지는 **미검증**.
- Air 터미널 `ds` (`~/.curiocity-cmds`): **install.sh 를 다시 돌려야 함** — `curl -fsSL https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/main/scripts/cmds/install.sh | bash -s air && exec zsh`

## 건드리지 않은 것
`scripts/ds.sh` · `scripts/sim-channel-watch.mjs` · `ledger/**` · `scripts/ledger-sync-install.sh` · Air 설치본 · launchd · 러너 폴더.

## 이연 순증감
새로 미룬 것 0 − 끝낸 이연 2 (M2-1217-AG 발견 1: 모르는 플래그로 실행 · 발견 2: ds sync 위임) = **−2**. AG 발견 3(커밋 잡음)은 범위 밖이라 그대로 남음.
미검증: 텔레그램 봇 세션 재기동 필요 여부 (위).
