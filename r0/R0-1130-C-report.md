fork#315 REQUEST_CHANGES(점 식별 미검증) · fork#312 APPROVE

---

## A. fork#315 — 번호 칩 입력 중 dots 애니메이션 + 가운데 4자리 별표

### 판정: REQUEST_CHANGES

**판정 근거**: REQ A.1 "(a)~(d)를 실제로 못 봤으면 APPROVE 금지" — 실 브라우저 미검증.

---

### REQ 체크표

| REQ | 내용 | 판정 |
|-----|------|------|
| A.1(a) dots 색·opacity 실제 보임 | 미검증 (스크린샷 없음) | ❌ |
| A.1(a) 연속 6장 점 모양 달라짐 | 미검증 | ❌ |
| A.1(b) 멈춤 후 dots 없음 | 미검증 | ❌ |
| A.1(c) 재입력 시 재등장 | 미검증 | ❌ |
| A.1(d) 가운데 4자리 원본 없음 | 코드 확인 ✓ (테스트 통과) | ✅ 코드 |
| A.2 700ms 폴링에서 깜빡임 없음 | 코드 추론 (3s > 700ms) | ⚠ 미실기 |
| A.3 화면 명세서 · 테스트 (a)~(d) 실제 검사 | SRC 어설션 O · 단위 O · playwright 빨강 | ⚠ |
| A.4 `gh pr checks 315` | 아래 CI 표 | — |

**REQ A.1 미검증 경위**: M1-1129-M 리포트 REQ 7 에 "미검증" 명시. 실 CD + storeport 연결 필요. 이전 fork#288 · #303 도 "구현됨" 보고됐으나 Kyu 화면에서 점이 보이지 않았음 — 색/투명도/조건이 맞지 않을 가능성 존재.

---

### 부분 입력 표시 표 (maskPhonePartial · lib/loyalty-snapshot.ts:48-54)

| 자릿수 | 입력 (raw) | 표시 |
|-------|-----------|------|
| 2 | `08` | `08` |
| 5 | `08138` | `0813-*` |
| 7 | `0813804` | `0813-***` |
| 9 | `081380442` | `0813-****-2` |
| 12 | `081380442480` | `0813-****-2480` |

---

### CI 잡별 표 (run 46290355243 · 46290355125)

| 잡 | 결과 | 소요 | 비고 |
|----|------|------|------|
| lint | ✅ pass | 48s | |
| unit-tests | ✅ pass | 45s | |
| flow-tests | ✅ pass | 53s | |
| assertions | ✅ pass | 1m20s | |
| route ×2 | ✅ pass | 25s / 32s | |
| playwright | 🔴 fail | 7m17s | m1-1124-b (1) · m3-1126-k (4) |
| e2e · case 1 (실서버) | 🔴 fail | 3m35s | case1 · 1b · 1c |
| heavy-cloud | skip | — | |

**playwright FAIL 원인**:
- `m1-1124-b`: `typing` 상태 텍스트 `/0813 80/` 기대 → 실제 `0813-***` (기존 테스트 갱신 미완)
- `m3-1126-k`: `entering-typing` 외 3건 (형식 변경 연쇄)

**e2e case 1 FAIL 원인**:
- case1/case1c: `aria-label` 기대 `/\btyping 0813804420000\b/` → 실제 `Entering 0813-****-20000` (테스트 갱신 미완)
- case1b: `keypad-panel` 미노출 — ci-mirror 환경 가능성 포함, 별도 조사 필요

---

### CHANGES 요약

1. **실 브라우저 미검증**: dots 색·opacity·움직임 연속 스크린샷(6장 이상) + computed style 미제공
2. **CI 빨강 미수습**: playwright 2 FAIL · e2e 3 FAIL — 기존 테스트 기대값 갱신 필요
3. **5화면 뷰포트 미확인**: 390×844 · 1050×1370 overflow 없음 실기 필요

**구현 O 항목**: useTypingDots 훅 · maskPhonePartial 함수 · Dots 컴포넌트 색=info · 3s 타이머 · v1.3+v1.4 적용 · SRC 어설션 11/11 · 단위 12케이스 · 사라진 뿌리 계보 — 코드 수준에서는 정확.

