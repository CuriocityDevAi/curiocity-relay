R0-1217-AZ · relay #346 APPROVE · blocker 0 nit 2 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 0a34aef17b16ba677f538593b2348d57b24e93bb

쉬운 말 결론
- 고친 것이 정말 되나: 된다. 같은 카드를 고르면 창이 이제 늘 같은 자리에 뜬다. 지난번 3번 중 2번 빨강이던 기존 창 시험이 3번 모두 초록이고, 시험을 약하게 바꾸지도 않았다.
- 다른 앱으로도 도나: 돈다. 코드는 레인 수 · 이름을 보지 않고, 견본 앱(sample-toy) 시험도 건너뛰지 않고 3번 통과했다.
- 머지해도 되나: 된다. 기존 시험 전부(sim-flow 103 포함) · CI 초록 · main 과 #349 모두 충돌 없음. 남은 점: 큰 화면 첫 줄 카드에서 창이 POS 레인 머리줄 [화면 전체] 단추 일부를 덮는다(nit).

## PR 리뷰
- 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/346#pullrequestreview-6394059062 (`curiocity-relay/pull/346` 확인 · COMMENTED · commit_id 0a34aef17 · 본문 첫 줄 `판정: APPROVE`)
- 덧붙임 댓글(sim-flow 결과): https://github.com/CuriocityDevAi/curiocity-relay/pull/346#issuecomment-7810889097
- 올리기 전 리포 · PR 번호 두 번 확인: `CuriocityDevAi/curiocity-relay` #346, head 시작 때와 올리기 직전 모두 0a34aef17.

## AX 지적 대조
- blocker 1 흔들림 — 풀림. `sim/core/shell/flow.js:197` 후보 대상 좌표 순 정렬 · `:249-255` 최저값 + max(0.5, 15%) 안이면 앞 후보. sim-flow2-popover 6/6 ×3.
- 시험 강도 — 약해지지 않음. `stage2-popover.e2e.spec.mjs:63-70` 빈 쪽으로 끌고 같은 60px 기준.
- nit 2 셸 단추 — 일부 풀림. `flow.js:201-211` shellControlBoxes(모양으로 찾음) · `:252-254` 두 번째 단계 감점. 1440 첫 줄 카드는 여전히 [화면 전체] 일부 덮음(의도된 우선순위, PR 본문에 적힘).
- nit 1 — 풀림(이름 "회귀 지킴" + 셸 단추 · 다시 열면 같은 자리 확인 추가 `popover-place.e2e.spec.mjs:77,90`). nit 5 — blocker 1 과 같이 풀림. nit 3·4 — PR 이연 절에 적힘.

## nit 4·5 겹침 (#325)
- 겹침 없음. 바뀐 곳 `flow.js:123` · `:159-226` · `:235-255` 뿐. resize/scroll 구독 추가 없음 · `_escSnap`/`_keptDraft`(128-142 · 287-292 · 742) 그대로.

## 다른 PR 겹침
- `git merge-tree --write-tree pr/349 0a34aef17` → exit 0 · 충돌 없음(5fe7a1266).

## 범용 5항
1 intake app 필드 해당 없음 · 2 레인 수 무관 통과 · 3 whereOf 레인 3개 해당 없음 · 4 단계 사진 해당 없음(단계 사진 코드 안 건드림) · 5 앱 이름 · 경로 금지 통과(charter head 36 = main 36).

## 실제로 친 명령 · 종료 코드 · 합계
(worktree `~/projects/curiocity-relay-wts/R0-1217-AZ` · detached 0a34aef17 · node_modules 는 M3-1212-J 심링크 · `env -u SIM_PORT -u SIM_CHANNEL_DIR -u SIM_OFF_PORT`)
| 명령 | 결과 |
|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow2-popover` ×3 | 6 passed ×3 · exit 0 ×3 |
| `npx playwright test -c scripts/__tests__/sim-flow2-popover-place` ×3 | 4 passed ×3 · exit 0 ×3 · sample-toy pass(skip 0) |
| `npx playwright test -c scripts/__tests__/sim-timeline` | 13 passed · exit 0 |
| `npx playwright test -c scripts/__tests__/sim-flow` | 1회째 exit 1 환경 실패(허브 동시 상한 3 · 다른 작업 스택) · 2회째 103 passed (14.0m) · exit 0 |
| `cd sim && npm run test:unit` | 1회째 exit 1(시간 상한 300초 · 부하 4~5) · 2회째 exit 0 · pass 466 · 바닥 466 |
| `bash scripts/sim-charter-check.sh --mode report` | head TOTAL:36 · main TOTAL:36(origin/main archive) |
| `gh pr checks 346` | charter · dup-gate · sim-unit pass |
| `git merge-tree --write-tree origin/main HEAD` | exit 0 · 충돌 없음(389a6bf40) |
| 시험 뒤 포트 | 내가 띄운 것 0(8092 내려감). 전후 차이는 다른 작업 스택(8096 · 8098 내려감 · 8089 storeport-sim 다른 작업)뿐 |

## 스샷 · 로그 (로컬 scratch)
- 로그: /private/tmp/claude-501/s/103742196131/scratchpad/logs/ (pop-1..3 · place-1..3 · timeline · unit · unit-2 · flow · flow-2 · mt-main · mt-349)
- 스샷: /private/tmp/claude-501/s/103742196131/scratchpad/logs/shots-place/ (app-pos-1440 · app-pos-1024 · timeline-chip-1440 · sample-toy-timeline-chip-1440)

## Kyu 확인 항목
- 설계심에서 카드 하나를 Shift+클릭해 창을 띄운 채 옆 카드를 Shift+클릭 → 창 맨 위 "대상" 줄에 2개 · 창을 닫고 같은 카드를 다시 고르면 같은 자리.

## 쓰지 않은 곳
- 코드 수정 · 커밋 · push 없음. 실채널 · 상시 서버 8094/8095 · Air 설치본에 쓰지 않음. 러너 relay 폴더에서는 fetch(main · pull/346 · pull/349 ref)와 worktree add 만 했다. 리뷰 worktree 는 남겨 둠(심링크 · test-results 만).

## 이연 순증감
- 0 (새로 미룬 것 0 − 끝낸 미룬 것 0 · nit 2건은 리뷰 본문에만)
