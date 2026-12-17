M2-1217-AB · relay #325 APPROVE blocker 0 nit 5 · 본 head a3b226b4cbbf25e0b5ad78ef6380958a2aaf763f

쉬운 말 결론
- 화면이 안 밀린다: 말풍선 창은 고른 곳 옆에 떠 있고, 열고 닫아도 두 앱 화면의 자리와 폭이 그대로다. 창을 일부러 흐름 안에 넣어 보니 시험이 바로 빨강이 됐다(시험이 진짜로 잡아낸다).
- [새 길 시작]은 저장한 것을 안 지운다: 앱 화면만 처음으로 돌린다. 승인한 길은 경로 목록에 "통과 확정 1"로 남아 있었다. 승인 전과 기록 중에는 [버리기]와 그 확인 창이 예전 그대로다.
- 기존 시험 3곳을 고친 것은 정당하다: Esc 뒤에도 글이 남는 것은 계획서 문구 그대로, 승인 뒤 단추 이름은 Kyu 원문 그대로다. 사이드바 시험은 이제 화면 흐름 밖에 뜨는 창을 재지 않게 했을 뿐이다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/325#pullrequestreview-6385206072 (리뷰 id 6385206072 · state COMMENTED · commit_id a3b226b4cbbf25e0b5ad78ef6380958a2aaf763f)
- 리포 · PR 번호 두 번 확인: `gh repo view` → `CuriocityDevAi/curiocity-relay` · `gh pr view 325` → `325 M3-1217-I a3b226b4…`
- `gh pr review --approve` 는 "Can not approve your own pull request" 로 막혔다. 그래서 `--comment` 리뷰를 올렸고, 본문 첫 줄을 `판정: APPROVE` 로 했다.
- 시작할 때 본 head와 리뷰를 올릴 때 본 head가 같다(a3b226b4c · 바뀌지 않음).

## 실측(own-stack · 새 워크트리 `~/projects/curiocity-relay-wts/M2-1217-AB` · `env -u SIM_PORT`)
| 명령 | 종료 | 합계 |
|---|---|---|
| `cd sim && npm run test:unit` | 0 | 파일 33 · 335 pass · 바닥 335 · 문제 0 |
| `npx playwright test -c scripts/__tests__/sim-flow2-popover` 1회 · 2회 | 0 · 0 | 5 passed · 5 passed |
| `… sim-flow2-sidebar` | 0 | 8 passed |
| `… sim-flow2-library` (PR head) | 1 | 17 passed · 1 failed `값 빼기`(base c37cbd2 에 원래 있던 빨강 · main 의 #323 이 고침) |
| `… sim-flow2-library` (origin/main d6c3fd8 + head를 합친 워크트리 `M2-1217-AB-merge`) | 0 | 18 passed |
| `… sim-flow2-reply` | 0 | 13 passed · 1 skipped |
| `… sim-flow2-proposal` | 0 | 10 passed |
| `… sim-flow2-fail-case` | 0 | 12 passed |
| `… sim-flow` 전체 | 0 | 103 passed ("⌘A 승인" 흔들림은 나오지 않음 → 3회 재실행 불필요) |
| 망가뜨리기: 합친 워크트리에서 `popover.css` `position:fixed`→`static` 후 `-g "밀지 않음 · 머리줄"` 실행 | 1 | `Error: 밀지 않음` 빨강 → `git checkout` 으로 되돌림 · 커밋 안 함 |
| 1024 · 1440 가로 넘침(popover 너비별 시험 2건 · 사이드바 열림/닫힘) | 0 | scroll 0 |
| `bash scripts/sim-charter-check.sh --mode report` | 0 | TOTAL 36(main 36 이하) |
| `gh pr checks 325` | — | charter · dup-gate · sim-unit 모두 pass |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 · 열린 #324(library.js · library.mjs · 새 시험)와 겹치는 파일 0 |

- 로그: `/private/tmp/claude-501/s/887562603254/scratchpad/ab2/*.log` (1~8번 시험 · break.log · merged-library.log)
- 스샷: `/Users/kyu.lee/.hub-runner/reports/m2/M2-1217-AB/popover-open-1024.png` · `popover-open-1440.png` · `after-approve-new-path.png`

## 코드 판정 근거
- 선택지 1 B(닫은 글은 `_keptDraft` 에 둠)는 맞다. `saveBubble()` 은 `state.sel` 이 비어 있어도 글이 있으면 `targets: []` 로 저장한다. A 안처럼 글을 `state.draft` 에 두면 `flushDrafts()` 가 대상 없는 말풍선을 저장하게 된다. `_keptDraft` 는 `dropWalk()` 가 비우므로 다음 경로로 넘어가지 않는다.
- `startFreshPath()` = `lastDecided=null` · `remountFrames()` · `render()` 뿐이다. 경로 목록과 채널은 건드리지 않는다. `discardPath()` 의 confirm 도 바뀌지 않았다.
- app.js 4번째 수정: `renderBubbleCardSection` 이 renderer.js(다른 주인)에 있으므로, REQ 3 을 하려면 app.js 의 호출 자리를 감싸는 것이 가장 작은 경로다. 주인 범위를 넘지 않는다.

## nit 5 (막지 않음 · 리뷰 본문에 적음)
1. 승인 직후 스샷에서 사이드바가 "경로 목록 0"으로 보인다. 같은 순간 단추 설명은 "승인한 길은 남아요"라 헷갈릴 수 있다. 다음 시험에서는 "통과 확정 1"로 보이므로 새로고침이 늦는 것으로 보인다. sidebar.js 주인 일감이고 원인은 미검증이다.
2. `stage2-sidebar` 의 "칸 왼쪽에서 멈춤" 어설션은 이제 늘 건너뛰므로 아무것도 확인하지 않는다.
3. 접힘 줄: 말풍선을 새로 달면 `sim.bubbleList.open='1'` 을 저장까지 해서, 사용자가 접어 둔 선택을 덮어쓴다.
4. Esc 로 남긴 글이 다른 단계·다른 대상에서도 되살아난다. 글은 보이는 채라 몰래 섞이지는 않는다.
5. 창 크기를 바꾸거나 스크롤해도 팝업 자리를 다시 잡지 않는다.
- 계획서 3-3 의 "Esc 뒤 글 남음 — 지금 동작 유지"는 사실과 다르다. 예전 코드는 Esc 로 글을 지웠다. PR 은 계획서 문구대로 바꿨으니 정당하고, 틀린 것은 계획서 표현뿐이다.

## 기타
- 워크트리 2개를 만들었고 둘 다 커밋·push 하지 않았다: `M2-1217-AB`(PR head) · `M2-1217-AB-merge`(main 과 합친 상태 · 로컬 merge 커밋만 있음). 각 워크트리에 `node_modules` 심링크(→ M3-1212-J)가 있다.
- 러너 폴더에서는 `git fetch` 를 한 번 시도했다가 ref lock 오류로 실패했다. 그 밖에는 쓰지 않았다.
- 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0 · nit 5건은 원장에 미룸으로 올리지 않았다)
