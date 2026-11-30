손님 화면 웹 빌드 가능 · 순수 함수 13/20 · 브라우저 번들 성공 10.7 KB · 시뮬 재현 칸 23/35 · 권장 Vite+ServiceWorker

## REQ 1 — 손님 화면 웹 빌드

**결과: 가능**

- 커맨드: `pnpm build:web` (= `expo export --platform web`)
- 빌드 성공, 출력: `dist/` — 정적 HTML 14개 (route: /, /cart, /keypad, /keypad-after, /qris, /receipt, /done, /pair, /mirror, /consent, /cd-sync 등)
- 전체 크기: **1.9 MB** (minified), entry.js 1.1 MB
- 서버 주소 교체: `EXPO_PUBLIC_API_URL` 환경변수 or 웹 기본값 `""` (same-origin). `pickApiBase` (api-base.ts:11) 가 빌드/런타임 모두에서 교체 가능하도록 설계됨.
- 정적 파일만으로 `serve dist/` 로 열림 (node `serve` 패키지 devDependency에 있음).

| 항목 | 값 |
|------|---|
| 빌드 성공 | ✓ |
| 정적 파일 열림 | ✓ |
| 서버 주소 교체 | ✓ (env var 또는 same-origin 프록시) |
| 번들 크기 | 1.9 MB total / entry.js 1.1 MB |

## REQ 2 — 싱크 로직 함수 순수성 표

POS ↔ 손님 화면 상태를 결정하는 핵심 함수 목록.  
"순수" = DB·Medusa·SecureStore·network 없이 입력→출력만.

### 순수 함수 (13개) — DB·Medusa 불필요

| 파일 | 줄 | 함수명 | 역할 |
|------|---|--------|------|
| apps/commerce-core/src/modules/register_session/lifecycle.ts | 44 | `evaluateLifecycle` | 스냅샷 keep/expire/drop 판정 |
| lifecycle.ts | 82 | `isPostSettlementStale` | paid+settled 30s 초과 → CD stale 판정 |
| lifecycle.ts | 127 | `isPhoneEntryOpen` | 번호 입력 열림 여부 (keypad 점유 판정) |
| lifecycle.ts | 168 | `pickBestSnapshot` | 복수 스냅샷 중 CD 표시 우선순위 선택 |
| lifecycle.ts | 247 | `computeLinkOpenUntil` | 번호 입력 유효 기한 계산 (EOB WIB) |
| lifecycle.ts | 282 | `derivePaymentPhase` | snapshot → payment_phase DTO |
| lifecycle.ts | 306 | `deriveTender` | snapshot → tender DTO |
| lifecycle.ts | 337 | `deriveCustomerFlowActions` | 가능 동작 목록 `['ask','reenter','ask_again']` |
| lifecycle.ts | 361 | `deriveCustomerFlow` | snapshot → customer_flow DTO 전체 |
| lifecycle.ts | 438 | `serializeSnapshot` | snapshot → OrderSnapshotDTO (직렬화) |
| apps/customer-display/src/lib/cd-screen-selector.ts | 89 | `selectCdView` | snapshot → CD 화면 enum 선택 |
| apps/customer-display/src/lib/display-machine.ts | 33 | `posScreenToDisplay` | POS screen → CD 화면 대응 |
| display-machine.ts | 120 | `nextScreen` | CD 현재 상태 → 다음 화면 결정 (규칙 A–I) |

### DB 의존 함수 (7개) — MedusaService, listOrderSnapshots/updateOrderSnapshots

| 파일 | 줄 | 함수명 | DB 호출 |
|------|---|--------|---------|
| apps/commerce-core/src/modules/register_session/service.ts | 1511 | `getActiveSnapshotByStockLocation` | listRegisterSessions + listOrderSnapshots |
| service.ts | 602 | `getActiveSnapshotForRegister` | listOrderSnapshots, updateOrderSnapshots |
| service.ts | ~1240 | `setCustomerFlow` | updateOrderSnapshots |
| service.ts | ~650 | `markSnapshotTyping` | updateOrderSnapshots |
| service.ts | ~660 | `updatePhonePartial` | updateOrderSnapshots |
| service.ts | ~350 | `createOrUpdateActiveSnapshot` | upsert OrderSnapshot |
| service.ts | 1228 | `snapshotToDTO` | 순수 wrapper (serializeSnapshot 호출) ✓ |

### I/O 의존 함수 (7개) — SecureStore / network (pure 아님, DB도 아님)

