M3-1219-AV · relay #387 · head 4aa17b126 · 통과 기준 5/5 · 스샷 1 · charter 36 그대로(relay) · CI 초록(sim-unit 은 한 번 다시 돌림)

## 쉬운 말 결론
1. 앱 여러 개의 칸을 설정 한 장으로 한 화면에 모을 수 있다. 같은 서버를 쓰는 앱들은 서버를 한 번만 띄운다.
2. 견본 앱 둘을 묶어 실제 브라우저로 봤다. 칸 넷이 다 뜨고, 둘째 앱에서 전구를 켜면 첫째 앱의 표시 칸도 켜진다.
3. Kyu 가 새로 볼 화면은 아직 없다(밑바닥 공사). POS + Wing 다섯 칸은 일감 2 · 4a 뒤에 본다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/387 (머지 안 함 · R0 리뷰 기다림)

## 통과 기준
| 기준 | 결과 |
| --- | --- |
| 견본 앱 둘을 묶은 시험에서 칸이 다 뜸 | 됨 · compose.test.mjs + 브라우저(칸 넷 · 막 0 · 가로 넘침 0) |
| 칸 이름이 겹치면 멈춤 | 됨 · 종료 코드 1 과 까닭 |
| 첫째 서버를 설정으로 정함 | 됨 · primary 칸 |
| 묶음이 아닌 앱은 그대로 | 됨 · 모든 어댑터를 견주는 시험 |
| 103개 초록 | 됨 · 103 passed (20.3분) |

## 실측
- `cd sim && npm run test:unit` → 종료 0 · 776개 · 문제 0 (바닥 값 766 → 776 · 새 시험 10개)
- `npx playwright test -c scripts/__tests__/sim-flow` → 종료 0 · 103 passed
- `walk/run.mjs --look` 초록 1/1 · 걷기 1개 초록 5/5 (chromium)
- `sim-charter-check.sh --mode report` → 36 · main 도 36
- 실제 POS + Wing 설정을 임시 폴더에서 묶어 읽기만 함 → 칸 다섯 · commerce 서버 1개. 띄워 보지는 않음
- 스샷: relay `docs/plans/sim-compose-20261220/two-apps-one-server.png`
- 시연은 견본의 임시 사본으로 했다. 두 견본의 칸 이름이 같아 하나를 바꿨고, 첫째 것의 칸 주소를 같은 주소로 바꿨다.

## 선택 3줄
- 선택지: (A) 스키마에 예약돼 있던 `composition` · `backend_from` 을 살림 · (B) 새 `bundle` 칸
- 채택: A. 칸 이름 규칙만 "적은 이름 그대로 · 겹치면 멈춤" 으로 바꿈
- 이유: 이미 정한 모양이 있고, 칸 이름을 바꾸면 이름표 · 걷기 · 부트스트랩이 어긋남

## 다음 일감으로 (새로 미룬 것 4)
1. **2 또는 4a**: `stack.mjs` 가 나눠 쓰는 서버의 포트를 모든 단계가 뜬 뒤에 넘긴다. Wing 앞단은 기본값 8386 을 쓰게 된다. 4a 가 가게 서버 포트를 8386 으로 적으면 맞고, 제대로는 stack.mjs 를 고친다.
2. **3a**: 칸 주소가 다른 포트의 절대 주소면 앱이 떠 있어도 "iframe 로드 안 됨" 막이 덮인다(`lane-host.js` · main 에도 있음 · sample-toy 로 재현). POS · Wing 은 해당 없다.
3. **따로**: `channel-interrupted.test.mjs` "동시에 말풍선 저장" 이 CI 에서 가끔 빨강이다. main 에서도 12-20 에 3번. 말풍선 하나가 브랜치에 안 보인 것이라 시험만의 문제인지 확인이 필요하다.
4. `specs/sim/CHANGELOG.md` 한 줄 (주인 파일 목록에 없어 안 고침).

4b 참고: 묶은 앱의 단계 하나(Wing 의 가짜 은행)를 빼거나 바꾸는 칸은 없다.

## 미검증
Safari(webkit) · `sim-up` 으로 묶음 켜기(일감 2) · POS + Wing 실제로 띄우기(4a)

이연 순증감: +4 (새로 미룸 4 − 끝낸 미룸 0)
