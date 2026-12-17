M0-1217-PAA · 착지 · relay PR #331 · 멈춤 문턱 35분 · 34분 정상 · 36분 멈춤 · 새 head b77b44b26

- 거짓 빨강이 사라졌다: 감시 장치는 30분마다 "살아 있음"을 남기는데 화면 문턱이 10분이라 멀쩡해도 빨강이 떴다 → 문턱 35분 · 30분 주기 사이(0~31분) 어디서도 빨강 안 뜸을 시험으로 고정.
- 안 고친 것: nit 1(`intake/<app>/` 읽기 = U1 #334) · nit 4(새로고침하면 상태 줄 사라짐) · nit 5(e2e `#frame-pos`/`#frame-cd` = U5) · nit 2("오케 확인 ✓" 배지 죽은 길 — renderBubbleCardSection 안이라 파일 주인 범위 밖 → 이연). 모두 PR 본문 "따라와야 할 것"에 적음.
- 머지 준비: CI 3/3 초록(charter · dup-gate · sim-unit) · main 충돌 없음 · R0 재리뷰 대기. 머지 안 함.

## 바뀐 것 (PR #331 · 가지 M0-1217-PA 에 이어 커밋 · 새 PR 없음)
- 9653a15a4 `sim/core/shell/intake.js` INTAKE_WATCH_STALE_MS 10분 → 35분(주석: #330 _watch.json 30분 규칙 + 여유 5분 · 앱 무관) · `intake-status.test.mjs` 경계 시험(34분 정상 · 35분 딱 정상 · 35분+1ms 멈춤 · 36분 멈춤 · 30분 주기 사이 빨강 없음 · watchLabel 34분 🟢 / 36분 🔴) · `app.js` 토스트 "오케가 확인하면" → "접수되면"(같은 문구 2곳 828 · 954 — 보내기 두 길 모두)
- 285d89d12 origin/main 머지(F #330 19d20c82e 포함) · 충돌 없음
- b77b44b26 `.github/workflows/sim-unit-floor.txt` 367 → 370
- PR #331 본문에 "R0-1217-AN 고침" 절 추가(쉬운 말 · 빨강→초록 표 · 선택지 31/35/60분 → 35분 채택 · 따라와야 할 것 · 범용 5항)

## 선택지 · 채택 · 이유
- A 31분 · B 35분 · C 60분 → B. 커밋·push·폴링 1분·캐시 60초 겹침으로 1~3분 늦을 수 있어 31분은 거짓 빨강 재발 위험 · 60분은 진짜 멈춤을 30분 늦게 알림.

## 실측 (명령 · 종료 코드 · 합계)
- 고치기 전(cb2b54bcb + 새 시험): `node --test sim/core/shell/__tests__/intake-status.test.mjs` → fail 3 (34분이 빨강 확인)
- 고친 뒤 같은 명령 → 17/17 pass
- `cd sim && npm run test:unit` exit 0 · "sim-unit 초록 · 파일 37개 · 돈 시험 370개" → 바닥 370 으로 올림
- `node --test sim/core/shell/__tests__/intake-status.test.mjs sim/core/store/__tests__/intake.test.mjs sim/core/build/__tests__/serve-intake.test.mjs` exit 0 · 27/27
- 망가뜨리기(scratch · 미커밋): 문턱 10분으로 되돌림 → exit 1 · pass 14 fail 3 → 원복 후 exit 0
- `npx playwright test -c scripts/__tests__/sim-flow2-intake` 1회 exit 0 (2 passed) · 2회 exit 0 (2 passed) · own-stack
- `npx playwright test -c scripts/__tests__/sim-flow2-sidebar` exit 0 · 8 passed
- `bash scripts/sim-charter-check.sh --mode report` exit 0 · TOTAL 36 (origin/main 같은 명령 TOTAL 36 · 안 늚)
- `git merge-tree --write-tree origin/main HEAD` exit 0 (충돌 없음)
- `git push origin HEAD:M0-1217-PA` cb2b54bcb..b77b44b26
- `gh pr checks 331` exit 0 · charter pass · dup-gate pass · sim-unit pass

## 범용 5항
1 intake app 필드: 읽는 쪽 = U1(#334) nit · 2~4 해당 없음 · 5 charter 36 = main 36 · 앱 이름 없음

## 이연 순증감
- 새로 미룬 것 1 (nit 2 배지 죽은 길 · 범위 밖) · nit 1/4/5 는 지시대로 기록(새로 미룸 3 — U1 · U5 는 이미 있는 일감에 붙음, nit 4 는 새 이연) → 새로 미룸 2(nit 2 · nit 4) · 끝낸 미룬 것 0 → **순증 +2**
- 끝낸 것(이연 아님): blocker B1 · nit 3

## 비고
- 작업 워크트리 ~/projects/curiocity-relay-wts/M0-1217-PAA (로컬 가지 M0-1217-PAA → 원격 M0-1217-PA 로 push · 원 가지는 M0-1217-PA 워크트리가 쥐고 있어 손대지 않음) · node_modules 는 M3-1212-J 로 심볼릭 링크(미커밋)
- 러너 폴더 · 8094/8095 · 실채널 · scripts/** · channel.mjs · flow.js · sidebar.js · renderTimeline* 안 건드림
