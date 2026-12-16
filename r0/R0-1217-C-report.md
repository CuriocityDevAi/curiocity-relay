R0-1217-C · relay #311 APPROVE · #313 APPROVE · #271 APPROVE · blocker 합 0 · 본 head 091ec533662f / 814b48ee12c6 / 05b8d4f40be2

**쉬운 말 결론**
1. 머지해도 남의 프로세스와 돌던 일감은 안전하다. 끊긴 일감이 띄운 것만 꺼졌고, 상시 서버 흉내 · 다른 일감 · 러너 자신은 살아 있었다. 러너는 모든 허브가 쉴 때만 새 코드로 바뀌므로 돌던 일감은 끊기지 않는다.
2. 되돌리는 법은 가짜 relay 에서 따라 해 보니 된다. 머지를 되돌리면 러너 파일이 main 과 바이트까지 같아지고, 러너가 그 변화를 알아채며, 점검(preflight 33종)도 통과했다. 실제 launchd 재시작과 실제 `gh pr revert` 는 돌려 보지 않았다(미검증).
3. 머지 순서는 #313 → #311 → #271 을 권한다. 하나씩 머지하고 매번 러너가 새 코드로 바뀐 걸 확인한 뒤 다음으로 간다. #271 은 pull 경로 자체를 바꾸므로 마지막에 따로 머지한다. pull 이 깨지면 revert 도 러너에 도착하지 않기 때문이다.

---

## PR 리뷰 주소 (리포 `CuriocityDevAi/curiocity-relay` · 번호 두 번 확인 · 올린 뒤 API 로 다시 확인)
| PR | 리뷰 | 종류 | 리뷰 commit | 첫 줄 |
|---|---|---|---|---|
| #311 | https://github.com/CuriocityDevAi/curiocity-relay/pull/311#pullrequestreview-6380580023 | COMMENT(같은 계정) | 091ec533662f | 판정: APPROVE |
| #313 | https://github.com/CuriocityDevAi/curiocity-relay/pull/313#pullrequestreview-6380580476 | COMMENT | 814b48ee12c6 | 판정: APPROVE |
| #271 | https://github.com/CuriocityDevAi/curiocity-relay/pull/271#pullrequestreview-6380580852 | COMMENT | 05b8d4f40be2 | 판정: APPROVE |

시작할 때 본 head(`gh pr view`)는 발부와 같았다: 311 `091ec533662f` · 313 `814b48ee12c6` · 271 `05b8d4f40be2`. 올리기 직전에 다시 봐도 같았다.

## 1. #311 재현 표 (임시 HOME · PR 사본과 세 PR 합친 사본 · 실제 `ps -AwwE` · 실제 `process.kill(-pgid)`)
| 무리 | 구성 | 생존 |
|---|---|---|
| (가) 일감 A 자식 · 손자 | 가짜 claude(node, 새 그룹) → 새 그룹 sh → 서버 & · 재생기(sh→node) & 뒤 sh 종료 | **4/4 사라짐** |
| (나) 가짜 상시 서버 | 실제 8094/8095 와 같은 구조(고아 bash → bash 리더 → node 2개) · 표시 없음 | 2/2 살아 있음 |
| (다) 다른 일감 B | (가)와 같은 구조 · 다른 ID | 4/4 살아 있음 |
| (라) 러너 그룹 안의 표시 A 자식 | | 살아 있음(`own-or-init` 건너뜀) |
| 러너 자신 | | 살아 있음 |
| (마) 일감 A 가 직접 띄운 상시 서버 흉내(표시 A · SIM_PORT=8094) | | 사라짐 → nit 1 |
- 실기 읽기 전용 확인: 지금 떠 있는 8094(pid 84635) · 8095(pid 84767) 는 env 에 `HUB_RUNNER_JOB` · `REPORT_PATH` 가 없다. 그래서 지금 상태에서는 어떤 끊김에도 걸리지 않는다.
- macOS: 러너는 setsid/detached 를 쓰지 않는다. 그룹은 pane 셸의 job control 과 Bash 도구가 만든다. `/bin/sh` · `/bin/bash` · `/bin/zsh` 는 `ps -E` 에 env 가 안 보인다. 그래서 "리더가 고아이거나 표시 있는 조상이 있을 때만" 끄는 가드가 pane 셸(부모 cmux)을 걸러 낸다. 코드와 재현 둘 다 확인했다.
- 시험 파일: `/private/tmp/claude-501/s/550892115047/scratchpad/tests/repro-311.test.mjs` · 로그: `/private/tmp/claude-501/s/550892115047/scratchpad/logs/repro-311.log`. 시험 뒤 남은 시험 프로세스는 0개다.
- nit: ① 8094/8095 포트 보호가 새 경로에 없다(일감이 상시 서버를 직접 다시 띄웠을 때만 해당). ② 되돌리는 법의 `kickstart -k` 는 돌던 일감이 있어도 러너를 바로 끈다. "러너가 안 뜰 때만" 이라고 적기를 권한다. ③ recovered 일감이 끊기면 이 정리가 불리지 않는다.

