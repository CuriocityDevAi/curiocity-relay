시제품 P-1130-1718 설계심 탑재 <됨> · overlay 통합 <로컬·아티팩트> · 경로 일치 <맞춤 4곳> · 제안 E2E 4/4

# M0-1130-AI — 첫 시제품 설계심 탑재 (키 1 = 번호 입력 새 규칙 실제 동작)

## 결과

- relay main 커밋 `d2b6e2084` — origin 반영 (`git push origin HEAD:main`).
- 설계심 조립본 — `~/curiocity-live/sim-out/meros-pos-cd/proposals/P-1130-1718/{pos,cd}` 갱신.
  - 메타 — `sim/apps/meros-pos-cd/proposals/P-1130-1718.json` · `serverPatch=routes-overlay.js` · `serverOverlay=true`.
- E2E (실제 Chromium) 4/4 통과 — `sim/core/shell/__tests__/shell.m0-1130-ai.e2e.spec.mjs`.
  - (AI-1) 키 1 → 띠 `제안 P-1130-1718 보는 중` · overlay 배지 · 시계 빨리 감기 버튼 2개 노출.
  - (AI-2) /sim/prop-version 와 /sim/clock HTTP 엔드포인트 존재.
  - (AI-3) overlay 서버 라인 — PATCH 가 last_digit_at 세팅 → 30s 뒤 GET active 폴링 → R-B skipped 승격.
  - (AI-4) 키 0 → 띠 사라짐 · base 로 복귀.
- 기존 M0-AH E2E 15/15 통과 (G1·G2·G3·G4 포함) — 회귀 없음.
- 가짜 서버 overlay 유닛 10/10 · base 라우트 10/10 — 회귀 없음.

## 구현 목록 ([REQ] 1~5)

### REQ 1 · assemble --proposal + overlay 실통합 — serve.mjs
- serve.mjs 에 `let fakeServer` (mutable) + `switchServer(propId)` — state 보존 채 routes 만 swap.
- `loadProposalOverlay(propId)` — `sim/apps/meros-pos-cd/proposals/<id>/server/routes-overlay.js` 를 `pathToFileURL + cache-bust` 로 dynamic import.
  - `assembleRoutes({ basePosRoutes, baseCdRoutes })` 가 있으면 그대로, 없으면 `posRoutesProposal`·`cdRoutesProposal` spread.
- 새 엔드포인트
  - `POST /sim/prop-version { propId }` — propId=null 이면 base 복귀.
  - `POST /sim/clock { ms }` — 가짜 서버 clock advance.
  - `GET  /sim/clock` — `{ now, propId }`.
- assemble.mjs — `--server-patch` 없어도 기본 위치(`proposals/<id>/server/routes-overlay.js`) 를 스캔해 `serverPatch`·`serverOverlay=true` meta 기록.
- sim-config.json — `builds 있는 제안 → 없는 제안` 순으로 재배치 → 키 1·2·3 이 항상 탑재된 제안을 가리킴 (기존 P-1130-1718-v1 모델 파일이 알파벳순으로 앞에 오던 함정 제거).

### REQ 2 · 로컬 조립본 갱신
- 실행 — `node sim/core/build/assemble.mjs apps/meros-pos-cd --proposal P-1130-1718 --pos-dist ~/curiocity-live/proposals/P-1130-1718/pos --cd-dist ~/curiocity-live/proposals/P-1130-1718/cd --server-patch sim/apps/meros-pos-cd/proposals/P-1130-1718/server/routes-overlay.js --name "P-1130-1718 · 번호 입력 새 규칙" --note "R-A·R-B·R-D·R-E 서버 overlay"`
- 산출 — `sim-out/meros-pos-cd/proposals/P-1130-1718/{pos,cd}/index.html` 재작성 완료.

### REQ 3 · 경로 일치 ↔ 시제품 앱 호출 확인
- 시제품 POS/CD 빌드가 실제로 부르는 경로를 아티팩트 js 번들에서 추출해 overlay 를 **맞춤 4곳**:
  | 역할 | 시제품 앱이 부르는 경로 | overlay 처리 |
  | ---- | ---- | ---- |
  | POS 폴링 | `GET /admin/pos/registers/:id/snapshot` | applyPhoneTimeouts → base 위임 |
  | CD 폴링 | `GET /customer-display/snapshots/active` | applyPhoneTimeouts → base 위임 |
  | CD 입력 | `PATCH /customer-display/snapshots/:id` (phone_partial) | last_digit_at 세팅 (R-B 기준 시각) |
  | POS 수기 번호 | `POST /admin/pos/orders/:id/customer` | customer_flow_state='confirming' (R-D) |
- base 가 이미 처리하는 경로는 재사용
  - `POST /admin/pos/orders/:id/request-cd-release` — base posRoutes 가 cd_release_requested_at 세팅.
- 제거한 경로 (시제품 미호출)
  - `POST /customer-display/snapshots/:id/request-release` (M1-AI 형식 제안이었음)
  - `POST /admin/pos/snapshots/:id/manual-phone` (M1-AI 형식 제안이었음)
- 제품 저장소 제안 브랜치 코드 변경 **없음** — 경로 불일치는 가짜 서버 쪽 overlay 가 전부 받아낸다.

### REQ 4 · 셸 시계 빨리 감기
- 띠 안에 `[시계 빨리 감기] [+10초] [+30초]` 버튼 — `serverOverlay=true` 인 제안에서만 노출.
- 클릭 → `advanceSimClock(ms)` → `POST /sim/clock { ms }` → `createClock.advance(ms)`.
- overlay 켠 상태에서 `/sim/clock` → 30s advance → `GET /customer-display/snapshots/active` 폴링 한 번만 치면 R-A·R-B 가 그대로 떨어진다 (AI-3 가 이를 재현).

