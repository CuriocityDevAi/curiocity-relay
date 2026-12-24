R0-1224-A · relay #411 APPROVE · blocker 0 nit 4 · 본 head 7539eb45d95edb67c123555f6fba798089da3d8c
고친 게 먹나: 먹는다. 새 시험 4개가 main 코드에서는 실패하고 PR 에서는 통과한다.
러너가 위험해지지 않나: 죽을 경로는 못 찾았고, 호출 수는 예산 40 안이며 preflight 는 전부 status=0 이다.
머지해도 되나: 된다. nit 4건은 드문 경우라 머지를 막지 않는다.

## PR 리뷰
- https://github.com/CuriocityDevAi/curiocity-relay/pull/411#pullrequestreview-6491084849
- 주소가 `curiocity-relay/pull/411` 인 것을 확인했다. 같은 계정이라 COMMENT 리뷰로 올렸고 본문 첫 줄이 `판정: APPROVE` 다.
- head 는 시작할 때와 올리기 직전 모두 `7539eb45d95edb67c123555f6fba798089da3d8c` (OPEN).

## REQ 결과
1. 바뀐 파일은 `scripts/lib/ci-health.mjs` · `scripts/test/ci-health-k.test.mjs` · `scripts/test/ci-health.test.mjs` 셋 (+268 / -40). 제품 코드 0줄.
2. 시험
   | 대상 | 통과 | 실패 | 종료 코드 |
   |---|---|---|---|
   | PR head | 66 | 0 | 0 |
   | origin/main `0a5be37af6` | 61 | 0 | 0 |
   | main 코드 + PR 시험 | 62 | 4 (J-2b · T-1 · T-3 · T-4) | 1 |

   origin/main 그대로에는 새 시험이 없어서, "main 에서 실패"는 셋째 줄로 확인했다. T-2 는 전후 모두 통과한다.
3. 정확성
   - 메모리 키는 `repo:run.id:run_attempt`, 파일 중복 검사는 job.id 다.
   - 복사된 잡은 이름 + completed_at 으로 거른다. 실제 run 2개에서 16개 중 복사본 7개가 이 기준에 맞았다.
   - 커서보다 오래된 run 은 created_at 7일 안에서 `run_attempt > 1` 이고 `updated_at >= rerun 커서` 인 것만 읽는다. 첫 rerun 커서는 2시간 전, 이후는 스캔 시작 - 10분이다.
   - 실제 상한은 최신 100개이기도 하다. 측정 시 storeport 목록의 가장 오래된 run 은 2026-12-21T23:24Z 였다.
4. 비용·안전
   - 실제 GitHub 5틱(두 리포, 4틱째 앞에서 캐시 초기화): 호출 15 · 9 · 9 · 12 · 9. overflow 없음.
   - 23줄, id 중복 0, repo+job+completed_at+workflow+pr 중복 0.
   - 목록 응답 1.3MB · 1.5MB (maxBuffer 8MB), 호출 1.6~1.8초 (제한 10초).
   - 메모리 캐시는 run 시도당 키 하나가 늘고 상한은 없다(기존과 같은 구조, 러너 재기동 때 비워짐).
   - 예외는 run 단위 catch, `collectHistoryForRepo`, `fetchCiHealth` 바깥 try 에서 받는다.
   - 고치기 전 코드의 틱당 호출 수는 직접 재지 않았다(작성자 값: 평소 storeport 4회, 전후 동일).
5. preflight
   - `node --check hub-runner-v8.11.mjs` status=0.
   - 아래 selftest 37개 전부 status=0, 종료 코드 0. PR 본문의 목록과 같다.
   - stale-lock · merge-fail3 · report-path-off · main-guard-d · main-guard-e · head-moved-unrelated · safe-push-detached · watchdog-fork-wake · login-expiry · pane-busy-ext · report-intermediate · proxy-land-busy · pane-busy-stable · bug1-cwd-fix · bug2-early-collect · bug3-dispatch-guard · bug4-shell-report-done · bug5-untracked-pull · prompt-file · continuation-stuck · guard-git-block · guard-gh-block · max-turns-parse · bug7-relay-report-early-recover · m1206c-untracked-quarantine · m1210a-note-let · m1210a-state-reset · m1211b-status-wt-heal · m1211b-tmux-backend · m1211c-paste-send · m1211c-stale-claim · m1211i-model-pick · m1212i-device · selfupdate-busy-wait · selfupdate-drain-gate · m1213v-append-keep · m1213x-outage
   - ci-health · ci-background import status=0.
6. blocker 해당 없음.

## nit 4
1. `filter=all` 이 100개 한 장만 읽는다. 잡 16개 run 은 7번째 시도부터 누락이나 복사본 중복이 가능하다.
2. 재실행 루프가 `stop` 에서 break 한다. 한 run 이 계속 실패하면 뒤의 재실행이 밀린다.
3. 고치기 전 코드가 복사본을 적은 run 을 새 코드가 다시 읽으면 원본이 추가로 적힌다(설치 시점 최근 2시간 재실행). 목록·jobs 조회 사이에 재실행이 시작돼도 같다. 코드를 읽고 판단한 것이며 재현하지 않았다.
4. 평소 틱에도 목록을 최대 100개 받는다. 그 밖의 run 재실행은 못 잡는다.

## 실제로 친 주요 명령
- `git -C ~/projects/curiocity-relay fetch -q origin main M1-1223-A` (0)
- `git -C ~/projects/curiocity-relay worktree add --detach ~/projects/curiocity-relay-wts/R0-1224-A origin/main` (0)
- `node --test --test-reporter=tap scripts/test/ci-health.test.mjs scripts/test/ci-health-k.test.mjs` (위 표)
- `HOME=<임시 폴더> node scripts/hub-runner-v8.11.mjs --selftest-selfupdate-preflight` (0)
- `gh api repos/CuriocityDevAi/<리포>/actions/runs?...` · `.../jobs?per_page=100&filter=all` (읽기만)
- `node <scratchpad>/e2e.mjs` — `fetchCiHealth` 를 임시 repoRoot 로 5틱 (0)
- `gh pr review 411 -R CuriocityDevAi/curiocity-relay --comment --body-file review.md` (0)

## 미검증
- 설치된 Air 러너에서의 실제 동작, tower 화면 숫자.

## 기타
- 코드 수정 · PR 가지 push · 머지 없음. 리포트는 지시대로 이 경로에만 저장했고 commit/push 하지 않았다.
- 검토용 워크트리 `~/projects/curiocity-relay-wts/R0-1224-A` 는 남아 있다.
- 기술 선택
  - 선택지: preflight 를 PR 본문 확인만 / 직접 실행
  - 채택: 직접 실행(HOME 분리)
  - 이유: 머지되면 러너에 바로 들어가는 파일이라 로그를 재확인했다.
- 이연 순증감: 이 리뷰 +4 (nit 4건, 고치지 않음). PR 자체는 +1 (과거 재실행 기록 미보충).
