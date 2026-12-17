R0-1217-AW · relay #344 APPROVE · blocker 0 nit 5 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 1bb0a306c902ee91c08abc30c0d88a9a7b076852

## 쉬운 말 결론
- 다른 앱으로도 도나: 돈다. 경로 시험이 이제 설정에 있는 모든 레인을 돈다. 견본 앱(sample-toy) 설정으로 3번 돌렸고 3번 다 통과했다(건너뛰지 않음). 시험에 `pos` 를 박아 넣으면 견본 앱에서 빨강이 되는 것도 확인했다.
- 기존 시험이 느슨해졌나: 크게는 아니다. 302 · 200 · 라우트 오류 단언은 모두 남았고 오히려 늘었다. 손님 화면이 그려졌는지 보는 단언만 조금 느슨해졌다("-screen" 이 붙은 testid → 아무 testid). 이건 nit 로 적고 후속 일감으로 넘겼다. 가림 판정은 옛 판정으로 되돌리면 빨강이 된다.
- 머지해도 되나: 된다. 13/13 초록 3회, CI 3개 초록, main 과 충돌 없음, charter 36 = 36.

## PR 리뷰
- https://github.com/CuriocityDevAi/curiocity-relay/pull/344#pullrequestreview-6389684822 (COMMENT · 첫 줄 `판정: APPROVE` · commit_id 1bb0a306c · 같은 계정이라 `--approve` 가 막혀서 COMMENT 로 올림)
- 올리기 전과 올린 뒤에 리포 `CuriocityDevAi/curiocity-relay` · PR #344 인지 확인했다. 시작할 때와 리뷰할 때 head 가 같았다(1bb0a306c).

## 실제로 친 명령 (worktree ~/projects/curiocity-relay-wts/R0-1217-AW detach · node_modules 는 임시 심볼릭 링크로 걸었다가 지움 · `env -u SIM_PORT -u SIM_SP_PORT` · own-stack 임시 포트)
| 명령 | 종료 | 결과 |
|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-timeline` ×3 | 0/0/0 | 13 passed ×3 (1.3m) |
| `npx playwright test -c scripts/__tests__/sim-timeline/playwright.sample-toy.config.mjs` ×3 | 0/0/0 | 1 passed ×3 |
| `node --test scripts/__tests__/sim-timeline/lanes.test.mjs` | 0 | tests 3 pass 3 skip 0 |
| 망가뜨리기 ①: `lanes.mjs` topAt 을 `IFRAME → null` 로 바꾸고 `-g '가림 판정'` 실행 | 1 | Expected `iframe#frame-cd` / Received null · `git checkout` 으로 원복 |
| 망가뜨리기 ②: lanes 시험 리다이렉트 목록을 `/pos` 로 박고 sample-toy 로 실행 | 1 | Expected 302 / Received 404 · 원복 |
| `bash scripts/sim-charter-check.sh --mode report` head / origin/main 3f323ea3f | 0/0 | TOTAL:36 / TOTAL:36 |
| `gh pr checks 344` | 0 | charter · dup-gate · sim-unit pass |
| `git merge-tree --write-tree origin/main 1bb0a306c` | 0 | 충돌 없음 (tree f5401d24f) |
- 끝난 뒤: 이 시험이 띄운 serve.mjs 0개 · 시작 전보다 새로 생긴 리스너는 전부 다른 세션(M3-1217-S · M0-1217-V · storeport) 것 · `$TMPDIR/sim-toy-*` 0개 · `$TMPDIR/sim-*` 856 → 856 · worktree 는 git status 깨끗함(test-results 지움).
- 로그: /private/tmp/claude-501/s/495759412040/scratchpad/logs/ (run1-3.log · toy1-3.log · unit.log · break1.log · break2.log · charter-head.log · charter-main.log) · 리뷰 본문: /private/tmp/claude-501/s/495759412040/scratchpad/review.md

## 약속 유지 (main timeline 시험에서 빠진 단언 ↔ lanes 시험)
- 302 + location: `/cd` · `/pos` · `/pos?x=1` → 모든 레인 `/<id>` · `/<id>?x=1` (meros 4줄) — 같거나 강함
- 리다이렉트 없이 200: 같음 (meros 두 레인 다 externalUrl 아님)
- Unmatched Route 없음: `/cd` 만 → 모든 서빙 레인 — 강함
- `/pos` 상품 카드: 직접 `/pos` 에선 아무 testid 지만, beforeEach 가 셸 iframe 에서 카드를 45초 기다림 — 실질 같음
- `/cd` 화면 `-screen` testid → 아무 testid, 주소가 정확히 같음 → mountPath 로 시작 — 조금 약함 (nit 1)

## 범용 5항
1. intake app 필드 — 해당 없음
2. 레인 수 무관 — 통과
3. whereOf 레인 3개 — 해당 없음 (whereOf 안 건드림 · 대신 slashCases/drawnLanes 에 레인 3개 예시 있음)
4. 단계 사진 레인 무관 — 해당 없음
5. 앱 이름 · 경로 금지 — 통과 (charter 36=36 · 새 파일 5개에 앱 이름/경로 0건)

## nit
1. 손님 화면 단언이 느슨해짐 → 레인 설정에 선택 필드 `readyTestId` 두는 후속 일감 제안
2. `[data-testid]` 를 `.first()` 로 고르면 숨은 요소가 걸려 거짓 빨강이 날 수 있음 → `:visible` 권장
3. sample-toy 는 레인이 전부 externalUrl 이라 화면 확인 반복이 0번 돈다 (리다이렉트만 실제로 확인) — annotation 으로 남기면 좋음
4. lanes.test.mjs 가 CI 에 안 걸림 (PR 이 인정함)
5. 실패하면 리포 루트에 `test-results/` 가 untracked 로 남음 (.gitignore 에 없음 · 이 PR 탓 아님)

## 선택지 · 채택 · 이유
- 손님 화면 단언이 느슨해진 것을 blocker(CHANGES)로 볼지 nit 로 볼지 → nit 로 채택. 단언이 빠진 게 아니라 덜 구체적이 된 것이고, 라우트 오류와 mountPath 확인은 남아 있다. 옛 세기로 돌리려면 설정 필드가 필요한데 그건 M2 범위(시험만) 밖이다.

## 이연 순증감
- +1 (nit 1 의 readyTestId 후속 일감을 새로 미룸) − 0 = **+1**