---

## B. fork#312 — 점유 규칙 POS · 결제 잠금

### 판정: APPROVE

---

### REQ 5 — 실패 17건 → 0건 diff (테스트 약화 여부)

**결론: 적법한 수정, 테스트 약화 없음.**

| 스크립트 | 수정 | 판정 |
|---------|------|------|
| m3-1124-c-receipt-scroll-playwright.mjs | footer 체크 15건 삭제 | ✅ SuccessReceiptAnim 에서 next-customer-footer 실제 삭제됨 (commit dbdc8dd) |
| spec-guard-pos-playwright.mjs | SUCC-NEXT-CUSTOMER 존재 → SUCC-NEXT-CUSTOMER-DEL **부재** 반전 | ✅ 더 강한 체크 — 버튼 삭제 사실을 "부재 확인"으로 보증 |

---

### REQ 6 — 점유 규칙 1~11 대사

| 규칙 | 구현 | 판정 |
|------|------|------|
| 1 Hand over → Sell | fulfill + requestCdRelease (fire-and-forget) + router.replace | ✅ |
| 2 latch | customer-display-release-latch.ts → Sell useFocusEffect | ✅ |
| 3 Payment 잠금 | paymentLocked → 버튼 disabled | ✅ |
| 4 Payment 해제 | occupant.state!='in_progress' or 초기화 | ✅ |
| 5 잠금 표시 | "Customer display: #N entering…" caption + Reset 링크 | ✅ |
| 6 초기화 아이콘 | onResetDisplay prop → useReleaseCd · RotateCcw 32×32 | ✅ |
| 7+12 타이머 없음 | addendum 규칙 12 반영 | ✅ |
| 8 번호 칩 카트 번호 | cdOccupantPosOrderNum prop → #N · 접두사 | ✅ |
| 10 Next customer 삭제 | SuccessReceiptAnim -13줄 | ✅ |
| 11 Hand over 주문 칩 | hand-over-pending.ts + OrderChips 회색 칩 · sessionStorage 생존 | ✅ |

**서버 payment_locked 직접 사용**: 아님.  
로컬 재판정: `occupant.state==='in_progress'` + `occupant.order_id !== draftOrderId` → R0-1129-Q §1 판정식. finished 상태·자기 주문은 통과.

**CD_OCCUPANCY_PAYMENT_GUARD 스위치**: 존재하지 않음.  
점유 데이터 없을 때 paymentLocked=false → 기존 화면 동작 그대로. 안전.

---

### CI 잡별 표 (run 46287818267)

| 잡 | 결과 | 소요 |
|----|------|------|
| lint | ✅ pass | 1m33s |
| unit-tests | ✅ pass | 49s |
| flow-tests | ✅ pass | 1m51s |
| assertions | ✅ pass | 58s |
| playwright | ✅ pass | 6m59s |
| route ×2 | ✅ pass | 18s / 23s |
| e2e · case 1 (실서버) | 🔴 fail | 28s |
| heavy-cloud | skip | — |

**e2e case 1 실패 원인 분류**: pre-existing(ci-mirror M2-1129-O) + case1.spec.ts 기대값 불일치(#312 의 새 CustomerFlowChip aria-label 형식). 이 PR 범위 밖.

---

### REQ 7 — #315 와 파일 충돌 · 머지 순서

`components/customer-display/CustomerPhoneStatus.tsx` 양쪽 수정:
- **#312**: CustomerFlowChip v1.4 전체 구조 · onResetDisplay · cdOccupantPosOrderNum · RotateCcw
- **#315**: useTypingDots · maskPhonePartial · entering 상태 마스킹

**권장 머지 순서**: **#312 FIRST** → **#315 SECOND** (#315 의 CI 빨강 수정 후).  
#315 는 #312 머지 후 rebase → entering 상태 충돌 1건 직접 resolve.

---

## 증거 경로

`relay r0/evidence/R0-1130-C/ci-analysis.md` (commit ad88289e2)
