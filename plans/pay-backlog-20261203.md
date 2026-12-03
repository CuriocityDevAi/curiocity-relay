# 결제 이연 3건 계획서 — 매장 투입 전 돈 구멍 메우기

- 작성: 2026-12-03 WIB · 상위 지시 M0-1203-E
- 범위: storeport main (HEAD=2c6b08e5) 읽기 + 본 계획서 1장. 코드 0.
- 원장 매핑: **R046 나눠 결제 + QRIS 환불** · **R047 QRIS 환불 재시도 (/refund-retry A안)** · **R048 세금 fallback 마커 · 다품목 금액 정밀도 (R0-CJ-3/4)**
- 대사 결정서 (relay/ledger):
  - `decision-p6-split-20261111.md` — S1~S4 (상한 2 tender · PIN · CASH 먼저 · DP 배타)
  - `decision-refund-failure-20261111.md` — A안 (사전검증 + 남은 금액 다시 환불 · 멱등)
  - `decision-qris-20261112.md` — QR 15분 · 수동 재발행 · env fallback
  - `decision-qris-split-refund-20261113.md` — 1=B (split 에 QRIS 허용 · QRIS 몫 Xendit refund) · 2=C (재시도 + 현금 대체 PIN) · Q1~Q7
- 수행 조사 (첫 명령): `git -C ~/projects/curiocity-relay-wts/M0-1203-E remote -v` → `origin https://github.com/CuriocityDevAi/curiocity-relay.git`
- 돈/운영 전제: Xendit **테스트 모드만** · railway CLI 금지 · 운영/개발 DB 쓰기 금지 · 본 PR 코드 변경 0.

---

## 0. 한눈에 (돈 구멍 지도)

| 이연 | 서버 현황 | 서버 남은 일 | 앱 (anchor) 남은 일 | Kyu 결정 |
|---|---|---|---|---|
| R046 split+QRIS 환불 | 1차 tender `qris × split` 가드 **해제됨** (`qris_pending_cannot_split_next` 만 잔존) · `/refund` 전액은 `tenders[]` + `qris` preflight **구현됨** · `/return` 품목 환불은 **단일 `method` 강제**로 split 주문 QRIS 몫이 Xendit `/v3/refunds` 를 못 탐 | `/return` 에 **cross-tender 환불** 도입 (plan 이 이미 CASH→QRIS→CARD 분배 중 · 실행만 Medusa `refundPaymentWorkflow` 호출 → QRIS pack 은 선행 `tryXenditRefund` + 실패 시 all-or-nothing rollback 금지 대신 `partial_failure` 마커 + `/refund-retry` 이관) · 기존 단일-`method` 하위호환 응답 유지 | 품목 선택 후 "QRIS 몫 Xendit, CASH 몫 현금+PIN" 자동 분배 UI (가이드 1줄) · 추가 입력 X · 화면 금액 불변 | **D1** 품목 환불 UI 에서 분배 내역 (CASH ₩X · QRIS ₩Y) 를 "결제 상세"에 **표시만** 할지(권장) / 숨길지 — 돈 금액 자체는 불변 |
| R047 /refund-retry A안 | **mode=retry** · **mode=cash_fallback** 양쪽 서버 구현 완료 (`refund-retry/route.ts` 906줄) · 늦은 SUCCEEDED 웹훅 자동교정 금지 + `dup_refund_alerts[]` 로그 구현됨 · 통합 테스트 `refund-retry-qris.spec.ts` BT-a~BT-e 커버 | 없음 (서버 다 준비) — **품목 환불 (/return) 이 R046 로 bump 되면 그 return_id 도 retry 대상이므로 재gression 테스트 1건 추가만 필요** | "다시 시도" / "현금으로 돌려주기(PIN)" **버튼 2개** 를 반품 완료 화면 (status=partial) 에 노출 · 결과 (succeeded/succeeded_via_cash) 를 영수증-kind 로 반영 | **D2** 재시도 상한 (현재 N회 무제한). 1-2-3 안: 무제한 · 3회 하드캡 · 15분 쿨다운. 권장안 = **무제한 (현재 유지)**. 이유 3줄: ① Xendit 측 과부하는 서버 `xendit_refund_still_pending` 가 409 로 self-throttle · ② 매니저 PIN 이 cash_fallback 에 걸려 돈 이중 위험 0 · ③ 하드캡 도입 시 "왜 못 누르나" 콜 급증. |
| R048 세금 fallback 마커 · 다품목 정밀도 | **CJ-3** (`metadata.pos_tax_lines_insert_failed` 마커) 구현됨 (`tenders/route.ts:819-847` · try/catch-in-catch 로 마커 자체 실패도 non-fatal) · **CJ-4** (다품목 BigNumber 정밀도) 서버 할당식은 `floor+drift absorb` 로 drift 0 보장 · 통합 테스트 `pos-tax-lines.spec #AX-7`, `#CJ-4` 로 3품목 (10001+10002+10003) 분배 (1000+1000+1001) 가드 · `#CJ-3` 는 실패 주입 → 결제 성공 + 마커 기록 가드 | **이미 서버는 다 됨.** 다만 다품목 매장 (Ta Wan 류) 롤아웃 블로커 2건: ① 마커를 운영 사후 조회 CLI (스크립트 1개) 로 노출 · ② 테스트 매트릭스에 2품목·5품목·drift±2 케이스 추가 | 없음 (화면에 **보이는 금액은 불변** · 영수증 세금 라인은 Medusa computed 가 `tax_lines.rate × item_subtotal / 100` 역산으로 복원 — 현 구현 그대로) | **D3** 다품목 매장 (5 품목 이상) 온보딩 시 소수 1단위 drift (Rp 0 ~ Rp 2) 가 **어느 품목에 붙는지** — 현재 "마지막 품목". 변경하지 않는 쪽 권장. 이유 3줄: ① 영수증 사람 읽기에 품목 순서가 자연 (마지막 ≈ "합계"에 가까워 심리적 distortion 최소) · ② 서버 코드 변경 비용 0 (현 식이 drift=0 보장) · ③ 테스트 경로를 바꾸면 통합 테스트 #AX-7·#CJ-4 둘 다 재작성 필요. |

