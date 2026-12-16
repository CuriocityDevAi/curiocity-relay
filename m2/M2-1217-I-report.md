M2-1217-I · 착지 · 러너 비우고 다시 뜨기 PR #320 · 시험 8/8 · 겹침 #311 0줄 · #271 2줄

**쉬운 말 결론**
1. 이제 러너 고침이 머지되면 러너가 10분 안에 알아채고, 새 일감 집기를 멈춘 뒤 돌던 일감이 끝나면 새 코드로 다시 뜬다(최대 60분 · 넘으면 남은 일감은 기존 시간 초과처럼 blocked 로 닫고 다시 뜸). 단 이 PR 자체는 옛 러너가 받으므로 머지 뒤 오케가 비우기 틈을 한 번 만들어야 한다.
2. 다시 떴는지는 runner-status `all.json` 의 `runner`(예: `v8.11.13+df8ef56` · 끝 7자리 = relay `scripts/` 마지막 커밋)·`pid`, 그리고 started claim note 끝 `pid=<n>` 으로 본다. 비우는 중이면 `draining: true` · `drain.since` · `drain.waiting_for` · `drain.new_sha` 가 보인다.
3. 머지 순서 제안: #311 → #320(이것) → 비우기 틈 1번 → #271 rebase 후 머지(줄 2곳 충돌 · 쉽게 풀림). #271 부터는 자동 반영.

## 한 일
- relay worktree `~/projects/curiocity-relay-wts/M2-1217-I` · 가지 `M2-1217-I` · 커밋 `df8ef5609` · push `git push -u origin M2-1217-I` (exit 0) · PR https://github.com/CuriocityDevAi/curiocity-relay/pull/320 (머지 안 함)
- PR 파일: `scripts/hub-runner-v8.11.mjs` +262 -52 · `scripts/__tests__/hub-runner-drain-restart.test.mjs` +259 · `docs/hub-runner.md` +52 (절 "자기 갱신: 비우고 다시 뜨기" · 문서 전체 467줄 · 같은 커밋 df8ef5609)
- 러너 변경: `createSelfUpdateDrainer`(판정기 · deps 주입) · `maybeSelfUpdate` 재작성(옛 `보류 · busy=` 경로 제거) · tick 허브 루프 `skip:self-update-draining` 가드(pickNext 앞) · `computeRunnerVersion` · `claimNoteWithPid`(runClaim 에서 started 만) · `selfUpdateDrainFields`(all.json) · preflight 목록에 `--selftest-selfupdate-busy-wait` 추가(실 relay 안 건드리게 가짜 detect 로 재작성).
- 상한 초과 처리 1줄: 비우기 시작부터 `run_timeout_ms`(60분) 지나도 남은 일감 → claim `blocked`(blocked_by=oke · note `timeout 60m · self-update 비우기 상한 …` · 창 유지) + busy 해제 → claim push 끝나면 재기동 (기존 60분 timeout 의 blocked(oke) 처리와 같은 모양).
- 실제 러너 · launchctl · 진짜 `~/.hub-runner/` · 진짜 큐 · runner-status 가지: 건드리지 않음 (시험은 HOME=임시 · git 은 mktemp 저장소).

## 실측 (친 명령 · 종료 코드)
- `node --test scripts/__tests__/hub-runner-drain-restart.test.mjs` → exit 0 · `ℹ tests 8 · ℹ pass 8 · ℹ fail 0`
- 기존 러너 시험(HOME=임시): guards exit 0 pass 29 · preflight-env exit 0 pass 1 · sim-procs-cleanup exit 0 pass 5 · symlink-main exit 0 pass 3
- `HOME=<임시> node scripts/hub-runner-v8.11.mjs --selftest-selfupdate-preflight` → exit 0 · 마지막 줄 `[selftest-selfupdate-preflight] OK · 자기 자신으로 node --check + 3 selftest 통과`
- `node --check scripts/hub-runner-v8.11.mjs` → SYNTAX_OK
- 시험 내용: (a) 일감 2개 중 갱신 → 안 집음 · 큐 그대로 → 둘 다 끝난 뒤 apply / 버전 sha 가 scripts 커밋에만 바뀌고 claim 커밋엔 그대로 · git 실패 `+unknown` (b) 가짜 시계 59분 wait · 60분 force(blocked oke) → claim push 뒤 apply / apply 실패 시 비우기 해제·재개 (c) 갱신 없음 → 동작·claim 형식 그대로(started 만 `· pid=N`) (d) draining 필드 공개 · 재기동 뒤 `draining:false` + 소스 배선 판정 + 러너 셀프테스트 spawn.
- **미검증**: 실제 launchd 재기동을 낀 끝-끝(금지 조항). 머지 뒤 오케 확인 필요.

## #311 · #271 겹침 (`git merge-tree --write-tree` 실측 · origin/main 좌표)
| PR | 겹침 | merge-tree(이 PR + 상대) |
|---|---|---|
| #311 M2-1217-A-b | 0줄 (가장 가까움 :1836 vs :1812 삽입 · tick :5525 vs :5402) | rc=0 충돌 없음 |
| #271 M1-1213-V | `scripts/hub-runner-v8.11.mjs:336` (RUNNER_VERSION 줄 · 상대는 `'v8.11.14'`) · `:392` 뒤 preflight 목록 끝 삽입 | rc=1 · 두 곳 충돌 |
#271 rebase 방법: `RUNNER_VERSION_BASE = 'v8.11.14'` 로 두고 computeRunnerVersion 유지 · preflight 목록은 세 줄 다 살림.

## 선택지 · 채택
- 버전 sha: HEAD sha(claim 커밋마다 바뀜) vs `scripts/` 마지막 커밋 sha → 후자 채택(머지 때만 바뀜).
- preflight: 감지 즉시 vs 비운 뒤 → 감지 즉시 채택(실패할 코드로 60분 멈춤 방지 · 대가: 일감 중 tick 이 수십 초 막힘).
- 감지 방식은 그대로(러너 파일 바이트) — lib 만 바꾼 PR 은 여전히 러너 파일 한 줄 바꿔야 반영(문서에 적음).

## 되돌리는 법
PR 본문 맨 위 · `docs/hub-runner.md` 같은 절에 명령 블록(git revert 가지 → PR → 머지, 급하면 kickstart) + 확인 1줄 `grep -E '"(runner|pid|draining)"' ~/.hub-runner/status-wt/all.json`.

## 이연 순증감
새로 미룬 것 1 (실 launchd 끝-끝 확인 → 머지 뒤 오케) − 끝낸 미룬 것 0 = **+1**
