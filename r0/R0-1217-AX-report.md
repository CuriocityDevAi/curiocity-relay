R0-1217-AX · relay #346 CHANGES · blocker 1 nit 5 · 범용 5항 통과 3/해당 없음 2 (빠짐 0) · nit4·5 겹침 없음 · 본 head 3f7b4f834d5d172ba720889cdaf9d13b9204277c

쉬운 말 결론
- 옆 대상을 더 고를 수 있나: 된다. 상품 카드 하나를 고른 뒤 창을 띄운 채 바로 옆 카드를 하나 더 고를 수 있다(1440 · 1024 모두). 다만 창이 이제 위쪽으로 자주 가서 셸 위쪽 단추와 레인 머리줄 일부를 덮는다.
- 다른 앱으로도 도나: 돈다. 코드는 레인 수와 이름을 보지 않는다. 견본 앱(sample-toy, 레인 ca · la)으로 따로 띄운 시험도 건너뛰지 않고 통과했다.
- 머지해도 되나: 아직 안 된다. 기존 말풍선 창 시험(sim-flow2-popover)이 이 PR 에서 3번 중 2번 빨강이다. main 에서는 3번 모두 초록이다. 창이 화면 맨 위에 뜨면 "창을 위로 끈다" 확인이 막혀서 실패한다. 기존 시험을 고친 뒤 다시 리뷰해야 한다.

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/346#pullrequestreview-6390716326 (`curiocity-relay/pull/346` 확인 · COMMENTED · commit_id 3f7b4f834 · 본문 첫 줄 `판정: CHANGES`)
- `--request-changes` 는 "Can not request changes on your own pull request" 로 막혀서 COMMENT 리뷰로 올렸다.
- 올리기 전에 리포와 PR 번호를 두 번 확인했다: `CuriocityDevAi/curiocity-relay` #346, head 3f7b4f834d5d172ba720889cdaf9d13b9204277c(시작할 때와 올리기 직전이 같음).

## blocker 1 — 기존 시험 sim-flow2-popover 흔들림
- `stage2-popover.e2e.spec.mjs:67` `expect(moved.y).toBeLessThan(b.y - 60)` → Expected < -24 · Received 8.
- 새 자리 규칙이 상품 카드를 고르면 창을 대상 위(y≈36)에 놓을 때가 있다. 그러면 머리줄을 120px 위로 끌어도 clamp(8)에 막힌다. 카드 순서가 판마다 달라 창 자리도 판마다 바뀐다.
- head: exit 1 / exit 1 / exit 0 (1 failed 5 passed ×2 · 6 passed ×1) · main: 6 passed ×3.
- 권장 수정: 시험은 빈 쪽으로 끌게 바꾸되 확인 자체를 약하게 만들지 않는다. 또는 값이 비슷하면 예전 자리를 고르게 해서 자리를 안정시킨다.

## nit 5
1. 새 시험 중 타임라인 2개(이 앱 · sample-toy)는 main 의 placePopover 로 되돌려도 초록이다. 이 두 시험은 이번 변경을 지키지 못한다.
2. 창이 위로 가면 셸 자기 단추(막대 단추 · 레인 머리줄 기기 선택 · [화면 전체])를 덮는다. 이 단추들은 자리 값에 들어가지 않는다.
3. `POP_PICKABLE_MAX` 가 모든 요소를 센다. DOM 이 큰 화면에서는 뒤쪽 대상을 아예 안 본다.
4. 다른 출처 화면 안의 대상은 값이 모두 같아져 예전 자리로 돌아간다. 거짓 가림은 없지만 나아지는 것도 없다. sample-toy 시험은 앱 화면 쪽을 안 본다.
5. 자리가 그 순간의 iframe DOM 에 달려 있어 판마다 달라진다. blocker 1 의 뿌리다.

## 자리 규칙 살펴보기 (REQ 3)
- 화면 밖: 후보마다 clampX/clampY 를 하고, 끝에 한 번 더 clamp 한다. 1440 · 1024×768 시험에서 창이 늘 화면 안에 있었고 가로 넘침은 0 이었다. 화면 밖으로 밀린 경우는 없다(창이 화면보다 큰 경우는 예전과 같음).
- 고른 대상 가림: 가리면 10배를 깎는다. 스샷에서 고른 대상을 가린 경우는 없었다.
- 다른 출처 iframe: 화면 통째로 하나의 대상이다. 고른 대상을 품으면 무게 1 이라 모든 자리 값이 같아진다. 이웃 레인 화면은 무게가 커서 피한다. 거짓 가림은 보지 못했다.

