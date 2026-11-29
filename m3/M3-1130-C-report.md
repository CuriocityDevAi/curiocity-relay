fork#318 REQUEST_CHANGES · fork#319 REQUEST_CHANGES · fork#320 REQUEST_CHANGES

# M3-1130-C 착지 보고

착지 시각: 2026-11-30 (약 02:00 WIB)
리뷰어: M3 (눈 전용 · 코드 수정 없음)
GitHub 코멘트: fork#318 / fork#319 / fork#320 각 PR에 COMMENT 제출 (자기 PR 리뷰 제한으로 REQUEST_CHANGES API 불가 → COMMENT 대신)

---

## 실 브라우저 검증 현황

**전 항목 미검증** — M3 세션은 실 브라우저 UI 테스트 환경 없음.
- 네트워크 요청 본문 로그: 미검증
- CD Enter phone 활성화 스크린샷: 미검증
- QRIS 대기 1초 간격 실측: 미검증
- 영수증 전체 스크린샷 / 프린터 출력 덤프: 미검증
- 증거 폴더 `relay m3/evidence/M3-1130-C/`: 미생성 (실 브라우저 없음)

---

## CI 잡별 표 — fork#318

| 잡 | 결과 | 비고 |
|---|---|---|
| e2e · case 1 (실서버) | FAIL | **ci-mirror** — `case1c-existing-customer.spec.ts:49` master(run 46294276278)에도 동일 실패 |
| lint | FAIL | BottomSheet.tsx `react-hooks/immutability` (80 warnings + 1 error). PR #318 미접촉 파일. #319 같은 베이스에서 lint PASS → flaky 의심. 재실행 증명 필요 |
| assertions | PASS | |
| flow-tests | PASS | |
| playwright | PASS | |
| unit-tests | PASS | |
| heavy-cloud | skip | |
| route | PASS | |

**ci-mirror 근거**: master 최근 CI run 46294276278(e2e-cd-pos workflow) `case1c-existing-customer.spec.ts:49 earned-panel 미노출` 동일 실패 확인.

---

## CI 잡별 표 — fork#319

| 잡 | 결과 | 비고 |
|---|---|---|
| e2e · case 1 (실서버) | FAIL | **ci-mirror** — 위와 동일 |
| playwright | FAIL | **PR #319 직접 원인** — `m3-1125-d-qris-qr-on-pos-playwright.mjs` SRC4: `setInterval(checkStatus, 10_000)` 체크가 1_000으로 변경된 코드와 불일치. master(run 46282738337)에서 PASS 확인 |
| assertions | PASS | |
| flow-tests | PASS | |
| lint | PASS | |
| unit-tests | PASS | |
| heavy-cloud | skip | |
| route | PASS | |

**실패 위치**: `scripts/m3-1125-d-qris-qr-on-pos-playwright.mjs:SRC4`
```
check('10s 폴링', /setInterval\(checkStatus,\s*10_000\)/.test(qrisSrc));
```
단위 테스트(`__tests__/m3-1125-d-qris-qr-on-pos.test.ts`)는 1_000으로 갱신됐으나 playwright 하네스는 미수정.

---

## CI 잡별 표 — fork#320

| 잡 | 결과 | 비고 |
|---|---|---|
| assertions | FAIL | **PR #320 직접 원인** — `m2-1105-m-receipt-escpos-assertions.mjs` `(2e) Order #42 노출` 실패. master(run 46282738337)에서 PASS 확인 |
| playwright | skip | |
| flow-tests | PASS | |
| unit-tests | PASS | |
| lint | PASS | |
| heavy-cloud | skip | |
| route | PASS | |

**실패 원인**: `fixtures/pos-receipt-response.json`에 `pos_order_num` 필드 없음 → `forkReceiptToArgs`에서 `order_display_id=null`로 전달 → storeport Queue/Order 미노출 → "Order #42" 체크 실패.
수정 방법: fixture에 `pos_order_num: 42` 추가, 또는 assertions `(2e)` 주석/체크 갱신.

---

## 판정 상세

### fork#318 — REQUEST_CHANGES 상당

