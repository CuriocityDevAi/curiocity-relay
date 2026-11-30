# POS ↔ 손님 화면(CD) 동기화 — 정답표 (사람용 요약)

**정본 기계 판독 파일**: [`pos-cd-sync.yaml`](./pos-cd-sync.yaml)
**생성**: 2026-11-30 · 작성 근거: `ledger/decision-cd-*.md` · `ledger/decision-kyu-*.md` · `specs/screens/customer-display.md` · `specs/screens/pos-payment-flow.md` + storeport 현재 main 코드 직접 확인
**갱신**: 2026-11-30 M2-1130-Q — storeport main (85968530) + fork master (dee2713) 기준 재검증 · 17칸 코드 불일치 → 결정됨
**업데이트 절차**: Kyu 가 `kyu_decision` 칸을 채우거나 코드가 변경될 때마다 YAML 과 이 파일을 동시 갱신. 일회용 아님.

---

## 상태 그림 (mermaid stateDiagram)

```mermaid
stateDiagram-v2
    [*] --> Building : POS 에서 상품 담기 시작
    Building --> Tendering : 결제수단 선택 (Cash/Card/QRIS/Split)
    Tendering --> Paid : 결제 완료
    Tendering --> Failed : 결제 실패/취소
    Paid --> NextCustomer : Hand over 완료 + CD 초기화
    NextCustomer --> Building : 새 상품 담기
    Failed --> Building : POS Sell 복귀

    state CD_Flow {
        [*] --> none
        none --> entering_empty : Ask phone / Enter phone 버튼
        entering_empty --> entering_partial : 숫자 입력
        entering_partial --> first_visit : OK (신규 고객)
        entering_partial --> confirming : OK (기존 고객)
        first_visit --> confirming : Continue
        confirming --> confirmed : 맞아요(Yes)
        confirming --> entering_partial : 번호 수정
        confirmed --> entering_partial : Re-enter (캐셔)
        entering_partial --> skipped : Skip
        none --> skipped : (자동 타이머 삭제됨 · storeport#509)
        skipped --> entering_empty : Ask again (캐셔) 또는 재입력 버튼
        confirmed --> [*] : Points earned → 5초 → finished
        skipped --> [*] : 5초 → finished
    }

    state CD_Occupancy {
        occ_none --> occ_in_progress : entering/confirming/earned<5s/skipped<5s
        occ_in_progress --> occ_finished : earned≥5s OR skipped≥5s
        occ_finished --> occ_released : cd_released_at 세팅
        occ_released --> occ_none : 다음 카트 or Welcome
    }
```

---

## 칸 수 요약

| 상태 | 개수 | 비고 |
|---|---|---|
| **전체 칸** | **35** | |
| 결정됨 | 34 | M2-1130-Q 재검증으로 17칸 추가 |
| 코드 불일치 | 0 | M2-1130-Q 에서 17칸 전부 결정됨으로 갱신 |
| 결정 충돌 | 0 | |
| 미정 | 1 | PAY-BUILD-02 (building phase phone entry 허용 여부) |

**M2-1130-Q 재검증**: storeport#503·#506·#508·#509·#512 + fork#312·#315·#318·#323 overnight 머지로 17칸 전부 구현됨 확인.

---

## `코드 불일치` 칸 목록

없음 — M2-1130-Q 재검증으로 전부 결정됨 처리됨 (2026-11-30).

**이전 17칸 → 결정됨 전환 근거**:
- storeport#509: 20초 자동 Skip 타이머 · 2분 서버 타이머 삭제 (PAY-OCC-TIMEOUT-DEL-01, PAY-PHONE-SKIP-01, PAY-PAID-SKIP-01, PAY-OCC-SKIP-5S-01)
- storeport#508: initialDigits Ask again 이어쓰기 (PAY-PHONE-ASKAGAIN-01)
- storeport#506: pre-confirm loyalty 계산 fix (PAY-PHONE-EARN-PRE-BUG-01)
- storeport#503: payment_locked 자동 해제 (PAY-OCC-NEXT-CART-UNLOCK-01)
- fork#318: QRIS 탭 → payment_qris 시그널 → CD Enter phone 활성 (PAY-TEND-QRIS-PRE-01)
- fork#315: maskPhonePartial + Typing dots 3s (PAY-PHONE-TYPE-01)
- fork#312: Hand over + requestCdRelease + RotateCcw + paymentLocked + hand_over_pending 칩 (PAY-OCC-HANDOVER-PROG/FIN-01, PAY-OCC-RESET-ICON-01, PAY-OCC-NEXT-CART-LOCK-01, PAY-OCC-CHIP-OTHER-01, PAY-OCC-CHIP-HANDOVER-01, PAY-MISC-NEXT-CUST-DEL-01)
- server deriveCdOccupancy + finalizeReleaseRequestsForRegister: PAY-OCC-EARN-5S-01

