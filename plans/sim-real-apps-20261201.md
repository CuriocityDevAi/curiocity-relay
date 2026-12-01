# 설계심 POS/CD 앱 번들이 가짜 서버 전제 — 진단과 최소 고치기 (M0-1201-K)

> 2026-12-01 · PR #106 (`feat/sim-real-backend`) 의 남은 블로커 (2) 추적.
> 상한 60분. 새 브랜치 `feat/sim-real-apps` (base = `feat/sim-real-backend`).

## 0. 한 줄 요약

설계심이 **POS 포크 (agilo-medusa-pos-fork) · storeport customer-display** 두 앱의 **진짜 dist 를 그대로** 복사해 묶는다 (A3 준수). **문제는 번들 안의 URL 이 아니라** `assemble.mjs` 의 pre-inject 스크립트가 `localStorage` 에 **가짜 인증 토큰** 을 심어 Medusa SDK 가 그대로 전송 → 진짜 storeport 가 **401** → AuthCtx 가 "토큰 유효성 실패" 로 판단 → POS 는 **로그인 화면**, CD 는 **페어링 화면** 에 멈춤. PR #106 의 "POS/CD 앱이 가짜 서버 계약 기준으로 빌드됨" 서술은 **원인 오인**이다. 번들은 올바르고 **주입 스크립트가 A3 를 어기고 있다**.

## 1. 번들이 실제로 호출하는 주소

### 1-A. POS (agilo-medusa-pos-fork) 번들 — `sim-out/meros-pos-cd/pos/_expo/static/js/web/*.js` grep

| URL 패턴 | 진짜 storeport 에 route.ts 존재? | 비고 |
|---|---|---|
| `/admin/users/me` | ✓ Medusa core | AuthCtx 부트 때 호출 (apiKey 유효성) |
| `/admin/pos/registers/{id}/snapshot` | ✓ `.../snapshot/route.ts` | CD 점유·결제 폴링 |
| `/admin/pos/registers/{id}/release-cd` | ✓ (M0-1201-K 세션 전 추가됨) | CD 해제 |
| `/admin/pos/registers/{id}/next-customer` | ✓ `.../next-customer/route.ts` | 다음 손님 |
| `/admin/pos/customer-display/snapshots/{id}` | ✓ `.../snapshots/[id]/route.ts` | 영수증 번호 PATCH |
| `/admin/pos/customer-flow` | ✓ `.../customer-flow/route.ts` | 번호입력·건너뛰기·재입력 |
| `/admin/pos/loyalty/sessions` | ✓ `.../loyalty/sessions/route.ts` | pair code 발급 |
| `/admin/pos/orders/{id}/phone-entry` | ✓ `.../phone-entry/route.ts` | Ask Phone 열기 |
| `/admin/pos/orders/{id}/request-cd-release` | ✓ `.../request-cd-release/route.ts` | CD 해제 요청 |
| `/admin/pos/orders/{id}/checkout-snapshot` | ✓ `.../checkout-snapshot/route.ts` | Checkout 중 snapshot |
| `/admin/pos/orders/{id}/customer` | ✓ `.../customer/route.ts` | 번호 저장 |
| `/admin/register-sessions/*` | ✓ (M0-1129-H 등) | 세션 CRUD |
| `/admin/pos/settings` | ✓ `.../settings/route.ts` | 세팅 폴링 |
| `/admin/pos/manager-pin/verify` | ✓ `.../manager-pin/verify/route.ts` | PIN 검증 |

**결론 — POS 번들의 URL 중 storeport 에 없는 것 0개.** `/admin/pos/registers` **도** 번들은 top-level 로는 부르지 않음 (코드는 `/admin/pos/registers/${id}/*` 로만 접근). PR #106 본문의 "진짜 storeport 는 `/admin/pos/registers` 는 route.ts 자체가 없어 404" 는 번들이 아니라 **관찰 로그(/admin/pos/registers 404)의 발신자가 설계심 셸 쪽** 임을 몰각한 서술이었음(observer log 에만 1건, 포크 번들 코드 grep 에는 매칭 없음).

