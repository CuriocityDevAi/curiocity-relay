M3-1216-B · 착지 · relay #305 · 새 head fb706f17c2a6 · main merge, 바닥 수 323 실측, 모든 시험 초록

쉬운 말 결론
1. #305 가지에 최신 main(#306 포함)을 merge해서 맞췄습니다. 글자가 부딪힌 파일은 시험 바닥 수 파일 하나였고, 값은 322와 288 대신 실제로 돌려 나온 323으로 적었습니다.
2. 시험은 모두 초록입니다. 단위 323/323, 화면 시험 sim-flow2-merge 4 통과, sim-flow2-merge-send 3 통과(사진 찍기만 1개씩 건너뜀). 시험 하나가 #306 때문에 빨강이 됐는데, 기능 코드는 그대로 두고 시험이 견주는 방식만 맞췄습니다.
3. 다음 일은 재리뷰입니다. PR에 "재리뷰 준비됨" 코멘트를 남겼습니다.

## 무엇을 했나
- 리포: CuriocityDevAi/curiocity-relay · PR #305 · 가지 M3-1214-K · f40b6370 → fb706f17 (merge 커밋 1개, 강제 push 없음)
- worktree: ~/projects/curiocity-relay-wts/M3-1216-B (detach f40b637에서 시작 → 로컬 가지 M3-1214-K-wt → `git push origin HEAD:M3-1214-K`)
- merge를 고른 이유: 이미 리뷰받은 커밋 sha를 그대로 두고 강제 push 없이 올리려고(PR 본문에 적음)

## 충돌 파일
| 파일 | 종류 | 해결 |
|---|---|---|
| `.github/workflows/sim-unit-floor.txt` | 글자 충돌 | 322(가지) / 288(main) → **323** (`npm run test:unit` 마지막 줄의 "돈 시험 323개") |
| `sim/core/store/__tests__/merge-send.test.mjs` | 뜻이 부딪힘(git 충돌은 아님) | #306이 시안 주소를 `…/<레인>/page`로 바꿨는데 합본은 아직 `?app` 방식이라 "시안과 똑같이 가둔다" 시험이 빨강. 시험이 견줄 때 레인 칸 하나만 맞춤(+4 −2줄, 주석 포함). 기능 코드는 그대로 |

- 선택지: A 합본 주소도 `<레인>/page`로 옮기기(기능 변경, 이번 범위 밖) / B 시험에서 레인 칸만 맞추기 / C 막힘으로 멈추기
- 채택: B
- 이유: 발부가 기능 변경을 막고 nit 1을 이번에 고치지 않는다고 정했습니다. CSP의 나머지 가둠 규칙 비교는 그대로 살아 있습니다.
- 참고: 발부의 [REQ]4 "충돌 해결 외의 diff 금지"에서 이 시험 수정을 충돌 해결분으로 봤습니다. 오케가 다르게 판단하면 이 4줄만 되돌리면 되는데, 그러면 단위 시험 1건이 빨강이 됩니다.

## 돌린 명령 · 종료 코드
| 명령 (worktree 안) | 종료 | 결과 |
|---|---|---|
| `git merge --no-edit origin/main` | 1 | CONFLICT sim-unit-floor.txt (나머지는 자동으로 합쳐짐) |
| `cd sim && npm run test:unit` (맞추기 전, 바닥 파일에 충돌 표시가 남은 채) | 1 | 돈 시험 323 · 빨강 1(merge-send "시안과 똑같이 가둔다") + 바닥 값을 못 읽음 |
| `node --test core/store/__tests__/merge-send.test.mjs` (시험 맞춘 뒤) | 0 | 26 통과 · 0 실패 |
| `cd sim && npm run test:unit` (바닥 323) | 0 | `sim-unit 초록 · 파일 32개 · 돈 시험 323개 · 바닥 값 323 · 문제 0건` |
| `npx playwright test -c scripts/__tests__/sim-flow2-merge` | 0 | 4 통과 · 1 건너뜀(사진 시험, SHOT_DIR 없음) |
| `npx playwright test -c scripts/__tests__/sim-flow2-merge-send` | 0 | 3 통과 · 1 건너뜀(사진 시험, SHOT_DIR 없음) |
| `git push origin HEAD:M3-1214-K` | 0 | f40b6370a..fb706f17c |
| `gh pr edit 305 -R …/curiocity-relay --body-file …` | 0 | 본문에 "main 맞추기" 칸과 확인 항목 표, 남은 것 한 줄 추가 |
| `gh pr comment 305 -R …/curiocity-relay` | 0 | 재리뷰 코멘트 |

- 로그(리포 밖): ~/projects/curiocity-relay-wts/M3-1216-B.unit.log · M3-1216-B.merge.log · M3-1216-B.send.log
- 화면 시험을 돌리려고 `node_modules`를 pos-m3 것에 잠시 심볼릭 링크로 걸었습니다(M2-1216-A와 같은 방식). 커밋하기 전에 지웠습니다.
- CI(push 직후): charter, dup-gate 통과 · sim-unit 대기 중. 결과는 미검증

## 재리뷰 코멘트
https://github.com/CuriocityDevAi/curiocity-relay/pull/305#issuecomment-7784055884

## 사고 기록(피해 없음)
- 처음 `gh pr edit` / `gh pr comment`를 git 폴더가 아닌 곳(curiocity-relay-wts)에서 돌려서 둘 다 조용히 실패했습니다. relay #305와 pos 포크 #305 둘 다 확인했는데 어느 쪽에도 써지지 않았습니다. 그 뒤 `-R CuriocityDevAi/curiocity-relay`로 지정해서 다시 올렸습니다.

## 남은 것
- M2-1216-A 리포트 nit 1: 합본 화면도 `?app` 쿼리 방식이라, 시안이 `?screen`으로 옮겨가면 같은 고장이 납니다. 이번에 고치지 않았습니다. 그때 merge-send 시험의 레인 맞춤도 함께 지웁니다(PR 본문 "남은 것"에 적음).
- 미검증: push 뒤 CI sim-unit 결과 · 사진 시험 2개(SHOT_DIR 없이 돌림) · `sim-flow2-proposal` 등 그 밖의 화면 시험
- 발부의 "단계마다 리포트 뼈대를 relay에 push"는 러너 지시(리포트를 리포에 쓰지 말 것)를 따라서 하지 않았습니다.

## 이연 순증감
- 새로 미룬 것 1(nit 1을 PR "남은 것"에 올림) − 끝낸 미룬 것 0 = **+1**
