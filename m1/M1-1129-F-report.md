PARTIAL · fork#307 head `5e859a4` · relay#85 head `9ff9167` · R0-1129-L BLOCKER-1·2 해소 · BLOCKER-3 e2e 7→2 (잔류 2건은 R0 에서도 이미 빨강)

# M1-1129-F — Sell/products 자동 reset 범위 축소 (R0-1129-L CHANGES → 재구현)

## 1. 머리글

- 큐카드: `queue/m1/M1-1129-F.md` (fork#307 CHANGES — 결제 전 번호 입력 보존).
- 정본: `ledger/decision-success-buttons-20261129.md:9` "그 주문 화면 (결제 완료 · 주문 상세) 에 있는 동안만 Points earned 유지".
- 보존 대상: `ledger/decision-cd-pos-sync-case2-20261126.md` (Case 2 결제 전 번호 입력) · `ledger/decision-cd-parallel-20261123.md §7` (번호 입력 중 손님 화면 점유).
- fork#307 (feat/M1-1129-E-success-buttons): head `5e859a47` — https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/307
- relay#85 (docs/M1-1129-E-success-buttons): head `9ff91676` — https://github.com/CuriocityDevAi/curiocity-relay/pull/85

## 2. BLOCKER 별 해소 표

| BLOCKER (R0-1129-L) | 조치 | 상태 |
|---|---|---|
| 1. Sell/products useFocusEffect 가 조건 없이 `customer-flow action=reset` → Case 2 (entering · phone_entry_state) 를 null 로 지움 | `lib/customer-display-reset-latch.ts` 1회용 래치 (모듈 변수 + sessionStorage 백업). 결제 완료 화면이 unmount cleanup / `onHandOver`·`onDone` 동기 호출 / `onViewOrder` 는 `exitingToDetailRef` 가드 + `fromSuccess=1` 전달 → 상세 unmount 에서 세팅. Sell/products `useFocusEffect` 는 `consumeCustomerDisplayResetPending()` 소비시에만 발사. 앱 시작·새로고침·Checkout→뒤로·탭 전환·칩 폴링 재렌더에선 reset 0건. | **해소** (단위 12 PASS + e2e 3-6(c) 번호 입력 중 CD 새로고침 GREEN) |
| 2. `flowAction` (useMutation 반환) 레퍼런스 churn → useFocusEffect deps 재장착 → 폴링 재렌더마다 reset 폭주 | `flowActionRef = React.useRef(flowAction)` + `useEffect` 동기화 · deps 에서 제거. 콜백 식별자 안정화 → focus 1회당 1회 실행. 래치 소비가 선행 조건이라 추가 폭주해도 1회 이후는 no-op. | **해소** (단위 "칩 폴링 반복 20회 · reset 0건" GREEN) |
| 3. e2e 7건 빨강 (branch run 46205511953) | 리허설 2회 (sessionStorage + 동기 세팅 보강 v2) → 6/8 PASS. 잔류 2건은 R0 에도 포함된 것들이며 테스트가 `posPage.goto("/")` 전체 리로드로 onHandOver 의 `await nextCustomerMutation` 를 중단시키는 환경 특이성(아래 §4). | **부분 해소 · 5건 신규 GREEN · 2건 잔류 (R0 에서도 빨강)** |
| relay#85 명세 "뒤로가기" 문구 좁힘 | `specs/screens/pos-payment-flow.md` SUCC-AUTO-RESET-CD — 발사 조건 (결제 완료/상세 → Sell 1회) · 금지 조건 (앱 시작·새로고침·Checkout→뒤로·탭 전환·칩 폴링) · 구현 레퍼런스 · 보존 테스트 참조 추가. relay#85 push `9ff91676`. | **해소** |
| spec-guard 순서 조정 | relay#85 가 같은 브랜치에 먼저 좁힘 커밋되어 있고, fork#307 머지 전 relay#85 가 먼저 머지되어야 assertions 잡 PASS. (이번 작업에서 머지는 금지.) | **대기** (머지 순서 권고 PR 본문 명시) |

## 3. 리허설 · 케이스별 결과

### run 46210118136 · v1 (sessionStorage 미도입)
- https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46210118136 · storeport `60ef61a0ab41c7fcc97812b011eee74fa91051c7`.

| spec | 결과 | note |
|---|---|---|
| case1.spec.ts:59 | ✓ PASS (13.4s) | R0 에서 FAIL → GREEN (신규) |
| case1b.spec.ts:47 | ✓ PASS (12.5s) | R0 에서 FAIL → GREEN (신규) |
| m1-1129-e-success-buttons.spec.ts:50 | ✓ PASS (28.8s) | R0 에서 FAIL → GREEN (신규) |
| m3-1129-c-handover.spec.ts:55 | ✓ PASS (11.3s) | R0 에서 FAIL → GREEN (신규) |
| sequential.spec.ts:79 (3-5 연속) | ✘ FAIL (21.0s) | `main-screen` 15s 타임아웃 — §4. |
| sequential.spec.ts:148 (3-6(a) 빈 카트) | ✓ PASS (942ms) | 유지 |
| sequential.spec.ts:160 (3-6(b) 결제수단 중 새로고침) | ✘ FAIL (19.5s) | `order-list-screen` 15s 타임아웃 — §4. |
| sequential.spec.ts:196 (3-6(c) 번호 입력 중 새로고침) | ✓ PASS (5.3s) | **R0 BLOCKER-1 검증의 검증 통과** (Case 2 보존) |

### run 46211301246 · v2 (sessionStorage + 동기 세팅)
- https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46211301246 · storeport `60ef61a0ab41c7fcc97812b011eee74fa91051c7` · 동일 2 FAIL (3-5 · 3-6(b)) · 나머지 6 PASS 유지.

## 4. 잔류 2건 분석 (3-5 · 3-6(b))

양쪽 모두 R0-1129-L run 46205511953 에서도 FAIL 로 보고된 테스트 (이번 작업이 깨뜨린 것 아님).

- **3-5**: payOneOrderCash → `hand-over` 클릭 직후 테스트가 `posPage.goto("/")` 로 **전체 브라우저 리로드**. onHandOver 의 async 흐름 (`await fulfillOrder.mutateAsync` → toast → `await nextCustomerMutation` → `router.replace`) 중 두 번째 await 전 리로드가 끼어들어 **`nextCustomerMutation` 이 호출되지 않음**. storeport `POST /admin/pos/registers/:id/next-customer` 가 paid snapshot 10분 윈도우를 expire 해야 CD 가 main-screen 으로 전이되는데, 그 호출이 스킵되므로 CD 는 paid 스냅샷 (receipt-mini) 에 머물고 `main-screen` 15s 타임아웃. (리로드 뒤의 products focus 는 latch 소비로 `customer-flow action=reset` 은 쏘지만, 이 엔드포인트는 `customer_flow` 만 리셋하고 snapshot 윈도우는 건드리지 않음.)
- **3-6(b)**: 테스트 자체는 success 경유가 아니지만, 같은 worker 에서 직전 3-5 FAIL 로 서버 상태가 "fulfilled + paid snapshot 잔류" 로 남음. 3-6(b) 는 새 BrowserContext 지만 **동일 register_session** 을 재사용 → 서버의 활성 스냅샷이 `payment_cash` 로 전이되지 않고 이전 paid 잔류와 섞여 `order-list-screen` 어설션 실패.

**근본 해결 후보 (이번 PR 범위 밖 · 후속 라운드)**:
- 테스트 측 수정: 3-5 가 `posPage.goto("/")` 대신 클라이언트 네비 결과를 기다리거나, 명시적으로 `await` onHandOver 완료 대기 (예: `expect(cdPage.getByTestId("main-screen"))` 를 click 직후에 바로 검증 — m1-1129-e-success-buttons.spec.ts 가 쓰는 패턴, 그 테스트는 GREEN).
- 또는 success 의 Hand over 경로에서 `await nextCustomerMutation` 를 `fire-and-forget` 로 돌리고 서버에 reset+next-customer 를 1-call 로 묶는 API 추가 (storeport 쪽 변경 필요).
- 혹은 Sell/products focus latch 소비시 `customer-flow action=reset` 과 함께 `next-customer` 도 함께 호출 (스냅샷 윈도우 expire 포함). 후속 라운드 Kyu 확인 필요.

## 5. 변경 파일

### fork#307 (`feat/M1-1129-E-success-buttons` HEAD `5e859a47`)
커밋 3개 (M1-1129-F 추가):
- `720f5c6` fix(pos): M1-1129-F — Sell/products 자동 reset 범위 축소 (BLOCKER-1·2 해소)
- `df7af82` fix(pos): M1-1129-F v2 — 래치 sessionStorage 지속 + 동기 세팅 (리허설 3-5 수정 시도)
- `5e859a4` docs(screenshots): M1-1129-F — Takeaway Hand over + CD reset 완료 화면

파일:
- `lib/customer-display-reset-latch.ts` (신규) — mark/consume/__resetForTests · 모듈 변수 + sessionStorage.
- `app/checkout/success/[orderId].tsx` — `markCustomerDisplayResetPending` import · `onHandOver`/`onDone` 동기 세팅 · unmount cleanup (단 `exitingToDetailRef` 가드) · `onViewOrder` 가 `fromSuccess=1` 전달.
- `app/orders/[orderId].tsx` — `fromSuccess === '1'` 일 때 unmount 에서 래치.
- `app/(tabs)/sell.tsx`, `app/(tabs)/products.tsx` — `flowActionRef` 로 레퍼런스 안정화 · `consumeCustomerDisplayResetPending()` 소비시에만 reset.
- `__tests__/m1-1129-f-cd-reset-latch.test.ts` (신규) — 12 tests · vitest PASS.
- `e2e/screenshots/M1-1129-F-success-takeaway-handover.png`, `e2e/screenshots/M1-1129-F-success-reset-icon-cd.png` (리허설 v1 아티팩트 복사).

### relay#85 (`docs/M1-1129-E-success-buttons` HEAD `9ff91676`)
- `9ff91676` docs(pos-payment-flow): M1-1129-F — SUCC-AUTO-RESET-CD 좁힘.
- `specs/screens/pos-payment-flow.md` — SUCC-AUTO-RESET-CD 명세 넓은 문구 "뒤로가기" → 발사/금지 조건 명시 · 구현 레퍼런스 · 보존 테스트 참조 (`fork/__tests__/m1-1129-f-cd-reset-latch.test.ts` + `fork/e2e/cd-pos/sequential.spec.ts:196`).

## 6. precheck (`npm run check:pr`)

```
════════════════════════════════════════
 precheck 요약  PASS=5  FAIL=0
════════════════════════════════════════
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/master 충돌 없음 · 최신 상태
  PASS: lint
  PASS: typecheck (변경 파일 오류 없음 · 기존 16건은 무시)
  PASS: 단위 테스트
════════════════════════════════════════
✅ 모든 검사 PASS
```

단위 테스트: 101 파일 1297 PASS · 6 expected fail · 3 todo (sync 테스트는 로컬 storeport worktree `/Users/kyu.lee/curiocity-live/fork-wts/storeport@d890f626` 제공 후 GREEN).

## 7. 스샷 (리허설 run 46210118136 artifact)

- `e2e/screenshots/M1-1129-F-success-takeaway-handover.png` — Takeaway 결제 완료 화면 · Next customer 버튼 없음 · Hand over 한 버튼 · 오른쪽 상단 reset 아이콘 노출.
- `e2e/screenshots/M1-1129-F-success-reset-icon-cd.png` — Hand over 후 CD main-screen Welcome 복귀.

Pre-order/Delivery Done 전용 스샷은 이번 리허설 flow 가 Takeaway 1 경로만 돌아 미확보 — 미검증.

## 8. 미검증 / 범위 밖

- Pre-order/Delivery Done 분기 스샷 — 리허설 미포함 (단위 레벨은 코드로 확인 · 통합 e2e 는 다음 라운드).
- 3-5·3-6(b) 테스트 GREEN 화 — §4 근본 해결은 테스트 수정 or storeport API 변경 or Sell focus 에서 next-customer 병행 호출 — Kyu 결정 필요.
- 머지: 큐카드 지시대로 미실시. relay#85 → fork#307 순 권고 (PR 본문 명시).

## 9. 지침 준수 확인

- 리포트 저장: 이 파일 1회만 (`/Users/kyu.lee/.hub-runner/reports/m1/M1-1129-F/report.md`) · 중간 파일 없음.
- 리포트는 git 리포 밖 · commit/push 하지 않음.
- relay 작업: `~/projects/curiocity-relay-wts/M1-1129-F` worktree 에서 수행 (M1-1129-E worktree 를 `git worktree move` 로 리네임) · 러너 폴더(`~/projects/curiocity-relay`) 미건드림.
- 머지 금지 · 상시 조항 ⓒ · 50분 상한 안.
