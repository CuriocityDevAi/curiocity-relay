R-A·R-B 서버 <제안 브랜치 구현> · 가짜 서버 제안판 <됨> · 시계 빨리 감기 <됨> · 테스트 10/10

# M1-1130-AI — 첫 시제품 R-A·R-B 서버 전이 실제 구현 (storeport proposal + 가짜 서버 제안판)

## 결과

- storeport 제안 브랜치 `proposal/P-1130-1718` — 커밋 `78487710` (origin 반영)
  - PR#519 https://github.com/CuriocityDevAi/storeport/pull/519 (draft 유지 · 머지 금지 · 본문 대사표에 M1-1130-AI 섹션 추가)
- relay main — 커밋 `c4ebf38e8` (origin 반영 · `git push origin HEAD:main`)
- 테스트 10/10 통과 (`node --test sim/apps/meros-pos-cd/proposals/P-1130-1718/server/__tests__/phone-timeouts.test.js`)
- 기존 base 테스트 10/10 통과 (`sim/apps/meros-pos-cd/server/cd/__tests__/routes.test.js`) — 회귀 없음.

## 구현 목록

### storeport proposal/P-1130-1718 (실제 서버)

| 요구 | 파일 · 줄 | 처리 |
| ---- | --------- | ---- |
| R-A — Hand over 뒤 무입력 `handover_wait_sec` 경과 → CD 초기화 | `apps/commerce-core/src/modules/register_session/lifecycle.ts:482` (`isHandoverResetDue`) | pure 판정자. `cd_release_requested_at` + `last_digit_at`·`phone_partial`·`customer_phone` 모두 null + 경과 ≥ `handover_wait_sec`*1000. |
| R-B — 마지막 입력부터 `keypad_timeout_sec` idle → SKIP | `apps/commerce-core/src/modules/register_session/lifecycle.ts:501` (`isKeypadIdleSkipDue`) | pure 판정자. `last_digit_at` 세팅 + `customer_flow_state` ∈ {entering, first_visit, confirming} + 경과 ≥ `keypad_timeout_sec`*1000. |
| R-B 기준 시각 저장 | `apps/commerce-core/src/modules/register_session/order_snapshot/model.ts:65` (`last_digit_at`) · `migrations/Migration20261130000001.ts` | 신규 nullable timestamptz. `updatePhonePartial` 전용. polled_at/updated_at 과 분리. |
| R-A·R-B 트리거 지점 | `apps/commerce-core/src/modules/register_session/service.ts:680` (`updatePhonePartial` → `last_digit_at: now`) | 150ms debounce partial 번호 갱신 시 R-B 기준 시각 세팅. |
| R-A·R-B 서버 적용 | `apps/commerce-core/src/modules/register_session/service.ts:1803` (`applyPhoneTimeoutsForRegister`) | 세션 단위 N 건 스냅샷 스캔 → R-A 는 `cd_released_at=now` · R-B 는 `skipped_at=now + customer_flow_state='skipped' + phone_entry_state='skipped'`. `finalizeReleaseRequestsForRegister` 와 공존. |
| R-D — 수기 입력 뒤 'confirming' 매핑 확인 | `apps/commerce-core/src/lib/customer-flow/transitions.ts:93` (`link_phone` → confirming) | 기존 코드 유지 — 어떤 상태에서도 'confirming' 으로 매핑. 변경 없음. |

- 기존 단위 테스트 유지 · 신규 테스트는 승인 뒤 (`DEFAULT_CD_SETTINGS.*`, lifecycle·service 테스트 모두 무영향 — 새 필드는 optional).
- polling 경로 wiring (route 레벨에서 `applyPhoneTimeoutsForRegister` 호출)은 승인 뒤 M0 몫 · PR#519 본문 명시.

### relay 가짜 서버 제안판 (설계심용 overlay)