| 파일 | 함수 | I/O |
|------|------|-----|
| src/lib/pairing.ts:16 | `saveDeviceTokenAsync` | SecureStore write |
| pairing.ts:28 | `getDeviceTokenAsync` | SecureStore read |
| pairing.ts:119 | `pairDevice` | POST /pair |
| pairing.ts:153 | `bootCheck` | GET /me |
| src/lib/snapshot-api.ts:19 | `postCdFlowAction` | POST /customer-display/customer-flow |
| snapshot-api.ts | `sendPhonePartial` | PATCH /snapshots/{id} |
| snapshot-api.ts | `skipSnapshotOnServer` | PATCH /snapshots/{id} |

### 브라우저 번들 테스트

대상: lifecycle.ts 10 함수 + selectCdView + nextScreen + posScreenToDisplay (13개)  
도구: esbuild 0.21.5 (storeport node_modules)  
결과: **성공 · 10.7 KB (minified ESM)**  
경고 1건: `expo/tsconfig.base` tsconfig 미발견 (무해, 타입 처리에만 영향)

```
esbuild bundle-entry.ts --bundle --platform=browser --format=esm --minify
→ sync-logic.js  10.7kb  ⚡ 21ms
```

## REQ 3 — CD 앱 → 서버 API 경로 · 응답 모양

| 메서드 | 경로 | 파일:줄 | 용도 |
|--------|------|---------|------|
| GET | `/customer-display/snapshots/active` | snapshot-source.ts:81 | 1초 폴링 · 응답 `{snapshot, server_now, config_version}` |
| POST | `/customer-display/customer-flow` | snapshot-api.ts:19 | 액션 전송 `{action, phone?}` · 응답 `{ok, customer_flow}` |
| PATCH | `/customer-display/snapshots/{id}` | snapshot-api.ts:52 | phone_partial 갱신 or skipped:true |
| POST | `/customer-display/snapshots/{id}/skip-phone` | snapshot-api.ts:84 | No thanks / 타임아웃 |
| POST | `/customer-display/pair` | pairing.ts:119 | 기기 등록 · 응답 device_token |
| GET | `/customer-display/me` | pairing.ts:153 | 기기 확인 · 응답 register_id |
| GET | `/customer-display/display-config` | display-config-source.ts:43 | 매장 설정 조회 |

**폴링 주기**: `LiveSnapshotSource.pollIntervalMs = 1000ms`  
**인증**: 헤더 `X-Device-Token` (전 경로 공통)

## REQ 4 — 브라우저 가짜 서버 가능성 판단

### 가능한 부분 (실제 함수 직접 호출)

가짜 서버(Service Worker 또는 별도 Node mock)가 lifecycle.ts 번들(10.7KB)을 import해 in-memory 스냅샷 상태를 유지하면:

| API | 가능 | 방식 |
|-----|------|------|
| GET /snapshots/active | ✓ | in-memory 스냅샷 → `pickBestSnapshot` → `serializeSnapshot` |
| POST /customer-flow | ✓ | in-memory patch → `deriveCustomerFlow` → 응답 |
| PATCH /snapshots/{id} | ✓ | in-memory field 갱신 |
| POST /snapshots/{id}/skip-phone | ✓ | in-memory skipped_at 세팅 |

**핵심**: `getActiveSnapshotForRegister` (service.ts, DB 의존)의 로직은 `pickBestSnapshot` + `evaluateLifecycle` + `isPostSettlementStale` (3개 모두 순수 함수)로 100% 재구성 가능하다. DB가 필요한 부분은 CRUD(insert/update/list)뿐이고 이는 in-memory 배열로 대체된다.

### 흉내 내야 하는 부분 (mock 필요)

| 항목 | 대처 |
|------|------|
| POST /pair 인증 | 고정 device_token 발급 (UUID 고정값) |
| GET /display-config | 하드코딩 설정 JSON |
| X-Device-Token 미들웨어 | 고정 토큰 항상 통과 |
| `attachEarnPreviewToSnapshot` | Rp 0 또는 고정값 (loyalty service 미연결) |
| POS 세션 개설 (`createRegisterSession`) | simulator 시작 시 자동 생성 |

**추가 발견**: CD 앱에 `MockSnapshotSource` (snapshot-source.ts:40) 가 이미 존재 — `TimelineEntry[]` 스크립트를 주면 폴링 없이 URL param으로 시나리오를 Playwright에서 주입 가능. 이를 활용하면 가짜 서버 없이도 순수 시나리오 주입이 가능하다.

## REQ 5 — pos-cd-sync.yaml 칸 커버리지

**pos-cd-sync.yaml 현황**: relay repo branch `m0/M0-1130-Q-pos-cd-sync-spec` (커밋 54cfa775e)에 존재. main 미머지. **35칸** · 미정 18 · 코드 불일치 17 (M0-1130-Q 보고서 기준: 결정됨 17 · 불일치 17 · 미정 1).