---

## `미정` 칸 목록 (Kyu 결정 필요)

| ID | 미정 이유 |
|---|---|
| `PAY-BUILD-02` | Cart/Checkout 화면에서 캐셔가 POS 칩 Ask phone 을 클릭하면 (building phase) CD 가 무엇을 보여줘야 하는지 명세 없음. `specs/screens/customer-display.md` 의 레이아웃 테이블에 `building + flow≠none` 행이 없음. |

---

## 2부(Part 2) 범위 — 이번 초안에서 제외

범위 상한(45분)으로 아래 케이스는 이번 초안에 포함하지 않았다. 다음 갱신 시 추가 권장.

| 범위 | 설명 |
|---|---|
| K2 (PAY-OCC-K2) | Skipped 화면이 다음 손님에게 넘어간(released) 후 재입력 불가 — 서버 거절 케이스 |
| K3 (PAY-OCC-K3) | 카트 #2·#3 동시 진행 중 앞 손님 끝나면 둘 다 Payment 해제 · 순서 |
| K4 (PAY-OCC-K4) | Hand over 뒤 손님이 돌아와 번호 재요청 → 주문 상세 Phone entry (매니저 PIN) |
| View order flow | View order 클릭 후 주문 상세 → Done 흐름 (CD 상태 유지 여부) |
| Pre-order/Delivery Done | Pre-order·Delivery 의 결제 완료 화면에서 Hand over 대신 Done 버튼 |
| Split 완납 후 영수증 | 나눠결제 완납 시 좌 1/3 가 remaining → receipt 로 전환 |

---

## 보조 참고: POS 칩 6상태 요약

| # | 상태 | 조건 | 색 | 버튼 |
|---|---|---|---|---|
| ① | Ask | flow=none | 회색 pill | 칩 전체 클릭 → start_entry |
| ② | Waiting | entering · 숫자 없음 | 회색 + '…' | 없음 |
| ③ | Typing | entering · 숫자 있음 | 파랑 + '…' | 없음 |
| ④ | Done | confirmed | 초록 + 체크 | Re-enter |
| ⑤ | Skipped | skipped/unconfirmed | 회색 | Ask again |
| ⑥ | Busy | locked=true (다른 주문 점유) | 노랑 + 자물쇠 | 없음 (tap 비활성) |

정본 → `specs/screens/pos-payment-flow.md POS-HDR-PHONE`

---

## 주요 결정 파일 색인

| 주제 | 파일 |
|---|---|
| 흐름 기본 설계 | `ledger/decision-cd-pos-sync-flow-20261125.md` |
| 화면 디자인 승인 | `ledger/decision-cd-pos-sync-design-20261125.md` |
| Case 1 2차 실기 | `ledger/decision-cd-pos-sync-v2-20261126.md` |
| Case 1 재실기 | `ledger/decision-cd-pos-sync-v3-20261126.md` |
| QRIS + Phone entry 버튼 | `ledger/decision-cd-pos-sync-v4-20261126.md` |
| QRIS Enter phone 활성 타이밍 | `ledger/decision-qris-phone-ab-20261129.md` |
| 번호 입력 이어쓰기 | `ledger/decision-kyu-basic-flow-20261129-1441.md` |
| 점유 규칙 1~10 | `ledger/decision-cd-occupancy-20261129.md` |
| 점유 규칙 11·12 | `ledger/decision-cd-occupancy-20261129-addendum.md` |
| 점유 규칙 K2~K4 | `ledger/decision-cd-occupancy-20261129-k2k4.md` |
| 실시간 전달 0.3s | `ledger/decision-kyu-cd-realtime-20261130-0000.md` |
| Hand over / Done 버튼 체계 | `ledger/decision-success-buttons-20261129.md` |
| 11-30 최신 실기 버그 목록 | `ledger/decision-kyu-cd-test-20261130-0016.md` |
