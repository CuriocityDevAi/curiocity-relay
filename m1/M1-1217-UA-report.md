M1-1217-UA · 착지 · relay PR #330 · intake app 자리 있음 · _watch 커밋 간격 30분 · 새 head c7570e3c7

쉬운 말 결론:
1. 접수 기록에 어느 앱 것인지 이름표(`app`)가 붙고 앱마다 폴더가 나뉜다(`intake/<app>/<id>.json`). 그래서 CareAgent · Wing · Todoboss 를 붙여도 섞이지 않는다. 코드에 앱 이름은 넣지 않았고, 옛 평평한 자리도 계속 읽는다.
2. "살아 있음" 파일은 이제 정말 30분마다만 커밋된다. 버전 값을 relay main sha 대신 감시 장치 스크립트의 마지막 커밋으로 바꿨다. 하루 커밋이 약 288개에서 48개로 준다.
3. 리뷰 nit 3개도 고쳤다. 시험은 61/61 초록, CI 3개 pass. 남은 일은 화면 쪽(E #331 · U1)이 새 자리를 읽고 멈춤 문턱을 10분에서 35분으로 바꾸는 것이다. PR 본문에 적어 두었다.

- 막힌 것: 없음
- 가지: `M1-1217-TA`(PR #330)에 이어서 push 함(새 PR 없음 · 머지 안 함) · 워크트리 ~/projects/curiocity-relay-wts/M1-1217-UA(로컬 가지 M1-1217-UA-work → `HEAD:M1-1217-TA`)
- 커밋: b3a355842 fix(sim-watch) M1-1217-UA … · c7570e3c7 Merge origin/main(충돌 없음)
- 건드린 파일: scripts/sim-channel-watch.mjs · scripts/sim-reply.mjs · scripts/__tests__/sim-channel-watch.test.mjs · scripts/__tests__/sim-reply-intake.test.mjs · PR #330 본문 (고정 머리 목록 안)

## 바뀐 것
- B1: `intakeRel(app, id, test)` → `intake/[_test/]<app>/<id>.json` · `normIntake` · `intakeNext` 에 `app` · 이름표 = `app_id` → `app` → `cfg.defaultApp`(`SIM_WATCH_DEFAULT_APP` · 없으면 `_unknown`) · `safeApp` 은 폴더로 못 쓰는 값(`..` · `/` · `_` 로 시작)을 버림 · `readIntake` 는 새 자리 → 옛 자리 순서로 읽음(옛 자리만 answered 면 그것을 씀. 감시 장치가 새 자리로 옮겨 적음) · 이름표 없이 남은 st.intake 항목은 채널 레코드(`appIndex`)로 채움 · sim-reply `intakeAnswered(app, …)` 는 `--app` 을 씀 · `_watch.json` 자리는 그대로(앱과 무관한 감시 장치 한 대의 기록)
- B2: `watchVersion(dir)` = `git log -1 --format=%h -- sim-channel-watch.mjs sim-reply.mjs` · git 밖이면 두 파일의 sha256 · `channelSync` 의 `version` 옵션(시험에서 넣을 수 있게)
- nit 1: `issue()` 는 push 가 성공한 뒤에만 `st.alerted` 를 바꿈 · nit 2: state 가 있는 항목은 모두 마지막 상태 시각 기준 7일 뒤 정리(received 포함 · state:null 은 남김) · nit 3: 주석 · PR 본문 · usage 문구
- 덤: sim-reply 가 `build_sources` · `apps` 가 없는 앱 설정에서도 죽지 않음(`?? {}`). 다른 앱 `--app` 시험을 하다 찾음

## 실제로 친 명령 · 종료 코드 · 합계 (로그 = /private/tmp/claude-501/s/509027608021/scratchpad/ua/)
| 명령 | 종료 | 합계 | 로그 |
|---|---|---|---|
| `node --test scripts/__tests__/sim-channel-watch.test.mjs scripts/__tests__/sim-reply-intake.test.mjs` (main 맞춘 뒤) | 0 | 61/61 | unit2.log |
| `node --test scripts/__tests__/sim-flow2-outbox/outbox.test.mjs` | 0 | 138/138 | outbox2.log |
| 망가뜨리기 1: `intakeRel` 에서 app 빼기(sed · 사본으로 되돌림 · cmp 확인 · 커밋 없음) | 1 | 55 중 8 실패 | break1.log |
| 망가뜨리기 2: version 을 `rev-parse --short HEAD` 로 되돌림(같은 방식) | 1 | 55 중 2 실패(B2 시험 2개) | break2.log |
| `SIM_WATCH_HOME=<scratch>/dry SIM_WATCH_LAUNCHD=skip node scripts/sim-channel-watch.mjs run --dry-run` | 0 | `(dry-run) channel push 안 함` · 실채널 ls-remote `beb40c486` = clone origin/main · state.json 없음 | dryrun.log |
| `bash scripts/sim-charter-check.sh --mode report` head / origin/main | 0 / 0 | 36 / 36 | charter.log |
| `git merge origin/main` | 0 | 충돌 없음 | — |
| `git push origin HEAD:M1-1217-TA` | 0 | c0dcd061d → c7570e3c7 | — |
| `gh pr edit 330 --body-file …` | 0 | "R0-1217-AL 고침" 절 · E 10분→35분 줄 · 읽는 쪽 따라올 것(E · U1) | body2.md |
| `gh pr checks 330` | 0 | charter · dup-gate · sim-unit pass | — |

## 선택지 · 채택 · 이유
- version: A 스크립트 마지막 커밋 / B 파일 해시 → A 를 쓰고 git 밖이면 B. 사람이 읽을 수 있는 id 이고, 설치본은 git clone 이라 늘 A 가 된다.
- sim-reply 의 앱: A `--app` / B 채널 레코드 → A. 리뷰 권장이고, B 를 하려면 publish(`sim/**`)가 경로를 정하는 순서를 바꿔야 한다. 섞인 판은 감시 장치가 옛 자리의 answered 를 새 자리로 옮겨 적어 메운다.
- 이름표 단위: 항목(일감)마다. FC 와 딸린 말풍선이 같은 앱 폴더에 들어간다.

## 미검증
- 실채널에 실제로 push 하는 것(시험 규칙상 안 함) · E 화면이 새 `intake/<app>/` 자리를 읽는지(E · U1 몫)

## 이연 순증감
새로 미룬 것 1(읽는 쪽 E · U1 이 `intake/<app>/` 자리를 따라오기. PR 본문에 적음) − 끝낸 미룬 것 0 = **+1**
(E 문턱 10→35분은 #330 에 이미 적혀 있던 E 리뷰 몫이라 새로 미룬 것에 넣지 않음)