| 그룹 | 총 | 재현 가능 | 불가 | 불가 이유 |
|------|---|-----------|------|-----------|
| A. Building (2) | 2 | 1 | 1 | PAY-BUILD-02: 미정 (스펙 없음) |
| B. Tendering (5) | 5 | 5 | 0 | - |
| C. Phone entry (11) | 11 | 9 | 2 | PAY-PHONE-SKIP-01 CD 타이머 버그(3s→5s), PAY-PHONE-ASKAGAIN-01 미구현 |
| D. Paid (6) | 6 | 5 | 1 | PAY-PAID-SKIP-01 CD 클라이언트 버그 |
| E. Occupancy (10) | 10 | 3 | 7 | POS UI 미구현: Hand over 버튼·release-cd 호출·Reset 아이콘·Payment 잠금 UI·칩 점유 표시(5칸) + OCC-HANDOVER-PROG·FIN |
| F. 기타 (1) | 1 | 0 | 1 | PAY-MISC-NEXT-CUST-DEL-01: POS "Next customer" 버튼 미삭제 (실제 POS 코드 반영 시 재현, 시뮬 POS를 새로 짜면 가능) |
| **합계** | **35** | **23** | **12** | |

**재현 가능 조건**: 가짜 서버(lifecycle.ts 순수 함수 + in-memory CRUD) + CD 웹 빌드(1.9MB) + 시뮬레이터 POS UI (기존 코드 기반).

**재현 불가 주요 원인**:
1. POS UI 미구현 7칸 (Group E 주) — 시뮬레이터에서 POS side를 별도로 구현해야 함
2. PAY-BUILD-02 미정 (Kyu 결정 대기) — 1칸
3. CD 클라이언트 타이머/로직 버그 2칸 — 현재 코드 기반으로는 "버그 재현"은 되지만 "설계서 정답 재현"은 불가

## REQ 6 — 결론 · 권장 방식

**결론**: CD 웹 빌드 가능(정적 HTML 14개), lifecycle.ts 순수 함수 13개를 10.7 KB 브라우저 번들로 사용하면 가짜 서버를 Service Worker 패턴으로 구현해 35칸 중 23칸을 실제 로직 기반으로 자동 재현할 수 있다.

**권장 방식: Vite SPA + Service Worker 가짜 서버**

```
[ Simulator SPA (Vite) ]
├── POS 패널 (shadcn/ui 클론 — Sell/Order/Cart/결제 버튼)
├── <iframe> → CD 웹 빌드 (dist/, same-origin)
└── Service Worker
    ├── lifecycle.ts 번들 (10.7 KB) import
    ├── in-memory 스냅샷 배열 (Map<session_id, OrderSnapshot[]>)
    ├── intercepts /customer-display/* fetch 요청
    └── → 순수 함수 호출 → 응답 반환
```

장점:
- CD 웹 빌드 코드를 그대로 사용 (변경 없음)
- lifecycle.ts 로직을 복제하지 않고 번들로 직접 import
- 시뮬레이터 POS UI만 추가 구현하면 됨
- pos-cd-sync.yaml 칸마다 `scenario` 태그로 자동 커버리지 측정 가능

---

## 다음 허브가 알아야 할 것

1. **pos-cd-sync.yaml은 relay main 미머지** (`m0/M0-1130-Q-pos-cd-sync-spec` 브랜치) — 시뮬레이터 착수 전 Kyu가 머지 여부 결정 필요.
2. **순수 함수 번들 10.7 KB 성공** — Service Worker에 넣을 수 있는 크기. lifecycle.ts를 `tsconfig paths` 없이 esbuild로 직접 번들해도 오류 없음(경고 1건만).
3. **MockSnapshotSource가 이미 존재** (snapshot-source.ts:40) — 가짜 서버 없이 URL param으로 시나리오 주입도 가능. 단, 이 방식은 POS 조작 없이 CD 단독 시나리오만 커버 (POS ↔ CD 싱크 검증은 불가).
4. **재현 불가 12칸의 절반(6칸)이 POS UI 미구현** (Group E: Hand over, Reset, 잠금 UI, 칩 표시) — 이는 시뮬레이터를 처음부터 새로 짜면 해결되는 문제이고, 현재 Anchor POS 코드의 미구현 버그가 아니라 "시뮬레이터 POS 패널에 버튼을 추가하면 된다"는 의미.
5. **CD 서버 주소 교체는 same-origin 프록시가 가장 간단** — Vite dev server가 `/customer-display/*`를 Service Worker로 가로채면 CD iframe이 빌드 변경 없이 연결됨.
