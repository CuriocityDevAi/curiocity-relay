R0-1217-NA · relay #320 APPROVE blocker 0 nit 7 · 본 head 2dfb399049314c9a6b6527e79b34430e7f097936

**쉬운 말 결론**
1. 갇히는 구멍이 막혔나 — 막혔다. 재기동 직전 파일 쓰기가 실패해도 이제 "비우는 중"을 풀고 옛 코드로 계속 일감을 집는다. 고친 부분을 일부러 빼 보니 시험이 빨강이 됐다.
2. 갱신이 없을 때 동작이 main 과 같나 — 같다. 이번 고침은 판정기 · 가드를 함수로 묶기 · 셀프테스트뿐이라 일감 집기와 claim 형식(started 끝 `· pid=N` 만)이 앞 리뷰와 같다.
3. #311 → #320 순서로 머지해도 되나 — 된다. #320+#311 충돌 없음 · #271 은 앞서와 같은 충돌 2곳이라 #320 뒤 rebase 하면 된다.

## PR 리뷰 주소 (리포 · 번호 두 번 확인)
- https://github.com/CuriocityDevAi/curiocity-relay/pull/320#pullrequestreview-6382818263 — COMMENTED · 첫 줄 `판정: APPROVE` · commit_id 2dfb399049314c9a6b6527e79b34430e7f097936
- `gh pr review --approve` → "Can not approve your own pull request" → `--comment` 로 올림(exit 0). 올리기 전 `gh pr view 320` · `gh repo view` 로 `CuriocityDevAi/curiocity-relay` #320 · head 2dfb399 확인했고, 올린 뒤 `gh api .../pulls/320/reviews` 로 주소와 commit 을 다시 확인했다.

## 확인 내용
- 앞 blocker 1: `createSelfUpdateDrainer.settle()` 에서 `deps.apply` 를 try/catch 로 감싸 `apply-throw` → drain=null · applied=false · 다시 알림 → 고쳐짐.
- 앞 nit 1: tick 가드 `selfUpdateDrainGate(hub)` + `--selftest-selfupdate-drain-gate` 가 실제 전역 판정기를 쓴다 → 가드를 끄면 빨강.
- 앞 nit 2: 같은 sha 는 preflight 를 다시 돌리지 않고, 다른 sha 는 다시 돈다 → 둘 다 시험이 지킨다.
- 남긴 nit 3 · 4 · 5 · apply 반복 실패 관찰: 머지를 막을 일 아님. 반복 실패 때도 해제와 다음 감지 사이에 집기가 열린다. 강제 timeout 은 일감 자기 timeout(60m)보다 늦게 오므로 일감이 멈추거나 끊기지 않는다.

## nit 7 (전부 리뷰 본문에 적음)
1~3 (남긴 것) runTimeoutMs 고정 · 강제 timeout 이 #311 정리를 안 부름 · 같은 id claim 중복 가능
4 (남긴 관찰) apply 반복 실패 → 쿨다운마다 비우기·해제 반복 (apply 실패 sha 도 기억하면 깔끔)
5 (새) drain-gate 셀프테스트가 다음 러너 preflight 셀프테스트 목록에 없음 (#271 rebase 때 같이 넣기)
6 (새 · main 에도 있던 것) selfUpdateApply 가 심링크를 바꾼 뒤 writePending 이 던지면, 심링크는 새 코드인데 pending 기록이 없다 → 다음 launchd 기동 때 롤백 안전망이 없음
7 (새) preflight 일시 실패도 같은 sha 면 재기동 전까지 다시 시도 안 함 (옛 코드는 계속 돎)

## 실제로 친 명령 · 종료 코드 · 합계
작업 위치: ~/projects/curiocity-relay-wts/R0-1217-NA (origin/main 에서 worktree · 가지 R0-1217-NA · pr320 을 detached 로 체크아웃해 시험 · 끝나고 R0-1217-NA 로 되돌림). 모든 실행은 `HOME=$(mktemp -d)`.
| 명령 | exit | 합계 |
|---|---|---|
| `node --test scripts/__tests__/hub-runner-drain-restart.test.mjs` | 0 | 11/11 |
| `node --test scripts/__tests__/hub-runner-guards.test.mjs` | 0 | 29/29 |
| `node --test scripts/__tests__/hub-runner-preflight-env.test.mjs` | 0 | 1/1 |
| `node --test scripts/__tests__/hub-runner-sim-procs-cleanup.test.mjs` | 0 | 5/5 |
| `node --test scripts/__tests__/hub-runner-symlink-main.test.mjs` | 0 | 3/3 |
| `node --test scripts/test/hub-runner-main-guard.test.mjs` | 0 | 1/1 |
| `node --check scripts/hub-runner-v8.11.mjs` | 0 | — |
| `node scripts/hub-runner-v8.11.mjs --selftest-selfupdate-preflight` | 0 | OK |
| `… --selftest-selfupdate-drain-gate` | 0 | OK |
| `… --selftest-selfupdate-busy-wait` | 0 | OK |
| PR CI (head 2dfb399) | — | charter · dup-gate · sim-unit SUCCESS |
러너 시험 합계 50/50 (__tests__ 49 + main-guard 1).

망가뜨리기 (scratch · 매번 `git checkout -- scripts/hub-runner-v8.11.mjs` · 커밋 없음 · 끝에 `git status` 깨끗) — 대상 시험 drain-restart:
| 변형 | exit | pass/fail |
|---|---|---|
| M1 settle 의 try/catch 제거 | 1 | 9/2 |
| M2 selfUpdateDrainGate → 늘 false | 1 | 10/1 |
| M3 isSelfUpdateDraining → false (앞 리뷰 a2 · 그때 못 잡던 것) | 1 | 10/1 |
| M4 tick 의 gate 호출 삭제 | 1 | 10/1 |
| M5 preflightFailedSha 기억 삭제 | 1 | 10/1 |
| M6 기억된 뒤 다른 sha 도 막음 | 1 | 10/1 |

겹침 (`git merge-tree --write-tree`):
| 짝 | 상대 head | rc | 충돌 |
|---|---|---|---|
| #320 + #311 | 091ec533662f | 0 | 없음 |
| #320 + #271 | 05b8d4f40be2 | 1 | 2곳 (`RUNNER_VERSION` 줄 · preflight 셀프테스트 목록 끝) — M2 표와 같음 |
| (#320+#311) + #271 | — | 1 | 같은 파일 1개 |
| #311 + #271 | — | 0 | 없음 |
머지 순서 #311 → #320 → 비우기·재기동 확인 → #271 rebase 에 동의.

## 지킨 것
- 코드 수정 · 커밋 · push 없음. launchctl · 실제 러너 · ~/.hub-runner(이 리포트 말고) 건드리지 않음. 러너 폴더에서는 fetch 만.
- 미검증: 실제 launchd 재기동 끝-끝 (금지 조항).

## 이연 순증감
새로 미룬 것 3 (nit 5 · 6 · 7 — PR 작성자 몫으로 리뷰에 적음) − 끝낸 미룬 것 0 = **+3** (nit 3 · 4 · 5 · 반복 실패 관찰은 M2-1217-L 이 이미 +4 로 셈 · 다시 세지 않음)
