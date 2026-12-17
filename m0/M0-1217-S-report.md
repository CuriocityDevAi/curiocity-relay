M0-1217-S · relay #342 · nit 3/3 고침 · 규칙 표 시험 16/16 · 망가뜨리기 빨강 2/2 · head 2b0116c90

쉬운 말 결론
1. 서버와 감시 장치가 이제 같은 접수 상태를 본다. 둘 다 "한 쪽만 answered 면 answered, 아니면 새 자리 먼저" 규칙을 쓰고, 옛 자리에 다른 앱 이름표가 붙은 기록은 버린다. 그래서 화면이 잠깐 "작업 중"으로 보이던 틈이 닫혔다.
2. 기존 동작은 그대로다. 앱을 안 정한 서버는 예전처럼 옛 자리만 읽고, 이름표 없는 옛 기록도 그대로 읽는다. 기존 시험(intake 5 · 감시 장치 63 · e2e 2)이 모두 초록이다.
3. 남은 것은 nit 3(_test 폴더 순서)과 nit 6(실채널 이관)이다. 둘 다 U3 몫이고 이번에 손대지 않았다. 머지는 오케가 한다.

## 바꾼 것 (파일 주인 범위 안)
- `sim/core/store/channel.mjs`: `pickIntake(cur, old, app)` 새로 만듦 · `readIntake` 가 새 자리(intake/<app>/<id>.json)와 옛 자리를 둘 다 읽어서 이 함수로 고름
- `scripts/sim-channel-watch.mjs` `readIntake`: 옛 자리 앱 거름(app_id → app) 추가 · 고르는 규칙은 그대로
- 새 시험 `sim/core/store/__tests__/channel-intake-app.test.mjs` 26개(규칙 표 16 · 새 자리 2 · 앱 거름 7 · 깨진 값 1). 두 함수를 같은 채널 폴더에서 돌린다
- `.github/workflows/sim-unit-floor.txt` 434 → 460

## 선택지 · 채택 · 이유
- 선택지: (A) 두 파일에 같은 작은 규칙을 두고 같은 표로 시험한다 · (B) 감시 장치가 channel.mjs 를 import 해서 함수를 같이 쓴다
- 채택: A
- 이유: channel.mjs 는 import 될 때 환경을 읽는 상태 모듈이라서, launchd 로 도는 감시 장치에 넣으면 둘이 너무 묶인다. 대신 시험 파일 하나가 16칸 표로 두 함수를 함께 돌리므로, 규칙이 갈라지면 빨강이 된다

## 실측
| 명령 | 종료 | 합계 |
|---|---|---|
| node --test sim/core/store/__tests__/channel-intake-app.test.mjs | 0 | 26/26 |
| node --test sim/core/store/__tests__/intake.test.mjs | 0 | 5/5 |
| node --test scripts/__tests__/sim-channel-watch*.test.mjs | 0 | 63/63 |
| cd sim && npm run test:unit | 0 | 파일 42 · 돈 시험 460 · 문제 0 |
| playwright test -c scripts/__tests__/sim-flow2-intake (own-stack · 포트 8092) | 0 | 2 passed · 로그 /private/tmp/claude-501/s/966073173049/scratchpad/M0-1217-S-pw.log |
| bash scripts/sim-charter-check.sh --mode report | 0 | 36 (main 36) |
| gh pr checks 342 | — | charter · dup-gate · sim-unit pass · CI 로그 "돈 시험 460개 · 바닥 값 460 · 문제 0건" |
| 망가뜨리기 ① 서버만 옛 규칙(cur ?? old) | 1 | 빨강 2 |
| 망가뜨리기 ② 서버 앱 거름 지움 | 1 | 빨강 3 |
| 망가뜨리기 ③ 감시 장치 앱 거름 지움 (덤) | 1 | 빨강 3 |
망가뜨리기는 scratch 에서만 했고 되돌렸다(커밋 안 함).

## 설계심 범용 5항
1항 통과(앱 이름은 설정에서 오고 코드에 박지 않음 · 시험도 app-a/app-b) · 2~4항 해당 없음(화면 · 레인을 건드리지 않음) · 5항 통과(charter 36 = main 36).

## 참고
- e2e 를 돌리려고 워크트리에 node_modules 심볼릭 링크(→ M3-1212-J)를 걸었다. 커밋에는 넣지 않았다.
- 실채널 이관 · 상시 서버 8094/8095 · 러너 폴더 · Air 설치본에는 쓰지 않았다.

## 이연 순증감
−3. 새로 미룬 것 0 · 끝낸 미룬 것 3(nit 2 · 4 · 5). nit 3 · 6 은 원래대로 U3 몫으로 남아 있다.
