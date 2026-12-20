R0-1219-CP · relay #396 · head 1386a3b · 다섯 칸 200 · 상품 같음 · Toko Uji 0 · 남는 것 0 · CI 빨강(sim-unit 3 = 코어 시험 · 범위 밖)

**막힌 것**: 진짜 구성이 sim/apps 에 처음 생기자 코어 시험 3개(`sim/core/replay/__tests__/compose.test.mjs` · `sim/core/shell/__tests__/fail-direct.test.mjs` · `sim/core/shell/__tests__/target-kinds.test.mjs`)가 빨강. 모두 "sim/apps 의 모든 설정은 구성이 아니고 칸을 제 설정에 가진다" 고 가정한다. `sim/core/**` 는 읽기만이라 안 고쳤다. **구성을 빼는 한 줄씩**(PR #396 본문에 diff)을 넣으면 초록(로컬 `npm run test:unit` 종료 0 · 805 · 문제 0 확인 후 되돌림). 풀 사람: 코어 시험 주인(구성 일감 M3-1219-AV 쪽) 또는 R0 가 sim/core 시험 수정을 허락.
**못 한 것**: 계획서 5절 3 "처음 크게 보이는 두 칸 = POS 와 Wing" — 안 됨. 칸 차례는 compose 차례라 첫 줄이 POS · 손님 화면이고 Wing 은 둘째 줄이다. 구성이 칸 차례 · 처음 크기를 정하는 칸이 코어에 없다(코어 일감).

## 쉬운 말 결론
1. `ds store on` 한 번으로 POS · 손님 화면 · Wing · 가짜 은행 · 관리 화면 다섯 칸이 서버 하나 · DB 하나로 뜬다(처음 3분, 그다음 22~26초).
2. POS 와 Wing 이 같은 상품 4개 · 같은 사진을 보이고, 가게 이름은 Soopsok Sweets 다. Toko Uji 는 0곳. 끄면 남는 것 0.
3. 다만 CI 단위 시험 3개가 빨강이다 — 코어 시험이 "구성" 을 몰라서다. 한 줄씩 고치면 초록이고, 그 파일은 내 범위 밖이라 PR 본문에 고칠 줄만 적어 뒀다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/396 (base `M1-1219-BE` = relay #394 · 아직 main 에 없음)

## 한 일 (`sim/apps/one-shop/**` 설정만 · 코어 0줄)
- 구성 `manifest.json`: commerce-core 를 8386 에 한 번 → POS · Wing 이 `backend_from` 으로 나눠 씀.
- `boot.json`: Wing 화면 서버(8387) · `wing-p8386.json` 을 직접 만듦. 같은 시작 기록에 POS 값(admin · seed · cd) · 프록시 token. 유럽 매장 지우기 · Store 이름 · POS 상품 4개(#385 의 products.json) · 사진(POS 폴더 것을 Wing 복사본에만) · PIM 3 계산대 · 손님 화면 짝.
- `seed/products.json` · `seed/stores.json` · `seed/replaced.json` · `sim.config.json` · `manifest.yaml`(헌장 거울) · 시험 `sim/verify/one-shop-adapter.test.mjs`(8개) · 바닥 값 796 → 805 · PR 사진 `docs/plans/sim-one-shop-20261221/pos-row.png`(POS · 손님 화면만 · 가짜 자료).

## 선택 3줄
- 폴더 이름: A `store` · B `pos-wing` · C `one-shop` + 짧은 이름 `store`. 채택 C. 이유: `store` 는 헌장 검사 낱말이 되어 합계 36 → 140, `pos-wing` 은 `wing` 을 품어 겹침 검사 P-6 위반. 명령은 계획서대로 `ds store on`.
- 유럽 매장(Medusa 가 처음 만듦): 지움 — 남기면 매장 셋 · 계산대가 엉뚱한 곳.
- Wing 견본 상품 6개: 다 뺌 — "상품이 POS · Wing 에서 같음". 케이크는 4b.

## 내기 전에 깨뜨려 본 것
| 항목 | 해 본 것 | 결과 |
| --- | --- | --- |
| 켜는 도중 끄기 | 15초(가게 서버 띄우는 중)에 off | 종료 1 "끄라는 말을 받음" · 남은 프로세스 · 포트 · 시작 기록 0 |
| 두 번 켜기 | 켜진 채 on | "이미 켜져 있음" 0.08초 |
| 한 칸이 안 뜸 | 은행 포트 8389 를 미리 잡음 | "단계 'wing.bank' 가 뜨지 않음" · 다 치움 · 0 남음 |
| 다른 앱 | careagent-admin · wing 각각 on/off | 13초 · 3분 · 칸 200 · 0 남음 |
| Air 메모리 | 떠 있는 동안 RSS 합 | 0.86 ~ 1.0GB · 켤 때 남은 메모리 11.8GB |
| 미검증 | Safari · Tailscale 문(443) · 상시 설계심과 같이 켤 때 · 허브 다섯이 동시에 돌 때의 메모리 | — |

## 돌린 것
| 명령 | 결과 |
| --- | --- |
| `SIM_UP_HOME=<임시> SIM_UP_PORT=8790 SIM_CHANNEL=off node scripts/sim-up.mjs store on` | 종료 0 · 처음 3분 5초 · 다시 22 ~ 26초 |
| 다섯 칸 curl | 모두 200 · 사진 200 |
| 크로뮴(셸 1728) 칸마다 글 | POS /sell 상품 4 · 사진 4 · Wing /id 상품 4 · 사진 4(같은 주소) · 관리 화면 상품 4 · Toko Uji 0 · 화면 오류 0 · 가로 넘침 0 |
| `GET /admin/stores` | Soopsok Sweets · short_name SOOPSOK |
| `node --test sim/verify/one-shop-adapter.test.mjs` | 8 통과 · 망가뜨린 5가지 모두 빨강 · 대조군 초록 |
| `cd sim && npm run test:unit` | 종료 1 · 812 · 문제 3(위 코어 시험) / 코어 3줄 넣으면 종료 0 · 805 · 문제 0 |
| `bash scripts/sim-charter-check.sh --mode report` | 36 (base 와 같음) · P-6 없음 |
| CI #396 | sim-unit 빨강(같은 3건) · sim-e2e 건너뜀 |

로그 · 사진(이 맥의 임시 폴더): `/private/tmp/claude-501/s/896883008280/scratchpad/` 의 `on3.log` · `unit2.log` · `unit3.log` · `five.png` · `five-full.png` · `core-tests.patch`

## 범용 5항
1. intake app: 해당 없음(코드 안 건드림 · 이 구성은 채널 칸 없음).
2. 레인 수 무관: 새 화면 코드 0 · 시험은 설정의 칸을 모두 셈 · 1728 가로 넘침 0.
3. whereOf: 해당 없음. 4. 단계 사진: 해당 없음.
5. 앱 이름 · 경로: sim/core · scripts/sim-* 0줄 · 합계 36 그대로.

## 다음 일감으로
- 코어 시험 3개가 구성을 빼고 돌기(위 diff) — 이 PR 머지 전에 필요.
- 구성이 처음 칸 차례 · 크게 볼 칸을 정하는 설정(lane-host) → 계획서 5절 3.
- `sim-up` 이 "끄기: ds one-shop off" 처럼 폴더 이름을 안내함(짧은 이름 store 로 안내하면 좋음).
- 계획서 · 4b · 6 의 파일 자리 `sim/apps/store/**` → `sim/apps/one-shop/**` 로 읽기.
- 내 정리: `~/.hub-runner/sim-build/boot-store`(이름 바꾸기 전 굽기 1.5GB)는 지웠다. `boot-one-shop` 은 다음 켜기용으로 남김.

이연 순증감: +4 (새로 미룬 것 4 − 끝낸 미룬 것 0)
