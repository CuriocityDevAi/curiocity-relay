M2-1218-B · relay #358 · head a288ec3ed · 재생 계획 다른 줄 0 · sim-replay 17/1 · CI 3/3

**쉬운 말 결론**
1. "시험 손님은 이 사람 · 번호는 이렇게 만든다 · PIN 친 길은 못 걷는다" 같은 MEROS 규칙을 설계심 코드(`select.mjs`)에서 빼서 MEROS 앱 설정 파일로 옮겼다. 이제 코어에는 phone · customer · PIN · pos · cd 낱말이 하나도 없다(24개였음 → 0 · 시험으로 고정).
2. MEROS 결과는 전과 같다: 승인한 길(실채널 사본)과 합성 길 14개를 main 과 비교해 재생 계획 다른 줄 0. 실제 앱으로 다시 걷는 시험도 main 과 같은 17 통과 · 1 건너뜀.
3. Wing 메일 칸 같은 새 칸은 설정에 한 줄 적으면 코어를 고치지 않고 채워진다(레인 3개 · 메일 칸 시험으로 확인). 남은 것 하나: 대본 생성기가 칸 env 이름을 아직 phone/pin/email 로 고정하고 있음(이연 +1).

## 한 것
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/358 (가지 `M2-1218-B` · 커밋 2개 = 30분 안 중간 push `58e7d7762` + 마무리 `a288ec3ed`). 머지하지 않음.
- 새 `sim/core/replay/declared.mjs`: 설정 `replay` 를 읽는다(v3 칸 · 옛 v2 칸 둘 다 · 저장 기록도 v3 `state`/`prefix_by_lane` · v2 `customer.state`/`fake_phone` 둘 다). 옛 이름은 이 파일 LEGACY 블록 한 곳에만 있음(U6 끝에 지움).
- `select.mjs`: `phoneFor` → `fillFor`(칸 하나의 선언으로). walkable · selectPaths · adaptScript · holdsAt · hintOf 가 선언(fill · pickers · fixtures · states · clean.lane · stays/holds[].lane)을 읽음. 까닭 글 · 한마디 · env 이름도 설정에서. v3 설정에서 fill 에 없는 칸을 친 길은 "N단계에서 친 X 칸을 … 설정(replay.fill)에 없음" 으로 재생 불가.
- `fail-case.mjs` · `material.mjs replayGaps`(상태 이름을 설정 `states` 에서 받음 · 다른 호출부는 그대로) 최소 수정.
- MEROS `sim.config.json`: 6절 표 7줄 전부 옮김(fill · pickers · states · fixtures · clean.lane · stays[].lane · holds[].lane). PR 본문에 옛 자리 → 새 선언 표.
- `specs/sim/replay-rules.schema.json`(replay 칸 스키마) · 시험 `declared.test.mjs` 6개 · `sim-unit-floor.txt` 515 → 521.
- 시드 손님 읽는 곳 `replay.test_customer` → `replay.fixtures.test_customer`: `seed/idr-seed.ts` · `scripts/sim-replay-reset.mjs` · `scripts/__tests__/sim-replay/{walks,config.test}.mjs` (발부의 [BUILD] 목록 밖이지만 설정 칸을 옮기면 같이 고쳐야 했음 · 다른 세션 주인 범위는 아님).

## 선택지 · 채택 · 이유
- A) MEROS 설정에서 옛 칸을 다 지움(셸 app.js · serve.mjs 도 고쳐야 함 = 범위 밖) / B) 코어만 v2·v3 둘 다 읽고 설정은 그대로 / **C 채택**: 설정은 v3 로 옮기고, 범위 밖 파일이 아직 읽는 옛 이름 2개(`customer` · `fake_phone`)만 거울로 남김.
- 이유: REQ 1(전 줄 옮김)과 "셸 · serve.mjs 안 건드림" 을 같이 지킴. 거울 값이 새 선언과 같은지 `config.test.mjs` 가 확인 · U5 뒤 지움.
- 번호 앞자리는 "저장 기록 먼저 · 없으면 설정"(예전 코드가 기록만 봤음 → 결과 같음 유지).

