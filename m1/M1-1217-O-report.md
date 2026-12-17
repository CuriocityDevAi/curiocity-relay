M1-1217-O · relay #322 APPROVE blocker 0 nit 3 · 본 head 5536818f0d071fb92c54060c32ce4eb7f6270b35

**쉬운 말 결론**
1. 1024 에서 안 잘리나 — **안 잘립니다.** 1024 · 1440 × 사이드바 열림/닫힘 × 대상 고름/안 고름 8칸 모두 가로 스크롤 0 · 두 화면 오른쪽 끝이 창 안입니다(1024 열림 1008 ≤ 1024).
2. 기존 시험이 다 초록인가 — **이 PR 때문에 빨강인 것은 없습니다.** 기존 시험 파일은 손대지 않았고, library "값 빼기" 1건은 main 에서도 똑같이 빨강(이 PR 밖), sim-flow "⌘A 승인" 1건은 한 번 흔들렸다가 다시 8번 초록입니다.
3. 남은 것 — 흔들린 시험 1건 지켜보기 · 이 PR CI 에 e2e 잡이 없음 · 1024 에서 앱 그림이 작음(예전부터). 머지는 오케 몫.

## 리뷰
- 리포 `CuriocityDevAi/curiocity-relay` · PR #322 (가지 `M3-1217-B`) — `gh pr view` · `gh api …/pulls/322` 두 번 확인 · head `5536818f0d071fb92c54060c32ce4eb7f6270b35` (발부 `5536818f0d07` 와 같음 · 바뀌지 않음)
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/322#pullrequestreview-6384104191 (COMMENT · 본문 첫 줄 `판정: APPROVE` · commit_id = 위 head) — 주소가 `curiocity-relay/pull/322` 인 것 확인

## REQ 1 · B1 — 고쳐짐 (탐침 실측 · scratch `scripts/__tests__/m1-probe` · 커밋 안 함 · own-stack)
| 창 | 사이드바 | 대상 | scrollWidth | innerWidth | 두 프레임 오른쪽 끝 | 말풍선 칸 왼쪽 |
|---|---|---|---|---|---|---|
| 1024 | 열림 | 안 고름 | 1024 | 1024 | 694 · 1008 | 폭 0 |
| 1024 | 닫힘 | 안 고름 | 1024 | 1024 | 629 · 1008 | 폭 0 |
| 1024 | 열림 | 고름 | 1024 | 1024 | 694 · 1008 | 아래 줄(≤1100 세로 배치) |
| 1024 | 닫힘 | 고름 | 1024 | 1024 | 629 · 1008 | 아래 줄 |
| 1440 | 열림 | 안 고름 | 1440 | 1440 | 971 · 1424 | 폭 0 |
| 1440 | 닫힘 | 안 고름 | 1440 | 1440 | 874 · 1408 | 폭 0 |
| 1440 | 열림 | 고름 | 1440 | 1440 | 718 · 1032 | 1044 |
| 1440 | 닫힘 | 고름 | 1440 | 1440 | 644 · 1032 | 1044 |
- 망가뜨리기(scratch 사본 · 워크트리 무변경): `framesFit` 에서 테두리(edge) 빼기 → 단위 9 중 1 fail(exit 1) · 최소 폭(min) 빼기 → 1 fail. 둘 다 잡힘.

## REQ 2 · B2 — 고쳐짐
- `git diff --name-status origin/main...HEAD -- scripts/__tests__/` = `A sim-flow2-sidebar/playwright.config.mjs` · `A …/stage2-sidebar.e2e.spec.mjs` 만. 기존 e2e 파일 변경 0 → 앱 쪽으로 고침.
- library "값 빼기 … 짝과 마지막 값은 거절": origin/main `78176eedf` 워크트리에서도 같은 단언(`[data-testid-path-confirm-error]` not found)으로 1 failed → blocker 아님(M3-1217-H 몫).
- sim-flow "⌘A 로 승인을 걸어 둔 뒤 틀림을 달면 대기가 풀린다": 첫 돌림 `통과로 종료` Element is not visible → PR 재돌림 3/3 · 5/5 초록, main 3/3 초록. 흔들림(PR 합 1/9).

## REQ 3 · 앞 nit
- N1 고쳐짐: `sidebar.js:163 sbFramesObs.observe(el)` 주석 처리 → `sim-flow2-sidebar` 1 failed("1440 · 열림 · Shift+클릭…" intoPanel 0 → 380) · 7 passed · `git checkout` 으로 되돌림.
- N2 고쳐짐: 1440 열림 · 고름 프레임 끝 1032 < 칸 왼쪽 1044(파고듦 0).
- N3 · N4 는 PR 본문 "남긴 것"에 있음.

