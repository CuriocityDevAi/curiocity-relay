R0-1217-X · relay #271 APPROVE blocker 0 nit 3 · 본 head 2f1873fd349e9450ff9aa5e0d0e9bbf80bb625ab · 모델 fable

**쉬운 말 결론**
1. 두 고침이 모두 살았나 — 살았다. "비우고 다시 뜨기"(#320)와 "CI 기록 줄 지키기"(#271)가 다 있고, 기록 줄 고침을 일부러 빼면 시험이 빨강이 된다.
2. 머지하면 러너가 안전하게 갈아타나 — 코드로 따라가 보니 그렇다. 도는 일감을 끝낸 뒤 스스로 v8.11.14 로 다시 뜬다. 실제 재기동은 해 보지 않았다(미검증).
3. 남은 것 — nit 3건. 그중 하나는 main 에도 있던 것이다: 새 코드가 뜨다 죽으면 자동 롤백이 옛 코드로 못 돌아가므로, PR 본문 맨 위 되돌림 네 줄을 써야 한다.

## PR 리뷰 주소 (리포 · 번호 두 번 확인)
- https://github.com/CuriocityDevAi/curiocity-relay/pull/271#pullrequestreview-6383480229 — COMMENTED · 첫 줄 `판정: APPROVE` · commit_id 2f1873fd349e9450ff9aa5e0d0e9bbf80bb625ab
- `gh pr review --approve` 는 "Can not approve your own pull request"(exit 1) → `--comment` 로 올림(exit 0).
- 올리기 전 `gh repo view` · `gh pr view 271` 로 리포 · 번호 · head 를 확인했고, 올린 뒤 `gh api .../pulls/271/reviews` 로 주소가 `curiocity-relay/pull/271` 인 것을 다시 확인했다.

## REQ 별 판정
1. **충돌 2곳 합침 — 맞음.** `RUNNER_VERSION_BASE='v8.11.14'` + `computeRunnerVersion` 유지. preflight 목록에 busy-wait · drain-gate · append-keep · m1213x-outage 가 다 있다. main 에서 빠진 줄을 전부 봤고 #320 · #311 코드가 사라진 곳은 없다.
2. **CI 기록 줄 — 맞음.** 셀프테스트 exit 0. 되붙이기를 빼면 7건, 줄 확보를 빼면 6건 실패.
3. **nit 5 · 6 · 7 — 고쳐짐.** drain-gate 가 목록에 있다. pending 기록이 실패하면 심링크를 되돌린다. 실제로 빨강을 만든 셀프테스트 2개를 진짜 `runPreflight` 로 돌리니 둘 다 일시 실패로 보지 않았다 → blocker 아님. 좁은 예외는 아래 nit 1.
4. **시험 — 모두 초록.** 아래 표.
5. **갈아타기 — 된다(코드로 판정).** 10분마다 origin/main 파일을 비교 → 새 파일로 preflight(옛 러너의 목록) → 새 일감 집기 중단 → 도는 일감 끝 → pending 기록 · exit(0) → launchd 가 다시 띄움.
   - 갈아탄 표시: `runner-status` 가지 `all.json` 의 `runner` 가 `v8.11.14+<sha7>` 이고 `pid` 가 바뀜(리뷰 때 값: v8.11.13+cf7b4f1 · pid 65270 · draining false). 다음 started claim note 가 `runner-v8.11.14+<sha7>`.

## nit 3 (전부 리뷰 본문에 적음)
1. (새) 일시 실패 판정에 횟수 상한이 없다. 늘 멈추는 시험 · 신호로 죽음 · 출력 초과도 `status=?` 라 일시 실패로 보고, 실패 문구에 `timed out` 이 있어도 그렇다. 그러면 10분마다 preflight 를 되풀이하고 blocked event 가 안 남는다. 옛 코드는 계속 일감을 집는다.
2. (main 에도 있던 것) 러너 파일 이름이 그대로면 `prev_abs` 와 `next_abs` 가 같은 경로라, 심링크 롤백이 실제로는 옛 코드로 돌려놓지 못한다. 실기 로그의 지난 갈아타기(00:42Z)도 prev 와 next 가 같았다. blocker 기준에 "옛 코드로 못 돌아감"이 있지만, 이 PR 이 만들거나 나쁘게 한 것이 아니어서 nit 으로 뒀다.
3. (새) push 못 한 커밋에만 실린 줄을 지키는 부분(`aheadPaths`)은 빼도 셀프테스트 두 개가 초록이다. scratch 로 그 칸을 따로 돌려 보니 지금 코드는 통과하고, 빼면 빨강이다. 시험 칸만 더하면 된다.

## 실제로 친 명령 · 종료 코드 · 합계
작업 위치: `~/projects/curiocity-relay-wts/R0-1217-X` (origin/M1-1213-V detached). 시험은 모두 `HOME=$(mktemp -d)`.
| 명령 | exit | 합계 |
|---|---|---|
| `node --check scripts/hub-runner-v8.11.mjs` | 0 | — |
| `node --test …/hub-runner-drain-restart.test.mjs` | 0 | 15/15 |
| `node --test …/hub-runner-guards.test.mjs` | 0 | 29/29 |
| `node --test …/hub-runner-preflight-env.test.mjs` | 0 | 1/1 |
| `node --test …/hub-runner-sim-procs-cleanup.test.mjs` | 0 | 5/5 |
| `node --test …/hub-runner-symlink-main.test.mjs` | 0 | 3/3 |
| `node --test …/hub-runner-timeout-job-procs.test.mjs` | 0 | 2/2 |
| `node --test scripts/test/hub-runner-main-guard.test.mjs` | 0 | 1/1 |
| preflight 목록 하나씩 | 0 | 37/37 (가장 긴 것 m1213x-outage 19초 · 상한 60초) |
| `gh pr checks 271` | 0 | charter · dup-gate · sim-unit 3/3 pass |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 |
러너 시험 합계 56/56.

망가뜨리기 (scratch · 매번 되돌림 · 커밋 없음 · 끝에 `git status` 깨끗):
| 변형 | 돌린 시험 | 결과 |
|---|---|---|
| pull 뒤 되붙이기 제거 | append-keep | 빨강 · 7건 |
| 줄 확보 제거 | append-keep | 빨강 · 6건 |
| `aheadPaths` 제거 | append-keep · outage | 둘 다 초록 (nit 3) |
| 중복 줄 거르기 제거 | append-keep · outage | append-keep 초록 · outage 빨강 3건 |
| 심링크 되돌리기 제거 | drain-restart | 빨강 14/1 |
| 모든 실패를 일시 실패로 | drain-restart | 빨강 14/1 |
| 목록에서 drain-gate 제거 | drain-restart | 빨강 14/1 |

## 지킨 것 · 미검증
- 코드 수정 · 커밋 · push · 머지 없음. 심링크 · launchd · 실제 러너는 건드리지 않았다(로그와 링크 읽기만). 러너 폴더에서는 fetch 와 worktree 추가만 했다.
- 미검증: 실제 launchd 재기동 끝-끝 · `--selftest-m1213x-outage --full`(느린 전체 표).

## 이연 순증감
새로 미룬 것 3 (nit 1 · 2 · 3) − 끝낸 미룬 것 0 = **+3** (R0-1217-NA nit 5 · 6 · 7 을 끝낸 −3 은 M2-1217-Q 가 이미 셌다)