---

## 1. R046 — 나눠 결제 + QRIS 환불

### 1-1. 지금 코드 동작

- **입구 (결제)**: `apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/route.ts:396-411` — QRIS × split 조건부 가드. `lastActive.method === 'qris' && status !== 'captured'` 일 때만 409 `qris_pending_cannot_split_next`. **1 = B** (split 에 QRIS 허용) 가 **이미 반영됨** (M0-1105-BS).
  - S1 상한 2 tender (`:413-420`) · S4 preorder 배타 (`:386-394`) 유지.
- **전액 환불 `/refund`**: `apps/commerce-core/src/api/admin/pos/orders/[id]/refund/route.ts:54-117` 에서 `tenders[]` 배열 수용 (method ∈ card_terminal·cash·qris). QRIS preflight 는 `:417-469` 에서 `tryXenditRefund` 를 workflow 전에 호출 · 실패 시 400 `qris_refund_rejected` + fallback(cash). all-or-nothing 가드 (M0-1116-AV).
- **품목 환불 `/return`**: `apps/commerce-core/src/api/admin/pos/orders/[id]/return/route.ts:95-101` 에서 **body.method 단일값만 수용** (card_terminal·cash·qris). `:181-197` 는 `method='qris' && nonCanceledPaymentCount > 1` 이면 400 "method 'qris' only supported for single-tender QRIS orders". 그 결과 split 주문 품목 환불은 `method='cash'` 로 보낼 수밖에 없다.
- **workflow pos-return/compute**: `apps/commerce-core/src/workflows/pos-return/steps/compute-refund.ts:35-96` — plan 은 이미 **CASH→QRIS→CARD** 순으로 cross-tender 분배. S3 준수.
- **workflow pos-return/execute**: `apps/commerce-core/src/workflows/pos-return/steps/execute-refunds.ts:216-263` — plan 의 모든 pack 에 대해 Medusa `refundPaymentWorkflow` 호출. **pack.method === 'qris' 여도 Xendit `/v3/refunds` 호출이 없음**. ← **돈 구멍**.
  - 결과: 손님 QRIS 는 Medusa refund row 만 올라가고 **손님 QRIS 지갑에 돈이 돌아가지 않는다**. 매장 재무 PnL 은 음수, 손님은 환불 안 됐다고 느낀다.

### 1-2. 결정서 대비 어긋남