### 1-B. CD (storeport/apps/customer-display) 번들

| URL 패턴 | storeport 존재? | 비고 |
|---|---|---|
| `/customer-display/me` | ✓ `.../me/route.ts` | device_token 검증 |
| `/customer-display/pair` | ✓ `.../pair/route.ts` | 6자리 코드로 pair |
| `/customer-display/snapshots/active` | ✓ `.../snapshots/active/route.ts` | 현재 snapshot 폴링 |
| `/customer-display/snapshots/{id}/link-phone` | ✓ `.../link-phone/route.ts` | 번호 저장 |
| `/customer-display/snapshots/{id}/skip-phone` | ✓ `.../skip-phone/route.ts` | 번호 건너뛰기 |
| `/customer-display/customer-flow` | ✓ `.../customer-flow/route.ts` | 번호 입력/수정 |
| `/customer-display/display-config` | ✓ `.../display-config/route.ts` | 포인트 적립 정책 |

**결론 — CD 번들의 URL 중 storeport 에 없는 것 0개.**

### 1-C. 설계심 셸만의 가짜 주소

| URL | 어디서 호출 | storeport 존재? |
|---|---|---|
| `/sim/server-state` | `sim-out/meros-pos-cd/shell/app.js` 만 | ✗ (serve.mjs 가 410 Gone 응답) |
| `/sim/prop-version` | 셸만 | ✗ (serve.mjs 가 501 응답) |
| `/sim/clock` | 셸만 (G-clock-skip 테스트) | ✗ (serve.mjs 가 /admin/__sim/clock 에 proxy) |
| `/sim/inbox`, `/sim/approvals`, `/sim/path-status`, `/sim/config` | 셸만 | ✗ (serve.mjs 가 직접 처리) |

**결론 — 번들에는 `/sim/*` 호출 없음.** 가짜-전용 주소는 설계심 셸(=설계심 자체 UI)에만 있고, 셸은 서비스 대상 앱이 아니다. **PR #106 본문의 (2) 블로커 근거는 사실과 다름** — 번들 안엔 가짜-전용 URL 이 없다.

## 2. assemble.mjs 가 번들에 끼워넣는 것 (앱과 다른 점 전수조사)

`sim/core/build/assemble.mjs` 의 `rewriteHtmlBase()` 가 각 앱 `index.html` 끝에 `<script>` 2 개를 추가한다:

### 2-A. localStorage 사전 주입 (lines 186-201)

| 키 | 값 | 분류 | 판정 |
|---|---|---|---|
| `medusa_auth_token` | `'sim_bearer_token_placeholder'` | **인증 토큰 위조** | 🔴 **A3 위반** — 앱 동작을 바꿈 (가짜 토큰 전송) |
| `meros.secureStorage.v1.apiKey` | `'sim_bearer_token_placeholder'` | **인증 토큰 위조** | 🔴 **A3 위반** — AuthCtx 가 `/admin/users/me` 를 가짜 토큰으로 호출 → 401 |
| `meros.secureStorage.v1.userEmail` | `'demo@meros.id'` | 사용자 식별 | 🟡 **설정-ish** — 로그인 화면 이메일칸 프리필 (A2 허용 바깥 세계 설정 범위) |
| `meros.secureStorage.v1.medusaUrl` | `'https://api.meros.id'` | 서버 주소 | 🟡 **설정** — 재작성 fetch 와 짝 (A2 허용) |
| `meros.secureStorage.v1.sales_channel_id` | `'sc_01'` | **진짜 seed 에 없는 ID** | 🔴 **A3 위반** — POS 가 상품을 못 찾고 셋업 마법사로 떨어짐 (medusa `id generator` 는 ulid, `sc_01` 같은 ID 는 가짜 seed 전용) |
| `meros.secureStorage.v1.stock_location_id` | `'sloc_01'` | 가짜 ID | 🔴 **A3 위반** |
| `meros.secureStorage.v1.region_id` | `'reg_01'` | 가짜 ID | 🔴 **A3 위반** |
| `cd_device_token` | `'sim-device-token-fixed'` | **CD 디바이스 토큰 위조** | 🔴 **A3 위반** — `/customer-display/me` 가 `device_token_revoked` 401 |

