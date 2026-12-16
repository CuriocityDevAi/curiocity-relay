M2-1217-A · 착지 · relay #271 / #311 / #313 · #271 은 재리뷰 APPROVE 가 없어 코드는 손대지 않고 되돌리는 법만 붙임 · (b)(c) 는 빨강 → 초록으로 PR

**쉬운 말 결론**
1. 60분에 끊긴 일감이 띄운 서버 · 재생기를 이제 러너가 프로세스 그룹째로 끈다(#311). 러너가 `모델: fable` 을 알아듣고 fable 로 띄운다(#313). CI 기록 줄 고침(#271)은 재리뷰가 아직 없어 "리뷰 필요" 상태다.
2. 시험: 끊긴 일감의 고아 프로세스가 고치기 전에는 남고(빨강) 고친 뒤에는 모두 사라졌다. 다른 일감 · 허브 창 셸은 살아 있었다. `--model fable` 은 실제로 `claude-fable-5-2` 로 응답했다.
3. 오케가 배포할 때 볼 것: 머지하면 러너가 스스로 새 코드로 다시 뜬다(self-update). 끊김이 생기면 러너 로그에 `끊김 정리 · <id> · 그룹 N개` 줄이 찍히는지, fable 일감의 started note 가 `model=fable · source=queue-line` 인지 본다. 이상하면 각 PR 맨 위의 네 줄로 되돌린다.

---

## PR 3개
| 단계 | PR | 가지 | 상태 |
|---|---|---|---|
| (a) CI 기록 줄 지워짐 | https://github.com/CuriocityDevAi/curiocity-relay/pull/271 | `M1-1213-V` | 리뷰 필요 · 코드 그대로 · 본문 맨 위에 되돌리는 법 추가 |
| (b) 60분 끊기 때 실행기 끄기 | https://github.com/CuriocityDevAi/curiocity-relay/pull/311 | `M2-1217-A-b` | 새 PR · CI charter · dup-gate · sim-unit pass |
| (c) 모델 fable | https://github.com/CuriocityDevAi/curiocity-relay/pull/313 | `M2-1217-A-c` | 새 PR · CI 확인 때 pending(결과 미확인) |

머지는 하지 않았다. 세 PR 은 서로 어느 짝으로 머지해도 충돌이 없다: `git merge-tree --write-tree` b+c · b+#271 · c+#271 모두 exit 0. main+#271 도 exit 0 이라 main 맞추기가 필요 없다.

## 되돌리는 법 (세 PR 본문 맨 위에 같은 꼴로 넣음 · 번호만 다름)
```
URL=$(gh pr revert <번호> -R CuriocityDevAi/curiocity-relay -t "revert: #<번호> 옛 러너로 되돌림")
gh pr merge "$URL" --merge -R CuriocityDevAi/curiocity-relay
git -C ~/projects/curiocity-relay pull --ff-only origin main
launchctl kickstart -k gui/$(id -u)/com.curiocity.hub-runner
```
- 근거: `~/.hub-runner/bin/hub-runner.mjs` 는 `~/projects/curiocity-relay/scripts/hub-runner-v8.11.mjs` 를 가리키는 심링크다. 러너는 origin/main 의 파일 바이트가 바뀐 걸 보면 스스로 다시 뜬다(`scripts/lib/self-update.mjs:67 detectUpdate`). 그래서 main 에서 되돌리면 옛 코드로 돌아간다.
- 미검증: `gh pr revert` 가 출력하는 형식(주소 한 줄이라고 가정). 일감이 도는 중에 kickstart 하면 그 일감 감시가 어떻게 되는지(PR 본문에도 미검증으로 적음).

## (a) #271 리뷰 상태
- `gh pr view 271` 확인: `reviewDecision` 비어 있고 정식 리뷰 0건. 댓글 흐름은 M3-1213-S CHANGES → M1-1213-X 고침 → R0-1213-AP 재리뷰 CHANGES(blocker 1) → M1-1213-AC 고침(head `05b8d4f4`)에서 끝난다. **그 뒤로 재리뷰 APPROVE 가 없다 → 리뷰 필요.**
- 발부서 지시대로 코드는 건드리지 않았다. main 맞추기 · 시험도 돌리지 않았다(미검증). 참고로 `git merge-tree origin/main origin/M1-1213-V` 는 exit 0(충돌 없음)이다.
- 본문 맨 위에 되돌리는 법을 넣었다(`gh pr edit 271 --body-file …` exit 0 · 맨 첫 줄 확인함).

## (b) 60분 끊기 — #311
- 원인(origin/main): `scripts/hub-runner-v8.11.mjs:4665` 끊김 때 하는 일이 `C-c` 뿐이다. `:5523` 끝난 뒤 정리는 `cleanupSimProcsAsync`(`:1834~` 기록 pid + `pgrep -P` 자식 나무) 하나뿐이다. Bash 도구가 `&` 로 띄운 서버는 부모를 잃고 ppid 1 이 되어 나무에 없다. 실측: 지금 Mac 에 ppid 1 인 `pnpm medusa develop` 이 여러 개 있었고, env 에 `REPORT_PATH=…/reports/r0/R0-1213-Y/report.md` 가 남아 있었다.
- 고친 방식: 허브 세션에 `HUB_RUNNER_JOB=<id>` 를 export 했다. 새 `scripts/lib/job-procs.mjs` 가 `ps -AwwE` 로 그 표시(옛 일감은 REPORT_PATH)를 가진 프로세스와 그 후손의 pgid 를 찾아 TERM → 2초 → KILL 한다. `cleanupAfterJobEnd()` 는 끊김일 때만 이 정리를 한다.
- 실측에서 나온 것: macOS 는 `/bin/sh` · `/bin/zsh` · `/bin/bash` · `/bin/sleep` 의 env 를 `ps -E` 에 보여 주지 않는다. node · python · claude 는 보인다. 그래서 "리더에 표시가 없으면 건너뜀" 가드를 "리더가 고아(ppid 1)이거나 조상에 표시가 있으면 허용"으로 바꿨다.
- 빨강(고치기 전 동작 · 임시 사본 `/private/tmp/claude-501/s/583742311108/scratchpad/red-copy-b` 에서 끊김 정리를 끈 사본):
  `node --test scripts/__tests__/hub-runner-timeout-job-procs.test.mjs` → exit 1 · pass 1 · fail 1 · `끊긴 일감의 고아가 남음: 87144,87151,87154 · 결과=null` (로그 `…/scratchpad/logs/b-red2.log`. 첫 흉내 버전 빨강은 `b-red.log`)
- 초록(worktree `~/projects/curiocity-relay-wts/M2-1217-A-b`): 같은 명령 → exit 0 · tests 2 · pass 2 · fail 0 (`logs/b-green.log`). 끊김은 실제 `waitForLandingAwake` 를 상한 1.5초로 돌렸다. 일감 그룹(리더 없는 고아 그룹 · 시스템 sh 리더가 살아 있는 그룹)이 모두 사라졌고, 다른 일감 · 표시 없는 같은 허브 프로세스는 살아 있었다. done 에서는 건드리지 않았다.
- 기존 시험: `hub-runner-sim-procs-cleanup` + `hub-runner-guards` → tests 30 · pass 30.
- 실기 읽기 전용(끄지 않고 찾기만): 다른 허브 일감 M1-1217-A 로 찾으면 그 일감의 claude · sh · zsh · node · 헤드리스 크롬 그룹만 잡혔다. pane 셸은 안 잡혔고, 없는 ID 는 0건이었다. 시험 뒤 남은 시험 프로세스 0개(`pgrep` 0).
- 미검증: 실제 러너에서 60분 끊김을 한 번 지나가는 것.
- 건드린 파일: `scripts/hub-runner-v8.11.mjs` · `scripts/lib/job-procs.mjs`(새) · `scripts/__tests__/hub-runner-timeout-job-procs.test.mjs`(새). RUNNER_VERSION 은 올리지 않았다(#271 과 충돌 피함).

## (c) 모델 fable — #313
- 원인: `scripts/lib/parse-model-line.mjs:1` 아는 이름이 opus · sonnet · haiku 셋뿐이다. `scripts/hub-runner-v8.11.mjs:1818` 은 모르는 이름을 "머리 줄 없음" 과 똑같이 hub-default 로 처리한다.
- CLI 실측: `claude -p … --model fable --max-turns 1 --output-format json` → is_error=False · 응답 모델 `claude-fable-5-2`. `--model nosuchmodel` → `[claude-code:unrecognized_model]` 로 바로 실패.
- 고친 방식: fable 을 추가했다. 모르는 이름은 넘기지 않고 허브 기본으로 돌리되 `source=queue-unknown:<값>` 을 남긴다.
- 빨강: `node --test scripts/__tests__/hub-runner-guards.test.mjs` → exit 1 · tests 29 · pass 26 · fail 3 (`logs/c-red.log`)
- 초록: 같은 명령 → exit 0 · tests 29 · pass 29 (`logs/c-green.log`). `--selftest-m1211i-model-pick`(임시 HOME) OK 7건 · exit 0. `tower-gh-truth` tests 50 pass 50. `scripts/test/hub-runner-model` + `hub-runner-device` tests 22 pass 22.
- 건드린 파일: `scripts/lib/parse-model-line.mjs` · `scripts/hub-runner-v8.11.mjs` · `scripts/__tests__/hub-runner-guards.test.mjs`.
- 범위 밖 관찰: `scripts/token-meter/extract.mjs` 가격표에 fable 이 없어 sonnet 가격으로 계산된다(러너 실행과는 무관).

## 지키지 않은 / 바꾼 지시
- 프롬프트의 "단계마다 리포트 뼈대를 relay 에 push · `m2/M2-1217-A-report.md`" 는 하지 않았다. 세션 머리 조항(리포트는 이 파일에만 · commit/push 금지 · 마지막에 한 번만)이 우선한다.
- 실제 launchd · `~/.hub-runner/` 실제 상태 · 돌고 있는 허브 프로세스는 건드리지 않았다. 시험은 임시 HOME · 임시 폴더에서만 돌렸다.

## 이연
- 새로 미룸 +1: tower 내보내기 파일을 `runner-status` 가지에 올리기(발부서 지시대로 다음 일감).
- 끝낸 미룸 0.
- **이연 순증감 = +1**

## 실제로 친 주요 명령 · 종료 코드
- `gh pr view 271 --json …` 0 · `gh pr edit 271 --body-file …` 0 (2회: 추가 · 문구 다듬기)
- `node --test scripts/__tests__/hub-runner-timeout-job-procs.test.mjs` 빨강 1 / 초록 0
- `node --test scripts/__tests__/hub-runner-sim-procs-cleanup.test.mjs scripts/__tests__/hub-runner-guards.test.mjs` (b 가지) 0 · 30/30
- `node --test scripts/__tests__/hub-runner-guards.test.mjs` (c 가지) 빨강 1 / 초록 0
- `node scripts/hub-runner-v8.11.mjs --selftest-m1211i-model-pick` 0
- `git push -u origin M2-1217-A-b` · `M2-1217-A-c` 0 · `gh pr create` → #311 · #313
- `git merge-tree --write-tree` 4짝 모두 0
