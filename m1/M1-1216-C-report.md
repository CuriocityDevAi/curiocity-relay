M1-1216-C · 착지 · 설계심 채널 감시 장치(새 실패 케이스·말풍선 → 허브 일감 자동 발부) relay PR #309 · 시험 25/25 · 끝에서 끝까지 확인

**쉬운 말 결론**
1. 2분마다 설계심 채널을 보고, Kyu 가 새로 보낸 실패 케이스·말풍선을 정해진 모양의 허브 일감(화면 제안 2개 / 원인 진단)으로 바꿔 쉬는 허브 큐에 넣는 장치를 만들었다. 끄는 법은 `ds watch off` · OFF 파일 · `launchctl unload` 세 가지.
2. 가짜 채널·가짜 relay 로 돌려 보니 새 것 3건 → 일감 3개 · 접수 기록 · 상태 파일이 생겼고, 다시 돌리면 아무것도 안 생겼고, 꺼 두면 채널도 안 읽었다. 처음 켤 때 옛것(c268 포함)은 일감을 만들지 않는다.
3. 머지 뒤 남은 일 = Air 에 실제로 설치하는 일감 1개(`bash scripts/sim-channel-watch-install.sh --load` 후 첫 2회 로그 확인). 이번엔 설치·실제 채널/relay 쓰기를 하지 않았다.

## PR
- https://github.com/CuriocityDevAi/curiocity-relay/pull/309 (가지 `M1-1216-C` · 커밋 `3830763bb` · 머지 안 함)
- 파일: `scripts/sim-channel-watch.mjs`(신규) · `scripts/sim-watch-templates/{head,fail-proposal,diagnose,tail}.md`(신규) · `scripts/launchd/com.curiocity.sim-channel-watch.plist`(신규) · `scripts/sim-channel-watch-install.sh`(신규 · plan-drift-install 과 같은 방식 · `--load`/`--remove`) · `scripts/ds.sh`(watch 하위 명령 3줄) · `scripts/__tests__/sim-channel-watch.test.mjs`(신규)
- 안 건드림: `scripts/hub-runner.mjs` · `sim/core/**`(`maskPhones` import 만) · `ledger/plan.json` · 채널 리포 · 실제 queue/ledger · launchd 설치

## [REQ] 1 — 현재 구조 (채널 `ba75d67` 기준)
- 채널 커밋 `ba75d67` "fail: FC-20261217-0231-c268 말풍선 1" (sim-air-bot · 2026-12-16 19:31:59Z) = 4파일: `fails/FC-20261217-0231-c268/case.json` · `fails/FC-…/trace.jsonl` · `bubbles/BB-20261217-0231-5e5e.json` · 말풍선 사진 `.webp`
- case.json: `id · status · state(sent) · at · path_id · name · flow · version{fork,storeport,relay} · want_proposal · bubbles[{id,kind,text,expected,want_proposal,step,where,screen_id,targets}]`
- bubble json: `text`(문제) · `expected`(바라는 것) · `want_proposal`(true = "화면 제안 받기", false = "이슈만") · `fail_case_id` · `testid[]` · `step_id` · `path_id`
- 말풍선만 커밋 = "bubble: BB-… <단계>" · `bubbles/BB-….json` 1개 (fail_case_id 없음) · 테스트용은 `bubbles/_test/`
- ds.sh 는 `SIM_AO_SOURCE_ONLY` 로 sim-always-on.sh 를 읽어 채널 체크아웃 `$AO_HOME/channel`(=~/curiocity-live/sim-always-on/channel) 을 씀 → 감시 장치는 이걸 건드리지 않고 전용 clone 사용
- launchd 방식 = `scripts/launchd/*.plist` + `__HOME__` 치환 설치 스크립트 · 실행 코드는 `~/.peer-watch-relay`(peer-watch 가 5분마다 origin/main 으로 reset)
- runner-status `all.json`: `hubs.<h>.current`(돌고 있는 일감 id 또는 null) · `last_activity` · `poll_ms` 30000
- 큐 = `queue/<hub>/<ID>.md` · 러너 pickNext = claim(`status/claims/<ID>.json`) 없음 또는 `issued` 인 것 · ID = `<HUB>-<MMDD>-<알파벳>`

