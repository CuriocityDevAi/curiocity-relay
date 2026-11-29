fork#307 CHANGES · relay#85 명세 NG · storeport#494 APPROVE · Sell 자동 reset 위험 Case 2 번호 날아감 = Y (근거: fork `app/(tabs)/sell.tsx:95-109` + `app/(tabs)/products.tsx:83-96` useFocusEffect 가 조건 없이 `customer-flow action=reset` 호출 · storeport `lib/customer-flow/transitions.ts:97-99` + `lib/customer-flow/orchestrator.ts:325-335` 가 **어떤 상태에서도** reset 전이 허용 · `customer_phone / phone_entry_state / confirmed_at / is_first_visit = null`)

# R0-1129-L · PR 2건 리뷰

## ① fork#307 — feat(pos): M1-1129-E 결제 완료 화면 버튼 정리 — **CHANGES**

PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/307 (head `d3f904b`)
리뷰 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/307#issuecomment-7248403145

### BLOCKER-1 — Sell/products useFocusEffect action=reset 가 Case 2 를 지움

**위치**: `app/(tabs)/sell.tsx:95-109` · `app/(tabs)/products.tsx:83-96`

Sell/products 가 포커스를 얻을 때마다 조건 없이:

```ts
void flowAction.mutateAsync({
  action: 'reset',
  stock_location_id: stockLocationId,
  ...(registerId ? { register_session_id: registerId } : {}),
}).catch(() => {});
```

서버 (storeport) 의 `applyCustomerFlow('reset')` 은 `lib/customer-flow/transitions.ts:97-99` 가 reset 을 어떤 상태에서도 none 으로 전이시키고, `lib/customer-flow/orchestrator.ts:325-335` 가 `customer_phone / phone_entry_state / confirmed_at / is_first_visit` 를 모두 null 로 지운다. `POST /admin/pos/customer-flow` (route.ts) 는 `register_session_id` 또는 `stock_location_id` 가 들어오면 `getActiveSnapshotForRegister(...withPaid=true)` 로 활성 스냅샷을 자동 선택.

결정 파일의 **정확한** 의도:
- `ledger/decision-success-buttons-20261129.md:9` — "**그 주문 화면(결제 완료 · 주문 상세)에 있는 동안만** Points earned 유지 · 전달 안 된 주문은 Pending 으로 Orders 에 남고 나중에 상세에서 Hand over"
- `ledger/decision-cd-pos-sync-case2-20261126.md` — Kyu 11-26 "2-A, 2-B는 흐름상 문제없이" (결제수단 화면·결제 완료 중 번호 입력 보존)
- `ledger/decision-cd-parallel-20261123.md §7` — "번호 입력 중인 손님이 손님 화면을 끝까지 점유"

즉 reset 은 결제 완료/주문 상세에서 Sell 로 돌아올 때만 쳐야 하는데, 현재 구현은 포커스 이벤트 전부에 쳐 버린다.

**(a) Case 2 번호 날아가는지: Y**
- 손님이 CD 에서 번호 입력 중 (snapshot customer_flow.state='entering' · phone_partial='012' 등)
- 캐셔가 Checkout → 뒤로 → Sell → Sell useFocusEffect fires → reset → state entering→none · customer_phone null · phone_entry_state null
- 손님 CD 는 새로고침·재진입하면 서버 상태가 없어 키패드 복원 불가
- 증거 테스트: `e2e/cd-pos/sequential.spec.ts:196` "3-6(c) 번호 입력 중 CD 새로고침 → 키패드 복원" — branch run 46205511953 에서 실패.

**(b) 앱 시작 · 새로고침: Y**
- Sell 이 초기 탭 → 최초 focus 에 reset 발사. 활성 스냅샷이 있으면 (예: 레지스터 유지 중 재기동) 지워진다.

**(c) 대기 주문 칩 전환: 안전**
- 칩 전환은 Sell 포커스를 바꾸지 않으므로 useFocusEffect 가 재실행되지 않음 — `onChipPress` 가 `setActiveDraft` · `createNewDraft` · `setDetailOrderId` 로 Sell 내부 상태만 바꿈 (`components/order-chips/OrderChips.tsx:81-101`). 다만 BLOCKER-2 (deps 폭주) 가 걸리면 그 시점에도 reset 이 날아감.

**상품 상세 시트: 안전** — `app/_layout.tsx:109` 가 `presentation: 'transparentModal'` 로 선언 → underlying Sell 포커스 유지 → useFocusEffect 재발사 없음.

### BLOCKER-2 — 평상시 reset 폭주 (deps 의 `flowAction` 재생성)

`api/hooks/pos-loyalty.ts:166-175` `useCustomerFlowAction` 이 `useMutation(...)` 을 그대로 리턴 → **매 렌더마다 새 객체 레퍼런스**. `useFocusEffect(useCallback(cb, […, flowAction]))` 는 콜백 아이덴티티가 바뀔 때마다 재장착되고, 포커스 중이면 콜백이 재실행된다 (react-navigation 공식 문서: "when the callback reference changes due to a state change, the effect will re-run").

