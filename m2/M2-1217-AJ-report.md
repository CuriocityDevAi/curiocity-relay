M2-1217-AJ · 원인 storeport 45a119c(11-29 규칙 1 되돌림)로 Hand over 응답이 진행 중이면 in_progress 인데 fork e2e helper 가 늘 released 를 기대 · 진짜 버그 아니오 · PR agilo-medusa-pos-fork#368 · e2e case 1 초록 · head a8ce779

건드린 파일: fork `e2e/cd-pos/helpers/hand-over.ts` · `e2e/cd-pos/m1-1129-e-success-buttons.spec.ts` · `e2e/cd-pos/m3-1129-c-handover.spec.ts`(주석) · `e2e/cd-pos/m3-1213-j-same-number.spec.ts`(주석). storeport 코드 변경 없음.

## 쉬운 말 결론
1. 왜 빨갛던가: 12-16 밤 storeport 에 "손님이 번호를 넣거나 적립·감사 화면을 보는 중이면 Hand over 를 눌러도 그 화면이 끝날 때까지 기다렸다가 놓는다"(Kyu 11-29 규칙 1)를 되살리는 고침이 들어갔다. 서버는 이제 그 사이엔 "진행 중"이라고 답하는데, POS 자동 시험은 여전히 "바로 풀림"만 정답으로 봐서 빨갛게 됐다.
2. 가게에서도 생기는 문제였나: 아니다. 서버는 Hand over 요청을 기록하고 화면이 끝나면(최대 10초) 손님 화면을 정상으로 푼다. 실서버 e2e 에서도 두 시험 모두 손님 화면이 처음 화면·다음 주문으로 넘어갔다. 낡은 건 시험이었다.
3. 손님 화면 2 머지를 막던 것이 풀렸나: 고친 시험으로 storeport main 과 #609 head 둘 다 e2e case 1 초록이다. fork #368 을 먼저 머지하면 #366 e2e 재실행 · #609 짝 트리거가 초록이 될 것(그 재실행 자체는 미검증).

## REQ 1 · 처음 빨간 시점
| | run | storeport | fork | 결과 |
|---|---|---|---|---|
| 마지막 초록 | 49915342714 (12-16 21:59Z) | 2a26633 | 0c9770f | success |
| 첫 빨강 | 49926046880 (12-16 22:55Z) | 45a119c | 9c5fa3b | failure |
- 사이 커밋: storeport `45a119c` 1개(`requestCdReleaseForOrder` 가 진행 중이면 `state: in_progress` + 요청만 기록) · fork `9c5fa3b` 1개(떠난 주문 PIN 안내 문구 · 해제 응답과 무관). → 원인 `45a119c`. 바이섹트 실제 재실행(2a26633+9c5fa3b)은 **미검증**(논리로 좁힘 + 아래 scratch 로 옛 helper 가 in_progress 를 거부함을 재현).

## REQ 2 · 진짜 버그인가 — 아니오
- 서버 경로: `requestCdReleaseForOrder` 가 손님 화면에 뜬 진행 중 주문이면 `cd_release_requested_at` 만 적고 `in_progress` 반환 → 폴링의 `finalizeReleaseRequestsForRegister` 가 흐름이 finished 되는 순간(Points earned · 감사합니다 10초 창 끝) `released`. 이미 끝났거나 이미 놓인 주문은 바로 `released`.
- 근거: Kyu 11-29 규칙 1 · 12-02 "Hand over 를 눌러도 감사합니다까지 다 보여 준다" · 진단 relay `m1/M1-1216-A-report.md` · storeport 커밋 45a119c 본문.

## REQ 3 · 고침 + 시험
- 선택지: A) helper 가 released|in_progress 를 받고 각각 증거 확인(in_progress = 요청 기록 + 아직 안 놓음 · released = cd_released_at) · 정해진 시험은 expectState 로 고정 / B) 10초 기다린 뒤 Hand over / C) 서버를 "언제나 즉시"로 되돌림.
- 채택: A.
- 이유: 서버 동작이 Kyu 결정대로 맞음(C 는 규칙 위반) · B 는 진행 중 Hand over 경로를 안 보게 되고 시험이 늘어짐 · A 는 "요청이 서버에 닿았다"는 M2-1213-C 목적을 그대로 증명하고 m1-1129-e 는 released 로 묶어 약해지지 않음.

| 실측 | 명령/run | 종료 | 합계 |
|---|---|---|---|
| e2e case 1 · `77fd1de` · storeport main 167eefc | run 50001270414 | 1 | 15 passed · 1 failed(m1-1129-e: 이미 놓인 주문의 멱등 released 에 요청 기록까지 요구한 내 첫 helper 가 너무 셈 → 2번째 커밋에서 고침) · 1 skipped · m3-1129-c ✓ · m3-1213-j ✓ |
| e2e case 1 · `a8ce779` · storeport main 167eefc | run 50002291507 | 0 | 16 passed · 0 failed · 1 skipped(기존 sequential 3-5) |
| e2e case 1 · `a8ce779` · storeport #609 head 44cd625 | run 50003161642 attempt 1 | 1 | 15 passed · 1 failed(m1-1213-t `route.fetch: read ECONNRESET` · 같은 head 이전 run 49985193848 에선 ✓) |
| 같은 run 실패분 재실행 | run 50003161642 attempt 2 | 0 | 16 passed · 0 failed · 1 skipped |
| 망가뜨리기(scratch · 커밋 안 함) · 새 helper × 가짜 응답 6종 | `playwright test --config=/private/tmp/claude-501/s/786670943796/scratchpad/zz-scratch/pw.config.ts` | 0 | 6/6 기대대로(정상 2 통과 · 깨진 4 모두 거부) |
| 같은 가짜 응답 × 옛 helper(master) | 위와 같음 | 1 | 2 failed — 정상 in_progress 거부(= CI 빨강 재현) · released_at 없는 released 를 놓침 |
- 스크래치 파일: `/private/tmp/claude-501/s/786670943796/scratchpad/zz-scratch/`
- 로컬 tsc(바뀐 4파일 · --ignoreConfig --strict): 바뀐 파일 에러 0 · `playwright test --list` 3 tests 3 files 종료 0.

## REQ 4 · #609 와의 관계
- 파일 겹침 없음(#609 = storeport 서버 · #366 = fork app/api · #368 = fork e2e 만). fork master 위에 둠. #609 head 44cd625 위에서도 같은 고침으로 초록(위 표).
- 주의: run 50003161642(이름 `e2e-cd-pos · storeport/44cd625…`)는 fork 가지 M2-1217-AJ 에서 돈 것이다. merge-gate 가 이름으로 run 을 찾는다면 #368 머지 전엔 이 초록을 #609 근거로 쓰지 말 것 — #368 머지 후 fork master 로 다시 돌린 run 이 정본.

## 곁가지(손 안 댐)
- PR #368 `assertions` 빨강(❌ 3 = `TENDER-CARD-NUMBER` · `TENDER-CARD-BANK-AUTO` · `TENDER-CARD-BANK-PICK` map 미등록)은 fork master `5cebd5b`(#367 카드 은행 칸)부터 빨강 · `db6d202` 초록. #368 과 무관 · 금지 파일 범위(CardTenderPanel) 쪽이라 고치지 않음. 주인: #367 트랙(M3).

## 이연 순증감
- 새로 미룸 0 · 끝낸 미룸 0 → **0**.
