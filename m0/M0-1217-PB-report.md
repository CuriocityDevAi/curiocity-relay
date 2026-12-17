M0-1217-PB · 착지 · relay PR #334 · 설계심 범용화 U1 채널 앱별 분리
- 이제 설계심이 저장하는 말풍선 · 길 · 실패 케이스에 "어느 앱 것인지"가 붙는다. 저장 위치도 앱별로 나눌 수 있게 됐지만, 스위치는 아직 꺼 두었다. 그래서 지금 화면에는 바뀌는 것이 없다.
- 옛 기록을 앱 자리로 옮기는 스크립트도 만들었다. 실채널 사본으로 시험해 보니 117개가 충돌 없이 옮겨졌고, 옮긴 뒤에도 목록 수가 그대로였다. 실채널에는 아직 돌리지 않았다.
- 같은 파일을 고치는 E PR(#331)이 아직 머지되지 않아 이 PR은 draft로 두었다. E가 머지되면 rebase 하고 draft를 해제해야 한다. 미리 합쳐 보니 충돌은 시험 바닥 값 파일 1줄뿐이었다.

channel.mjs 는 main 기준으로 이미 고쳤다(지시에 있던 "미착수"는 아님). 근거: E 가 channel.mjs 에서 바꾼 것은 readIntake 함수 하나를 더한 것뿐이고, 그 함수는 channelFile 로 자리를 찾는다. 로컬에서 시험 삼아 합쳐 보니(push 안 함) 자동 병합됐고, intake/serve-intake/channel-app 시험 20/20 이 통과했으며, readIntake 가 `intake/<앱>/` 과 `intake/` 를 둘 다 읽었다. E 머지 뒤 오케가 할 일: 이 가지를 rebase(floor 값은 두 쪽 시험 수의 합) → draft 해제.

## 시작 상태
- 13:02 WIB · `gh pr list --repo CuriocityDevAi/curiocity-relay --head M0-1217-PA --state all` → #331 **OPEN** (13:45 에도 OPEN)
- 기준 main `87cfaf757` · 가지 `M0-1217-PB` · 워크트리 `~/projects/curiocity-relay-wts/M0-1217-PB`
- 커밋: `47ac4aee2`(이관 스크립트 + 시험) · `25b44270f`(채널 앱 자리 + 재생기 거름) · push 완료 · PR #334 draft

## 실측 (명령 · 종료 코드 · 합계) — 로그 `~/.hub-runner/logs/M0-1217-PB/`
| 확인 | 명령 | 종료 · 합계 | 로그 |
|---|---|---|---|
| 단위 전체 | `cd sim && npm run test:unit` | 0 · 초록 · 파일 36 · 돈 시험 358 (바닥 341 → 358) | unit1.log |
| 새 단위 | `node --test sim/core/store/__tests__/channel-app.test.mjs` | 0 · 10/10 | (unit1 안) |
| 새 단위 | `node --test sim/core/replay/__tests__/select-app.test.mjs` | 0 · 5/5 | (unit1 안) |
| 새 단위(sim-unit 밖) | `node --test scripts/__tests__/sim-channel-migrate-app.test.mjs` | 0 · 6/6 | 대화 출력 |
| outbox · fail-case 단위 | `node --test scripts/__tests__/sim-flow2-outbox/outbox.test.mjs scripts/__tests__/sim-flow2-fail-case/fail-case.test.mjs` | 0 · 157/157 | 대화 출력 |
| e2e library | `playwright test -c scripts/__tests__/sim-flow2-library/playwright.config.mjs` | 1 · 17 통과 · 1 실패(**허브 백엔드 동시 상한 3 초과** = 환경) → 그 1건(`:509`) 단독 재실행 0 · 1/1(재생기 초록 1) | e2e-library.log · e2e-library-509.log |
| e2e fail-case | `… sim-flow2-fail-case/playwright.config.mjs` | 0 · 12 통과 | e2e-fail-case.log |
| e2e reply | `… sim-flow2-reply/playwright.config.mjs` | 0 · 12 통과 · 2 건너뜀(기존 skip) | e2e-reply.log |
| 재생기 길 수 | 실채널 읽기 전용 얕은 clone → `selectPaths` main vs 가지(app 거름) | main 2(ready 2) = 가지 2(ready 2) · 같은 id | select-count.log |
| run.mjs | `node sim/core/replay/run.mjs --app meros-pos-cd --channel <빈 임시 채널>` | 0 · 승인된 길 0 | run-empty.log |
| run.mjs 다른 앱 길 | `… --channel <app_id=other-app 길> --paths x` | 2 · "다른 앱 길: x(other-app)" | run-other.log |
| 이관 dry-run | `node scripts/sim-channel-migrate-app.mjs --app meros-pos-cd --dir <실채널 사본>` | 0 · 옮길 것 117 · app_id 113 · 충돌 0 · HEAD/작업트리 그대로 (`--test`: 9 · 건너뜀 3 = `_` 시작 시험 찌꺼기) | migrate-dryrun.log |
| 이관 --apply | 사본의 사본(origin 끊음 · push 불가)에서 `--apply` 2번 | 커밋 1 → 2번째 "옮길 것 0" · 이관 전/후 말풍선 109 · 승인 2 · 실패 2 · 재생 길 2 같음 | 대화 출력 |
| 망가뜨리기(scratch · 커밋 안 함) | select.mjs 의 app 거름 제거 / channel.mjs `ownedBy` 를 늘 참으로 | select-app 3개 빨강 · channel-app 3개 빨강 → 되돌린 뒤 15/15 | break.log |
| 헌장 | `bash scripts/sim-charter-check.sh --mode report` | 0 · 합계 36 (main 36) — 처음 37(새 시험의 레인 이름 `'pos'` = A4) → `'lane-1'` 로 고친 뒤 36 | charter-main.log · charter-branch.log(고치기 전) |
| 겹침 | `git merge-tree --write-tree origin/main HEAD` | 0 · 충돌 없음 · E 가지와는 floor 1줄 충돌 | — |
| PR CI | `gh pr checks 334` | charter · dup-gate · sim-unit 모두 pass | — |
| E 병합본 intake | 로컬 시험 병합 → `readIntake` | `intake/<앱>/` + `intake/` 둘 다 읽음 | intake-merged.log |

## 선택지 · 채택 · 이유
- `_test` 자리: `<종류>/<앱>/_test/` 와 `<종류>/_test/<앱>/` 중 **앞의 것을 골랐다**. 앱 자리 하나에 그 앱의 진짜 기록과 시험 기록이 다 들어가므로 이관이나 지우기를 앱 단위로 한 번에 할 수 있다.
- 스위치를 켠 뒤 옛 자리에 있던 기록을 고칠 때는 **원래 자리에서 고친다**. channelRel 이 읽기와 쓰기에 같은 자리를 돌려주므로 library · promote · replies 를 고치지 않아도 커밋 자리가 맞는다. 옮기는 일은 이관 스크립트 한 곳에서만 한다.
- legacy_flat 은 `selectPaths({ app, legacyFlat })` 로 따로 넘긴다. 설정의 `channel` 칸은 `replay` 칸(rules) 밖에 있기 때문이다.

## 주인 범위 밖 1줄 (PR 본문에도 적음)
- `sim/core/build/__tests__/serve-merge-send.test.mjs` 의 시험 앱 설정에 `channel: { legacy_flat: true }` 를 더했다. 이 시험 앱은 옛 평평한 자리에 말풍선을 심는데, 새 규칙(REQ 3)대로라면 그 말풍선이 안 보여 4건이 빨강이 됐다. 동작 코드는 건드리지 않았다.

## 따라와야 할 읽는 쪽 목록 (고치지 않음)
| 파일:줄 | 지금 | 따라올 것 |
|---|---|---|
| scripts/sim-channel-watch.mjs:61-71 | `fails/` · `bubbles/` 평평한 자리만 읽음 | `<종류>/<앱>/` 도 읽기 · intake 를 `intake/<앱>/` 에 쓰기 |
| scripts/sim-reply.mjs:27 → sim/core/store/outbox.mjs:317-335 | 자체 `rel()` 로 replies · proposals · merges · bubbles · picks 의 옛 자리만 씀 | channelRel / setChannelApp 쓰기 |
| sim/core/replay/fail-case.mjs:173-190 (selectCases) | 옛 자리만 · app 거름 없음 (run.mjs 는 이미 app 을 넘김) | pathDirs 처럼 두 자리 + 거름 |
| sim/core/store/library.mjs:42 · 114-115 · 121 | `names(channelFile(top))` 로 폴더 하나만 나열 | 스위치 켠 뒤 두 자리 나열 |
| sim/core/store/promote.mjs:105 | `channelFile('paths')` 하나만 나열 | 같음 |
| sim/core/store/merges.mjs:28 | `channelFile('merges')` 하나만 나열 | 같음 |
| scripts/ledger-sync.mjs:156 | `proposals/<BB>` | `proposals/<앱>/<BB>` 도 |
| storeport · fork sim-replay (run.mjs 경유) | 옛 자리 + meros legacy_flat | 할 것 없음 (길 2개 그대로) |

## 머지 뒤 오케 할 일
1. E(#331) 머지 → 이 가지 `git rebase origin/main`(floor 값은 합) → draft 해제 → R0
2. 읽는 쪽 따라오기 일감 발부 (위 표)
3. 실채널에서 차례대로: `node scripts/sim-channel-migrate-app.mjs --app meros-pos-cd --dir <clone>`(dry-run · 충돌 0) → `… --apply` → `… --test --apply` → 사람이 `git -C <clone> push origin HEAD` → 상시 서버 env `SIM_CHANNEL_LAYOUT=app` 넣고 재기동
- 실기 확인: Kyu 화면 변화 없음. Air 설계심의 사이드바 경로 목록 수와 말풍선 목록이 머지 전과 같으면 정상.

## 미검증
- `sim-flow2-outbox` e2e 는 없다(단위 outbox.test.mjs 만 있고 그것은 통과).
- 이관 스크립트 시험은 sim-unit(`cd sim` 의 glob) 밖이라 CI 가 돌리지 않는다. 손으로만 돌렸다.
- 실채널 `--apply` 는 지시대로 돌리지 않았다.

## 이연 순증감
- 이번에 새로 미룬 것 4: ① 읽는 쪽 따라오기(watch · outbox/sim-reply · selectCases · 나열 3곳 · ledger-sync) ② E 머지 뒤 rebase + draft 해제 ③ 이관 시험의 CI 편입 ④ 실채널 이관 + 스위치 켜기
- 이번에 끝낸 미룬 것 1: held "설계심 범용화 U1"
- **순증감 +3**
