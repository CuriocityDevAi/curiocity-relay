M0-1218-A · relay #358 CHANGES · blocker 1 nit 6 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head a288ec3ed7a895ef88a772dd94bb907334590154

**쉬운 말 결론**
- 정말 되나: 된다. 손님 · 번호 규칙이 코드에서 앱 설정으로 옮겨졌고, 메일 칸을 설정만으로 채우는 시험도 초록이다.
- 전과 똑같은가/안전한가: 지금 채널에 있는 승인한 길은 main 과 똑같다(30줄 비교 · 다른 줄 0). 하지만 POS 에서 손님 메일을 친 MEROS 길은 main 에서 다시 걸 수 있는데 이 가지에서는 "재생 불가"가 된다.
- 머지해도 되나: 아직 안 된다. MEROS 설정에 `email` 한 줄을 넣으면 고쳐진다. 사본에서 확인했다. 고친 뒤 APPROVE 할 수 있다.

## PR 리뷰 주소 (리포 · 번호 2회 확인)
- 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/358#pullrequestreview-6402015564 (같은 계정이라 REQUEST_CHANGES 가 막혀 COMMENT 로 올림 · 첫 줄 `판정: CHANGES` · commit_id a288ec3ed 확인)
- 덧붙임 댓글(playwright): https://github.com/CuriocityDevAi/curiocity-relay/pull/358#issuecomment-7824379709

## blocker 1
- MEROS 메일 칸 길이 재생 불가로 바뀜(REQ 4 위반). 자리는 `sim/core/replay/select.mjs:199`(`loose`)와 `sim/apps/meros-pos-cd/sim.config.json:323`(`fill` 에 phone · pin 만 있음). `privateKind` 가 `@` 값에 자동으로 `email` 을 붙이는데, main 은 그 길을 고정 주소로 다시 걷는다. head 는 "email 칸 … 설정(replay.fill)에 없음" 으로 재생 불가가 된다. MEROS 손님 만들기 화면에 메일 칸이 실제로 있다(storeport anchor customer-create).
- 고칠 법: `fill` 에 `{ "slot": "email", "fresh": { "digits": 6, "suffix": "@example.com" } }` 한 줄을 넣는다. 리포 밖 사본에서 재검증하니 메일 길이 main 과 같아졌다.

## 실제로 친 명령 · 종료 코드 · 합계
- `cd sim && npm run test:unit`: head 종료 0 · 파일 47 · 시험 521 · 문제 0. main 종료 0 · 파일 46 · 시험 515.
- 재생 계획 비교 1: 스크래치 cmp.mjs 로 main 과 head 의 selectPaths · selectCases 를 비교했다. 실채널을 읽기 전용으로 clone 하고 기록 상태 5종 × 시험 손님을 뺀 변형까지 돌렸다. 30줄 · 다른 줄 0.
- 재생 계획 비교 2: MEROS 모양 합성 길 12개로 120줄을 비교했다. 메일 길만 다르다(blocker). 시험 손님을 뺀 변형의 까닭 글은 새 자리를 가리키게 바뀌었다(의도한 변경).
- `bash scripts/sim-charter-check.sh --mode report`: head TOTAL:36 = main TOTAL:36.
- `git merge-tree --write-tree origin/main HEAD`: 종료 0 · 충돌 없음. `pull/357/head` 와도 충돌 없음.
- `npx playwright test -c scripts/__tests__/sim-replay`: 2회(1차 + 다시 1회) 모두 종료 1 · 5 통과 · 1 실패 · 12 안 돎. 실패는 둘 다 `허브 동시 상한(3) 초과` 로, 코드와 상관없는 환경 오류다. 재생 · 망가뜨림 12개 = **미검증**.
- CI: charter · sim-unit · dup-gate 3/3 초록.
- 시험 뒤: 내 프로세스 0 · worktree 2개(M0-1218-A · M0-1218-A-main) 제거 · 커밋 0.

## 깨 보기 (커밋 안 함 · 매번 git checkout 으로 되돌림)
- `fill` 에서 phone 줄 빼기: 종료 1 · "meros-pos-cd: phone 칸을 친 길은 재생 불가가 된다 — 왜: replay.fill 에 slot "phone" 줄이 없어…"
- 이름 틀리기 `prefix_by_lan`: 종료 1 · "meros-pos-cd replay.fill[phone]" 이 나온다. 시험은 잡지만 글이 "모르는 칸"이라고 말하지 않는다(nit). 실행 중에는 조용히 넘어간다.
- 옛 이름 + 새 이름 둘 다 쓰기: 종료 1 · "replay.test_customer 는 옛 칸 — fixtures · pickers 로". 실행 중에는 새 이름이 이긴다.

## REQ 대조 (M2-1218-B)
1. 됨. 6절 표 전 줄이 옮겨졌다: config :316 states · :320 fixtures · :323 fill · :333 pickers · :337 clean.lane/first_step_reason · :339-340 stays/holds.
2. 됨. select.mjs 에 업무 낱말 0줄(main 14줄) · 시험 declared.test.mjs:38.
3. 됨. declared.mjs LEGACY · v2 기록 시험 declared.test.mjs:69 · :146.
4. **안 됨(부분)**. 실채널은 0줄 다름 · 메일 길은 다름.
5. 됨. declared.test.mjs:116(레인 3 · 메일 칸).
6. 됨. 521 · CI 3/3 · 헌장 36→36. 망가뜨림을 넣으면 빨강이 나오는 것도 확인했다.

## 이연 질문
- 대본 생성기 env 고정은 WhatsApp 번호 칸을 막는다. `sim-trace-to-playwright.mjs:269` 의 `fakeAll` 이 `{phone, pin}` 만 알아서 wa_number 칸은 "시험용 값이 필요함" 빨강이 된다.

## 범용 5항
1 해당 없음 · 2 통과(레인 3 시험) · 3 해당 없음 · 4 해당 없음 · 5 통과(헌장 36→36).

## nit 6
pickers[0] 만 씀 · 틀린 칸 이름이 실행 중에 조용히 넘어감 · material.mjs:218 과 store/channel.mjs:848 에 업무 낱말이 남음(이 PR 전부터) · also_see 가 아직 app 이름을 씀 · _v2_mirror 는 U5 에서 지울 것 · length 기본 글 모양.

## 이연 순증감
- 0 (리뷰만 · 새로 미룬 것 0 · 끝낸 것 0). PR 이 적은 +1(fakeAll env)은 맞다고 확인했다.

## Kyu 확인 항목
- 설계심에서 승인한 길 [다시 걷기](POS 현금 · QRIS)가 전과 똑같이 되는지. 실채널 재생 계획은 main 과 같았다.