## nit (머지 막지 않음)
- n1 sim-flow "⌘A 승인" 흔들림 1/9 (main 0/3) — 원인 미검증.
- n2 PR CI 에 e2e 잡 없음(charter · dup-gate · sim-unit 만).
- n3 1024 열림에서 앱 그림 작음(fit 0.51 · ×0.17) — 본문 "남긴 것" 머리줄 두 줄 건과 같은 뿌리 · 범위 밖.

## 실제로 친 명령 · 종료 · 합계 (worktree `~/projects/curiocity-relay-wts/M1-1217-O` 가지 M1-1217-O = PR head · main 확인용 `…/M1-1217-O-main` = origin/main 78176eedf · 커밋 · push 없음 · e2e 전부 own-stack 새 DB · 빈 채널 · 8094/8095 · 실채널 안 씀)
| 명령 | 코드 | 종료 | 합계 |
|---|---|---|---|
| `cd sim && npm run test:unit` | PR | 0 | 파일 33 · 335 pass · 바닥 335 · 문제 0 |
| `npx playwright test -c scripts/__tests__/sim-flow2-sidebar` | PR | 0 | 8 passed |
| `… sim-flow2-library` | PR | 1 | 17 passed · 1 failed("값 빼기") |
| `… sim-flow2-library -g "값 빼기"` | main | 1 | 1 failed (같은 단언) |
| `… sim-flow2-reply` | PR | 0 | 12 passed · 2 skipped |
| `… sim-flow2-proposal` | PR | 0 | 9 passed · 1 skipped |
| `… sim-flow2-proposal-reset` | PR | 0 | 1 passed |
| `… sim-flow2-fail-case` | PR | 0 | 12 passed |
| `… sim-flow` | PR | 1 | 102 passed · 1 failed("⌘A 승인") |
| `… sim-flow -g "⌘A 로 승인을 걸어 둔 뒤" --repeat-each 3` | PR / main | 0 / 0 | 3 passed / 3 passed |
| 같은 것 `--repeat-each 5` | PR | 0 | 5 passed |
| 탐침 `-c scripts/__tests__/m1-probe` (1024 · 1440) | PR | 0 | 2 passed · 표 위 |
| 망가뜨리기 framesFit edge / min (`node --test` scratch 사본) | PR+변경 | 1 / 1 | 9 중 1 fail / 1 fail |
| 망가뜨리기 N1 → `sim-flow2-sidebar` | PR+변경 | 1 | 1 failed · 7 passed → 되돌림 |
| `gh pr checks 322` | — | 0 | charter · dup-gate · sim-unit pass (e2e 잡 없음) |
| `git merge-tree --write-tree origin/main HEAD` | — | 0 | 충돌 없음 (main 이 81커밋 앞) |
- 최종 워크트리 추적 파일 변경 0(untracked: node_modules 링크 · m1-probe · test-results).

## 스샷
`/Users/kyu.lee/.hub-runner/reports/m1/M1-1217-O/screenshots/` — `1024-open.png` · `1440-open.png` · `1024-open-target.png` · `1440-open-target.png` · 실측 `probe-1024.json` · `probe-1440.json`
(발부의 `m1/M1-1217-O-screenshots/` 는 relay 저장소 안이라, "리포트 · 산출물은 git 리포 밖" 상위 지시에 따라 리포트 옆에 둠 · 러너가 올림)

## 선택지 · 채택 · 이유
- 망가뜨리기 위치: (A) 워크트리 직접 수정 / (B) scratch 사본 → B. 같은 시각 e2e 가 워크트리 파일을 서빙 중이라 섞이지 않게.
- sim-flow "⌘A" 실패: blocker(회귀) / nit(흔들림) → nit. PR 재돌림 8/8 · main 3/3 초록 · 실패 단언이 사이드바와 직접 닿지 않음.

## 이연 순증감: +2
- 새로 미룸 2: n1 "⌘A 승인" 흔들림 원인 · n2 PR CI 에 e2e 잡 없음
- 끝낸 미룸 0 (N1 · N2 는 M3-1217-G 가 끝낸 것을 확인만 함)
- 미검증: merge · merge-send · outbox · parts · promote · fail-material e2e 는 이번에도 안 돌림.
