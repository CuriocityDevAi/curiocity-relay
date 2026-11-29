# M0-1129-I — storeport main CI 실패 원인 확정·조치 리포트

**판정**: **(a) #497 코드가 낸 진짜 실패** (mini-receipt Order#N 줄 누락) + **(c) runner/환경 문제** (docker-smoke)

---

## 1. 실패 워크플로·잡·테스트

### (a) `ci` 워크플로 — `heavy-mac` job (run 46268117077)

| 항목 | 내용 |
|------|------|
| 실패 테스트 | `e2e/cd-pos-sync-v2.spec.ts:153:3` |
| 테스트명 | `M0-1126-D · CD↔POS 2차 실기 피드백 › CD-2/3 · paid+none → receipt left 1/3 · Payment complete right 2/3` |
| 오류 | `expect(locator).toBeVisible() failed — Locator: getByTestId('mini-receipt-order-no') — element not found` |
| 결과 | 1 failed / 176 passed / 8 skipped |

### (c) `docker-smoke` 워크플로 (run 46268117134)

3개 job 전부 "Set up Docker Buildx" 단계에서 실패:
```
ERROR: failed to connect to the docker API at unix:///var/run/docker.sock;
dial unix /var/run/docker.sock: connect: no such file or directory
```
Docker 데몬 미연결 — runner 환경 문제. 코드와 무관.

---

## 2. 분류 판정

| 분류 | 워크플로 | 판정 근거 |
|------|----------|-----------|
| **(a) #497 코드 실패** | `ci` / `heavy-mac` / `cd-pos-sync-v2.spec.ts:153` | PR CI(run 46241945109)에서도 동일 테스트 실패 확인 |
| **(c) 환경/runner 문제** | `docker-smoke` (wing·commerce-core·anchor 3개 job) | Docker 소켓 없음 — 코드 diff 없는 runner 단순 장애 |

---

## 3. 운영 영향

**결제 완료 후 손님 화면 좌측 1/3 mini-receipt의 "Order #N" 줄이 표시되지 않음.**

- 결제 흐름, 결제 금액, 포인트 적립, 영수증 나머지 항목(매장명·주소·소계·세금·합계·결제수단·하단 주문번호) 모두 정상 작동.
- 영수증 하단 `order_custom_display_id`("PIM26B042" 등) 표시 정상.
- **치명적 흐름 없음** — 순수 UI 누락.

---

## 4. 근본 원인

**파일**: `apps/customer-display/src/components/cd-sync/LeftPaymentPanel.tsx` (line ~258-260)

M0-1129-H [REQ4]에서 `topOrderNumber`를 `string | null`로 변경하며 null이면 "Order #N" 줄을 숨기도록 했다. 이때 `LeftPaymentPanel`의 CDSnapshot→OrderSnapshot 변환 블록에서 `display_id`와 `pos_order_num` 두 필드 전달이 누락됐다.

`resolveReceiptView`의 `topOrderNumber` 계산 경로:
```
snapshot.pos_order_num (number) → "#N"
snapshot.display_id (not null)  → "#N"
fallbackOrderNumber (not empty) → "#N"
                                → null (숨김)
```

CDSnapshot에는 `display_id: 42`, `pos_order_num: 7`이 있지만 `orderSnap` 생성 시 전달되지 않아 모두 undefined → `topOrderNumber = null` → `mini-receipt-order-no` 렌더 중단.

---

## 5. 수정 PR

**PR #498**: https://github.com/CuriocityDevAi/storeport/pull/498
`fix(cd): M0-1129-I — LeftPaymentPanel orderSnap display_id·pos_order_num 누락 수정`

**변경 내용**: `LeftPaymentPanel.tsx` orderSnap 생성 블록에 2행 추가
```diff
+    display_id: snapshot.display_id,
+    pos_order_num: snapshot.pos_order_num,
```

**검증**:
- customer-display unit: 365 all pass ✅
- commerce-core unit: 921 all pass ✅
- receipt-view-model: 15 all pass ✅
- typecheck: clean ✅
- precheck: PASS=5 FAIL=0 ✅

---

## 6. PR CI → main CI 차이 이유 (문 4)

PR CI run 46241945109도 동일 테스트 `cd-pos-sync-v2.spec.ts:153` 실패 확인.
단, 같은 `heavy-mac` job에서 `pos-integration`(DB 연결 오류·(c) flaky)도 동시 실패해
두 실패가 함께 집계됐고, R0-1129-U는 flaky DB 오류로 판단해 APPROVE.

**PR CI는 초록이 아니었다** — CD 실패가 DB 실패에 가려 별도 확인 안 됨.

---

## 7. 재발 방지 제안

`heavy-mac` job에서 `pos-integration`과 `customer-display·e2e`를 분리해 별도 job으로 돌리면, DB flaky와 CD e2e 실패를 독립적으로 식별할 수 있다.
현재는 하나의 heavy-steps action에 묶여 있어 한 step 실패가 다른 step 실패를 가린다.
(워크플로 수정은 M2 몫 — 이번 PR에 포함하지 않음)

---

## 8. docker-smoke 처리

환경 문제(c)이므로 재실행으로 초록 확인 필요.
코드 변경 없음. runner Docker 소켓 복구 후 재실행하면 통과 예상.

---

**작업 완료**: PR #498 생성 · progress push(`feat/M0-1129-I-progress`) · 리포트 작성
**머지**: 미수행 (지시 없음)
