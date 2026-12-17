M2-1218-A · relay #356 · head 1caa2523ddc1fdf3a28b170b097eb6760705eaa0 · 단위 533/533 ×3 · e2e 6/6 ×3 · CI 3/3 (charter · dup-gate · sim-unit)

쉬운 말 결론
1. 이벤트 레인 부품이 생겼다. 웹훅이 들어오고 나가고, 큐 · 내보냄 · 시계 · 요청 기록처럼 화면 없이 뒤에서 일어나는 일이 "시각 · 무슨 일 · 요약" 한 줄씩 시간 순으로 보인다. 출처 단추로 거를 수 있고, 줄을 누르면 원본 JSON 이 펼쳐진다. 전화번호 · 주소 · 토큰은 ••• 로 가린다.
2. 다른 앱도 설정만 있으면 쓴다. 코드에 앱 이름이 없다. Wing · Todoboss · CareAgent 견본 설정의 이벤트 레인 3개 모두 시험 화면에 떴고 가로 스크롤은 0이다. 모르는 출처 종류나 설정에 없는 출처는 빠뜨리지 않고 회색 한 줄로 남긴다.
3. 설계심 화면에는 아직 안 보인다. 셸에 끼우는 것은 다음 일감 U5 몫이고, 끼울 한 줄은 PR 본문에 적었다.

## 막힘
없음. 다만 범위 밖 파일 한 줄을 고쳤다. U9 시험 `lanes/chat/__tests__/chat-lane.test.mjs` 에 "events 는 아직 null" 이라는 기대가 있었다. events 를 연결하면 이 시험이 반드시 빨강이 되므로, 그 목록에서 `events` 한 단어만 뺐다. 같은 M2 레인의 U9 파일이고, 이 사실은 PR 본문에 적었다.

## 바뀐 것
- 새 폴더 `sim/core/shell/lanes/events/`:
  - `model.mjs`: 설정과 이벤트를 받아 줄 목록을 만든다.
  - `render.mjs`: `createEventsLane`, 바닐라 DOM.
  - `snapshot.mjs`: `eventsSnapshot` 이 png+json 을 낸다(기본 최근 12줄).
  - `__tests__/`: 단위 31개 · e2e 6개 · 시험 화면 · 픽스처 · 스샷 png · package.json 과 lock.
- `sim/core/shell/lanes/index.mjs`: `events: createEventsLane` 연결(import 1줄 + 표 1줄).
- `.github/workflows/sim-unit-floor.txt`: 502 → 533(CI 실측 533).
- 건드리지 않은 것: 기존 셸 파일 · stack/serve · fakes · 실채널 · 상시 서버 8094/8095 · 러너 폴더 · Air. 진짜 LLM · WhatsApp · 결제 호출은 0회.

## 선택지 · 채택 · 이유
1. 줄 펼침: 누르는 머리(button)와 펼친 JSON(pre)을 나눴다. 복사하려고 글을 골라도 줄이 접히지 않는다.
2. 가림: 세 가지를 함께 쓴다. ① 늘 가리는 칸 이름(address · phone · wa_id · token · authorization …) ② 값 생김새(전화번호 꼴 · Bearer) ③ 설정의 `snapshot.mask`. 앱마다 칸 이름이 달라도 안전하다.
3. 거르기: 출처 하나를 고르거나 "모두"를 고른다(U9 보기 단추와 같은 손맛). 함수는 여러 출처도 받는다.

## 실측 (명령 · 종료 · 합계)
| 명령 | 종료 | 결과 |
|---|---|---|
| `cd sim && SIM_REPLAY_LOCK=<scratch> npm run test:unit` 1·2·3회 | 0/0/0 | 파일 46 · 돈 시험 533 · 문제 0 (×3) |
| `npx playwright test -c events-lane.playwright.config.mjs` 1·2·3회 | 0/0/0 | 6 passed ×3 |
| U9 chat-lane e2e 회귀 | 0 | 2 passed |
| 망가뜨리기 ①: 가림 빼기 → `node --test events-lane.test.mjs` | 1 | pass 29 · fail 2 → 되돌림 |
| 망가뜨리기 ②: 정렬 빼기 → 같은 시험 | 1 | pass 26 · fail 5 → 되돌림 |
| `bash scripts/sim-charter-check.sh --mode report` head / main | 0 | 36 / 36 |
| `gh pr checks 356` | 0 | charter · dup-gate · sim-unit pass · CI 로그 "돈 시험 533개 · 바닥 값 533 · 문제 0건" |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 |

- 로컬 주의: 첫 test:unit 은 돈 시험 0개로 빨강이었다. `replay.test.mjs` 가 부르는 `sim-replay.sh` 가 다른 세션이 쥔 공용 잠금(`~/.hub-runner/sim-replay.lock`)을 기다리다 300초 상한에 걸렸기 때문이다. 이 PR 과 무관하다. `SIM_REPLAY_LOCK` 을 scratch 경로로 바꿔 3회 다시 돌렸고 모두 초록이었다. CI 는 혼자 돌아서 해당 없다.
- 증거: `/Users/kyu.lee/.hub-runner/reports/m2/M2-1218-A/logs/`(unit1~3.log · e2e1~3.log · events-lane.png). 리포의 스샷은 `sim/core/shell/lanes/events/__tests__/events-lane.e2e.png`.

## 요구 대조
1. 됨. 출처 6종, 모르는 종류와 설정에 없는 출처는 회색 줄(e2e 에서 배경 rgb(229,229,229) 확인).
2. 됨. 시간 순(같으면 들어온 순서) · 설계심 시계 `at`(`row.time: wall` 이면 `wall_at`) · 출처 거르기 · 펼침 가림 · 빈 목록 "아직 없음".
3. 됨. `lane.snapshot(step)` → `{format, png, json}`. U9 와 같은 모양이고 함수 · 인자 이름은 시험으로 고정했다.
4. 됨. 바닐라 DOM · 설치 0.
5. 됨. 단위 31개 + e2e 6개 ×3 흔들림 0 · CI 3/3.
6. 됨. 망가뜨리기 2종 모두 빨강을 확인한 뒤 되돌렸다(커밋 안 함).
7. 범용 5항:
   1. intake: 해당 없음.
   2. 레인 수 무관: 통과(manifest lanes 전부 · 견본 3개 · 가로 스크롤 0).
   3. whereOf: 해당 없음.
   4. 사진 레인 무관: 통과.
   5. 앱 이름 · 경로: 통과(헌장 36=36 · 라벨과 출처는 설정에서 읽음).

## 미검증
- 설계심 실제 화면 안에서의 모습. U5 연결 뒤에 확인한다.
- e2e 는 CI 에 없다(U9 와 같다 · R0-1217-BD N2 와 같은 처지). U5 때 CI 에 함께 넣는다.

## 이연 순증감
+0. 새로 미룬 것 0, 끝낸 미룬 것 0. events e2e 의 CI 편입은 기존 N2(U5 몫)에 합쳐지므로 새 이연으로 세지 않았다.
