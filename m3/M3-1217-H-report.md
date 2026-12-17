M3-1217-H · 착지 · relay PR #323 · 경로 목록 값 빼기 짝 거절 회귀 · main 빨강 → 가지 초록

**쉬운 말 결론**
1. 빨강의 원인은 #318(53dae1ae7)이다. #318 뒤로 QR 그림 짝은 Generate QR 을 누른 단계부터만 붙는데, 시험이 현금 길로 걸어서 짝이 생기지 않았다.
2. 앱은 #318 규칙대로 맞게 움직였고, 틀린 쪽은 시험 길이었다. 그래서 "값 빼기" 시험 하나만 진짜 QRIS 길(Generate QR 누름)로 바꿨다. 앱 · 설정 · 재생기는 바꾸지 않았다.
3. 경로 목록 e2e 18/18 초록(2회), sim-replay --strict 현금 · QRIS 초록(#318 고침 유지), PR CI 3개 초록. 머지는 하지 않았다.

## 원인 (쉬운 말 3줄)
- 짝 거절은 "이 값을 빼도 재생기가 저절로 다시 채우는가"로 판단한다(`library.mjs changeAnswer` → `addAlsoSee(next, pairs, rec.trace)`).
- #318 은 `sim.config.json` also_see 의 QR 짝에 `after: pos qris-generate-btn` 를 붙였다. 그래서 그 버튼을 누르지 않은 길에서는 재생기가 QR 을 다시 채우지 않고, 거절할 이유도 없어진다.
- e2e 의 시험 길(WALK = product-card → cart-pay → tender-cash)은 현금 길이라 거절이 나오지 않았다. 시험 기대가 #318 의 새 규칙과 맞지 않았던 것이다.

## 선택지 · 채택 · 이유
- A) `changeAnswer` 가 after 를 무시하게 고치기: #318 이 일부러 넣은 단위 시험("누르기 전 단계 짝은 뺄 수 있음")이 깨지므로 버렸다.
- B) 설정에서 after 빼기: #318 의 헛빨강이 돌아오므로 금지다.
- **C) 채택: "값 빼기" 시험 안에서만 길을 QRIS 길로 바꾼다.** 기대(짝 거절)는 그대로 두고, 그 거절이 실제로 일어나는 길에서 확인한다. 다른 시험이 같이 쓰는 WALK · seedAnswers 는 바꾸지 않았다.

## 바뀐 파일
- `scripts/__tests__/sim-flow2-library/library.e2e.spec.mjs` +3줄("값 빼기" 시험 1개 안)
- 첫 커밋에 `sim/core/store/__tests__/library.test.mjs` 단위 시험 1개(실제 설정으로 확인)를 넣었다. 그런데 앱 이름이 들어가 헌장 A4 위반이 생겼다(CI charter 41→50 빨강, 로컬 36→45). 그래서 둘째 커밋에서 뺐다. 최종 diff 는 e2e 파일 1개다.
- 커밋: dfddf1678 · 둘째 커밋(단위 시험 뺌). 가지 `M3-1217-H`. 워크트리 `~/projects/curiocity-relay-wts/M3-1217-H`.

## 실측 (명령 · 종료 코드 · 합계 · 로그)
로그 폴더: `/Users/kyu.lee/.hub-runner/reports/m3/M3-1217-H/logs/`

| 명령 | 코드 | 종료 | 합계 | 로그 |
|---|---|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow2-library -g "값 빼기"` | origin/main 605376ce8 | 1 | 1 failed (`늘 같이 보는 항목` 못 찾음) | main-repro.log |
| 같음 | 53dae1ae7^ | 0 | 1 passed | pre318.log |
| 같음 | 53dae1ae7 (#318) | 1 | 1 failed → 원인 커밋 확정 | at318.log |
| `npx playwright test -c scripts/__tests__/sim-flow2-library` ×2 | 가지 | 0 · 0 | 18 passed · 18 passed | lib-e2e-1.log · lib-e2e-2.log |
| `npx playwright test -c scripts/__tests__/sim-flow2-proposal` | 가지 | 0 | 9 passed · 1 skipped | sim-flow2-proposal.log |
| `npx playwright test -c scripts/__tests__/sim-flow` | 가지 | 0 | 103 passed (14.0m) | sim-flow.log |
| `cd sim && npm run test:unit` | 최종 가지 | 0 | 326 pass · 0 fail · 바닥 323 | unit2.log |
| `bash scripts/sim-replay.sh --strict --out …` | 가지 (pos@db6d202 · cd@9c2fc96) | 0 | 초록 2(현금 5d94d2010f · QRIS df5b9bb95c) · 빨강 0 | replay.log · replay/ |
| 망가뜨리기 e2e (scratch · 시험 길 마지막을 tender-qris-tab 으로 · 커밋 안 함) | — | 1 | 1 failed (`늘 같이 보는 항목` 못 찾음, 제 이유로 빨강) | break.log |
| `bash scripts/sim-charter-check.sh --mode report` | 최종 가지 · main | — | 36 · 36 | ch-head.txt(첫 커밋 45) · ch-main.txt |
| `git merge-tree --write-tree origin/main HEAD` | 최종 | 0 | 충돌 없음 | — |
| `gh pr checks 323 --watch` | 최종 | 0 | sim-unit · charter · dup-gate 초록 | ci2.log (첫 커밋 charter 빨강: ci.log) |

- 함께 둘 것: 망가뜨리기 도중 sed 가 공용 WALK 까지 바꾸는 바람에 "nothing to commit"으로 엉뚱하게 빨강이 난 것이 두 번 있었다. 공용 WALK 를 되돌리고 다시 돌린 마지막 결과만 위 표에 적었다.
- 마지막 단위 시험을 뺀 뒤에는 e2e 를 다시 돌리지 않았다. e2e 파일이 그 커밋에서 바뀌지 않았기 때문이고, 18/18 ×2 는 같은 e2e 내용에서 나온 결과다.
- 설계심 내부 시험만 돌렸고 Kyu 실기는 없다. 상시 서버(8094/8095) · 실채널 · 러너 폴더에는 쓰지 않았다(e2e 는 own-stack, replay 는 채널 사본만 읽음).

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 1(M3-1217-G 가 넘긴 "main 의 값 빼기 빨강") = **−1**
