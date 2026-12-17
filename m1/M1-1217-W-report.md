M1-1217-W · relay #337 CHANGES · blocker 1 nit 2 · ⌘A 반복 0/20 실패 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 841b1f3c5b83abc426ce7ef371f4d0262816d7b9

쉬운 말 결론
1. 흔들림이 잡혔나: 이번에도 20번 모두 초록(0/20)이고 103개 전체도 초록이다. 다만 고치기 전에도 M3 가 0/20 이라 "고쳐서 잡혔다"는 아직 증명되지 않았다(원인은 추정).
2. 진짜 고장을 가리지 않나: **가린다.** 앱이 막힘을 "딱 한 번" 뚫는 고장을 일부러 넣었더니 원래 시험은 빨강, 고친 시험은 다시 해 보는 사이에 바뀐 상태를 기준으로 삼아 초록이 됐다. 계속 뚫리는 고장(버튼이 켜짐 · 대기가 안 풀림)은 둘 다 빨강.
3. 머지해도 되나: 아직 안 된다. "다시 해 보기"를 force 클릭 한 줄로 좁히거나(A안), 요청 수 · 경로 상태 확인을 다시 해 보기 밖으로 빼면 된다 — 두 번째 방법은 같은 고장에서 빨강이 되는 것까지 실측했다.

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/337#pullrequestreview-6387222286 (리포 · PR 번호 올리기 전 `gh pr view 337 -R CuriocityDevAi/curiocity-relay` 로 확인 · 올린 뒤 주소 `curiocity-relay/pull/337` 확인 · commit_id = 841b1f3c5)
- 같은 계정이라 REQUEST_CHANGES 가 막혀(`Can not request changes on your own pull request`) COMMENT 리뷰 · 첫 줄 `판정: CHANGES`.

## blocker 1 — toPass 가 한 번만 새는 회귀를 가림
- `expectBlocked` 는 시도마다 `approvalPosts`(새 listener) 와 `before = walkNow` 를 새로 잡는다 → 첫 시도의 부작용(경로 미승인 종료 · 확인창)이 다음 시도에서 "기준"이 돼 버린다.
- 고칠 방법: (권장) A안 = `expectBlocked` 안 force 클릭 한 줄만 `toPass` (다른 3 시험도 같이 풀림 · 파일 주인 범위를 `expectBlocked` 로 넓혀 재발부 필요) / 또는 이 시험에서 posts · before 를 toPass 밖으로 올리고 뒤에서 비교(실측 빨강 확인).

## 실제로 친 명령 · 종료 코드 · 합계
worktree `~/projects/curiocity-relay-wts/M1-1217-W`(PR head detach · 커밋 없음) · own-stack(새 DB · 빈 채널 · 자체 포트) · 실채널 · 8094/8095 · 러너 폴더 쓰기 없음. 로그: /private/tmp/claude-501/s/087558209598/scratchpad/w/*.log

| 명령 | 종료 | 합계 |
|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow -g "⌘A 로 승인을 걸어 둔 뒤" --repeat-each 20` (전체 돌림과 동시) | 0 | 20 passed · 실패 0/20 (4.2m) |
| `npx playwright test -c scripts/__tests__/sim-flow` | 0 | 103 passed (14.5m) |
| `git diff --stat origin/main...HEAD` | 0 | `flow.e2e.spec.mjs` 1개 (+4 −1) · 범위 밖 0 |
| `gh pr checks 337` | 0 | charter · dup-gate · sim-unit pass |
| `bash scripts/sim-charter-check.sh --mode report` | 0 | PR 36 · main(24728e7c6) 36 · 증가 0 |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 (43c0fc406) |

망가뜨리기(scratch worktree `M1-1217-W-break` · 커밋 안 함 · 끝나고 지움) · 각 `-g "⌘A 로 승인을 걸어 둔 뒤"` 1회:
| 망가뜨린 것 | 결과 |
|---|---|
| ① 틀림을 달아도 대기가 안 풀림(`app.js:1763` 주석) | EXIT 1 · 빨강 5.2s (367줄 · toPass 밖) |
| ② ⌘A · Enter 막힘 가드 2곳만 끔(`app.js:1569` · `:922`) | EXIT 0 · 초록 — render 의 `:1763` 이 대기를 매번 풀어 실제로 안 깨짐(시험 잘못 아님) |
| ③ 틀림 있어도 [통과로 종료] 켜짐(`flow.js` disabled 끔 + `:922` 끔) | EXIT 1 · 빨강 35.3s (toPass 30s 초과) |
| ④ 첫 Enter 한 번만 막힘 뚫림 — PR 시험 | **EXIT 0 · 초록 21.3s (가림)** |
| ④ — 원래 시험(`await expectBlocked(page)`) | EXIT 1 · 빨강 20.7s (`unsent-confirm` 1개) |
| ④ — posts/before 를 toPass 밖으로 올린 고침 | EXIT 1 · 빨강 21.4s (walkNow 다름) |

미검증: CPU 부하 반복(시간 상한으로 생략 · 전체 돌림과 동시라 약한 부하만 걸림).

## 설계심 범용 5항
1~5 모두 해당 없음(시험 파일 1개 · `sim/**` · `scripts/sim-*` 변경 0 · charter 36=36). 빠짐 0.

## nit
1. 원인이 trace 없이 추정 · 고친 뒤 0/30 과 고치기 전 0/20 이 구별 안 됨 → sim-flow config 에 `trace: 'retain-on-failure'` 권장(범위 밖).
2. `approvalPosts` listener 가 시도마다 쌓임(무해).

## n2 의견
B + C 동의. 빠진 위험: 공개 리포 self-hosted 러너 = 포크 PR 임의 코드 실행 → `head.repo == github.repository` 조건 + 외부 기여자 승인 필수 + `pull_request_target` 금지 + 비밀 없는 전용 사용자로 러너 실행 + 상시 8094/8095 와 안 겹치게 own-stack 만.

## 이연 순증감: +1
- 새로 미룸 1: sim-flow 실패 trace 보존(nit 1). 끝낸 미룸 0(n1 은 CHANGES 라 아직 안 끝남).