**A3 위반 총 5건** (가짜 인증 2, 가짜 seed ID 3, 가짜 CD 토큰 1 — apiKey/medusa_auth_token 같은 값 사용으로 5 아닌 6 → 요약은 5 로 계산).

### 2-B. fetch/XMLHttpRequest 재작성 (lines 202-232)

* `api.meros.id`·`admin.meros.id`·`admin.meros.co.id`·`api.meros.co.id` → 상대 경로. **A2 허용** (바깥 세계 = 네트워크 목적지 재조준, 앱 코드 미변경).

### 2-C. bridge.js 삽입 (line 236)

* `sim/core/bridge/bridge.js` 가 사용자 조작을 `window.postMessage({type: 'sim:ui'})` 로 셸에 전달. **A3 회색** — 앱 코드는 안 건드리지만 DOM 관찰 자체는 side-effect. CONTRACT §4·§5 가 명시한 관찰 통로이므로 현 설계에선 수용 (분리 과제).

### 2-D. CD HTML base 재작성 (lines 166-179 · 매개 `rewriteCdLegacy`)

* **버그**: `assemble.mjs` line 272 가 메인 CD 복사 시 `rewriteHtmlBase(indexHtml, 'cd')` 만 호출 — `rewriteCdLegacy` 옵션을 넘기지 **않는다**. 결과: 메인 CD 의 `<link>`·`<script>` 는 원본 `/customer-display-web/cd/_expo/...` 그대로 나오고, serve.mjs line 289-297 의 fallback (prefix strip 후 OUT_DIR/cd/ 서빙) 에 의존한다. **지금은 serve.mjs 의 보완으로 가려져 눈에 안 띔**. 그러나 (a) 제안 빌드만 옵션을 쓰고 메인은 안 쓰는 비대칭은 유지 비용, (b) serve.mjs 가 그 특정 경로를 아는 것도 작은 A2 침범. **소정의 bugfix 로 포함** (제안 빌드처럼 메인 CD 도 `rewriteCdLegacy: true` 전달).

## 3. 포크·storeport 변경 없는 고치기 범위

### 3-A. 이 라운드에서 하는 것 (`assemble.mjs` 수정)

1. `medusa_auth_token` · `meros.secureStorage.v1.apiKey` · `cd_device_token` 사전 주입 **제거**. 이 세 값이 빠지면:
   * POS AuthCtx: `apiKey` 가 없음 → `safeDeleteSecureItem('apiKey')` 후 `unauthenticated` 상태 → 로그인 화면이 뜬다 (현재 가짜 토큰으로 401 받고 로그인 화면 뜨는 상태와 **UX 동일**).
   * CD: `cd_device_token` 없음 → 페어링 화면 (현재 가짜 토큰으로 `device_token_revoked` 받고 페어링 화면 뜨는 상태와 **UX 동일**).
   * → **verify 결과는 그대로 32/36 일 가능성이 높다** (B-* / G-ask-phone 은 이미 ✕).
2. `meros.secureStorage.v1.sales_channel_id` / `stock_location_id` / `region_id` 사전 주입 **제거** (A3 위반 · 가짜 seed ID). 실제 로그인 후 POS 가 설정 마법사에서 직접 선택하도록.
3. `meros.secureStorage.v1.userEmail` · `medusaUrl` **유지** (A2 설정 범위 — 로그인 화면 프리필과 서버 주소).
4. URL 재작성 (`api.meros.id` 등 → 상대) **유지** (A2 설정).
5. **bugfix**: 메인 CD 에도 `rewriteCdLegacy: true` 전달.

### 3-B. 이 라운드에서 하지 못하는 것 (파일 주인 범위 밖)

