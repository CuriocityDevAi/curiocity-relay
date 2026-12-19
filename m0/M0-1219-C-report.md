M0-1219-C · relay #370 · head 9071241d0f5fb65371a4494e1fd7eb83c796e9d1 · MEROS 화면 같음 7/8(나머지 1 = 머리줄 자리 0.1px · 다시 재니 4번 중 3번 같음) · 새 레인 2종 보임 · CI 초록(sim-unit · charter · dup-gate · sim-e2e 는 건너뜀)

**쉬운 말 결론**
1. 이제 앱 설정에 적기만 하면 대화 칸과 이벤트 칸이 설계심 화면에 나온다. 가짜 앱(화면 1 + 대화 1 + 이벤트 1)으로 확인했다.
2. MEROS 화면은 글자 · 순서 · 폭이 전과 같고, MEROS 흐름 시험 103개가 모두 초록이다.
3. 이 일과 별개로 "앱 비우기" 시험 3개가 빨강이다. 하나는 main 에서도 똑같이 빨강임을 확인했다. 시험을 고치는 일감이 따로 필요하다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/370 (머지 안 함)

## 한 일
- REQ1 레인 끼우기: `sim/core/shell/lane-host.js`. 설정 `apps[]` 의 `kind` · `chat`/`events` · `feed` 로 켜진다. MEROS 설정 파일은 안 건드림.
- REQ2 지도: `lane` → 없으면 `app` · 다르면 `lane`.
- REQ3 문구: "POS 빌드 정보 없음"을 레인 이름으로 바꿈. **일부 남김** — 승인 창의 "번호를 넣은 손님은?" · "처음 온 손님" · "전에 온 손님"은 그대로다(레인이 아니라 사람을 가리키고, MEROS 설정 · 글자를 안 바꾸면서 옮길 자리가 없음).
- REQ4 사이드바: 레인 수 · 레인 폭의 합으로 정함. MEROS 두 레인은 예전과 같은 1280.
- REQ5 말풍선 · 사진 · 새 길: 새 레인에서도 된다. 한 줄만 고르기는 안 되고 까닭이 뜬다. 대화 사진의 번호 · 토큰은 가린다(화면에는 원문이 보임).
- DOC: `sim/core/shell/lanes/README.md`.

## 실측
| 명령 | 결과 |
|---|---|
| `cd sim && npm run test:unit` | 631개 · 빨강 0 · CI 도 631 (바닥 620 → 631) |
| `npx playwright test -c scripts/__tests__/sim-flow` | 103 passed · 종료 0 |
| `npx playwright test -c sim/core/shell/__tests__/lane-host.playwright.config.mjs` | 8개 통과(첫 판 7 · 시험 글자 수 오타 1개 고친 뒤 통과) |
| `sim-flow2-popover-place` · `sim-flow2-sidebar` | 4 · 19 passed |
| `sim-app-reset` | 3 failed · 4 passed. 승인 단추를 기다리다 시간 초과 |
| 같은 시험 [버리기] 를 origin/main fe152d1c5 에서 | 같은 오류로 빨강 |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36 (main 36) |

- MEROS 앞뒤: 같은 백엔드에 main 셸과 새 셸을 나란히 띄워 모든 요소의 글 · 자리 · 폭을 비교. 장면 8개. 다른 1개(1440 첫 화면)는 새로 띄운 서버의 첫 열기에서만 0.1px 달랐다(원인 미확인). 새 길 장면은 요소가 같고 그림에서 점 24개가 달랐다.
- 망가뜨리기 3종 모두 빨강: 지도에서 `app` 먼저 읽기 · 대화 사진 가림 빼기 · 레인 코드 안 끼우기.
- 스샷: `~/.hub-runner/reports/m0/M0-1219-C/shots/` (three-lanes-1440 · three-lanes-1024 · bubble-chat · bubble-events · before/after).
- 미검증: sim-e2e CI(건너뜀) · sample-toy 실제 띄우기(그 시험 스크립트가 다른 설계심 서버까지 꺼서 안 돌림) · app-reset 나머지 2개의 main 결과 · 시안 · 합본을 새 레인 위에 띄우기.

## 선택지
- 자료가 들어오는 길: A 설정의 `feed` 주소 읽기 / B 창 메시지로 밀어 넣기 / C 가짜 통로 #355 에 바로 잇기
- 채택: A
- 이유: 설정만으로 켜지고 #355 를 안 건드린다.

## 범용 5항
1. intake app: 해당 없음 · 2. 레인 수 무관: 통과(모든 레인 · 가로 스크롤 0 · 1440/1024) · 3. whereOf 레인 3개: 있던 시험 초록 · 4. 단계 사진: 레인이 스스로 냄 · 5. 앱 이름: 늘지 않음

## 이연 순증감: +4 (새로 5 − 끝낸 1)
- 새로 5: ① 승인 창 "손님" 문구 ② 대화 · 이벤트 한 줄 고르기 ③ `feed` 칸을 v3 스키마에 적기 ④ 시안 합치기(`sim/core/store/parts.mjs:30`)가 지도의 `lane` 을 안 읽음 ⑤ main 에서도 빨강인 app-reset 시험
- 끝낸 1: R0-1219-B nit 4(셸이 `lane` 을 못 읽음)
