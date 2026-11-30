# POS ↔ 손님 화면(CD) 동기화 — 정답표 (사람용 요약)

**정본 기계 판독 파일**: [`pos-cd-sync.yaml`](./pos-cd-sync.yaml)
**생성**: 2026-11-30 · 작성 근거: `ledger/decision-cd-*.md` · `ledger/decision-kyu-*.md` · `specs/screens/customer-display.md` · `specs/screens/pos-payment-flow.md` + storeport 현재 main 코드 직접 확인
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
        none --> skipped : (자동 — 현재 20s 타이머 · 삭제 예정)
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

| 상태 | 개수 |
|---|---|
| **전체 칸** | **35** |
| 결정됨 | 17 |
| 코드 불일치 | 17 |
| 결정 충돌 | 0 |
| 미정 | 1 |

---

## `코드 불일치` 칸 목록 (우선 수정 대상)

| ID | 무엇과 무엇이 다른가 | 소유 |
|---|---|---|
| `PAY-TEND-QRIS-PRE-01` | QRIS 선택 직후(QR 생성 전) CD 의 Enter phone 버튼이 비활성 (결정: 항상 활성) | M0 · M1 |
| `PAY-PHONE-TYPE-01` | POS 칩이 번호 전체를 점 없이 노출 (결정: 번호 + '…' 점 3개 애니메이션) | M1 |
| `PAY-PHONE-EARN-PRE-BUG-01` | QRIS 결제 webhook 전에 Yes → 결제 완료 후 earned +Rp 0 표시 (결정: 올바른 적립액) | M0 |
| `PAY-PHONE-SKIP-01` | skipped 타이머 3000ms · paid 분기 없음 (결정: 5000ms · paid 후 mini-receipt+재입력 유지) | M0 (M0-1129-G) |
| `PAY-PHONE-ASKAGAIN-01` | Ask again 클릭 시 partial 번호 이어쓰기 미구현 (결정: 이전 입력 번호 미리 채움) | M0 |
| `PAY-PAID-SKIP-01` | paid+skipped 후 5초 지나면 Welcome 으로 가버림 (결정: mini-receipt+재입력 버튼 유지) | M0 (M0-1129-G) |
| `PAY-OCC-EARN-5S-01` | EarnedPanel 의 5초 → finished 서버 트리거 갱신 필요 (deriveCdOccupancy 는 구현됨) | M0 (M0-1129-F) |
| `PAY-OCC-SKIP-5S-01` | skipped 5초 타이머 · paid 분기 갱신 필요 | M0 (M0-1129-G) |
| `PAY-OCC-HANDOVER-PROG-01` | fork#307 Hand over → 즉시 CD 초기화 (결정: in_progress 면 대기) | M1 (M1-1129-G) |
| `PAY-OCC-HANDOVER-FIN-01` | Hand over 버튼이 request-cd-release 호출 안 함 (서버 엔드포인트는 완성) | M1 (M1-1129-G) |
| `PAY-OCC-RESET-ICON-01` | Reset 아이콘 (RotateCcw) 미구현 (서버 release-cd 는 완성) | M1 (M1-1129-G) |
| `PAY-OCC-NEXT-CART-LOCK-01` | Payment 잠금 UI 미구현 | M1 (M1-1129-G) |
| `PAY-OCC-NEXT-CART-UNLOCK-01` | Payment 잠금 해제 UI 미구현 | M1 (M1-1129-G) |
| `PAY-OCC-CHIP-OTHER-01` | POS 가 #2 볼 때 칩에 "#1 · <상태>" 표시 미구현 | M1 (M1-1129-G) |
| `PAY-OCC-CHIP-HANDOVER-01` | Hand over 된 주문 카트 칩 "#1 · Hand over" 미구현 | M1 (M1-1129-G) |
| `PAY-OCC-TIMEOUT-DEL-01` | 20초 자동 Skip 타이머 · 2분 서버 타이머 미삭제 (결정: 타이머 전부 삭제) | M0 (M0-1129-G) |
| `PAY-MISC-NEXT-CUST-DEL-01` | Payment successful 에 "Next customer" 버튼 여전히 존재 (결정: 삭제) | M1 (M1-1129-G) |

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
