CHANGES

# R0-1129-V 리포트 — fork#312 (M1-1129-H · 점유 규칙 POS P3+P4)

- PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/312
- M1 리포트: `~/projects/curiocity-relay/m1/M1-1129-H-report.md` (M1 자인 "로컬 Playwright 미실행 → 미검증")
- 리뷰 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/312#issuecomment-7256757129

## 결론

**CHANGES.** 코드 구조/UI 토큰/제거 작업은 규칙 1·6·8·11 과 부합하나, (a) M1 이 자인한 실기 미실시 + (b) CI 리허설 `e2e-cd-pos` runs/46242584669 가 **9건 중 6건 RED** — 핵심 Hand over → CD main-screen 전환 자체가 깨짐 + 삭제된 testID 를 쓰는 기존 e2e 미갱신. "머지 즉시 Kyu 가 체감할 변화" 의 첫째 가정(Hand over 뒤 CD 초기화)이 CI 에서 실패.

## 큐 [REQ] 항목별 결과

| REQ | 내용 | 결과 |
|-----|------|------|
| 1 | 로컬 실기 (a)~(g) 스크린샷 쌍 | **미실시** — 리뷰 환경에서 POS+CD 웹+storeport 띄울 안전 폴더 없음(Kyu 실기 폴더 `~/projects/agilo-fork-test` 금지 지시 준수). 50분 예산 내 full-stack bring-up 비현실. |
| 2 | 코드 리뷰 (nextCustomerMutation 제거 · Sell latch 가 phone-entry 중 카트 지우지 않는지 · 잠금 판정 · 색 토큰) | **PASS**. `useNextCustomer`/`clearDraftOrderCustomer` import 는 `app/checkout/success/[orderId].tsx` 에서 완전 삭제. Sell `useFocusEffect` 는 `requestCdRelease.mutate(pendingOrderId)` 만 호출 (로컬 draft 미변경 → fork#307 R0-L 재발 없음). Payment lock 은 서버 `payment_locked` 플래그를 그대로 신뢰 (POS 측 추가 판정 없음 · "다른 주문일 때만" 은 서버 책임). 토큰은 `bg-warning-soft`/`text-warning`/`text-ink-muted`/`border-line`/`border-warning` 만 사용. |
| 3 | 기존 테스트의 삭제·skip·기대값 변경 목록과 원장 근거 | **PASS 1 건 · FAIL 1 건.** `m3-1129-c-handover.spec.ts` 주석 변경은 어설션 동일(**약화 아님**). `__tests__/m2-1119-s-pos-slip-fixes.test.ts` 기대값 변경(`not.toMatch(/testID="next-customer"/)`)은 decision-cd-occupancy 규칙 1·6 근거 OK. 그러나 **`e2e/cd-pos/sequential.spec.ts:79/87`** 가 삭제된 `next-customer` testID 를 그대로 쓰는데 PR 이 함께 안 고침 → CI RED. |
| 4 | 리허설 결과 확인 · 없거나 빨강이면 1회 실행 | **빨강 확정 · 분류 아래.** runs/46242584669 · storeport SHA 78816f65 · 6 failed / 3 passed / 4m 소요. |
| 5 | 서버 결제 가드(CD_OCCUPANCY_PAYMENT_GUARD) 활성화 의견 | **비권장.** 본 PR 머지 + CI 가 안정화된 뒤 스테이징에서 Hand over → main-screen 복귀와 다른 주문 payment-lock 해제를 실측한 뒤 켤 것. 지금 켜면 Hand over 가 release 를 못 하는 상태에서 다음 주문이 영구 잠금될 위험. |

## (a)~(g) 결과 (실기 미실시 · CI 로 간접 판정)

| # | 시나리오 | CI 간접 판정 | 비고 |
|---|---------|------------|------|
| (a) | A 결제 → 번호 입력 중 Hand over → POS Sell · CD 유지 → Confirm → 5초 → 초기화 | **FAIL(추정)** | m3-1129-c-handover.spec.ts:115 가 바로 이 경로 — earned → main-screen 미전환으로 timeout. |
| (b) | 적립 5초 경과 뒤 Hand over → 손님 화면 즉시 초기화 | **FAIL(추정)** | 서버 request-cd-release 가 finished 상태를 즉시 released 로 돌리지 못하거나 CD 폴링이 못 받아옴. |
| (c) | A 입력 중 #2 담기·Checkout → 3종 Payment 비활성 + 안내 + 초기화 → A 끝나면 즉시 활성 | **코드 PASS · 실측 X** | checkout/[draftOrderId].tsx + tender-cash/[draftOrderId].tsx 에 배너 + `payDisabled || paymentLocked` + Cash/Card/QRIS 3탭 isPending 반영. tender-qris 는 QR 폴링 전용이라 lock UI 불필요(설계상 OK). |
| (d) | (c) 상태 초기화 아이콘 → 손님 화면 #2 로 전환 · Payment 활성 · A 그대로 | **코드 PASS · 실측 X** | `onResetDisplay = releaseCd.mutate(registerId)`. 서버 release 의존. |
| (e) | Hand over 없이 Sell 복귀 → 새 카트 시작 → 칩 "#N ·" 가 새 주문에 옛 손님 번호를 "입력 완료"처럼 보이지 않음 | **코드 PASS · 실측 X** | `effectiveOrderNum = cdOccupantPosOrderNum ?? posOrderNum` → POS 가 #2 봐도 "#1 · 입력 중…" 유지. 규칙 8 준수. |
| (f) | Hand over 대기 칩 (결제 완료 + 미인계): 회색 "#N · Hand over" · 눌러 success 화면 · 새로고침 생존 | **부분 FAIL** | 렌더 로직은 OK (`chip-hand-over-pending-*` + success 화면 push). 그러나 `lib/hand-over-pending.ts` 가 모듈 메모리 `let _list` → **POS 새로고침 시 사라짐.** 큐가 "사라지면 CHANGES: 서버/주문 데이터에서 유도" 라고 명시. |
| (g) | 회귀: 기본 흐름 · QRIS · Ask again · View order · Done · Next customer 버튼 없음 · 콘솔 0 | **일부 FAIL** | sequential.spec.ts:79/159/195 · case1c:49 가 전부 fail — 기본/연속 흐름 회귀 의심. Next customer 버튼은 `SuccessReceiptAnim.tsx` 에서 완전 삭제 확인(grep 0건). |

## 바뀐 기대값 목록

| 파일 | 변경 | 원장 근거 |
|------|------|-----------|
| `__tests__/m2-1119-s-pos-slip-fixes.test.ts` | `next-customer*` testID 가 **없음** 을 단정 · `onHandOver`/`useRequestCdRelease` 필수 | decision-cd-occupancy-20261129 규칙 1 · 6 (Next customer 삭제) |
| `e2e/cd-pos/m3-1129-c-handover.spec.ts` | 주석만 변경(타이밍 설명) · 어설션 동일 | decision-cd-occupancy 규칙 1 (Hand over 후 earned 5초 → main-screen) |
| `e2e/cd-pos/m1-1129-e-success-buttons.spec.ts` | **신규** — (1) next-customer count=0 (2) hand-over 가시 (3) reset-customer-display 44pt (4) reset 클릭→main-screen · POS 유지 (5) Hand over → main-screen | decision-cd-occupancy 규칙 1·6 + decision-success-buttons-20261129 |
| `scripts/spec-guard-map.json` | `SUCC-NEXT-CUSTOMER` 삭제 · `SUCC-NEXT-CUSTOMER-DEL` / `SUCC-RESET-CD` / `SUCC-HAND-OVER-PENDING-CHIP` 추가 | 위 두 원장 |

## CI 리허설 결과 (runs/46242584669)

- storeport SHA: 78816f65 · 4분 · 9 테스트 · **6 failed · 3 passed**
- 실패 항목:
  1. `m3-1129-c-handover.spec.ts:56` — line 115 `main-screen` toBeVisible timeout 30s. **(regression: 머지 전환 미작동)**
  2. `m1-1129-e-success-buttons.spec.ts:56` — PR 신규 테스트 자체 fail. reset 또는 Hand over 체인 깨짐.
  3. `case1c-existing-customer.spec.ts:49` — 기존 손님 paid_age>30s earned-panel 유지 깨짐. CD release 오염 추정.
  4. `sequential.spec.ts:79` — line 87 `next-customer` toBeVisible fail. **(결정으로 기대값이 바뀐 미갱신 테스트)**
  5. `sequential.spec.ts:159` — line 176 payOneOrderCash 상류에서 `cash-process` click timeout. **(cascade regression 가능 — paymentLocked 오탐 or setup CD 미초기화)**
  6. `sequential.spec.ts:195` — line 63/197 payOneOrderCash 동일 상류 fail.

분류: 1·2·3·5·6 = 회귀. 4 = 기대값 변경 미반영. 둘 다 PR 범위에서 처리해야 함.

## 보존 요소 확인

- PR 브랜치 커밋/push 금지 — **준수**(리뷰 전용).
- 운영 데이터 변경 금지 — **준수**(읽기만).
- Kyu 실기 폴더 `~/projects/agilo-fork-test` 미사용 — **준수**.
- 리포트는 하브-러너 경로에만 1회 저장 — **준수**(이 파일).

## 상시 조항 ⓒ 적용 기록

- 코멘트/리포트 쓰기는 승인 없이 진행(지시대로).
- 머지 수행 없음. /loop · 예약 깨우기 호출 없음.
- 커밋 메시지에 느낌표 없음(이 작업은 리포 커밋 없음).
- 기술 판단: tender-qris 에 payment_locked 배너 미추가는 **결함 아님** 으로 판정 — QR 폴링 전용 화면이고 결제 실행 트리거는 tender-cash 3탭에 모두 disable 되어 있어 중복이 될 뿐. 이유 3줄: ① Kyu 규칙 3 은 "Payment **버튼** 비활성", 폴링 화면은 결제 **시작** 버튼이 아님. ② QR 발행 이후의 재발행·확인은 이미 진행 중인 거래를 완료하는 보조 동작. ③ tender-cash 쪽 `isPending={createTender.isPending || paymentLocked}` 를 QRIS 패널에도 적용했으므로 실행 진입점은 봉인됨.

## 머지 즉시 Kyu 가 체감할 변화 (코드 기준)

1. Payment successful 화면에서 **Next customer 버튼이 사라진다.** Hand over 큰 버튼 하나 + 헤더의 Reset 아이콘(RotateCcw)·칩만 남음.
2. Hand over 를 누르면 POS 는 Sell 로 가지만, 손님 화면은 입력/적립이 안 끝났으면 **그대로 유지**(이게 CI 에서 실측으로는 깨짐 — regression 1).
3. 결제 중에 앞 손님이 입력 중이면 Checkout/Tender 세 탭 모두에서 **결제 버튼이 회색으로 잠긴다 + "Customer display: #N entering phone…" + Reset 링크.**
4. 번호 칩 prefix 가 "POS 가 보는 주문" 이 아니라 "**CD 가 점유한 주문**" 번호로 표시(규칙 8).
5. 결제 완료 후 Hand over 안 한 주문은 카트 칩 줄에 **회색 "#N · Hand over"** 칩으로 남는다. **POS 새로고침 하면 사라짐**(f 지적).

## 요청 작업 (CHANGES)

1. **(최우선)** `e2e/cd-pos/m3-1129-c-handover.spec.ts` 와 `m1-1129-e-success-buttons.spec.ts` 의 trace.zip 분석. 서버 release 미동작인지 POS 호출 누락인지 분리. storeport P2(earned 5초→finished) 커밋이 리허설에서 실제로 적용됐는지 재확인.
2. `e2e/cd-pos/sequential.spec.ts:79` 를 새 흐름(Hand over) 로 전면 재작성. `next-customer` 참조 전부 제거.
3. `sequential.spec.ts:159` · `195` 의 `payOneOrderCash` cascade 원인 확정. beforeEach 에 명시적 CD release 호출 추가하거나, 테스트가 공유 register_session 를 쓰지 않도록 격리.
4. `lib/hand-over-pending.ts` 를 서버 `paid+unfulfilled` 리스트에서 유도하도록 바꾸거나, 최소한 sessionStorage 로 지속화.
5. 재리허설 PASS 후 Kyu 실기(a)·(c)·(d)·(e) 최소 쌍 스크린샷 첨부 재리뷰.

머지 금지. PR 미머지 유지.
