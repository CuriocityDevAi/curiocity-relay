M0-1217-V · relay #345 APPROVE · blocker 0 nit 2 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 373da7960df1f8387cdc6f81a694a538dd46b66e

쉬운 말 결론
1. 다른 앱으로도 도나: 돈다. 견본 앱(sample-toy · 레인 ca·la)에서 3번 모두 3개 시험 통과했고, 건너뛴 시험은 0개였다. POS에서도 3번 모두 통과했다.
2. 동작이 바뀌었나: 안 바뀌었다. 서버는 같은 계산을 두 번 하던 것을 한 번으로 줄였을 뿐이고, 기록되는 필드와 값은 같다(순수 함수 · 키 순서 같음).
3. 머지해도 되나: 된다. CI 3개 초록, 회귀 시험 103개 통과, main과 충돌 0. 일부러 망가뜨리면 새 시험 둘 다 빨강이 됐다.

## PR 리뷰
- 리포 · PR 두 번 확인: `CuriocityDevAi/curiocity-relay` #345 (리뷰 전 · 후 head 같음 373da7960)
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/345#pullrequestreview-6389884385 (COMMENTED · commit 373da7960 · 첫 줄 `판정: APPROVE`)
  - `gh pr review --approve` → "Can not approve your own pull request" (같은 계정) → COMMENT 리뷰로 올림

## 실제로 친 명령 · 종료 코드 · 합계
워크트리 `~/projects/curiocity-relay-wts/M0-1217-V` (head detach · `npm install --no-save @playwright/test@1.66.0`). 상시 서버 8094/8095 · 실채널 · 러너 폴더는 건드리지 않음.

| 명령 | 종료 | 합계 |
|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow2-reproposal` (POS own-stack) ×3 | 0 · 0 · 0 | 3 passed ×3 (39.1s · 37.8s · 37.5s) |
| 같은 e2e · sample-toy ×3 (scratch `toy.sh` · 셸 8396 · bulb 8099 · scratch bare 채널 · SIM_INBOX/STORE/OUT scratch) | 0 · 0 · 0 | 3 passed ×3 · skip 0 · 끝난 뒤 8396/8099 LISTEN 0 |
| `cd sim && npm run test:unit` | 0 | 파일 43 · 돈 시험 466 · 바닥 466 |
| `npx playwright test -c scripts/__tests__/sim-flow` | 0 | 103 passed (13.8m) |
| `bash scripts/sim-charter-check.sh --mode report` | 0 | head 36 · main(2d3ebc787) 36 |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 0 (tree db53af78d) |
| `gh pr checks 345` | — | charter · dup-gate · sim-unit pass |
| 시험 뒤 프로세스 | — | 이 워크트리 · sim-own- 프로세스 0 · 8090 LISTEN 0 |

- sample-toy가 실제로 돌았다는 증거: 채널에 `proposals/sample-toy/BB-…-1500-*/1,2` · `bubbles/sample-toy/…` 기록 · 스샷 `reproposal-lane-ca.png` · `reproposal-lane-la.png`

## 망가뜨리기 (scratch · `git checkout`으로 되돌림 · 커밋 0 · 워크트리 clean 확인)
1. `serve.mjs` `/sim/failures` record에서 `on_proposal` 한 줄 삭제 → 종료 1 · 1 failed 2 passed (nit 4 새 시험만 빨강)
2. `proposal.js`에서 마지막 레인을 볼 때만 `.pp-band`를 `min-width:4000px`로 → 종료 1 · 1 failed 2 passed (nit 3 시험 빨강: `la 레인 제안 띠 가로로 넘침: {"doc":2836,…}` · 둘째 레인에서 잡힘 = 모든 레인을 실제로 돈다)

## 동작 같음
`bubbleChain`은 순수 함수다. 두 길 모두 두 번의 호출 사이에 `b.targets`가 바뀌지 않는다. `on_proposal`은 여전히 record의 첫 키이고, failures 길의 early return 위치도 그대로다. 그래서 inbox · failures 기록 결과가 같다. 기존 G 시험의 단언은 빠지거나 약해지지 않았다.

## 범용 5항
1. intake app 필드 — 해당 없음
2. 레인 수 무관 — 통과
3. whereOf 레인 3개 — 해당 없음
4. 단계 사진 레인 무관 — 해당 없음
5. 앱 이름 · 경로 — 통과 (charter 36=36 · 하드코딩 "POS"/"손님" 비교 0)

## nit
1. 실패 길 시험(nit 4)은 첫 레인에서만 돈다.
2. 참고: sample-toy에서도 serve가 새 말풍선 · 실패 케이스를 옛 평평한 자리(`bubbles/<id>.json` · `fails/<case>/`)에 쓴다. 이것은 main의 동작이고 이 PR 범위 밖이다. 진단 U1에 이미 올라 있어 새로 미루지 않음.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0)

## 로그
`/private/tmp/claude-501/s/792283397141/scratchpad/` — unit.log · pos1~3.log · toy-r1~r3/ (e2e.log · shots) · toy-break1/ · toy-break2/ · simflow.log · review.md