| 결정 | 요구 | 현 코드 | 간격 |
|---|---|---|---|
| decision-qris-split-refund-20261113 #1=B | split QRIS 몫 = Xendit refund | `/refund` 전액 ✓ · `/return` 품목 ✗ | **품목 환불 path 미구현** |
| decision-qris-split-refund-20261113 S3 유지 | CASH → QRIS → CARD | plan 은 S3 순 ✓ · execute 는 Xendit 미호출 | execute 분기 보완 |
| decision-qris-split-refund-20261113 Q6 | 실패 tender 는 2개 한도에서 처음부터 제외 | tenders/route.ts `activeTenders` 는 `captured|pending` 만 포함 — `failed` 제외 ✓ | 없음 |
| decision-qris-split-refund-20261113 Q3 | cash_fallback 뒤 늦은 SUCCEEDED → 로그만 | `hooks/payment/xendit/route.ts:1044-1069` `dup_refund_alerts` 구현 ✓ | 없음 |

### 1-3. 수정안 (최소 변경 · 파일 1개 = 주인 1명)

**라운드 R1 (서버 · M0) · "cross-tender refund execute"**

- 주인 파일 1: `apps/commerce-core/src/workflows/pos-return/steps/execute-refunds.ts` — pack.method 분기. `pack.method === 'qris'` 면 `tryXenditRefund` 를 `refundPaymentWorkflow` **앞** 에 호출 · 성공 시에만 Medusa refund row 쓰기 (S3 CASH 먼저 ↔ QRIS 중간 ↔ CARD 마지막 그대로).
- 주인 파일 2: `apps/commerce-core/src/api/admin/pos/orders/[id]/return/route.ts` — `:181-197` 가드 제거 + 요청 body 하위호환 유지 (`method` 는 "주 수단" 힌트 정도). PIN 규칙 = S2 (`has_cash || has_qris` → PIN 필수).
- 주인 파일 3: `apps/commerce-core/src/workflows/pos-return/steps/compute-refund.ts` — plan 에 `pack.method` 는 이미 보존됨. 변경 X (읽기 전용 확인).
- 주인 파일 4: `apps/commerce-core/src/workflows/pos-return/__tests__/pos-return-route-qris-qty.unit.spec.ts` — unit expect 교체.
- all-or-nothing 금지. QRIS 선행 환불 성공 뒤 다음 pack (CARD) 이 실패하면 `refund_partial_failure` 마커 persist → `/refund-retry` 로 이관 (`decision-refund-failure-20261111` A 안과 동일 경로).

**라운드 R2 (앱 · M3) · "품목 환불 분배 표시"**

- 주인 파일: `apps/anchor/src/components/...` (현재 환불 UI 는 없으므로 신규 1개) — **D1 결정**에 따라 분배 내역 (CASH ₩X · QRIS ₩Y · CARD ₩Z) 를 **읽기 전용 표**로 표시만. 금액은 불변.
- 추가 입력 없음. 매니저 PIN 모달은 S2 조건부 유지.

### 1-4. 테스트 (통합 · 실제 DB)

- `apps/commerce-core/integration-tests/pos/refund-qris-tender.spec.ts` 에 신규 case 추가:
  1. **R046-a** cash+qris split 주문, 전체 품목 반환 → 서버는 CASH 포션 Medusa refund + QRIS 포션 Xendit refund (`tender_seq=2`, `isFull=true`) → `returns[].xendit.status === 'SUCCEEDED'` · `receipt_kind === 'refund'`.
  2. **R046-b** cash+qris split, 일부 품목 (≤CASH 포션) 만 반환 → CASH 만 환불 · Xendit `/v3/refunds` 호출 0회.
  3. **R046-c** cash+qris split, CASH 포션 초과 품목 반환 → CASH 먼저 소진 + QRIS 포션 Xendit 환불 (`isFull=false`).
  4. **R046-d** card+qris split, QRIS 포션 Xendit 환불 실패 (`__test_fail_refund_after=1`) → 400 `qris_refund_rejected` + CARD pack 미호출 · `status='partial'` 마커 · `/refund-retry` 로 완결 가능.
- CJ 커버 가드: Q7 (QRIS 7일 초과 → 다른 몫만 환불) 는 기존 동작 — 신규 R046-e 1건으로 Xendit `window_expired` 반환 시 CASH 만 환불 + `status='partial'` 확인.