- `sim/apps/meros-pos-cd/proposals/P-1130-1718/server/phone-timeouts.js` — storeport `isHandoverResetDue`·`isKeypadIdleSkipDue` 와 동형 pure 판정자 + `applyPhoneTimeouts(store, now, settings)`.
- `sim/apps/meros-pos-cd/proposals/P-1130-1718/server/routes-overlay.js` — 기본 `cdRoutes` spread + 덮어쓰기:
  - `GET /customer-display/snapshots/active` — `applyPhoneTimeouts` 호출 뒤 base 핸들러 위임 (같은 응답 모양).
  - `PATCH /customer-display/snapshots/:id` — `phone_partial` 세팅 시 `last_digit_at=now` 세팅 (R-B 기준 시각).
  - 신규 `POST /customer-display/snapshots/:id/request-release` (R-A 신호 · `cd_release_requested_at=now`).
  - 신규 `POST /admin/pos/snapshots/:id/manual-phone` (R-D · 캐셔 수기 입력 → `customer_flow_state='confirming'`).
- `sim/apps/meros-pos-cd/proposals/P-1130-1718.json` — proposal meta. `serverPatch` = `routes-overlay.js`. assemble 형식 제안: `assemble --proposal P-1130-1718 --server-patch proposals/P-1130-1718/server/routes-overlay.js` (M0-AH assemble.mjs 는 meta 에 basename 만 기록 · 실 번들러 통합은 승인 뒤 M0 몫 — AH 미착지는 형식 제안으로만 올려둠).

### 시계 빨리 감기

- 기존 `sim/core/server/clock.js` 재사용 (`createClock({start}).advance(ms)`).
- 테스트에서 `createClock({ start: new Date(iso) })` → `clock.advance(29_000)` → `applyPhoneTimeouts` 호출 → 미적용 확인 → `advance(1_000)` → 정확히 30s → 적용 확인. `/sim/clock` HTTP 셸 없이도 테스트에서 직접 clock 조작.

### 단위 테스트 — 가짜 서버 제안판 (시계 빨리 감기)

```
✔ M1-1130-AI · pure 판정자 (phone-timeouts) — 6 tests (R-A·R-B 경계·배타·거절 케이스)
✔ M1-1130-AI · applyPhoneTimeouts (시계 빨리 감기 · 세션 스캔) — 2 tests
✔ M1-1130-AI · routes-overlay (GET snapshots/active 가 finalizer 호출) — 2 tests
# tests 10 · pass 10 · fail 0
```

## 보존 요소 확인

- 머지 금지 — PR#519 draft 유지, 본문에 "Kyu 설계심 승인 전 머지 금지" 명시.
- main 직접 push 금지(제품 저장소) — storeport 는 `proposal/P-1130-1718` 브랜치로만 push.
- relay 는 `sim/apps/…/proposals` 만 — 신규 파일 4건 전부 `sim/apps/meros-pos-cd/proposals/P-1130-1718/**` + 메타 1건.
- 설계심 셸·build·기본 가짜 서버 파일 미건드림 — overlay 는 spread 로 base `cdRoutes` 를 import해 쓴다.
- 운영 접근 금지 — 수행 안 함.
- CI 대기 금지 — `gh run watch` 미사용.
- 러너 재시작 금지 — 수행 안 함.
- 느낌표 금지 (커밋 메시지) — 두 커밋 모두 검수 완료.
- Kyu 폴더 직접 수정 금지 — storeport 는 `~/projects/curiocity-relay-wts/storeport-wts/P-1130-1718` worktree 에서, relay 커밋은 `~/projects/curiocity-relay-wts/M1-1130-AI` worktree 에서 (사용 후 `worktree remove`).
- /loop · 예약 깨우기 금지 — 사용 안 함.
- 백그라운드 프로세스 — 생성 안 함 (`jobs` 결과 비어 있음).

## 비고

- storeport 쪽 `applyPhoneTimeoutsForRegister` 는 pure 판정자 + storage 전이까지만. polling 경로 wiring 은 승인 뒤. PR#519 본문에 명시.
- 가짜 서버 overlay 의 신규 경로(`POST …/request-release`·`POST …/manual-phone`) 는 **형식 제안** — 실제 POS/CD 가 호출할 경로는 실 서버(storeport) 쪽 형식을 승인 후 맞춘다.
- `sim/apps/meros-pos-cd/proposals/P-1130-1718.json` 와 기존 `P-1130-1718-v1.json` 는 공존 — v1 은 **모델 패치**, P-1130-1718.json 은 **빌드·서버 패치 메타**. 서로 다른 소비자.
- 테스트는 `node --test` (Node 20+) · 외부 deps 0 · base 번들/vendor 미의존 (polling 경로의 vendor 미탑재 경고는 base 테스트와 동일).
