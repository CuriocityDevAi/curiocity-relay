M3-1217-W · relay #351 APPROVE · blocker 0 nit 4 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 03ac6843389b6bdd4897d6b8de23e1fdfe0278c9 · main popover-place 빨강 재현 Y

쉬운 말 결론
1. 고친 것이 정말 되나: 된다. Esc 로 남긴 글은 같은 단계 · 같은 대상일 때만 돌아오고, 창 크기를 바꾸거나 스크롤해도 창이 대상 옆에 다시 붙는다. 일부러 고친 곳을 망가뜨리면 시험이 빨개지는 것까지 확인했다.
2. 다른 앱으로도 도나: 돈다. 견본 앱(sample-toy · 레인 ca·la)으로도 새 시험이 3번 다 초록이었고, 코드에 앱 이름이 새로 들어오지 않았다(charter 36 = main 36).
3. 머지해도 되나: 된다. 다만 머지 전에 백로그 문서 한 곳이 main 과 겹쳐 rebase 가 필요하다(코드 충돌은 없음). 창 자리 시험 2건 빨강은 main 에서도 똑같이 빨강이라 이 PR 탓이 아니다(후속 M0-1217-AB 몫).

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/351#pullrequestreview-6400721681 (COMMENTED · 본문 첫 줄 `판정: APPROVE` · commit 03ac68433 · 같은 계정이라 --approve 는 "Can not approve your own pull request" 로 막혀 COMMENT 로 올림)
- 리포 · PR 확인: `CuriocityDevAi/curiocity-relay` #351 (올리기 전 · 뒤 확인)
- 시작 · 판정 때 head 모두 03ac6843389b6bdd4897d6b8de23e1fdfe0278c9 (바뀜 없음)

## 실측 (새 detach 워크트리 ~/projects/curiocity-relay-wts/M3-1217-W · own-stack · 상시 서버 · 실채널 · 러너 폴더 안 씀)
| 명령 | 종료 | 합계 |
|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow2-popover-follow --repeat-each=3` | 0 | 12 passed (sample-toy 포함 · 흔들림 0) |
| `npx playwright test -c scripts/__tests__/sim-flow2-popover` | 0 | 6 passed |
| `npx playwright test -c scripts/__tests__/sim-flow2-popover-place` (head) | 1 | 2 passed · 2 failed (타임라인 · "창이 설계심 셸 단추를 덮으면 안 된다") |
| 같은 명령 (main 101a7769c detach) | 1 | 2 passed · 2 failed — 같은 2건 · 같은 메시지 → main 회귀 확인 |
| `npx playwright test -c scripts/__tests__/sim-flow` | 0 | 103 passed (14.5m) |
| `cd sim && npm run test:unit` | 1 → 0 | 첫 판 e2e 동시 실행 중 serve-approval-script 8건 빨강(서버 소켓 끊김) → 그 파일 단독 head/main 둘 다 exit 0 → 혼자 다시 전체 exit 0 · 파일 43 · 470 · 바닥 470 · 문제 0 |
| `bash scripts/sim-charter-check.sh --mode report` | 0 / 0 | head 36 · main 36 |
| `gh pr checks 351` | 0 | charter · dup-gate · sim-unit 3/3 pass |
| `git merge-tree --write-tree origin/main(cf9f378a2) <head>` | 1 | 충돌 `docs/plans/sim-usability-backlog-20261217.md` 만(main aed546006 의 6번 줄) — 문서 nit |
| `git merge-tree --write-tree pull/348/head(9b1c38c21) <head>` | 0 | 충돌 없음 |
| `git merge-tree --write-tree pull/349/head(5e715aa5c) <head>` | 0 | 충돌 없음 |
- 망가뜨리기(scratch 워크트리 M3-1217-W-break · 커밋 안 함 · 끝나고 지움 · `--grep sample-toy`):
  - resize 구독 한 줄 제거 → exit 1 · 빨강 `sample-toy ca 창 크기 줄임: 창이 화면 밖`
  - `popDraftKey` 상수화(되살림 조건 제거) → exit 1 · 빨강 `ca: 다른 대상이면 빈 칸`
- 시험 뒤 프로세스 · 포트: 내 워크트리 프로세스 0 · 새로 열린 포트는 모두 다른 허브(M1-1217-AG · M0-1217-AA · storeport) 것.
- 참고: 허브 동시 스택 상한(3) 때문에 main popover-place · 망가뜨리기 1회가 "백엔드가 뜨지 않음"으로 시작을 못 해 다시 돌림(시험 결과 아님).
- 로그: /private/tmp/claude-501/s/370702533937/scratchpad/logs/ (follow · pop · place-head · place-main · flow · unit · unit-2 · sas-* · charter-* · break-resize · break-key · ports-*). 스샷: 없음(실패 스샷은 Playwright test-results 에만 · 지움).

## 기대값 바꾼 곳
`scripts/__tests__/sim-flow/flow.e2e.spec.mjs` `[넓히기]/[좁히기]…` 끝부분: 좁은 대상 = 빈 칸 · 넓힌 대상(Esc 때 묶음) = 되살아남 · 다시 좁혀 저장 = 대상 1개. 확인이 늘어 더 엄격해졌고 백로그 7번 "같은 단계 · 같은 대상일 때만 되살림"과 뜻이 맞다(느슨하게 바꾼 것 아님).

## 범용 5항
1 intake — 해당 없음 · 2 레인 수 무관 — 통과(모든 레인 + sample-toy · 가로 넘침 0 확인) · 3 whereOf — 해당 없음 · 4 단계 사진 — 해당 없음 · 5 앱 이름 · 경로 — 통과(charter 36=36 · 안내 문구는 설정 레인 라벨로 비교)

## nit (리뷰 본문에 적음)
1. 백로그 문서 main 충돌 → rebase 필요(6번 줄은 main 쪽 유지).
2. 되살림이 창이 열린 채 대상이 바뀔 때도(칸이 비면) 일어남 — 의도로 보이나 주석 권장.
3. 상한 안내 "N개 중 M개" 가 창 열린 채 좁히면 어긋날 수 있음.
4. `crossOriginLanes` 가 로드 중인 같은 출처 iframe 을 잠깐 다른 출처로 볼 수 있음.
- (PR 밖) popover-place 타임라인 2건은 main 에서도 빨강 → M0-1217-AB 몫.

## Kyu 확인 항목
설계심에서 카드 하나를 Shift+클릭해 창을 띄우고 글을 조금 쓴 뒤 Esc → 다른 카드를 Shift+클릭하면 빈 칸 · 처음 카드로 돌아오면 글이 되살아남 / 창을 띄운 채 브라우저 창 크기를 바꾸거나 스크롤해도 창이 고른 카드 옆에 붙어 있음.

## 이연 순증감
- 새로 미룬 것 0(nit 4건은 리뷰 본문에만 · 새 일감 아님) − 끝낸 미룬 것 0 = **0**