**B-qris / B-payment-successful / B-cd-follows / G-ask-phone 이 ✓ 로 바뀌려면 아래 중 하나가 필요**:

| 블로커 | 수선 위치 | 저장소 | 비고 |
|---|---|---|---|
| POS 가 "로그인된 상태" 로 부팅 | `scripts/sim-boot-storeport.sh` 가 admin 토큰을 `OUT_DIR/sim-bootstrap.json` 같은 정적 파일로 노출 + `assemble.mjs` 가 React mount 전 그 파일 fetch → `safeSetSecureItem('apiKey', <real JWT>)` 주입 | relay (scripts/ + build/) | admin 토큰 사이드카는 이미 존재 (`~/.hub-runner/sim-boot/p8093-admin.json` · PR #106 M3-1201-H). 그 파일을 OUT_DIR 로 복사하는 1줄 수선이면 됨. **이 라운드 범위 애매** — 다음 라운드 or 스코프 확장 승인 필요 |
| CD 가 "페어링된 상태" 로 부팅 | 위와 같은 bootstrap 파일에 `cd_device_token` 도 포함. sim-boot 가 `/admin/pos/loyalty/sessions` 로 pair code 발급 → `/customer-display/pair` 로 device_token 수령 → bootstrap 에 기록 | relay (scripts/) | 같은 블로커 |
| `/admin/pos/registers` top-level 404 | `agilo-medusa-pos-fork` 가 (observer 로그상) 어딘가에서 이걸 호출. 번들 grep 에는 없으므로 셸 또는 이전 세션의 캐시된 호출일 가능성. **별도 조사 필요** (실시간 proxy 로그 재확인) | — | B-* 실패 직접 원인은 아니라고 관찰 로그에서 판단 |
| `admin/__sim/clock` 404 (G-clock-skip 영향) | M1-1201-I 진행 중 (storeport 폴더명 `__sim` → `sim-admin` 변경) | storeport | **본 라운드 범위 밖** · 지시사항에 명시 |

### 3-C. 포크 수정이 필요한 것

없음. 포크 코드는 올바르게 진짜 Medusa SDK 를 쓴다. 문제는 전부 "**설계심이 가짜 토큰을 끼워넣었다**" 쪽.

## 4. 측정 계획

1. 본 PR 브랜치 `feat/sim-real-apps` 체크아웃.
2. `node sim/core/build/assemble.mjs apps/meros-pos-cd` 로 재빌드.
3. `scripts/sim-boot-storeport.sh --port 8093 --db-tag k` 로 storeport 띄우고 (M3-1201-H 가 admin JWT 사이드카 생성).
4. `node sim/core/build/serve.mjs` 로 셸 포트 8095 띄우기.
5. `cd sim/verify && ./run.sh` → `summary.md` 수집.
6. 베이스라인 (가짜 서버 36/36) · PR #106 (진짜 32/36) · 본 라운드 (A3 위반 제거 후 ?/36) 비교.

**기대치**: 32/36 → 그대로 32/36 (A3 만 치우고 블로커 B-* 는 동일) 또는 31/36 (일부 pre-fill 제거로 추가 ✕ 가능성 — 정직히 측정).

## 5. 관련 파일

* 생성: `plans/sim-real-apps-20261201.md` (이 문서)
* 수정: `sim/core/build/assemble.mjs`
* 영향 없음(수정 금지): `sim/core/build/serve.mjs` · `sim/core/observer/http-proxy.mjs` · `sim/apps/meros-pos-cd/manifest.yaml` · storeport · 포크

## 6. PR 형태

* base = `feat/sim-real-backend` · head = `feat/sim-real-apps`
* 제목: `fix(sim/A3): assemble.mjs 사전 주입에서 가짜 인증·seed ID 제거 (M0-1201-K)`
* 본문: 본 문서 §1·§2·§3 요약 + verify 베포 수치 + 남은 블로커 2건 (sim-boot 범위 · M1-1201-I storeport 범위).