## 실측 증거
| 명령 | 종료 | 결과 |
|---|---|---|
| 재생 계획 비교: main `select.mjs`·`fail-case.mjs`+main 설정 vs 이 가지 (Math.random 씨앗 고정) · 실채널 사본(읽기 전용 clone · 승인한 길 2 + 실패 케이스 1 + 기록 상태 4종 변형) | 0 | 19줄 중 **다른 줄 0** |
| 같은 비교 · 합성 채널(MEROS 모양 14길: 새 번호 · 재방문 · 자릿수 다름 · POS 12자리 · 두 화면 · 지움 키 · 찾기+고르기 · 다른 손님 · 찾기+입력 섞임 · PIN · 손님 화면 1단계 · 유지 값 · 끝까지 떠 있음) | 0 | 실제 설정 70줄 **다른 줄 0** · 일부러 시험 손님을 설정에서 뺀 변형 56줄 중 17줄만 까닭 글이 `replay.test_customer` → `replay.fixtures.test_customer` 로 다름(새 자리를 가리키게 고친 것 · 의도) |
| `cd sim && npm run test:unit` | 0 | `sim-unit 초록 · 파일 47개 · 돈 시험 521개 · 바닥 값 521 · 문제 0건` |
| `npx playwright test -c scripts/__tests__/sim-replay` (1회 · own-stack) | 0 | `17 passed · 1 skipped (15.2m)` — main 과 같은 수 |
| 망가뜨리기: 설정에서 fill 의 phone 줄 빼고 `npm run test:unit` | 1 | 빨강 2건 · 까닭 "meros-pos-cd: phone 칸을 친 길은 재생 불가가 된다 — 왜: replay.fill 에 slot "phone" 줄이 없어 다시 걸을 때 무엇으로 채울지 모름" → 되돌림 |
| `bash scripts/sim-charter-check.sh --mode report` | 0 | `CHARTER_VIOLATIONS: 0 36 0 0 0 TOTAL:36` (main 36 → 36 · 줄지도 늘지도 않음) |
| CI (PR #358) | — | charter pass · dup-gate pass · sim-unit pass (3/3) |

로그(로컬 · 스크래치): `/private/tmp/claude-501/s/915974266866/scratchpad/u4/{unit.log,e2e.log,break-unit.log,channel-*2.jsonl,synth-*2.jsonl}`.
참고: 중간에 단위 시험을 e2e 와 동시에 돌린 1회는 300초 상한에 걸려 빨강(겹침 탓) → e2e 끝난 뒤 다시 돌려 초록.

## 범용 5항
1. intake app 필드 — 이 PR 은 intake 를 건드리지 않음(해당 없음).
2. 레인 수 무관 — 재생 규칙에 레인 개수 가정 없음 · 레인 3개(shop · desk · mail) 시험 · 어댑터 시험은 설정의 레인 목록을 읽음. 화면 · 가로 스크롤은 범위 밖(U5) — 미검증.
3. whereOf 레인 3개 — whereOf 안 건드림(해당 없음). 재생 규칙 쪽은 레인 3개 시험 있음.
4. 단계 사진 — 안 건드림(해당 없음).
5. 앱 이름 · 경로 — 헌장 합계 36 → 36 · `select.mjs` 업무 낱말 24 → 0. 새 코어 시험은 앱 이름 · 레인 이름을 박지 않고 `sim/apps/*/sim.config.json` 중 `replay.fill` 을 선언한 것을 모두 돈다(처음에 MEROS 시험을 코어/어댑터 폴더에 두었다가 각각 헌장 +8 · +1 이 되어 이렇게 바꿈).

## 이연 순증감: +1 (새로 미룸 1 − 끝낸 미룸 0)
- 새로 미룸: 대본 생성기 `scripts/sim-trace-to-playwright.mjs` `fakeAll` 이 칸 env 이름을 phone/pin/email 로 고정 → `fill[].env` 를 읽게 해야 Wing 메일 칸이 실제 대본에서도 설정 값으로 채워짐(지금은 고정 메일 주소). 발부 범위 밖.
- MEROS 설정의 거울 2칸(`customer` · `fake_phone`)은 U5 에서 셸 · serve.mjs 가 `states` · `fill` 을 읽게 되면 지움(U5 몫 · 이번 이연 수에 안 셈).

## Kyu 확인 항목
- 설계심에서 승인한 길 [다시 걷기]가 전과 똑같이 되는지 (POS 현금 · QRIS 길).
