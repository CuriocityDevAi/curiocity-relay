M2-1217-AJB · relay #334 APPROVE · blocker 0 nit 6 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 7cfb13c13bf2e495fbb0d5521bb8afa38200cfcc

쉬운 말 결론
1. 기본 동작은 그대로다. 스위치를 끈 상태(기본)에서는 main과 같은 자리에 쓰고, 기록에 app_id만 더해진다. 옛 기록도 다 보인다. 실채널 사본에서 재생할 길 수도 main과 같다(2 = 2).
2. 감시 장치가 새 자리(intake/<app>/)에 쓴 접수 기록을 화면이 읽는다. main은 같은 기록을 못 읽는다(null). 실측으로 확인했다.
3. 머지해도 된다. 단, D(#332)가 머지된 뒤 main과 floor 1줄이 충돌한다. floor를 401(합친 상태 실측 초록)로 맞춰서 머지하면 된다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/curiocity-relay/pull/334#pullrequestreview-6388238060
- 같은 계정이라 APPROVE가 막혔다("Can not approve your own pull request"). 그래서 COMMENT 리뷰로 올렸고 본문 첫 줄은 `판정: APPROVE`다.
- 올리기 전에 리포 · PR 번호 · head를 확인했다(CuriocityDevAi/curiocity-relay · #334 · M0-1217-PB · 7cfb13c13). 올린 뒤에도 주소와 commit_id를 다시 확인했다.

## 실제로 친 명령 · 종료 · 합계
워크트리: ~/projects/curiocity-relay-wts/M2-1217-AJB (head detach)
| 명령 | 종료 | 합계 |
|---|---|---|
| cd sim && npm run test:unit | 0 | 파일 39 · 돈 시험 385 = floor 385 |
| node --test channel-app · select-app · sim-channel-migrate-app | 0 | 21/21 |
| node --test intake.test · serve-intake.test | 0 | 10/10 |
| npx playwright test -c sim-flow2-intake | 0 | 2 통과 |
| … sim-flow2-library | 1 | 17 통과 · 1 실패. 원인은 sim-replay 백엔드의 "허브 동시 상한(3) 초과"로 환경 문제다. 단독 재실행도 같은 오류라 그 1건은 **미검증** |
| … sim-flow2-fail-case | 0 | 12 통과 |
| … sim-flow2-reply | 0 | 12 통과 · 2 건너뜀(기존) |
| … sim-flow 전체 | 0 | 103/103 (재시도 없음 · ⌘A 흔들림 없음) |
| bash scripts/sim-charter-check.sh --mode report | 0 | 36 (main 36 · 합친 상태 36) |
| gh pr checks 334 | — | charter · dup-gate · sim-unit pass |
| git merge-tree --write-tree origin/main <head> (main 266b24103) | 1 | 충돌 = .github/workflows/sim-unit-floor.txt 1줄(main 386 vs 385). 합친 뒤 test:unit = 파일 40 · 401 초록 |
| GET /sim/intake probe (임시 채널 · 진짜 serve.mjs · F의 intakeRel/intakeNext로 심음) | 0 | 이 가지: 새 자리→working · 옛 자리→received · other-app→null · _watch는 intake/_watch.json에서 읽음. main: 새 자리→null |
| selectPaths probe (실채널 얕은 clone ee66c37 · 읽기 전용) | 0 | main 2(ready 2) = 가지 2(ready 2) · 같은 id |
| run.mjs --app meros-pos-cd --paths zz (사본 · app_id=other-app) | 2 | "다른 앱 길: zz(other-app)" |
| sim-channel-migrate-app.mjs dry-run (사본) | 0 | 옮길 것 117 · app_id 113 · 충돌 0 · HEAD 그대로 · 작업트리 변경 0 |
| … --apply ×2 (사본의 사본 · push URL 막음) | 0/0 | 1회 = 커밋 1개, 2회 = "옮길 것 0개" |

실채널 · 상시 서버 8094/8095 · 러너 폴더 · Air 설치본에는 쓰지 않았다. 러너 폴더에서는 git fetch(pr334 ref)만 했다.

## nit 6
1. floor 충돌: 머지할 때 401로 맞출 것.
2. answered 우선순위 차이: 감시 장치의 readIntake는 옛 자리 answered를 우선한다. 서버의 readIntake는 새 자리를 우선한다. 그래서 감시 장치가 다음 차례에 옮겨 적을 때까지 화면이 working으로 보일 수 있다(일시적).
3. _test 순서 차이: 감시 장치는 intake/_test/<app>/, U1은 <종류>/<app>/_test/를 쓴다. 지금은 감시 장치가 _test intake를 쓰지 않아 영향이 없다.
4. 새 자리 intake를 읽는지 보는 시험 파일이 없다. 이번에는 수동 probe로 확인했다.
5. 옛 자리 intake 읽기에 app 거름이 없다(ownedBy 미적용). 위험은 낮다.
6. 따라와야 할 읽는 쪽 목록은 U3 몫으로 본문에 적혀 있다. 실채널 이관은 그 뒤에 해야 한다. 이관한 사본에서 main의 selectPaths는 0개가 되므로 순서가 중요하다.

## 이연 순증감
+0. 새로 미룬 것 0, 끝낸 미룬 것 0이다. nit 2~5는 U3 따라오기 일감에 같이 넣을 것을 권한다.
