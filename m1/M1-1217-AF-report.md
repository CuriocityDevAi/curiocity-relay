M1-1217-AF · relay #348 고침 · head 9b1c38c21 · ④ ×10 20/20 · 전체 ×3 16/16 ×3 · CI 3/3

**쉬운 말 결론**
1. 사이드바 '진행 중' 줄을 누르면 말풍선이 반짝여야 하는데 가끔 안 반짝이던 문제를 고쳤다. 창을 다시 그려도, 저장소가 느려도 이제 반짝임이 남는다.
2. 같은 시험을 반복으로 돌려 모두 초록이었다(④ 20/20 · 전체 3번 다 16/16). 일부러 고친 부분을 빼면 시험이 빨강이 되는 것도 확인했다.
3. 같은 PR #348 에 올렸고 CI 3개 모두 초록이다. 머지는 하지 않았다. 이제 M2 가 다시 판정하면 된다.

## 한 일
- 리포 curiocity-relay · 워크트리 `~/projects/curiocity-relay-wts/M1-1217-AF`(가지 `M1-1217-AD` 가 다른 워크트리에 체크아웃돼 있어 로컬 가지 M1-1217-AF 에서 작업하고 `HEAD:M1-1217-AD` 로 push). 시작 head `4022613fb` 확인.
- origin/main 합침: `sim-unit-floor.txt` 충돌 → main 값(470)으로 합친 뒤 CI sim-unit 실측 "돈 시험 475개"에 맞춰 475 로 올림.
- 커밋: `5538e6904`(merge) · `b5f16f964`(고침 · 중간 push) · `9b1c38c21`(floor 475).
- blocker: 반짝일 대상(창 · id)과 만료 시각을 `sidebar.js` 의 `sbFlash` 에 두고, `ui.js`(보낸 말풍선 창) · `proposal.js`(제안 창)가 그릴 때 `sbFlashClass()` 로 class 를 붙인다. 만료는 창이 처음 보인 뒤 1.6초 · 10초 안에 창이 안 뜨면 포기.
- nit 1: `stage2-intake` 기대 문구 → `toContainText('접수됨 · M1-1217-A')`.
- 시험 강화: ④ 에 "다시 그린 직후에도 class 유지 · 만료 뒤 꺼짐 · 제안 창도 반짝임" 추가, ④-2 "`/sim/bubbles` 2.5초 지연에도 반짝임" 새로 추가.
- PR #348 본문에 '고침 1차(M1-1217-AF)' 절 추가(기존 절 · Kyu 확인 항목 그대로).

## 선택지 · 채택 · 이유
- 선택지: (A) `await openSentBubbles()` 뒤 flash (B) 대상 id · 만료를 state 에 두고 그리는 쪽이 class 를 붙임.
- 채택: B(리뷰 권장안).
- 이유: A 는 다시 그리면 또 사라진다. B 는 다시 그려도 살아남는다. 단 BUILD 목록 밖인 `ui.js` · `proposal.js` 를 한 줄씩 고쳤다(그리는 쪽이 붙이려면 필요 · `intake.js`/`renderer.js`/`flow.js` 는 안 건드림).

## 실측 (명령 · 종료 코드 · 합계) — own-stack(자체 포트) · 상시 서버 8094/8095 · 실채널 · 러너 폴더 안 씀
- `npx playwright test -c scripts/__tests__/sim-flow2-sidebar -g "④" --repeat-each 10`: exit 0 · 20 passed (④ 10 · ④-2 10)
- 같은 config 전체 ×3: exit 0/0/0 · 16 passed ×3 (흔들림 0)
- `playwright.sample-toy.config.mjs`: exit 0 · 8 passed
- `npx playwright test -c scripts/__tests__/sim-flow2-intake`: exit 0 · 2 passed
- `cd sim && npm run test:unit`: exit 0 · pass 475 · fail 0
- `bash scripts/sim-charter-check.sh --mode report`: head TOTAL 36 = main TOTAL 36
- 망가뜨리기(scratch · 커밋 안 함): `ui.js` 에서 `sbFlashClass` 제거 → `-g "④ 진행"` exit 1 (`Expected /sbar-flash/ · Received "sb-item"`) · 되돌린 뒤 깨끗.
- CI (`gh pr checks 348` · head 9b1c38c21): charter · dup-gate · sim-unit 모두 pass.
- 로그: `/private/tmp/claude-501/s/689719783782/scratchpad/{r4,break,full1,full2,full3,toy,intake,unit}.log`
- 미검증: sim-flow 103 전체 회귀는 돌리지 않음(이번 범위 밖 · M2 재판정 때).

## 범용 5항
레인 수 무관 — ⑥ 이 설정의 모든 레인 · 가로 스크롤 0 (전체 ×3 · sample-toy 초록) · 앱 이름 · 경로 금지 — charter head 36 ≤ main 36 · 나머지 3항 해당 없음.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0). 리뷰 nit 2·3 은 이번 일감 범위 밖이라 손대지 않음(nit 2 는 원장 닫기 안내 · nit 3 은 Kyu 실기 판단).
