R0-1217-ASA · relay #339 APPROVE · blocker 0 nit 5 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head d2f287db1fccadf6f8cd2a09595b265a90d80c23

**쉬운 말 결론**
1. 다시 제안 줄기가 맞다 — 시안 위에 단 말풍선이 보내기 · 실패 저장 두 길 모두에서 "제안 N 위의 말" 표시(`on_proposal` · `chain_from_bubble_id`)를 달고 가고, 감시 장치(G')가 이를 그대로 "다시 제안" 일감으로 읽는다. 팝업 머리 · 사이드바 줄기 · 접수 상태도 화면에서 확인했다.
2. 기존 동작은 안 깨졌다 — sim-flow 103/103 · proposal · intake · sidebar e2e · 단위 376 모두 초록. POS 스택과 견본 앱 둘 다에서 같은 시험이 통과했다.
3. 머지해도 된다 — 다만 main 과 바닥 값 파일(`sim-unit-floor.txt`) 한 줄이 부딪혀 CI 가 아직 안 돌았다. 오케가 맞출 때 바닥을 440 으로 하고 CI 초록을 본 뒤 머지.

막힌 것: 없음. (같은 계정이라 APPROVE 리뷰가 막혀 COMMENT 리뷰 첫 줄 `판정: APPROVE` 로 올림)

## 리뷰 주소 (리포 · PR 두 번 확인)
- 올리기 전: `gh pr view 339 -R CuriocityDevAi/curiocity-relay` → 339 · head d2f287db1fccadf6f8cd2a09595b265a90d80c23 · 가지 M0-1217-RA (시작 때와 같음)
- 올린 뒤: https://github.com/CuriocityDevAi/curiocity-relay/pull/339#pullrequestreview-6388790470 (state COMMENTED · commit_id = 본 head)

## REQ 판정
1. 저장 모양 — 통과. `serve.mjs` `/sim/inbox`(1004·1017) · `/sim/failures`(1212·1215) 둘 다 `bubbleChain(b.targets)` · `on_proposal` 첫 키 · 없으면 둘 다 null. G' `scripts/sim-channel-watch.mjs` `proposalOf`(87줄 · 맨 위 on_proposal 먼저) → `newItems` 가 re-proposal 분류 · `reProposalVars` 는 chain 을 부모로 먼저. watch 시험 고정물 749 · 761 줄과 같은 모양. watch 시험 63/63.
2. 화면 — 통과. 팝업 머리 문구 그대로 · 종류 기본 change · want_proposal true · 사이드바 '제안' 줄기(부모 → 제안 1 · 제안 2 → 되물음 1 (제안 2) · 상태) · 상태 = intake.js `intakeLabel`("접수 기다리는 중" → "접수됨 · M9-TEST-A") · 새 문구 0. 스샷: `/private/tmp/claude-501/s/538650175559/scratchpad/toy/shots/reproposal-1-popover-head.png` · `/private/tmp/claude-501/s/538650175559/scratchpad/toy/shots/reproposal-2-sidebar-chain.png`
3. 망가뜨리기(scratch 병합본 · 커밋 안 함 · 되돌림 확인): inbox 길 on_proposal 줄 삭제 → 4 pass / 2 fail · failures 길만 삭제 → 5 pass / 1 fail · 되돌림 후 6/6.
4. 범용 5항: (1) intake app 필드 해당 없음(intake 를 쓰지 않음) · (2) 레인 수 무관 통과(새 코드 레인 미참조 · 레인을 설정에서 읽음 · sample-toy 초록 · 가로 스크롤 0 을 1440/1024 에서 직접 잼) · (3) whereOf 레인 3개 해당 없음(고치지 않음) · (4) 단계 사진 해당 없음 · (5) 앱 이름 · 경로 금지 통과(헌장 36 = main 36 · 더한 줄 grep 0).

## 실제로 친 명령 · 종료 코드 · 합계 (워크트리 `~/projects/curiocity-relay-wts/R0-1217-ASA` · head detach · own-stack)
| 명령 | 결과 |
|---|---|
| `node --test sim/core/build/__tests__/serve-chain.test.mjs` | 6/6 · 종료 0 |
| `node --test scripts/__tests__/sim-channel-watch*.test.mjs` | 63/63 |
| `cd sim && npm run test:unit` | 초록 · 파일 38 · 376 (바닥 376) |
| `npx playwright test -c scripts/__tests__/sim-flow2-reproposal` (POS own-stack) | 1 passed · 종료 0 |
| 같은 spec · sample-toy (serve :8297 직접 · 시험 채널 · run.sh 안 씀) | 1 passed · 종료 0 |
| `-c scripts/__tests__/sim-flow2-proposal` | 9 passed · 1 skipped · 종료 0 |
| `-c scripts/__tests__/sim-flow2-intake` | 2 passed · 종료 0 |
| `-c scripts/__tests__/sim-flow2-sidebar` | 8 passed · 종료 0 |
| `-c scripts/__tests__/sim-flow` | 103 passed (14.2m) · 종료 0 (1회) |
| `bash scripts/sim-charter-check.sh --mode report` | 36 · main 36 · 종료 0 |
| `gh pr checks 339` | no checks reported (충돌로 CI 미실행 — nit 1) |
| `git merge-tree --write-tree origin/main d2f287db1` | 종료 1 · 충돌 `.github/workflows/sim-unit-floor.txt` 만 (flow.js · serve.mjs 자동 병합) |
| 병합본(scratch)에서 serve-chain · `npm run test:unit` | 6/6 · 440 초록 (바닥은 440 으로 맞추면 됨) |
- 로그: `/private/tmp/claude-501/s/538650175559/scratchpad/logs/` (sim-flow*.log · summary.txt)

## nit 5
1. main 바닥 434 와 충돌 → CI 미실행 · 맞출 때 440 · 그 뒤 CI 초록 확인.
2. `GET /sim/proposals` 가 매번 `listBubbles(Infinity)` 로 말풍선 전부 읽음 — 채널 커지면 캐시 후보.
3. e2e 에 가로 스크롤 0 어설션 없음 (리뷰에서 직접 재서 0).
4. `/sim/failures` 길은 단위 시험으로만 덮임 (e2e 는 inbox 길).
5. record 하나에 `bubbleChain` 두 번 호출 (동작 같음).

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 0 = **0** (nit 5개는 리뷰 지적이며 따로 일감으로 미루지 않음)