**사유**:
1. lint FAIL: 원인 불명확 (flaky 가능 — 재실행 증명 미제출)
2. 실 브라우저 미검증: M3-1125-M Q1 결정 번복에 따른 부작용(빈 QR 화면 재등장) 미확인
3. 직접 미확인 → 규정상 APPROVE 불가

**Q1 결정 번복 이유**: M3-1125-M Q1의 원래 이유 = "QRIS 탭 선택 즉시 payment_qris emit 시 CD가 Generate QR 전에 빈 QR 화면으로 넘어감" → 이를 방지하기 위해 checkout_review 유지. PR #318은 "CD Enter phone 활성화가 tender.method===qris 조건이므로 QR 화면 이동 조건과 별개"라고 주장하나 실 브라우저 증거 없음.

**단위 테스트(m3-1125-m) 갱신 적절**: PASS 5건. 코드 로직 자체는 명확하고 간결.

### fork#319 — REQUEST_CHANGES 상당

**사유**:
1. playwright FAIL (m3-1125-d SRC4): PR #319 직접 원인. `scripts/m3-1125-d-qris-qr-on-pos-playwright.mjs` 미수정.
2. 실 브라우저 미검증: 1초 간격 실측, 이탈 후 중지, 승인 모의 1~2초 전환 미확인

**코드 품질**: AppState 인라인 체크 방식 — 단순하고 cleanup 패턴 기존 유지. 로직 자체는 올바름.

### fork#320 — REQUEST_CHANGES 상당

**사유**:
1. assertions FAIL (m2-1105-m): PR #320 직접 원인. fixture `pos_order_num` 미설정.
2. 실 브라우저 미검증: 프린터 출력 덤프, 영수증 스크린샷 없음

**주문 특정 수단 검토**:
`#N`은 계산대 세션마다 1부터 리셋 → 동일 번호 중복 발생 가능. 하지만 Receipt No.(`R-YYMMDD-NNNN`)와 `PIM-26B…`(`order_custom_display_id`)가 영수증에 고유하게 유지되어 환불·검색 가능. 단, Orders 목록에서 `#N`만 표시되면 같은 번호끼리 구별 불가 — 별도 확인 필요.

---

## 충돌 파일 표 (fork#318 · #319 · #320 × fork#312 · #315 · #316)

| PR-A | PR-B | 충돌 파일 |
|---|---|---|
| fork#318 | fork#312 | `app/checkout/tender-cash/[draftOrderId].tsx` |
| fork#319 | fork#312 | `app/checkout/tender-qris/[draftOrderId].tsx` |
| fork#316 | fork#312 | `app/checkout/[draftOrderId].tsx` |
| fork#316 | fork#315 | `components/customer-display/CustomerPhoneStatus.tsx` |
| fork#318 | fork#316 | 없음 |
| fork#319 | fork#316 | 없음 |
| fork#320 | 모두 | `lib/printer/receipt-escpos.ts` · `components/receipt/ReceiptCard.tsx` — 충돌 없음 |

---

## 권장 머지 순서

| 순서 | PR | 이유 |
|---|---|---|
| 1 | fork#316 (M3-1129-N+M3-1130-B) | lint 정리 먼저 — #318 lint 실패 원인 제거 가능성 |
| 2 | fork#315 (M1-1129-L) | 독립적 · 충돌 적음 |
| 3 | fork#318 (B1) | CI 수정 후 — lint 초록 확인 필요 |
| 4 | fork#319 (B5) | playwright 하네스 수정 후 |
| 5 | fork#320 (B6) | assertions fixture 수정 후 |
| 6 | fork#312 (M1-1129-H) | 최대 파일 수 · 위 PR 머지 후 충돌 해소 |

**주의**: fork#319와 #320은 현재 CI 실패(PR 직접 원인) 있음 → 수정 없이 머지 금지.

---

## 미완료 사항

- 실 브라우저 검증 전 항목: Kyu 직접 확인 또는 M1 재검증 필요
- fork#318 lint 플레이크 여부: 재실행 초록 증명 미제출
- 증거 스크린샷/로그 첨부 없음
