M1-1219-BR · relay #399 · head c3083979430052b6bc3729574285b7b7a5f16bf7 · 처음 크게 POS · Wing (화면 확인) · 은행 칸에 POS QR (설정 · 시험만 · 실제 화면 미검증) · 하나짜리 앱 변화 0 · CI 초록 (sim-e2e 건너뜀)

**못 한 것 (첫머리)**: `ds store on` 을 실제로 켜지 않았다. 같은 고정 포트(8386 ~ 8390)에 다른 일감(R0-1219-CR)의 one-shop 스택이 떠 있어서 두 번째 스택은 띄우지 않았다. 그래서 **은행 칸에 POS QR 이 실제로 뜨는지는 미검증**이다. 풀 사람: 오케 — R0-1219-CR 스택이 꺼진 뒤 `ds store on` 한 번(은행 칸에서 POS 청구서가 보이는지).

## 쉬운 말 결론
1. **구성이 이제 "어느 칸을 처음 크게, 어떤 차례로" 를 정한다.** one-shop 은 POS 와 손님 주문 화면(Wing)이 첫 줄에 크게, 나머지 셋이 아래 줄에 뜬다(창 1728 · 1440 사진 · 시험으로 확인).
2. **구성이 묶은 앱의 단계 하나를 갈아 끼울 수 있다.** one-shop 은 Wing 의 은행 단계를 Wing · POS 청구서 두 곳을 읽는 설정으로 바꿨다. Wing 파일은 그대로라 Wing 을 혼자 켜면 옛 은행이다.
3. **하나짜리 앱은 그대로다**(옛 시험 전부 초록 · 헌장 합계 36 그대로). 다만 실제로 가게를 켜서 은행 칸에 POS QR 이 뜨는 것은 아직 못 봤다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/399 (base `M1-1219-BP` = #398 · 아직 main 에 없음)

## 한 일
- 코어 `sim/core/replay/adapter-manifest.mjs`: 구성의 `layout { big, order }` → 칸 차례 + 큰 칸에 `big: true` (`layoutLanes`) · `compose[].steps { 단계: { 칸 } }` → 그 어댑터의 그 단계에 적은 칸만 얹기 (`swapSteps`). 잘못 적으면 까닭을 대며 멈춘다.
- 셸 `sim/core/shell/lane-host.js`: big 칸은 큰 칸끼리 첫 줄을 채우게 처음 크기를 1 ~ 2배로(`laneBigGrow` · `laneBigFit`). 칸을 그린 뒤 실제 폭으로 다시 맞추고, 사람이 정한 크기 · [처음대로] 는 전과 같다. 창이 좁아 제 크기도 한 줄에 안 들어가면(1024) 키우지 않고 맨 앞에만.
- 스키마 `specs/sim/manifest.schema.json`: composition 에 `layout` · `compose[].steps`.
- one-shop `manifest.json`: `layout.big = [pos, wing-shop]` · `order = [cd, wing-bank, wing-admin]` · wing `bank` 단계 cmd → `sim/apps/one-shop/fake-pay.json`.
- 시험: `compose.test.mjs` +3 (레인 3개 · 7개 · 없는 칸 · 단계 갈아 끼우기) · `one-shop-adapter.test.mjs` 큰 칸 · 은행 단계 · 스키마 · `lane-host.test.mjs` +2 · `lane-wrap.e2e.spec.mjs` 큰 칸 +1 · 바닥 814 → 831.
- 사진: `docs/plans/sim-one-shop-20261221/layout-before.png` · `layout-after.png` (서버 없이 칸 배치만 · 가짜 자료 0).

## 선택 3줄
- 선택지: A 셸이 큰 칸 전용 격자 / B 큰 칸의 처음 크기만 키우고 지금의 줄 바꿈 배치 그대로 / C 구성이 frameDefault 를 직접 덮어씀.
- 채택 B. 이유: 순서 바꾸기 · 크기 기억 · [처음대로] · 가로 스크롤 0 시험을 그대로 살리고, 창 폭에 맞춰 1440 · 1728 둘 다 첫 줄 두 칸.
- 단계는 "적은 칸만 얹기"(이름 바꾸기 금지). 통째 교체는 ready_signal 등을 다시 적어야 해서 버림.

## 내기 전에 깨뜨려 본 것
| 항목 | 해 본 것 | 결과 |
| --- | --- | --- |
| 구성에 없는 칸 이름 | 시험에서 `layout.big: ['nope']` · `order: ['a1','zz']` · lanes 로 안 고른 칸 · 두 번 적기 · 틀린 모양 | 모두 멈춤 · "layout.big 의 칸 'nope' 이 구성에 없음 — a1 · a2 · b1 · b2 · b3 가운데 하나" 처럼 까닭 |
| 단계 갈아 끼울 때 다른 앱 단계 | 두 어댑터에 같은 이름 `bank` · 한쪽만 바꿈 | 그쪽 `cmd` 만 바뀌고 ready_signal · 시간은 그대로 · 다른 어댑터 `bank` · 같은 어댑터의 다른 단계 · 어댑터 파일 바이트 · 혼자 켤 때 단계 모두 그대로. 없는 단계 이름은 "단계 'bnak' 이 없음 — core · web · bank 가운데 하나" |
| charter 합계 | `bash scripts/sim-charter-check.sh --mode report` | 처음 43(코어 시험에 one-shop 확인을 넣었음) → 그 확인을 `sim/verify/` 로 옮겨 **36** (main 36 · 같음) |
| 스키마가 막는지 | 스키마 변경을 뺀 채 시험 | one-shop 시험 빨강 → 넣으니 초록 |
| 은행 단계 명령 | 바꾼 명령을 빈 포트 · 임시 HOME 으로 혼자 띄움 | `READY` · 청구서 Wing · POS 둘을 물음 · 시작 기록이 없어 502 (예상대로). 실제 POS QR 은 **미검증** |
| `ds store on` 실제 | 못 함 (다른 일감 스택이 같은 포트) | **미검증** |

## 범용 5항
1. intake app 필드: 해당 없음(채널 코드 안 건드림).
2. 레인 수 무관: 함수는 칸 목록만 돎 · 시험 칸 7개 · 큰 칸 3개 · e2e 는 설정의 칸 전부 · 창 1728 · 1440 · 1024 가로 스크롤 0.
3. whereOf 레인 3개: 해당 없음.
4. 단계 사진 레인 무관: 해당 없음 · 새 함수 · 인자에 iframe · pos · cd 없음.
5. 앱 이름 · 경로: 헌장 합계 36 = main. 코어 시험 기대값은 설정 id · frameDefault 에서 읽음. `sim/verify/one-shop-adapter.test.mjs` 의 청구서 이름 'Wing' · 'POS' 비교는 앱 전용 시험(nit 수준).

## 돌린 것
| 명령 | 종료 · 합계 |
| --- | --- |
| `cd sim && npm run test:unit` | 종료 0 · 돈 시험 831 · 문제 0 (전 814) |
| `node --test sim/core/replay/__tests__/compose.test.mjs sim/verify/one-shop-adapter.test.mjs` | 22/22 |
| `node --test sim/core/shell/__tests__/lane-host.test.mjs` | 24/24 |
| `npx playwright test -c sim/core/shell/__tests__/lane-host.playwright.config.mjs` (chromium + webkit) | 38 통과 · 1 flaky (webkit lane-up · 설정 retries 가 받는 알려진 멈춤) |
| `bash scripts/sim-charter-check.sh --mode report` | 36 |
| 앞뒤 사진 스크립트(빈 포트 serve.mjs · 서버 포트는 죽은 포트) | 뒤: POS 1104×674 · 손님 주문 화면 526×1024 첫 줄 · 나머지 셋 둘째 줄 · 가로 스크롤 0 |
| CI #399 | sim-unit · toy/replay · result 초록 · sim-e2e 건너뜀 |

## 이연 순증감
- 이번에 끝낸 미룬 것 2: R0-1219-CP "처음 크게 POS · Wing 이 코어에 없음" · M1-1219-BP 막힘 "구성이 Wing 은행 단계를 바꿀 길 없음".
- 이번에 새로 미룬 것 1: `ds store on` 으로 은행 칸 POS QR 실제 확인.
- **순증감 −1**.

## 다음 일감으로
- 계획서 5절의 "작은 칸 제목을 누르면 큰 칸과 자리를 바꾼다" — 지금은 자리만 바뀌고 크기는 칸을 따라간다(일감 3b).
- 은행 포트 8389 · Wing 앞단 포트가 고정이라 one-shop 을 두 벌 띄울 수 없다(다른 일감 스택과 겹침) — 포트를 설정값으로.
