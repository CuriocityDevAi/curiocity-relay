M3-1217-NA · relay #330 APPROVE · blocker 0 nit 5 · 범용 5항 통과 2/해당 2 (해당 없음 3) · 지난 blocker 풀림 2/2 · 본 head c7570e3c7c40420777f21ab59bba6587549b2009

쉬운 말 결론:
1. 앱 이름표가 붙었다. 접수 기록이 `intake/<앱>/<id>.json` 에 `app` 값과 함께 쓰이고, 감시 장치와 sim-reply 가 같은 앱 폴더를 쓴다. 코드에 앱 이름은 없고, 옛 평평한 자리도 읽는다.
2. 커밋이 줄었다. "살아 있음" 파일의 버전이 이제 감시 장치 스크립트 자체의 커밋이라, relay 에 다른 일감이 올라와도 30분 안에는 다시 커밋하지 않는다. 버전을 예전 방식으로 되돌리면 시험 2개가 빨강이 되는 것도 직접 확인했다.
3. 머지해도 된다. 시험 61/61 · 138/138, CI 3개 pass, 충돌 없음, 실채널 쓰기 0. nit 5개는 머지를 막지 않는다.

- 막힌 것: 없음. 본인 PR 이라 `--approve` 가 거절됐다(GraphQL "Can not approve your own pull request"). 그래서 COMMENT 리뷰 첫 줄에 `판정: APPROVE` 로 올렸다.
- PR 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/330#pullrequestreview-6386450798
  - 올리기 전 확인: repo `CuriocityDevAi/curiocity-relay` · number 330 · head c7570e3c7 를 두 번 확인했다.
  - 올린 뒤 확인: 상태 COMMENTED · commit_id c7570e3c7 · 주소에 `curiocity-relay/pull/330` 이 들어 있다.
- 워크트리: ~/projects/curiocity-relay-wts/M3-1217-NA (c7570e3c7 detach · 코드 수정 · 커밋 없음 · 망가뜨리기는 사본으로 되돌렸고 git status 깨끗)
- head: 시작할 때 c7570e3c7c40420777f21ab59bba6587549b2009 · 리뷰 올리기 직전에도 같음

## [REQ] 판정
1. **B1 풀림** ✅
   - `intakeRel(app,id,test)` = `intake/[_test/]<app>/<id>.json` 이다.
   - 이름표 순서: `appOf` = `app_id` → `app`, `itemApp`/`appIndex` → `cfg.defaultApp`(`SIM_WATCH_DEFAULT_APP` → `_unknown`).
   - `safeApp` 은 `../x` · `_test` · `a/b` · 빈 값 · null 을 버린다(시험 621줄).
   - 읽을 때 `readIntake` 가 새 자리 → 옛 자리 순서로 본다. 옛 자리 answered 는 새 자리로 1번만 옮기고, 다음 차례에는 prev 가 answered 라서 null 이 된다. 그래서 같은 답이 두 번 나가지 않는다.
   - sim-reply 는 `intakeAnswered(app, …)` 로 `--app` 폴더에 쓴다.
   - `--app` 은 `sim/apps/<id>` 이고, 채널 레코드의 `app_id` 는 `sim/core/shell/app.js:1134` 가 `config.id` 로 채운다. 그래서 두 쓰는 쪽이 같은 폴더를 쓴다.
2. **B2 풀림** ✅
   - `watchVersion` = 두 스크립트의 `git log -1`(git 밖이면 sha256).
   - 시험: relay sha 가 바뀌어도 version 은 그대로다. 5분 간격으로 25분까지 커밋 0, 30분에 1, 스크립트가 바뀌면 바로 1.
   - 단위 시험: 29분 false / 30분 true. 31분 시험은 따로 없지만 `>=` 라서 30분 시험이 더 빡빡하다(nit 1).
3. **nit 3 고침** ✅: `alertBucket` 은 push 뒤에만 기록 · 7일 정리는 상태가 있는 항목 전부 · 주석/usage/본문 고침.
4. **시험**: 아래 표.
5. **설치본 갱신 절**: 맞다. launchd 는 clone 안의 스크립트를 돌리고 peer-watch 가 5분마다 main 으로 맞추므로 plist 는 그대로 두고 다시 설치하지 않아도 된다. 바로 반영하는 3줄도 맞다.
6. **범용 5항**: 아래.

