M1-1219-N · relay #370 · head 7b11d4d21bb0eb6d2199aa64eec1ef34ccf4ccdd · 단계 이동 때 모든 레인 되돌림 또는 까닭 · CI 3/3 초록(sim-unit · charter · dup-gate)

**쉬운 말 결론**
1. 설계심에서 앞 단계로 돌아가면 이제 대화 칸도 그때 줄만 보이고, "뒤에 온 2줄은 숨겼어요"라고 알려 준다.
2. 이벤트 칸은 아직 되돌리지 못한다. 대신 "되돌리지 못해요 — 지금까지 온 것이 다 보여요"라는 안내가 뜬다.
3. MEROS 흐름 시험 103개가 모두 초록이다. 리뷰의 막힘 1개를 고쳤으니 재리뷰를 받으면 된다.

## 한 일
- PR #370 가지(`M0-1219-C`)에 origin/main 을 합치고 커밋 1개를 올렸다. PR 본문에 "고침 1차" 절을 넣었다.
- 레인이 `rewind` 를 내놓으면 셸이 부르고, 없으면 까닭을 띄운다. 레인 종류 이름으로 가르지 않는다.
- 새로 걷거나 새 길을 시작하면 지금 모습으로 돌아오고 안내도 지워진다.
- 리뷰 재현을 e2e 로 넣었다. 단계 값을 넣지 않고 실제로 두 단계를 걸어서 만든다.

## 실제로 돌린 것
| 명령 | 결과 |
|---|---|
| `cd sim && npm run test:unit` | 635개 · 문제 0 · 종료 0 · CI 실측도 635 (바닥 631 → 635) |
| `npx playwright test -c sim/core/shell/__tests__/lane-host.playwright.config.mjs` ×3 | 9 passed 세 번 |
| `npx playwright test -c scripts/__tests__/sim-flow --fully-parallel --shard=1/2` · `2/2` | 52 + 51 = 103 passed · 둘 다 종료 0 |
| 망가뜨리기 2종(되돌리기 호출 빼기 · 대화의 `rewind` 빼기) | 둘 다 새 e2e 빨강(3줄이어야 하는데 5줄) · 안 망가뜨린 복사본은 초록 |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36 (그대로) |
| `git merge-tree` (origin/main · #372) | 둘 다 충돌 없음 |

- 흐름 시험은 시간을 줄이려고 서버 두 벌로 나눠 돌렸다(시험 수는 전체 그대로).
- 로그 · 사진: `~/.hub-runner/reports/m1/M1-1219-N/` (`sim-flow-1.log` · `sim-flow-2.log` · `unit.log` · `x3.log` · `sab-a.log` · `sab-b.log` · `shots/jump-back.png`)

## 선택지
- A 이벤트 칸도 되돌리기 / B 이벤트 칸은 까닭 한 줄
- 채택: B
- 이유: `lanes/events/render.mjs` 가 이 일감의 파일 목록 밖이다. 그 파일에 `rewind` 한 줄을 더하면 켜진다.

## 안 고친 것
- nit 1 가림 그물의 구멍(`events/model.mjs`) · nit 2 말풍선 카드의 화면 이름(`renderer.js`) · nit 4 시안 합치기가 `lane` 을 안 읽음(`store/parts.mjs`): 이 PR 이 안 건드린 파일이다.
- nit 3 레인 4개 가로 넘침: 공통 칸 규칙(`index.html`)이라 MEROS 화면도 같이 움직인다.
- 앱 비우기 시험 빨강 3개: #372 가 같은 시험 파일을 고치고 있어 안 건드렸다(diff 로 확인).

## 미검증
- 시안을 띄운 채 새 레인이 되돌아가는지: 코드는 같은 길을 부르지만 띄워 보지 않았다.
- 앱 비우기 시험: 이번에 돌리지 않았다.

## 알아 둘 한계
- 자료를 1초마다 읽어서, 다음 단계를 누르기 직전 1초 안에 온 줄은 다음 단계 것으로 잡힐 수 있다.
- 창을 새로 열면 "그때"의 기억이 없다. 이때는 다 보이고 "알 수 없어요"라고 뜬다.

## 범용 5항
1 intake app: 해당 없음 · 2 레인 수 무관: 통과(설정의 모든 레인) · 3 whereOf 레인 3개: 통과(단위 시험 초록 · 이번에 안 바꿈) · 4 단계 사진: 통과(레인이 `snapshot(step)` 으로 냄) · 5 앱 이름: 통과(합계 36 그대로)

## 이연 순증감: +1 (새로 1 − 끝낸 0)
- 새로 1: 이벤트 칸의 되돌리기. nit 4개는 앞 리포트들이 이미 셌다.
