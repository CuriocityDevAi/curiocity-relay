M1-1217-AE · relay #347 APPROVE · blocker 0 nit 3 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 1070537172064ecaeaee766cf56fc60bec19954f

쉬운 말 결론
1. 고친 것이 정말 되나: 된다. "시험으로 보내기"를 켜고 보낸 말풍선은 채널의 `_test/` 칸에만 저장되고, 감시 장치는 그 칸을 읽지 않아 일감이 생기지 않는다. 체크를 끄고 보내면 예전처럼 진짜 칸으로 간다. 서버가 시험 표시를 무시하게 일부러 망가뜨리면 새 시험이 빨강이 된다.
2. 다른 앱으로도 도나: 돈다. 새 자리 `bubbles/<앱>/_test/` 의 앱 이름은 설정에서 오고, 코드에 앱 이름 · 레인 이름을 박지 않았다(charter 36 = main 36).
3. 머지해도 되나: 된다. CI 3개 초록 · main 과 충돌 없음. #348 · #349 와는 `sim-unit-floor.txt` 한 줄만 충돌(오케가 CI 실측으로 맞춤).

Kyu 확인 항목: 설계심 보내기 단추 옆 "시험으로 보내기 (일감 안 만듦)" 체크를 켜고 보내면 → 허브 일감이 안 생긴다 (체크는 보낸 뒤 저절로 꺼짐).

## 리뷰 주소 (리포 · PR 번호 확인함)
- 판정 리뷰(COMMENT · 같은 계정이라 APPROVE 막힘 → 본문 첫 줄 `판정: APPROVE`): https://github.com/CuriocityDevAi/curiocity-relay/pull/347#pullrequestreview-6394162016 (state COMMENTED · commit_id = 본 head)
- sim-flow 최종 합계 후속 댓글: https://github.com/CuriocityDevAi/curiocity-relay/pull/347#issuecomment-7810737475

## 실제로 친 명령 · 종료 코드 · 합계
워크트리 `~/projects/curiocity-relay-wts/M1-1217-AE` (head detach → 가지 M1-1217-AE · 커밋 없음 · 코드 수정 없음). 실채널 · 상시 서버(8094/8095) · 러너 폴더 · Air 무접촉. e2e 는 own-stack(새 DB · 로컬 bare 시험 채널).

| 명령 | 종료 | 합계 |
|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-send-test` ×3 | 0 · 0 · 0 | 1 passed ×3 (30.7s · 30.5s · 29.6s) |
| 망가뜨리기: `serve.mjs` `saveOpts = {}` (scratch · `git checkout` 로 되돌림 · 커밋 안 함) | 1 | 1 failed · `Expected length: 1 · Received length: 0` (spec:68) |
| `node --test scripts/__tests__/sim-channel-watch.test.mjs` | 0 | 64/64 |
| `cd sim && npm run test:unit` | 0 | 파일 43 · 돈 시험 470 · 바닥 470 · 문제 0 |
| `npx playwright test -c scripts/__tests__/sim-flow` (마지막 1회) | 0 | 103 passed (14.0m) |
| `bash scripts/sim-charter-check.sh --mode report` | — | head TOTAL 36 · main TOTAL 36 |
| `gh pr checks 347` | — | charter · dup-gate · sim-unit pass |
| `git merge-tree --write-tree origin/main <head>` | 0 | 충돌 없음 |
| `git merge-tree --write-tree pull/350/head <head>` | 0 | 충돌 없음 |
| `git merge-tree --write-tree pull/349/head <head>` | 1 | `sim-unit-floor.txt` 한 줄 충돌 · app.js 자동 병합 |
| `git merge-tree --write-tree pull/348/head <head>` | 1 | `sim-unit-floor.txt` 한 줄 충돌 |
| 끝난 뒤 내 시험 프로세스 · 포트 | — | 0 (남은 8089 · 8092 · 8392 · 8396 · 28089 · 28396 은 M2-1217-AP · R0-1217-AZ 소유로 확인) |

환경 메모(PR 탓 아님): 처음 단위 시험에서 `serve-approval-script.test.mjs` 가 흔들렸다(실패 7 · 0 · 3 · 0 …). 원인은 고정 포트 18117 을 다른 허브(M2-1217-AP-main)가 같은 시험으로 동시에 쓰던 것(`lsof` 확인) · 그때 남은 `sim/verify/approved/*.spec.mjs`(gitignore) 찌꺼기를 지우고 포트가 빈 때 다시 돌리니 초록. 첫 e2e 3회는 storeport 허브 동시 상한(3) 초과로 부팅 실패 → 칸이 빌 때까지 기다려 다시 돌림.

## 감시 장치 경계 (코드)
- `scripts/sim-channel-watch.mjs:74-79` `scanChannel` 은 `bubbles/` 최상위의 `BB-….json` 파일만 읽음 → `bubbles/_test/`(옛) · `bubbles/<app>/_test/`(새) 둘 다 안 읽힘. 새 시험 `scripts/__tests__/sim-channel-watch.test.mjs:416-426` 이 두 자리 → newItems 0 을 잠금.
- 체크 기본 꺼짐(`sendAsTest = () => state.sendAsTest === true`) · 보내기 성공 두 경로에서 `sentAsTest()` 가 다시 끔 · 실패면 켜진 채(다시 보내기가 진짜 신고가 되지 않게). e2e 가 둘 다 확인.

## 범용 5항
1. intake app 필드: 통과 — intake 안 씀 · 말풍선 새 자리 `<app>` = 설정 `CHANNEL_APP.id` · 앱 이름 없음
2. 레인 수 무관: 해당 없음 (새 화면/팝업 없음 · 머리줄 체크 하나)
3. whereOf 레인 3개: 해당 없음
4. 단계 사진 레인 무관: 해당 없음
5. 앱 이름 · 경로 금지: 통과 — charter 36 = 36

## nit 3 (blocker 아님)
1. 머리줄이 더 붐빔 — 좁은 폭 가로 스크롤 시험 없음 (M0-1217-Y 머리줄 정리 때 같이)
2. 시험으로 보낸 말풍선을 고쳐 체크 끈 채 다시 보내면 새 id 의 진짜 말풍선이 됨(안전한 쪽 · 판 이어짐만 끊김)
3. 체크 스타일이 인라인 style(색 하드코딩)

## 스샷 · 로그 (scratch · 지워질 수 있음)
- 체크 켠 보내기 화면: /private/tmp/claude-501/s/107957387698/scratchpad/shots/send-test-checked-1440.png
- 보낸 뒤: /private/tmp/claude-501/s/107957387698/scratchpad/shots/send-test-sent-1440.png
- 로그: /private/tmp/claude-501/s/107957387698/scratchpad/logs/ (send-test-1..3.log · break.log · sim-flow.log)

## 이연 순증감: +1
- 새로 미룸 +1: `serve-approval-script.test.mjs` 고정 포트 18117 → 허브 동시 실행 때 흔들림(빈 포트 고르기) · 오케가 따로 발부
- 끝낸 미룸 0 · nit 3 은 기록만(PR 주인 판단)