## nit 4·5 겹침 판정
- 겹침 없음. 바뀐 곳은 `sim/core/shell/flow.js` 123줄(주석), 159–210줄(새 함수), 219–234줄(placePopover 안)이다. resize · scroll 구독은 늘지 않았다. placePopover 를 부르는 곳은 333줄(그리기)과 250줄(끌기) 그대로다. Esc 로 남긴 글(`_escSnap` · `_keptDraft`, 125–143 · 264–271줄)은 건드리지 않았다.

## 설계심 범용 5항
1. intake app 필드 — 해당 없음
2. 레인 수 무관 — 통과(frameRefs 전부 · data-tl-key 전부 · 시험은 설정의 모든 레인 + sample-toy · 가로 넘침 0 단언)
3. whereOf 레인 3개 — 해당 없음
4. 단계 사진 레인 무관 — 통과(단계 사진 코드 안 건드림)
5. 앱 이름 · 경로 금지 — 통과(charter head 36 = main 36 · 레인 라벨 문자열 비교 없음)

## 실제로 친 명령 · 종료 코드 · 합계
(worktree `~/projects/curiocity-relay-wts/R0-1217-AX` · detached 3f7b4f834 · node_modules 는 M3-1212-J 심링크 · own-stack · `env -u SIM_PORT -u SIM_CHANNEL_DIR -u SIM_OFF_PORT`)
| 명령 | 결과 |
|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow2-popover-place` ×4(4번째는 SHOT_DIR 줌) | 4 passed ×4 · exit 0 · sample-toy pass(skip 0) |
| 망가뜨리기: `git show origin/main:sim/core/shell/flow.js > sim/core/shell/flow.js` 뒤 같은 시험 → `git checkout --` 원복 | exit 1 · 2 failed(앱 화면 1440 · 1024, Received "bubble-popover") · 2 passed |
| `-c scripts/__tests__/sim-flow2-popover` head ×3 | exit 1 · 1 failed 5 passed / exit 1 · 1 failed 5 passed / exit 0 · 6 passed |
| `-c scripts/__tests__/sim-flow2-popover` main ×3(scratch worktree origin/main) | exit 0 · 6 passed ×3 |
| `-c scripts/__tests__/sim-timeline` | exit 0 · 12 passed |
| `-c scripts/__tests__/sim-flow` | exit 0 · 103 passed (13.8m) |
| `cd sim && npm run test:unit` | exit 0 · pass 466 fail 0 · 바닥 466 · 파일 43 |
| `bash scripts/sim-charter-check.sh --mode report` | head TOTAL:36 · main TOTAL:36 |
| `gh pr checks 346` | charter · dup-gate · sim-unit pass |
| `git merge-tree --write-tree origin/main HEAD` | exit 0 · 충돌 없음(e153ce2aa) |
| 시험 뒤 LISTEN 포트(81xx · 8094 · 8095) | 시험 전과 같음(0) · 남은 serve 프로세스 0 |

## 스샷 · 로그 경로 (로컬 scratch)
- 로그: /private/tmp/claude-501/s/463729201969/scratchpad/logs/ (place-1..4.log · break.log · sim-flow2-popover.log · pop-2/3.log · pop-main*.log · sim-timeline.log · sim-flow.log · unit.log)
- 스샷: /private/tmp/claude-501/s/463729201969/scratchpad/logs/shots-place/(app-pos-1440 · app-pos-1024 · timeline-chip-1440 · sample-toy-timeline-chip-1440).png · shots-pop2/ · shots-pop3/

## 쓰지 않은 곳
- 코드 수정 · 커밋 · push 없음. 실채널 · 상시 서버 8094/8095 · 러너 relay 폴더 · Air 설치본에는 쓰지 않았다(러너 폴더에서는 fetch · worktree add/remove 만 했다).
- 리뷰 worktree `R0-1217-AX` 는 남겨 두었다(추적 안 되는 node_modules 심링크 · test-results 만 있음). main 비교용 scratch worktree 는 지웠다.

## 이연 순증감
- 0 (새로 미룬 것 0 − 끝낸 미룬 것 0 · nit 5건은 리뷰 본문에만 적었고 원장 미룸으로 올리지 않았다)