### 1-5. Kyu 결정 요지

- **D1 분배 내역 UI 표시 여부** (금액 불변). 권장 = 표시. 이유 3줄: ① 매장이 "손님에게 뭐로 돌려줬나" 를 영수증 외에서 확인 가능 · ② 디버그 콜 감소 · ③ 추가 입력 없음.

---

## 2. R047 — QRIS 환불 재시도 (/refund-retry A안)

### 2-1. 지금 코드 동작

- 라우트: `apps/commerce-core/src/api/admin/pos/orders/[id]/refund-retry/route.ts` (906줄) · `withOrderLock` 로 `/return` 과 직렬화 (`return/route.ts:42` export).
- **mode=retry** (기본): 실패 tender 만 재호출. QRIS 는 `tryXenditRefund` 새 `reference_id` · 이전 PENDING 이면 409 `xendit_refund_still_pending`. CARD/CASH 는 Medusa `refundPaymentWorkflow` 재호출.
- **mode=cash_fallback**: 매니저 PIN 필수 · Guard 1 = 신선 metadata 재로드 → `xendit.status==='SUCCEEDED'` 면 409 `cash_fallback_blocked_by_succeeded_xendit`. Cash Movement `{type:'adjustment',signed_delta:-금액, reason:'return:<order>:<ret>:cash-fallback-qris'}` 1건 · `tender_results[i].status='succeeded_via_cash'`.
- 멱등: 이미 `succeeded|succeeded_via_cash` 인 tender 는 skip. 두 번 눌러도 이중 환불 0건.
- 늦은 SUCCEEDED 웹훅: `apps/commerce-core/src/api/hooks/payment/xendit/route.ts:1044-1069` — cash_fallback 후 SUCCEEDED 가 와도 `r.status` 는 건드리지 않고 `metadata.dup_refund_alerts[]` 에 `late_xendit_succeeded_after_cash_fallback` 1건 append (사람 처리).

### 2-2. 결정서 대비 어긋남

| 결정 | 현 코드 |
|---|---|
| decision-refund-failure-20261111 A안 (남은 금액 다시 환불 + 멱등) | ✓ 구현됨 |
| decision-qris-split-refund-20261113 #2=C (다시 시도 + 현금 대체 PIN) | ✓ 서버 완료 · 앱 UI 미완 |
| Q3 cash_fallback 뒤 늦은 SUCCEEDED → 자동 교정 금지 · 로그만 | ✓ 구현됨 |

→ **서버 간격 0**.

### 2-3. 수정안

**라운드 R1 (서버 · M0) · 재gression 커버**