## 실제로 친 명령 · 종료 코드
| 명령 | 결과 |
|---|---|
| `node --test scripts/__tests__/sim-channel-watch.test.mjs` | exit 0 · **25 pass / 0 fail** (첫 판 24/24 → 깨진 시각 시험 추가 후 25/25) |
| `node --test scripts/__tests__/ds.test.mjs` (ds.sh 수정 뒤 회귀) | exit 0 · 26 pass / 0 fail |
| `plutil -lint scripts/launchd/com.curiocity.sim-channel-watch.plist` | OK |
| `bash <scratchpad>/e2e.sh $PWD` (끝에서 끝까지) | exit 0 · 첫 판은 가짜 데이터의 깨진 시각(`03:1-:00Z`)으로 `Invalid time value` 실패 → 스크립트가 깨진 시각을 견디게 고치고(시험 추가) 재실행 통과 |
| `gh pr create …` | #309 OPEN |

## 끝에서 끝까지 (가짜 채널 bare + 가짜 relay bare · 실제 CLI)
- 로그 전문 = PR #309 본문 `<details>` · 원본 `/private/tmp/claude-501/s/297545106733/scratchpad/e2e.log` (임시 폴더 — 지워질 수 있음, PR 본문이 정본)
- 1회차(처음 켜기): "채널의 2개를 '본 것'으로 표시 · 일감 0건" (c268 + 5e5e)
- FC 2건(화면 제안 1 · 이슈만 1) + 말풍선만 1건 커밋 → 2회차: `M0-1217-A`(m0 · 화면 제안) · `M2-1217-B`(m2 · 이슈만 · 기존 A 다음) · `M1-1217-A`(m1 · 말풍선만) — relay 커밋 1개 · `ledger/sim-watch-log.md` 3줄 · state.json seen/issued 기록
- 3회차: "새 항목 없음" · relay 커밋 수 2 → 2
- `ds watch off` → 새 말풍선 커밋 → run: "꺼져 있음(OFF)" · 채널 clone HEAD 그대로 · relay 커밋 수 그대로 · status "꺼짐"
- `ds watch on` → run: `M0-1217-B` 1건 · status "마지막 만든 일감: M0-1217-B · 지난 1시간 4건"

## 2단계 자리 제안 요약 (PR 본문에 상세)
- 채널 `intake/<FC|BB id>.json` 한 파일 덮어쓰기: `{id, task, hub, state: received|working|answered|blocked, at{…}, answer{kind, ref}}`
- received = 감시 장치(일감 push 직후) · working/blocked = relay claim 보고 감시 장치가 · answered = sim-reply.mjs 또는 claim done · 커밋 `intake: <id> <state> <task>`

## 선택지 · 채택 · 이유 (PR 본문 표의 요약)
- 채널/relay 는 감시 장치 전용 clone(`~/.hub-runner/sim-watch/{channel,relay}`) — 서버 체크아웃·러너 폴더를 건드리지 않기 위해
- 새 것 찾기 = 파일 기준(커밋 메시지 아님) · 멱등 = 잠금 + push 성공 뒤 상태 기록 + relay 접수 기록 재확인
- ID = 그 날(WIB) 최대 알파벳 다음

## 미검증
- launchd 안에서 실제 GitHub 채널 clone · relay main push(자격 증명) — 설치 일감에서 확인
- 실제 채널(비공개)·실제 relay 로의 실행 — 금지 조건이라 안 돌림

## 이연 순증감: +3
- 새로 미룸 3: ① Air launchd 설치 일감(머지 뒤 오케) ② 2단계 채널 상태 쓰기(`intake/`) ③ 텔레그램 `ds watch off`(지금 `ds tg` 는 on/off/status 만 · ds-core.mjs 수정은 이번 범위 밖 — 여행 중엔 ssh 로 `ds watch off`)
- 이번에 끝낸 미룬 것 0