Sell 은 `useCustomerDisplaySnapshot` 폴링(700ms~10s) · 드래프트 쿼리 · 상품 쿼리로 자주 재렌더 → `action=reset` 요청이 Sell 체류 내내 지속적으로 날아간다 (worst case 700ms 주기). "칩 폴링 수정이 평상시 요청 수를 크게 늘리지 않는지" 체크 실패 — reset 자체는 폴링과 별개로 Sell 포커스마다 추가로 발사되고, deps 폭주로 Sell 체류 내내 반복된다.

### BLOCKER-3 — 자체 e2e 7건 빨강 (branch run 46205511953)

branch CI run `46205511953 · e2e case 1` 실패 목록:

| spec | 시나리오 |
|---|---|
| `e2e/cd-pos/m1-1129-e-success-buttons.spec.ts:50` | 이 PR 신규 테스트 — line 56 첫 상품 카드 클릭 타임아웃 (3회 재시도 모두 실패) |
| `e2e/cd-pos/sequential.spec.ts:196` | 3-6(c) **번호 입력 중 CD 새로고침 → 키패드 복원** (= Case 2 보존 테스트) |
| `e2e/cd-pos/sequential.spec.ts:79` | 3-5 연속: Order A next-customer → CD 대기 → Order B 영수증 (병렬) |
| `e2e/cd-pos/sequential.spec.ts:160` | 3-6(b) 결제수단 화면 중 CD 새로고침 |
| `e2e/cd-pos/case1.spec.ts:59` | 결제 후 번호 입력 → Confirm → Correct → 적립 |
| `e2e/cd-pos/case1b.spec.ts:47` | Re-enter 적립 완료 후 POS Re-enter |
| `e2e/cd-pos/m3-1129-c-handover.spec.ts:55` | Hand over → CD main-screen |

→ M1-1129-E-report §5 "리허설 미완" 은 미완이 아니라 **실패**.

### 그 외 관찰

- Takeaway=Hand over 한 버튼 + Pre-order/Delivery=Done — `components/payment/SuccessReceiptAnim.tsx` 수정 올바름. ✅
- `reset-customer-display` 아이콘 (44pt hitSlop · testID · a11yLabel) — `CustomerPhoneStatus.tsx` 올바름. ✅
- `api/hooks/pos-loyalty.ts:33-45` `confirming` 패스트 폴링 — confirming 은 수백 ms 전이 상태라 영향 최소. ✅
- spec-guard `assertions` 잡 FAIL — `scripts/spec-guard-map.json` 에서 `SUCC-NEXT-CUSTOMER` 삭제했는데 relay#85 미머지라 relay spec 은 아직 그 ID 등재 → "map 미등록". 머지 순서: relay#85 → fork#307.
- Next customer 삭제로 깨지는 기존 e2e — `e2e/cd-pos/sequential.spec.ts`, `e2e/flows/M3-1121-B-btn-height.spec.ts`, `e2e/flows/M0-1123-E-checkout.spec.ts` 가 `next-customer` → `hand-over`/`reset-customer-display` 로 대체 반영. ✅
- 실기 스샷 없음 — reset 아이콘 동작의 시각 증거 미첨부 (리허설 run 의 스샷에 의존했는데 run 자체가 실패).

### 재제출 조건

- BLOCKER-1 — Sell/products reset 을 활성 스냅샷의 `snapshot_state ∈ {paid, settled}` 또는 `customer_flow.state ∈ {confirmed, skipped, unconfirmed}` 일 때만 발사 (또는 success/order detail 의 unmount cleanup 으로 트리거 이동).
- BLOCKER-2 — `flowAction` deps 안정화 (ref pin 또는 mutation fn stabilize) · 평상시 요청 수 측정치 첨부.
- BLOCKER-3 — e2e 7건 다시 초록 (`sequential.spec.ts:196` 포함).
- relay#85 명세 "뒤로가기" 문구 좁힘.
- spec-guard 순서 조정.

---

## ② relay#85 — docs(pos-payment-flow): M1-1129-E · Next customer 삭제 · Done/Reset-CD — **NG (fork#307 과 묶여 보류)**

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/85
리뷰 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/85#issuecomment-7248406492

`specs/screens/pos-payment-flow.md` `SUCC-AUTO-RESET-CD` 행 설명이 너무 넓다:

> `app/(tabs)/sell.tsx` + `app/(tabs)/products.tsx` 의 `useFocusEffect` 안에서 `customer-flow action=reset` 호출 (Done · **뒤로가기** · 탭바 Sell · View order→Done→Sell 모두 커버)

"뒤로가기" 는 결제 전 Checkout 에서 Sell 로 돌아오는 경우도 포함되어 Case 2 (`decision-cd-pos-sync-case2-20261126`) · 병렬 (`decision-cd-parallel-20261123 §7`) 를 지우는 해석을 허용한다. 결정 파일 `ledger/decision-success-buttons-20261129.md:9` 원문 "그 주문 화면(결제 완료 · 주문 상세)에 있는 동안만 Points earned 유지" 와 어긋난다. fork#307 의 구현도 이 넓은 해석 그대로다.

