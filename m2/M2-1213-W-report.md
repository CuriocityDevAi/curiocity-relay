M2-1213-W · **풀림** · #261 새 head `ab00ea3fa0820b7035dc8251d163bc0bcd015dc6` · `MERGEABLE` / `CLEAN`

## 쉬운 말 결론
1. #261 은 이제 머지할 수 있습니다. CI(`charter` · `dup-gate`)도 통과했습니다.
2. 손으로 고친 줄은 없습니다. 최신 main 을 브랜치에 합치니 충돌 없이 합쳐졌습니다.
3. 합친 코드의 시험 실패는 main 에 원래 있던 것과 똑같고, 새로 생긴 실패는 0 입니다. 머지는 오케가 하면 됩니다.

## 충돌 푼 자리
- 없음. `git merge origin/main`(당시 `6fa153d74`) 충돌 0 · rebase 안 함.
- 러너: `RUNNER_VERSION = 'v8.11.13'` 하나 · 버전 주석 모두 남음 · `node --check` 종료 0.
- `git push origin HEAD:M0-1212-H` 종료 0 (`d7f558885..ab00ea3fa`). main 에는 push 하지 않았습니다.

## `gh pr view 261 --json mergeable,mergeStateStatus,headRefOid`
`{"headRefOid":"ab00ea3fa0820b7035dc8251d163bc0bcd015dc6","mergeStateStatus":"CLEAN","mergeable":"MERGEABLE"}`

## 원인 한 줄
#268 탓이 아닙니다(러너 파일을 안 건드림). #263 이 merge commit 으로 들어간 뒤 #261 과 main 의 공통 조상이 둘(`a37fb0599` · `75f928a0b`)이 됐고, `a37fb0599` 하나만 기준으로 합치면 `scripts/hub-runner-v8.11.mjs` 가 충돌합니다. 로컬 git 은 둘을 함께 써서 충돌이 없으므로, GitHub 는 하나만 쓴 것으로 **추정**합니다(GitHub 내부는 확인 못 함). main 을 브랜치에 합치자 거절이 풀렸습니다.

## 시험 결과
명령: `env -u TMUX -u TMUX_PANE HOME=<임시> TMUX_TMPDIR=<임시> node --test --test-reporter=tap scripts/__tests__/*.test.mjs scripts/test/*.test.mjs`

| 대상 | 전체 | 통과 | 실패 | 종료 |
|---|---|---|---|---|
| 합친 것 (push 한 `ab00ea3fa` 와 같은 내용) | 1376 | 1354 | 22 | 1 |
| `origin/main` `6fa153d74` | 1301 | 1279 | 22 | 1 |

- 실패 이름 목록이 두 쪽 완전히 같습니다(합친 쪽에만 있는 것 0 · main 에만 있는 것 0).
- M2-1213-V 때(1355 · 통과 1335 · 실패 20)와 숫자가 다릅니다. V 목록에 없던 이름은 `리포의 초기값이 스키마를 지킨다 …` · `T-N1` · `T-N2` 이고, 셋 다 main 에서도 실패합니다.
- `node scripts/peer-watch.mjs --selftest`: 9/9 · sync 3/3 · 종료 0.
- 원래 실패 목록: M0 · M2 · M3 fixture(resets_at) · 리포의 초기값 · plan.json · `ci-watch-m2-1129-k` · `runner-alerts` · `tower-m2-1203-e` · T-5d/5e/5f · T-GH1~4 · T-K1 · T-L2 · T-L4 · T-N1 · T-N2 · T-P1 · T-P3 · W10-no-duplicate
- 로그: `/private/tmp/claude-501/s/481431257986/scratchpad/` 의 `merged.tap` · `main.tap` · `pw.log` (임시 폴더라 지워질 수 있음)

## 참고 · 미검증
- push 직전 main 이 heartbeat 커밋 1개(`ffd86f81e`) 더 나갔습니다. 그 상태에서 GitHub 판정이 `CLEAN` 입니다.
- 이전 head `d7f5588` 에 받은 승인이 있다면, 새 head 는 main 을 합친 것만 다릅니다. 유효 여부는 오케 판단.
- 새 시험 파일은 추가하지 않았습니다(코드 수정 없음). `sim/` 아래 #268 시험은 돌리지 않았습니다.
- 실제 머지 · Air 러너 교체는 미검증. 러너 · launchd · 감시 장치는 건드리지 않았습니다.

## 이연 순증감
0