### REQ 5 · E2E (실제 Chromium · 1440×900 · 127.0.0.1)
- 설계심 셸 테스트 — `sim/core/shell/__tests__/shell.m0-1130-ai.e2e.spec.mjs`
- 스샷 — `~/.hub-runner/reports/m0/M0-1130-AI/ai-1-prop-banner.png` · `ai-4-key-0-revert.png`
- (AI-1) 키 1 → 띠 `제안 P-1130-1718 보는 중` + overlay 배지 + 빨리 감기 버튼 노출
- (AI-2) /sim/prop-version · /sim/clock HTTP 엔드포인트 정상 응답
- (AI-3) overlay 로드 → PATCH /customer-display/snapshots/:id (phone_partial) → 30s advance → GET /customer-display/snapshots/active → `skipped_at` 세팅 · `customer_flow_state='skipped'`
- (AI-4) 키 0 → 띠 사라짐 · propVer=0 복귀

**비고** — AI-1·AI-4 는 Playwright `page.keyboard.press('1'|'0')` 로 실제 Kyu 키 입력 경로 재현.
서버 overlay 쪽 R-A·R-B 는 AI-3 에서 가짜 서버 state 직접 주입 + `/sim/clock` advance 로 결정론적
확인. 번호 입력 UI 안에서 손가락 30초 기다림 테스트는 CD 앱 자체 keypad·timer 동작이 아티팩트
이므로 서버 전이가 떨어졌는지 (overlay 가 떨어뜨렸는지) 가 참값 — 본 보고서는 서버 전이 재현을
AI-3 로 담고, UI 확인은 Kyu 아침 실기 (스샷 AI-1) 로 회부.

## 건드린 파일 (변경 범위)

| 파일 | 변화 |
| ---- | ---- |
| `sim/apps/meros-pos-cd/proposals/P-1130-1718/server/routes-overlay.js` | 시제품 앱 실호출 경로에 맞춰 재작성 (POS poll + CD poll + PATCH last_digit_at + POS /customer R-D) |
| `sim/apps/meros-pos-cd/proposals/P-1130-1718.json` | `serverOverlay=true` 플래그 추가 |
| `sim/core/build/serve.mjs` | overlay dynamic import + switchServer + /sim/prop-version + /sim/clock + 제안 정렬 (builds 우선) |
| `sim/core/build/assemble.mjs` | 기본 overlay 자동 감지 · meta 에 `serverPatch`·`serverOverlay` |
| `sim/core/shell/app.js` | 띠 id 노출 + overlay 배지 + 시계 빨리 감기 버튼 + switchPropIframes 가 /sim/prop-version 포스트 |
| `sim/core/shell/index.html` | 빨리 감기 버튼 CSS |
| `sim/core/shell/__tests__/shell.m0-1130-ai.e2e.spec.mjs` | 신규 — 4 tests |
| `sim/core/shell/__tests__/playwright.config.mjs` | testMatch 에 ai 추가 |

**제품 저장소 제안 브랜치** (`CuriocityDevAi/storeport#519` · fork `#332`) — 변경 **없음**.

## 보존 요소 확인

- 키 0 (지금 코드) 동작 — AI-4 가 propVer=0 복귀 확인.
- M0-AH E2E 11/11 — 15/15 통과 (G1~G4 포함) · 회귀 없음.
- 127.0.0.1 — Playwright baseURL 그대로 (localhost 금지).
- relay 에 번들 커밋 금지 — `~/curiocity-live/sim-out/**` 는 커밋 바깥 · meta JSON 만 relay 에.
- 제안 브랜치 머지 금지 — PR#519·#332 draft 유지 · 코드 수정 없음.
- 러너 재시작 금지 — 수행 안 함.
- 느낌표 금지 (커밋 메시지) — `git log origin/main..HEAD` 로 커밋 메시지 본문 느낌표 0 확인.
- Kyu 폴더 직접 수정 금지 — 모든 작업 `~/projects/curiocity-relay-wts/M0-1130-AI` worktree 에서 수행.
- 러너 폴더 쓰기 금지 — 리포트는 `~/.hub-runner/reports/m0/M0-1130-AI/report.md` · relay 저장소에는 보고 push 만.
- 백그라운드 프로세스 — serve.mjs 두 번 띄워 테스트 후 모두 `pkill -f serve.mjs` 로 종료 (완료 뒤 `ps aux | grep 'node sim'` 결과 비어 있음).
- /loop · 예약 깨우기 · `gh run watch` — 사용 안 함.

## 경로 일치 요약 — Kyu 아침 실기용

- 설계심 띠에 `제안 P-1130-1718 보는 중` + `서버 overlay 로딩됨` 배지가 보이면 가짜 서버가 overlay 로 바뀐 상태.
- 손님 번호 입력 중 (POS 수기 포함) → `시계 빨리 감기 +30초` 누르면 서버가 결정론적으로 SKIP 승격.
- Hand over 요청 후 손가락 안 대고 `+30초` 누르면 서버가 결정론적으로 CD 해제.
- 적립 (R-E) 은 CD 앱 자체 타이머 (아티팩트에 베이킹) — 설계심 띠 상태와 무관하게 5s 뒤 "Thank you".
- 키 0 → 띠 사라짐 → 가짜 서버가 base 로 복귀 → 기존 Re-enter·Ask again 문구 복원.
