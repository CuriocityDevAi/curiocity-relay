M0-1217-PBA · relay #333 CHANGES · blocker 1 nit 4 · 범용 5항 통과 3/해당 4 · sim-flow 103/103 · 본 head 9dd22d4f94d75c36e53327a1d6c8b30281df62b9

쉬운 말 결론
1. Shift 고르기는 잘 된다: 박스 머리·칩 Shift+클릭과 Shift+드래그, POS+손님 박스를 함께 골라도 말풍선 1개, 💬1, 단계 사진 모두 시험 초록.
2. 기존 동작은 안 깨졌다: sim-flow 103개 전부(첫 회·흔들림 없음)와 popover·sidebar·reply·fail-case·library 가 초록이다. sim-timeline 1건이 빨강이지만 main 에서도 똑같이 빨강이라 이 PR 탓이 아니다.
3. 다른 앱에도 쓸 수 있는 모양이다. 다만 "레인 3개 + sample-toy" 시험이 빠졌다. 이것 하나 때문에 CHANGES 다. scratch 로 돌려 보니 코드는 레인 3개에서 맞게 돈다. 그러니 시험만 더하면 된다.

- PR 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/333#pullrequestreview-6386896258 (COMMENTED · 본문 첫 줄 "판정: CHANGES" · commit 9dd22d4f94d7 · 리포/번호 2회 확인)
- 이연 순증감: +1 (새로 미룬 것 1 = main 의 sim-timeline #5 "앱 화면 Shift+클릭 대상 누적" 빨강 · 이 PR 무관 · 별도 일감 필요 / 끝낸 미룬 것 0 — PR 본문의 "도는 중" 4건은 이번 리뷰로 모두 돌렸다)
- 막힘: 없음

## blocker 1
- 범용 3항: target-kinds.test.mjs 에 레인이 lane-a·lane-b 2개뿐이고 sample-toy 설정으로 돌지 않는다(grep "lane-c|sample-toy" = 0).
- scratch probe(커밋 안 함 · sample-toy 레인 ca·la + 셋째 레인): whereOf 결과 3토막, targetLabel 맞음, boxBubbleCount 레인마다 1 → 코드는 맞다. 시험만 더하면 된다.

## nit 4
1. e2e 가 레인 id 'pos'·'cd' 를 하드코딩한다(라벨은 laneLabel 로 읽음).
2. #331·#332 와 sim-unit-floor.txt·index.html 각 1줄이 텍스트 충돌한다. 함수 본문은 자동 병합된다.
3. 숫자 키 묶음 칩의 tl-action 이 steps[0] 만 대상으로 잡는다.
4. sim-timeline #5 가 main(bb8990291c5e)에서도 같은 모양으로 빨강이다(원래 있던 실패).

## 범용 5항
1. intake app 필드 — 해당 없음 (intake 안 건드림)
2. 레인 수 무관 — 통과 (1024/1440 가로 스크롤 0 단언 · renderer 는 lanes.map)
3. whereOf 레인 3개 — 빠짐 (blocker)
4. 단계 사진 레인 무관 — 통과 (timelineStepShot(targets) · attachTimelineShot(bubbleId, targets) · 키 n:app)
5. 앱 이름·경로 금지 — 통과 (헌장 PR 36 = main 36 · css 의미 변수만)

## 실제로 친 명령 · 종료 코드 · 합계 (worktree ~/projects/curiocity-relay-wts/M0-1217-PBA · head detach · 전부 own-stack 임시 포트 · 8094/8095·실채널·러너 폴더 쓰기 없음)
| 명령 | exit | 결과 |
|---|---|---|
| cd sim && npm run test:unit | 0 | 파일 35 · 355 pass · 바닥 355 |
| node --test sim/core/shell/__tests__/target-kinds.test.mjs | 0 | 12/12 |
| npx playwright test -c scripts/__tests__/sim-flow2-timeline-select | 0 | 3 passed |
| … -c scripts/__tests__/sim-flow2-popover | 0 | 6 passed |
| … -c scripts/__tests__/sim-flow2-sidebar | 0 | 8 passed |
| … -c scripts/__tests__/sim-flow2-reply | 0 | 12 passed · 2 skipped |
| … -c scripts/__tests__/sim-flow2-fail-case | 0 | 12 passed (14.4m) |
| … -c scripts/__tests__/sim-flow | 0 | 103 passed (15.8m) · 첫 회 · ⌘A 흔들림 없음 → 재돌림 불필요 |
| … sim-timeline (own-stack 감싼 scratch config) PR | 1 | 11 passed · 1 failed(#5) |
| 같은 것 main(bb8990291c5e) | 1 | 11 passed · 1 failed(#5 같은 모양) → 원래 있던 실패 |
| … -c scripts/__tests__/sim-flow2-library PR / main | 0 / 0 | 18 / 18 passed — PR 본문의 sim-replay.sh 실패 1건은 재현되지 않음(흔들림) |
| 망가뜨리기 1번(scratch worktree · Set→배열) 단위 | 1 | 11/12 (boxBubbleCount 빨강) |
| 망가뜨리기 1번 e2e timeline-select | 1 | #2 빨강 · 💬1 기대 · 💬3 받음 |
| bash scripts/sim-charter-check.sh --mode report (PR / main) | - | TOTAL 36 / 36 |
| git merge-tree --write-tree origin/main HEAD | 0 | 충돌 없음 |
| git merge-tree vs #331 / #332 | 1 / 1 | floor·index.html 1줄 충돌(nit 2) |
| gh pr checks 333 | - | charter · dup-gate · sim-unit pass |

- 첫 망가뜨리기 e2e 시도는 main library 와 동시에 돌려 미러 fetch ref 경합(EnvError)으로 멈췄다. 따로 다시 돌린 결과가 위 표의 값이다.
- 로그(로컬 scratch): /private/tmp/claude-501/s/167556982256/scratchpad/e2e-*.log · break-*.log · main-*.log · pr-library.log
- 코드 수정·커밋·push 없음. scratch worktree(-break · -main)는 지웠다.
