M0-1217-R · fork #368 APPROVE · blocker 0 nit 3 · 망가뜨리기 4/4 빨강 · e2e case 1 초록 · 본 head a8ce779132f88ff6cde9b75b1c2e8272647b10a1

## 쉬운 말 결론
1. 시험이 고장을 놓치나: 아니다. 가짜 서버 응답으로 고장 4가지를 만들어 넣었고 넷 다 빨강이 됐다. 요청이 기록되지 않음 · 진행 중이라면서 이미 놓음 · 놓았다면서 놓은 시각이 없음 · 실패 응답이 그 넷이다. 그중 "놓았다면서 시각 없음"은 옛 시험이 놓치던 고장인데, 새 시험은 이것도 잡는다.
2. 서버가 Kyu 규칙대로 도나: 그렇다. 손님이 번호 입력이나 적립·감사 화면을 보는 중이면 Hand over 는 요청만 적고 "진행 중"이라고 답한다. 화면이 끝나면 폴링이 손님 화면을 놓는다. 이미 끝났거나 차례를 기다리던 주문은 바로 놓는다. 손님 화면 2 머지를 막던 빨강은 시험이 낡아서 생긴 것이다.
3. 머지해도 되나: 된다. 내가 다시 돌린 e2e(storeport main 상대)도 16 통과 · 0 실패다. `assertions` 빨강은 fork master(#367)부터 있던 것이라 #368 판정과 무관하다(M3 소관).

## PR 리뷰
- 리포/PR 두 번 확인: `CuriocityDevAi/agilo-medusa-pos-fork` #368 · head `a8ce779132f88ff6cde9b75b1c2e8272647b10a1`(발부 때와 같음)
- `gh pr review --approve` → 같은 계정이라 막힘("Can not approve your own pull request") → COMMENT 리뷰로 올림. 본문 첫 줄 = `판정: APPROVE`
- 리뷰 주소: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/368#pullrequestreview-6387465856 (state COMMENTED · commit_id a8ce779 · 주소가 agilo-medusa-pos-fork/pull/368 인 것 다시 확인함)

## REQ 1 · 서버 근거 (storeport 45a119c · main 167eefc 에서도 같은 논리)
- `service.ts`(45a119c) :2308-2319 이미 `cd_released_at` 이 있으면 멱등 released
- :2330-2331 `hold = polledSincePaid && !isWaitingTurn && deriveCdOccupancy==="in_progress"`
- :2332-2336 `cd_release_requested_at` 은 늘 적고, `cd_released_at` 은 `!hold` 일 때만 적음
- :2341 `state: hold ? "in_progress" : "released"`
- :2411-2415 `finalizeReleaseRequestsForRegister`: 요청이 있고 흐름이 끝났으면 `cd_released_at` 을 적음
- 응답에 두 칸이 실림: route.ts :42-49 `snapshotToDTO` → `lifecycle.ts serializeSnapshot` :1054-1057
- main 167eefc: 같은 코드가 :2350/:2356/:2361/:2446 으로 줄만 옮겨 감

## REQ 2 · helper 강도
- `handOver(` 를 부르는 곳은 셋뿐이다(grep). m1-1129-e 는 `expectState: "released"` 로 묶었다. m3-1129-c · m3-1213-j 는 10초 창 안팎이 CI 속도에 달려 있어 둘 다 허용하는 것이 맞다. 둘 다 바로 뒤에서 손님 화면이 실제로 넘어가는지 확인하므로 약해지지 않는다. 더 묶어야 하는데 빠진 곳은 없다.

## REQ 3 · 망가뜨리기 (scratch · 커밋 안 함)
- 명령: `H=new|old npx playwright test --config=pw.config.ts` (scratch `/private/tmp/claude-501/s/467916384432/scratchpad/m0-1217-r/` · 로그 new.log · old.log)
- 새 helper: 종료 1 · 2 passed 5 failed. 정상 released·in_progress 는 통과했다. ①②③④와 덤(expect released 인데 in_progress)은 모두 실패했고, 각각 맞는 메시지에서 걸렸다.
- 옛 helper(master): 종료 1 · 2 passed 5 failed. 정상 in_progress 를 거부한다(CI 빨강 재현). ③(released 인데 released_at 없음)은 통과시킨다(놓침).
- M2 리포트의 6종 scratch 와 같은 결론이다.

## REQ 4 · e2e case 1
- `gh pr checks 368` 종료 0 확인: e2e · case 1 pass · assertions fail · 나머지 pass/skip
- run 50002291507 (PR · storeport main) success · 16 passed 1 skipped
- run 50003161642 (#609 44cd625) attempt 2 success
- **직접 1회**: `gh workflow run e2e-cd-pos.yml --ref M2-1217-AJ -f storeport_sha=167eefc…` → run 50007208520 · `gh run watch --exit-status` 종료 0 · 16 passed · 0 failed · 1 skipped. m1-1129-e ✓ · m3-1129-c ✓ · m3-1213-j ✓

## REQ 5 · assertions 빨강 곁가지
- fork master 5cebd5b CI run 49999708654 assertions failure. TENDER-CARD-* 이름 5개가 걸리고, #368 run 50002291209 와 같은 집합이다. db6d202 run 49953080325 는 success → #367 부터 있던 빨강이다. #368 판정에서 뺐다.

## nit 3 (머지를 막지 않음)
1. m3-1129-c · m3-1213-j 에서 `handOver()` 가 돌려준 state 를 로그로 남기면 CI 가 어느 경로를 탔는지 볼 수 있다.
2. `e2e/cd-pos/sequential.spec.ts:88-89` 는 helper 없이 Hand over 를 누르고 응답을 보지 않는다(이 PR 전부터 · 범위 밖).
3. storeport `request-cd-release/route.ts:14` 주석 "항상 즉시 released" 는 45a119c 이후 맞지 않는다(storeport 범위).

## 기타
- 코드 수정 · 커밋 · push 없음. fork 는 `~/curiocity-live/M0-1217-R-fork` 에 detach 워크트리로 봤고 끝난 뒤 지웠다.
- 이연 순증감: 새로 미룬 것 0 − 끝낸 것 0 = **0**
