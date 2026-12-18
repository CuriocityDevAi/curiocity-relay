M2-1218-F · relay #356 · head 93f6b64d5cef28be76bffa3ed2a5739ca12f4ac6 · B3~B5 풀림 3/3 · 무작위 200개 샌 값 0 · CI 3/3 초록

쉬운 말 결론
1. 이제 이벤트 줄 화면은 앱 설정에 "보여도 된다"고 적은 칸만 값을 보이고, 나머지는 칸 이름만 남기고 ••• 로 가린다. 새로운 번호 꼴이 나와도 적지 않은 칸은 새지 않는다.
2. 주문 번호는 "식별 번호"로 적어 두면 제대로 보인다. 화면 줄, 펼친 원본, 사진, 사진 자료 네 곳이 같은 함수 하나를 쓴다.
3. 남은 한계: 자유 문장을 일부러 보이게 적으면 그 안의 사람 이름과 주소는 못 가린다. 그래서 검사에서 경고가 나오고, 견본 3개는 자유 문장을 쓰지 않는다. 다시 리뷰받을 차례다(머지 안 함).

Kyu 확인 항목: 이번엔 설계심 화면에 안 보임(U5 에서 끼운 뒤 확인).

## 바뀐 것
PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/356 (가지 M2-1218-A · origin/main 합침 · main 충돌 0)
- `sim/core/shell/lanes/events/model.mjs` — `visibleEvent`(선언한 칸만) + 둘째 그물(선언한 글 · 숫자에만) · `eventsWarnings`
- `render.mjs` — 레인을 띄울 때 경고를 console 에 냄 · `check.mjs` 새 파일(설정 검사 명령)
- 설정 새 칸: `sources[].show` · 줄 칸의 `kind`(id · value · text) · `parts`(선언한 칸을 짜 맞춘 요약). 스키마 두 벌에 같이 넣음
- 견본 wing · todoboss-web-admin · careagent 의 `show` 채움. 칸 이름은 storeport `packages/event-contracts` 를 읽고 맞춤. 거기 없는 것(결제 콜백 · WhatsApp · 픽업 알림 · 생산 완료)은 짐작이라 앱을 붙일 때 확인 필요
- 바닥 값 552 → 589

## 리뷰 대조
| 지적 | 결과 |
|---|---|
| B3 전화번호 8꼴 | 풀림 · 선언한 칸에서도 가림 |
| B4 토큰(JWT 홀로 · jwt= · 글 JSON · {name,value} 헤더) | 풀림 |
| B5 주문 번호 | 풀림 · `kind:"id"` 로 선언한 칸에서 보임 |
| nit 1 바닥 파일 | 589 로 적음 · #355 와는 나중에 들어가는 쪽이 다시 적음 |
| nit 2 여는 괄호 | 풀림 |

리뷰어가 볼 것: 자유 문장 속 `order 20261218000123 ok` 는 일부러 그대로 가린다(번호와 구별 불가). 같은 번호가 식별 칸에 있으면 보인다.

## 선택지 · 채택 · 이유
- A 번호 꼴을 계속 추가 / B 선언한 칸도 전부 그물 / C 선언한 칸만 + 둘째 그물 + id 예외 → **C 채택**
- 이유: 선언 안 한 값은 새 꼴이어도 나올 길이 없고 주문 번호는 보인다
- `show` 가 아예 없는 출처는 줄 칸까지 모두 가린다 · `show: []` 는 줄 칸만 보인다

## 실측
작업 장소 `~/projects/curiocity-relay-wts/M2-1218-F`
| 명령 | 종료 | 결과 |
|---|---|---|
| `node --test events-lane.test.mjs` | 0 | 74/74 (전 37) · 리뷰 꼴 23개 × 네 곳 · 무작위 200개 × 씨앗 3 샌 값 0 |
| `npx playwright test -c events-lane.playwright.config.mjs` ×3 | 0/0/0 | 8 passed ×3 |
| `cd sim && SIM_REPLAY_LOCK=<임시> npm run test:unit` | 0 | 파일 47 · 돈 시험 589 · 문제 0 |
| `node docs/plans/sim-contract-v3/check.mjs` | 0 | 견본 6/6 · 실패 0 |
| `node sim/core/shell/lanes/events/check.mjs docs/plans/sim-contract-v3/*.example.json` | 0 | 견본 3개 ok · 경고 0 |
| `bash scripts/sim-charter-check.sh --mode report` | 0 | 36 (M1-1218-E 가 잰 main 36 · main 은 다시 안 잼) |
| `gh pr checks 356` | 0 | charter · dup-gate · sim-unit pass · CI 실측 589 |

- e2e 는 처음 3회 빨강이었다: 새 시험의 시각 값에 찾는 글자(0000077)가 우연히 들어간 시험 쪽 잘못. 시각 값을 바꾼 뒤 ×3 초록.
- 망가뜨리기(임시 사본 · 안 건드린 사본은 74/74): 줄 글 fail 9 · 원본 35 · 화면 펼침 28 · 사진 JSON 30 · 사진 png 30 · 둘째 그물 끔 23. 모두 빨강.
- 사진 JSON 은 첫 시도가 코드 오류로 난 빨강이라 버리고, 값이 실제로 새게 바꿔 다시 쟀다(샌 값 3,829개 이상 잡음).
- 스샷: `sim/core/shell/lanes/events/__tests__/events-lane.e2e.png`(PR 본문에 붙임)

## 범용 5항
1. intake app 필드 — 해당 없음(intake 안 씀)
2. 레인 수 무관 — 통과(견본의 모든 레인을 돎 · 가로 스크롤 0)
3. whereOf 레인 3개 — 해당 없음(안 건드림)
4. 단계 사진 레인 무관 — 통과(함수 · 인자 이름 시험)
5. 앱 이름 · 경로 금지 — 통과(헌장 36 · e2e 라벨은 설정에서 읽음)

## 이연 순증감
+1 (새로 미룬 것 1 − 끝낸 미룬 것 0)
- 새로 미룬 것: `specs/sim/CHANGELOG.md` 에 이번 새 칸(`show` · `kind` · `parts`) 한 줄. [BUILD] 파일 밖이라 안 고침.

실채널 · 상시 서버(8094/8095) · Air 설치본 쓰기 0. 러너 폴더에서는 fetch 와 worktree 추가만 함. 진짜 LLM · WhatsApp · 결제 호출 0.
미검증: 실제 앱이 보내는 이벤트로는 아직 못 봄(가짜 이벤트로만 확인).