**권장 수정**:
- "뒤로가기" → "**결제 완료/주문 상세 화면을 나가** Sell 로 돌아오는 경우" 로 좁힘.
- 조건 추가: "활성 스냅샷이 `snapshot_state ∈ {paid, settled}` 또는 `customer_flow.state ∈ {confirmed, skipped, unconfirmed}` 일 때만 reset — `entering · confirming · first_visit` 은 보존 (Case 2 · §7)".
- 보존 테스트 열에 `fork/e2e/cd-pos/sequential.spec.ts:196` 명시.

**머지 순서**: 이 PR 을 fork#307 보다 **먼저** 머지 (현 fork `assertions` 잡 FAIL 원인 해소).

---

## ③ storeport#494 — fix(commerce-core): QRIS CD 영수증 = Cash 와 동일 (M0-1129-D) — **APPROVE**

PR: https://github.com/CuriocityDevAi/storeport/pull/494 (head `b4e96bd`)
리뷰 코멘트: https://github.com/CuriocityDevAi/storeport/pull/494#issuecomment-7248414945

### 로컬 재실행 (오케)

| 항목 | 결과 |
|---|---|
| `integration-tests/pos/qris-receipt-parity.spec.ts` · branch b4e96bd | **PASS 2/2** (12.2s) |
| 같은 spec · xendit/tenders route 를 `origin/main` 으로 체크아웃 후 재실행 | **FAIL 2/2** — `qrisReceipt` null · `receipt` null (18.3s) |
| `integration-tests/pos/tenders.spec.ts` (Cash/Card 바이트 패리티) | **PASS 99/99** (76.0s) |

→ RED/GREEN 분기 서버에서 직접 확인. 리버트 즉시 빨강 복귀.

### 설계 검증

- `apps/commerce-core/src/api/admin/pos/_shared/receipt-snapshot.ts` (신규 174줄): tenders/route.ts 와 xendit/route.ts 세 경로 (Cash/Card/QRIS) 가 **동일 shape** 로 조립.
- `items[*].line_total` = 세전 (`item.subtotal - item.discount_total`) · Medusa `item.total` 이 PB1 tax_lines 로 세금 포함 값이 되는 뿌리 (Order #230 "품목 16,500 vs Subtotal 15,000") 를 끊음.
- QRIS 웹훅 (`xendit/route.ts`) 이 `md.cashier_user_id` · `md.register_session_id` · `md.pos_totals` 를 복원해 helper 로 넘김 → full snapshot (store.address · receipt_no · cashier · PB1 · service_charge · logo_mode) 으로 `createReceiptForOrder` + `patchSnapshotReceiptByOrder` + `markSnapshotPaidByOrder` 3-way 호출 (tenders 경로 §5-2 와 1:1).
- `tenders[]` 에 `method=qris` 가 올바르게 들어오고 나머지는 Cash 와 **결제수단 줄만 다름**.

### 보존 가드

- Cash/Card 바이트 패리티: tenders 99/99 PASS (로컬 재실행 확인).
- #492 (M0-1129-B · phone-entry snapshot) · #493 (M0-1129-C · race) 가드: 리포트 소급 — `cd-pos-sync-m0-1129-c-race` 2/2 · cd-* 통합군 8 specs 62 tests PASS.
- `snapshot-total-field.unit.spec.ts` 가드: helper 쪽 `line_total:` 유지 · tenders/route.ts `line_total:` 금지로 공용 helper 이관 강제.
- 기존 테스트 완화·삭제 없음 — 공용 helper 이관을 가드 강제화하는 방향.

### 결정 파일 · 방법 개정 정합

- `ledger/decision-kyu-qris-phone-20261129-0456.md` 오케 관찰 (스샷 4 Order #230 Cash 오표시 · 로고 공란 · PIM 번호 공란 · 품목가 모순) → 모두 해소.
- Kyu "프린터가 출력하는 영수증과 동일하게" (영수증 단일 출처) → 두 경로 동일 helper.
- 방법 개정 ①③ (화면 증명 · 테스트 기준 변경) 준수.
- fork#307 과 변경 범위 충돌 없음 (fork 는 UI, storeport 는 결제 라우트/helper).

### 미검증 1건

- 리허설 run 46206825896 (fork master `-f storeport_sha=b4e96bdd00fb7e8ca83e2f01f3d8c69b9a99b22e`) — self-hosted heavy-mac 풀 concurrency 대기로 45분 상한 안 PASS 확정 미획득. PR 본문/리포트에 "미검증(실행 중)" 로 명시됨. 머지 전 Kyu 확인 권장.

### 범위 밖 (후속)

- `store.name` = `""`, `store.logo_url` = null — admin PUT POS settings 창구에 `store_name` 키 없음, `logo_url` 은 등록되지 않음. **설정 누락** (양 경로 동일하게 비므로 parity 자체는 유지). 후속 라운드.