## 2. #313 fable
- `모델: fable`/`FABLE` → `fable · queue-line` 이다(main 에서는 허브 기본으로 떨어짐). opus · sonnet · 빈 값 · 머리 줄 없음은 main 과 같다. 모르는 값은 허브 기본으로 가고 `source=queue-unknown:<값>` 만 남는다.
- 실행 인자는 `--model ${shellEscape(model)}` 이고 model 은 아는 이름 넷 중 하나뿐이다. 모르는 값(`$(id)` 포함)은 note · execFile 인자로만 쓰여 셸에서 실행되지 않는다.
- `--selftest-m1211i-model-pick` OK 7건 · exit 0. 실제 fable 일감은 돌려 보지 않았다(미검증).

## 3. #271 재리뷰
- 대사: M3-1213-S blocker(alerts 때문에 pull 막힘)는 닫혔다. R0-1213-AP blocker(일시정지 파일 삭제/수정 충돌)도 닫혔다.
- 이 가지는 main 보다 1711커밋 뒤처져 있다. 그래서 **main 과 합친 트리**로 시험했다. `--selftest-m1213x-outage --full`(가짜 origin · 실제 safePull) → exit 0이고, 모든 칸이 첫 tick 에 pull true · behind 0 · CI 줄 전부 도착이었다.
- rebase/merge 가 멈춘 상태: `safePull` 의 `finally` 가 실패 · abort 경로에서도 CI 줄을 다시 붙인다(코드 확인). `.git/rebase-merge` 잔재를 따로 만들어 돌려 보지는 않았다(미검증).

## 4. 되돌리기 실행 로그 (가짜 bare relay · `git clone --bare --shared` · PR 마다 따로)
`node tests/revert-sim.mjs <work> <pr>`: main 에 `--no-ff` 머지 → 옛 러너 `detectUpdate` → preflight 33종 → `git revert -m 1`(gh pr revert 가 만드는 것) → 바이트 비교 → 새 러너 `detectUpdate` → preflight.
```
[311] 머지 · 러너 바이트 바뀜=true / 옛 러너가 머지 감지 changed=true / 머지본 preflight ok=true
[311] 되돌림 · 바이트가 main 과 같음=true · scripts diff 비었음=true · 새 러너가 되돌림 감지 changed=true / 되돌림본 preflight ok=true · exit=0
[313] (같은 다섯 줄 모두 true/ok) · exit=0
[271] (같은 다섯 줄 모두 true/ok) · exit=0
```
- 첫 실행에서 311 · 313 은 내 하네스가 bare 하나를 같이 써서 push 경합(`cannot lock ref`)으로 exit 1 이 났다. PR 마다 bare 를 따로 두고 다시 돌려 exit 0 을 얻었다. PR 문제는 아니다.
- SSH 만으로 되는가: 네 줄 모두 CLI 다(`gh pr revert` · `gh pr merge` · `git pull --ff-only` · `launchctl kickstart`). GUI 는 필요 없다. `gh pr revert` 플래그(`-t` · `-R`)는 이 Mac 의 gh help 와 맞다. launchd 라벨 `com.curiocity.hub-runner` 는 `launchctl print`(읽기 전용)로 있음을 확인했다(state=running). 심링크는 `~/.hub-runner/bin/hub-runner.mjs → ~/projects/curiocity-relay/scripts/hub-runner-v8.11.mjs` 다.
- **미검증**: 실제 `gh pr revert` 출력 형식(주소 한 줄인지) · SSH 세션에서 `gui/<uid>` 도메인 kickstart · 러너 폴더가 origin 과 갈라졌을 때 `pull --ff-only` 실패 대안.