## 실제로 친 명령 · 종료 코드 · 합계 (로그 = /private/tmp/claude-501/s/023675109990/scratchpad/)
| 명령 | 종료 | 합계 | 로그 |
|---|---|---|---|
| `node --test scripts/__tests__/sim-channel-watch.test.mjs scripts/__tests__/sim-reply-intake.test.mjs` | 0 | 61/61 | unit.log |
| `node --test scripts/__tests__/sim-flow2-outbox/outbox.test.mjs` | 0 | 138/138 | outbox.log |
| 망가뜨리기 1: `watchVersion` 의 `log -1 -- WATCH_FILES` → `rev-parse --short HEAD` (sed · 사본으로 되돌림 · 커밋 없음) → watch 시험 | 1 | 55 중 2 실패 (B2 두 시험) | break.log |
| `SIM_WATCH_HOME=<scratch>/dry SIM_WATCH_LAUNCHD=skip node scripts/sim-channel-watch.mjs run --dry-run` | 0 | `(dry-run) channel push 안 함` · `_watch ok stage2@b3a355842` · 실채널 ls-remote 전후 beb40c486 같음 · state.json 없음 | dryrun.log |
| `bash scripts/sim-charter-check.sh --mode report` head / origin/main(cc0543524) | 0 / 0 | 36 / 36 | charter-head.log · charter-main.log |
| `gh pr checks 330` | 0 | charter · dup-gate · sim-unit pass | — |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 | — |
| 더한 줄 grep `meros\|pos-cd\|todoboss\|careagent\|wing\|/store/\|/admin/` | — | 0줄 | — |
| `gh pr review 330 --approve` → `--comment` | 거절 → 0 | 리뷰 6386450798 | review.md |

## 설계심 범용 5항
1. intake app 필드: **통과**: `app` 필드 · `intake/<app>/<id>.json` · `app_id` → 기본값 · 앱 이름이 코드에 박히지 않음
2. 레인 수 무관: 해당 없음 (화면 없음)
3. whereOf 레인 3개: 해당 없음
4. 단계 사진 레인 무관: 해당 없음
5. 앱 이름 · 경로 금지: **통과**: 헌장 36 = main 36 · 더한 줄에 앱 이름 · POS 경로 없음

## nit (머지를 막지 않음)
1. 30분 경계 시험에 31분 사례가 없다(29 / 30 으로 대신하며, 30이 더 빡빡하다).
2. 옛 자리 답을 새 자리로 옮기는 시험에 "다음 차례 커밋 0" 어설션이 없다(코드로는 1번만 쓴다).
3. sim-reply `--app` 검사 `/^[\w-]+$/` 가 `_` 로 시작하는 값을 막지 않는다(앱 설정이 있어야 해서 실제로는 안전) → `safeApp` 과 맞추면 좋다.
4. `migrateIntake` 의 `state:null` 항목은 claim 이 끝내 안 움직이면 상태 파일에 영원히 남는다.
5. 감시 장치 상태가 이미 answered 이고 채널 옛 자리에만 answered 가 있는 항목은 새 자리로 옮기지 않는다(읽는 쪽이 옛 자리도 읽으므로 화면 영향 없음).

## 선택지 · 채택 · 이유
- 판정을 올리는 길: A `--approve` / B COMMENT + 첫 줄 판정 → A 가 본인 PR 이라 거절돼서 **B** (발부문 규칙대로)
- 망가뜨리기 대상: A 30분 상수 / B version 을 relay HEAD 로 → **B**: [REQ] 지정이고 B2 의 원인을 그대로 되살리는 망가뜨리기다

## 미검증
- 실채널에 실제로 push 하는 것(시험 규칙상 안 함) · E 화면이 `intake/<app>/` 을 실제로 읽는지(E · U1 몫)

## 이연 순증감
새로 미룬 것 0(nit 5개는 리뷰에만 적음 · 일감으로 내지 않음) − 끝낸 미룬 것 0 = **0**