- 주인 파일: `apps/commerce-core/integration-tests/pos/refund-retry-qris.spec.ts` — R046 ((R1) 반영 후, split-partial 상태의 `return_id` 를 `/refund-retry mode=cash_fallback` 으로 완결하는 case 1건 추가. 코드 자체는 0 변경 (서버 공용).

**라운드 R2 (앱 · M3) · "두 버튼" UI**

- 주인 파일 1: `apps/anchor/src/components/...` (신규 1개) — 반품 상세 화면, `return.status === 'partial'` 일 때 두 버튼 노출:
  - `[다시 시도]` → `POST /admin/pos/orders/:id/refund-retry` `{return_id, mode:'retry', terminal_approval_code?}`.
  - `[현금으로 돌려주기 (매니저 PIN)]` → 같은 라우트 `{return_id, mode:'cash_fallback', manager_pin, register_session_id}`.
- 주인 파일 2: `apps/anchor/src/i18n/...` — 라벨 2개 (ko/id).
- 서랍 열림 처리: cash_fallback 응답 `open_drawer:true` 이면 Cash Drawer 1 pulse (기존 유틸 재사용).

### 2-4. 테스트

- 신규 서버 통합 1건 (R046-R1 의존): split-paid QRIS 포션 Xendit 실패 → `return` 응답 `status='partial'` → `/refund-retry mode=cash_fallback` 호출 → `succeeded_via_cash` · `total_refunded_amount === requested_amount`.
- 신규 앱 e2e 1건 (anchor playwright · docker 없음): 두 버튼 노출 가드 + PIN 모달 호출 가드.

### 2-5. Kyu 결정

- **D2 재시도 상한** — 권장 = **무제한**. 이유 3줄 위 §0 표.

---

## 3. R048 — 세금 fallback 마커 · 다품목 금액 정밀도 (R0-CJ-3/4)

### 3-1. 지금 코드 동작

- **CJ-3 마커**: `apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/route.ts:819-847` — `setOrderLineItemTaxLines` 실패 catch 블록 안에서 `order.metadata.pos_tax_lines_insert_failed = {reason, at}` 를 `orderModule.updateOrders` 로 persist. 마커 write 실패 자체도 try/catch (non-fatal). `PaymentCollection.amount / pos_totals` 는 SoT 로 유지되므로 결제 자체는 영향 받지 않음.
- **CJ-4 다품목 정밀도**: `tenders/route.ts:761-808` — `allocate(totalAmount)` 가 `subtotal 비율 × totalAmount` 를 round 한 뒤 **마지막 품목이 drift 흡수**. 결과: 합계 = `totalAmount` 보장 (drift 0). `rate = (allocated × 100) / itemSub` 로 품목별 rate 역산 → Medusa `item.tax_total` 재구성 시 미세 (9.998~10.007) rate 차이로 합계는 정합.
- **통합 테스트**: `apps/commerce-core/integration-tests/pos/pos-tax-lines.spec.ts`
  - `#AX-7` (line 456-515): 10001+10002+10003 · PB1 10% · `allocate(3001) === [1000,1000,1001]` · drift 0 가드.
  - `#CJ-4` (line 517-564): `sum(round(item_subtotal × rate / 100)) === 3001` 직접 가드.
  - `#CJ-3` (line 566~): setOrderLineItemTaxLines 실패 → 결제 성공 + `pos_tax_lines_insert_failed` 마커 · 금액 불변 가드.
- CI 패턴: `package.json test:integration:pos` 에 `pos-tax-lines` 편입 완료 (CJ-2 해소 · AY 커밋 beb89bd).

### 3-2. 결정서 대비 어긋남

- 공식 결정서는 **없음** — R0-CJ 는 11-12 M0-1105-AY 리뷰 지적 (R0-CJ-1/2 해소 · 3/4/5 이연). 운영 사후 조회 Nit (CJ-3) · 다품목 매장 롤아웃 전 가드 (CJ-4).
- "다품목 매장 (Ta Wan 류) 롤아웃 전 `#AX-7` 에 `sum(item.tax_total) === pb1_amount` 직접 가드 추가 권장" — **CJ-4 테스트로 완료**.
- "fallback 영속 마커 `metadata.pos_tax_lines_insert_failed` · 운영 사후 조회용" — 마커 쓰기는 완료 · **조회 CLI 는 미구현**.

### 3-3. 수정안

**라운드 R1 (서버 · M0) · "마커 조회 CLI 1개"**

- 주인 파일: `apps/commerce-core/scripts/pos-tax-marker-scan.ts` (신규) — 최근 N일 동안 `metadata.pos_tax_lines_insert_failed != null` 인 order_id · `pos_totals.pb1_amount` · `reason` · `at` 를 탭 구분으로 출력. **읽기 전용** · DB 쓰기 금지 · railway CLI 금지 (사용자가 로컬에서 수동 실행하도록 CLI 1장).
- 주인 파일: `apps/commerce-core/scripts/__tests__/pos-tax-marker-scan.spec.ts` — 100건 중 3건만 마커 있는 fixture 로 출력 포맷 가드.

**라운드 R2 (테스트 · M1) · "다품목 매트릭스 확장"**

- 주인 파일: `apps/commerce-core/integration-tests/pos/pos-tax-lines.spec.ts` — case 3건 추가:
  - `#R048-a` 2 품목 drift (10001 + 10002) · PB1 10% → `[1000, 1000]` (drift 0).
  - `#R048-b` 5 품목 drift (10001·10002·10003·10004·10005) · PB1 10% → 합 = `round(50015×0.1) = 5002` · drift 흡수 마지막 품목.
  - `#R048-c` SC 10% + PB1 10% 복리 · 다품목 · compound rate 역산 가드.
- 보이는 금액 변경 0 (allocate 식 자체 미변경) → Kyu 실기 불필요.

**라운드 R3 (앱) · 없음**

- 영수증 세금 라인은 Medusa `item.tax_total` computed 를 그대로 사용 — 변경 X.

### 3-4. 테스트

- 위 §3-3 R2 의 3 케이스. 실제 DB (postgres + redis railway test) 사용 — 로컬 `pnpm --filter commerce-core test:integration:pos`.
- CJ-3 마커 조회 CLI: fixture 기반 unit (실 DB X).

### 3-5. Kyu 결정

- **D3 drift 흡수 품목** — 권장 = 마지막 (현재 유지). 이유 3줄 위 §0 표.

---

## 4. 라운드 쪼개기 · 의존 그래프

| 라운드 | 소속 | 입력 | 산출 | 길이 |
|---|---|---|---|---|
| **R0** (본 계획서) | T0 docs | 결정서 3+1 · 코드 읽기 | plans/pay-backlog-20261203.md | 완료 |
| **R1-server** M0 | 서버 | D1~D3 승인 | R046 workflow 분기 + /return 가드 제거 · CJ-3 조회 CLI · 멀티-품목 테스트 | 중 |
| **R2-tests** M1 | 서버 테스트 | R1-server | 통합 테스트 R046-a~e + R048-a~c · refund-retry regression 1건 | 소 |
| **R3-app** M3 | anchor | R1-server merge | 두 버튼 UI (R047) + 분배 표시 (R046 D1=표시) | 중 |
| **R4-rehearse** 사용자 | Kyu 실기 | R1-R3 전부 | 테스트 모드 Xendit 돈 왕복 확진 | 소 |

의존: **R1 → (R2 || R3) → R4**. R2/R3 는 서버 merge 뒤 병렬 가능. R4 는 Xendit 테스트 모드 돈 왕복으로만 확진.

---

## 5. Kyu 결정 모음 (총 3개)

1. **D1** R046 품목 환불 UI 에 분배 내역 (CASH ₩X · QRIS ₩Y) **표시 여부**. 권장 = 표시.
2. **D2** R047 /refund-retry 재시도 **상한 횟수**. 권장 = 무제한 (현재 유지).
3. **D3** R048 다품목 drift 흡수 품목. 권장 = 마지막 (현재 유지).

→ 세 결정 모두 **보이는 금액은 불변**. 권장안대로 가면 Kyu 실기 없이 R1~R3 착지 가능.

---

## 6. 안전 가드 (돈 관련 특별 주의)

- Xendit 는 **테스트 모드만**. `XENDIT_API_KEY` 또는 `XENDIT_SECRET_KEY` 테스트 토큰 사용 · 운영 토큰 금지.
- 운영 / 개발 DB 쓰기 금지. 통합 테스트는 로컬 postgres (docker 아님 · 로컬 railway test DB) 만.
- railway CLI 금지 (env redeploy 금지 · M0-0729-T 뿌리).
- 모든 머지 PR 은 "결제 PR" 이므로 Kyu "머지해" 명시 필수.
- cash_fallback / Xendit refund 모두 **멱등**: 같은 (`order_id`, `return_id`, `tender_idx`) 에 대해 두 번째 호출은 skip or 409.

---

## 7. 참조

- 코드 HEAD: `storeport 2c6b08e5` (원격 origin/main).
- relay HEAD (본 계획서): `curiocity-relay 2e100c648`.
- 결정서 정본:
  - `~/projects/curiocity-relay/ledger/decision-p6-split-20261111.md`
  - `~/projects/curiocity-relay/ledger/decision-refund-failure-20261111.md`
  - `~/projects/curiocity-relay/ledger/decision-qris-20261112.md`
  - `~/projects/curiocity-relay/ledger/decision-qris-split-refund-20261113.md`
- 코드 참조 (읽기만):
  - `apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/route.ts:370-420, :761-848`
  - `apps/commerce-core/src/api/admin/pos/orders/[id]/refund/route.ts:1-469`
  - `apps/commerce-core/src/api/admin/pos/orders/[id]/refund-retry/route.ts:1-906`
  - `apps/commerce-core/src/api/admin/pos/orders/[id]/return/route.ts:1-590`
  - `apps/commerce-core/src/workflows/pos-return/steps/compute-refund.ts:35-96`
  - `apps/commerce-core/src/workflows/pos-return/steps/execute-refunds.ts:200-290`
  - `apps/commerce-core/src/api/hooks/payment/xendit/route.ts:1000-1070`
  - `apps/commerce-core/integration-tests/pos/pos-tax-lines.spec.ts:456-564`

끝.