## 5. self-update 판정과 머지 순서
- `maybeSelfUpdate` 는 `busy=0 && claimQueue=0 && !processingClaim` 일 때만 심링크를 바꾸고 종료한다. 그래서 돌던 일감은 끊기지 않고, 바꾸는 순간에 claim 처리 중인 것도 없어 중복으로 집을 수 없다. 세 PR 모두 이 함수와 claim 규칙을 건드리지 않는다.
- 영향: #311 은 바뀐 뒤 새로 띄우는 일감부터 `HUB_RUNNER_JOB` 이 붙는다. #313 은 그 뒤 집는 일감부터 적용된다. #271 은 pull 경로 자체이자 revert 가 도착하는 길이다.
- 세 PR 을 합쳐도 충돌이 없다(merge-tree 3단 exit 0). 합친 사본은 preflight ok · 단위 294/291 · outage OK · 재현 pass 였다.
- 권장 순서: **#313 → #311 → #271**, 하나씩 머지하고 매번 runner 로그에서 새 버전 기동과 `pull true` 를 확인한다. 실제 self-update 는 돌려 보지 않았다(미검증).

## 6. 시험 합계 (`node --test --test-concurrency=4 scripts/__tests__/hub-runner*.test.mjs scripts/test/hub-runner*.test.mjs` · 임시 HOME)
| 사본 | tests | pass | fail | exit |
|---|---|---|---|---|
| main | 288 | 285 | 3 | 1 |
| #311 | 290 | 287 | 3 | 1 |
| #313 | 292 | 289 | 3 | 1 |
| main+#271 | 288 | 285 | 3 | 1 |
| main+313+311+271 | 294 | 291 | 3 | 1 |
- 실패 3건은 모든 사본에서 같다: `M0/M2/M3 fixture — 감지 + resets_at ISO`. expected `2026-11-30` 인데 actual `2027-11-30` 이 나온다. 12월에 "11-30" 을 다음 해로 읽는 날짜 문제로, main 에서도 실패하고 세 PR 과 무관하다.
- 1번 재현 pass 1/1(두 사본) · 4번 되돌리기 3/3 exit 0 · `--selftest-m1213x-outage --full` exit 0 · `--selftest-m1211i-model-pick` exit 0.
- 로그 폴더: `/private/tmp/claude-501/s/550892115047/scratchpad/logs/`

## 실제로 친 명령 · 종료 코드
- `gh pr view 311|313|271 --json headRefOid…` 0 · `git fetch origin pull/N/head` 0 · `git worktree add --detach …/R0-1217-C origin/main` 0(끝나고 지움 · 커밋 없음)
- `node --test …repro-311.test.mjs` (PR_ROOT=c311) 0 · (PR_ROOT=세 PR 합친 사본) 0
- `node repro-313.mjs` (main · c313) 0 · `--selftest-m1211i-model-pick` 0
- `node revert-sim.mjs` ×3: 1차 271=0 · 311/313=1(하네스 push 경합) → 2차 311=0 · 313=0
- `--selftest-m1213x-outage --full` (main+#271) 0 · 기본 preflight(세 PR 합친 사본) ok
- 단위 시험 5회: 위 표 그대로 exit 1(같은 날짜 fixture 3건)
- `git merge-tree --write-tree` 313→311→271 단계마다 0
- `gh pr review N -R CuriocityDevAi/curiocity-relay --comment --body-file …` ×3 0 · `gh api …/pulls/N/reviews` 로 주소 · commit · 첫 줄 확인

## 지키지 않은 / 바꾼 지시
- 프롬프트의 "리포트 뼈대를 relay 에 일찍 push · `r0/R0-1217-C-report.md`" 는 하지 않았다. 세션 머리 조항(리포트는 이 파일에만 · commit/push 금지 · 마지막에 한 번만)이 우선한다. 중간 결과 PR 코멘트도 따로 남기지 않고 최종 리뷰 3건으로 갈음했다. 셋 다 같은 단계에서 끝났기 때문이다.
- "어설션 파일로 같이 넣기"는 코드 수정 금지 일감이라 리포에 넣지 않았다. 대신 scratchpad 에 시험 파일(`tests/repro-311.test.mjs` · `tests/repro-313.mjs` · `tests/revert-sim.mjs`)로 남겼다.
- 실제 러너 · launchd · 8094/8095 · 다른 허브 프로세스는 건드리지 않았다. 읽기만 했다(`launchctl print` · `lsof` · `ps`).

## 이연
- 새로 미룸 +2: #311 nit 1(끊김 정리에 8094/8095 포트 보호), 세 PR 되돌리는 법에 "kickstart 는 러너가 안 뜰 때만" 한 줄 추가.
- 끝낸 미룸 1: #271 재리뷰 미결(M2-1217-A 의 "리뷰 필요").
- **이연 순증감 = +1**
