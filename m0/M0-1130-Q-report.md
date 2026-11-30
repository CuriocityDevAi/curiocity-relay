정답표 초안 · 칸 35개 · 결정됨 17 · 코드 불일치 17 · 결정 충돌 0 · 미정 1

## 작업 결과

**생성 파일** (브랜치 `m0/M0-1130-Q-pos-cd-sync-spec` · 커밋 `54cfa775e`):
- `specs/flows/pos-cd-sync.yaml` — 기계 판독 정답표 (35칸)
- `specs/flows/pos-cd-sync.md` — 사람용 요약 (stateDiagram · 불일치 목록 · 2부 범위 · 결정 파일 색인)
- `specs/INDEX.md` — flows/ 절 추가

**근거 출처**: `ledger/decision-cd-pos-sync-{flow,design,v2,v3,v4}-20261125~26.md` · `decision-cd-occupancy-20261129*.md` · `decision-kyu-basic-flow-20261129*.md` · `decision-kyu-cd-realtime-20261130-0000.md` · `specs/screens/{customer-display,pos-payment-flow}.md` + storeport `lifecycle.ts` · `service.ts` · `cd-screen-selector.ts` 직접 확인

---

## 칸 목록 (그룹별)

### A. Building phase (2칸)
- `PAY-BUILD-01` 결정됨 — Sell/Cart/Checkout 에서 CD order-list · Enter phone 비활성
- `PAY-BUILD-02` **미정** — Cart/Checkout 에서 캐셔 Ask 클릭 시 building phase 에서 CD 가 무엇을 보여야 하는지 명세 없음

### B. Tendering phase (5칸)
- `PAY-TEND-CASH-01` 결정됨 — Cash tendering · CD order-list + Enter phone 활성
- `PAY-TEND-CARD-01` 결정됨 — Card tendering · Cash 와 동일
- `PAY-TEND-SPLIT-01` 결정됨 — Split tender · CD 좌 1/3 남은 금액
- `PAY-TEND-QRIS-PRE-01` **코드 불일치** — QRIS 선택 직후(QR 생성 전) Enter phone 비활성 버그 (2026-11-30 00:16 실기 B1 확인)
- `PAY-TEND-QRIS-QR-01` 결정됨 — QRIS QR 생성 후 CD qris-full + Enter phone 활성

### C. Phone entry flow (11칸)
- `PAY-PHONE-ASK-01` 결정됨 — Ask phone → CD keypad (08 미리 채움)
- `PAY-PHONE-WAIT-01` 결정됨 — entering_empty → POS chip: Waiting
- `PAY-PHONE-TYPE-01` **코드 불일치** — 입력 중 POS 칩 번호 전체 노출 · 점(…) 없음 (2026-11-29 실기 B7)
- `PAY-PHONE-OK-01` 결정됨 — OK → confirm/first_visit 패널
- `PAY-PHONE-CHANGE-01` 결정됨 — 번호 수정 → keypad (이전 번호 유지)
- `PAY-PHONE-CONF-PAID-01` 결정됨 — paid + Yes → earned 패널
- `PAY-PHONE-CONF-BEFORE-01` 결정됨 — pending payment + Yes → 결제 완료 후 earned
- `PAY-PHONE-EARN-PRE-BUG-01` **코드 불일치** — QRIS webhook 전 Yes → earned Rp 0 버그 (2026-11-29 실기 B3)
- `PAY-PHONE-SKIP-01` **코드 불일치** — skipped 타이머 3000ms (결정: 5000ms) · paid 분기 없음
- `PAY-PHONE-REENTER-01` 결정됨 — Re-enter → keypad (이전 번호 보존)
- `PAY-PHONE-ASKAGAIN-01` **코드 불일치** — Ask again 시 partial 이어쓰기 미구현

### D. Paid phase (6칸)
- `PAY-PAID-CASE1-01` 결정됨 — paid+none → receipt-full → 3s → receipt-mini + keypad (경우 1)
- `PAY-PAID-CASE2-01` 결정됨 — paid+entering → mini-receipt + 우 패널 유지 (경우 2)
- `PAY-PAID-CONF-01` 결정됨 — paid+confirmed → earned 패널
- `PAY-PAID-SKIP-01` **코드 불일치** — paid+skipped 5초 후 Welcome 으로 가버림 (결정: mini-receipt+재입력 유지)
- `PAY-PAID-FAIL-01` 결정됨 — failed+confirmed → failed 패널
- `PAY-PAID-RECEIPT-01` 결정됨 — CD 영수증 = POS 영수증 (11-26 머지 완료)

### E. Occupancy / 다중 손님 (10칸)
- `PAY-OCC-EARN-5S-01` **코드 불일치** — EarnedPanel 5초 → finished 트리거 갱신 필요 (deriveCdOccupancy 는 구현됨)
- `PAY-OCC-SKIP-5S-01` **코드 불일치** — skipped 5초 → finished + paid 분기 갱신 필요
- `PAY-OCC-HANDOVER-PROG-01` **코드 불일치** — fork#307: Hand over → 즉시 CD 초기화 (결정: in_progress 면 대기)
- `PAY-OCC-HANDOVER-FIN-01` **코드 불일치** — Hand over 버튼이 request-cd-release 호출 안 함
- `PAY-OCC-RESET-ICON-01` **코드 불일치** — Reset 아이콘 미구현 (서버 release-cd 는 완성)
- `PAY-OCC-NEXT-CART-LOCK-01` **코드 불일치** — Payment 잠금 UI 미구현
- `PAY-OCC-NEXT-CART-UNLOCK-01` **코드 불일치** — Payment 잠금 해제 UI 미구현
- `PAY-OCC-CHIP-OTHER-01` **코드 불일치** — POS #2 화면에서 칩에 "#1·<상태>" 표시 미구현
- `PAY-OCC-CHIP-HANDOVER-01` **코드 불일치** — 카트 칩 "#1·Hand over" 미구현
- `PAY-OCC-TIMEOUT-DEL-01` **코드 불일치** — 20초 자동 Skip 타이머 · 2분 서버 타이머 미삭제

### F. 기타 (1칸)
- `PAY-MISC-NEXT-CUST-DEL-01` **코드 불일치** — Payment successful "Next customer" 버튼 여전히 존재 (2026-11-30 실기 B9)

---

## 2부(Part 2)로 이월한 범위

45분 상한으로 아래 케이스를 이번 초안에 포함하지 않았다:
K2 (released 후 재입력 거절) · K3 (카트 #2·#3 동시 종료 순서) · K4 (Hand over 뒤 돌아온 손님) · View order→Done 흐름 · Pre-order/Delivery Done 버튼 · Split 완납 → 영수증 전환

---

## 다음 허브가 알아야 할 것

1. **코드 불일치 17칸의 절반 이상이 M1-1129-G 한 라운드**에 묶여 있다 (fork POS 쪽: Reset 아이콘 · Payment 잠금 UI · 칩 점유 표시 · Hand over release-cd 호출 · Next customer 삭제). 이 라운드가 착지되면 불일치 수가 크게 줄어든다.
2. **서버 쪽(M0) 미완** 2가지: EarnedPanel 5초→finished 트리거(M0-1129-F) · skipped 5초+paid 분기+타이머 삭제(M0-1129-G). 이 두 가지는 POS fork 작업과 독립적으로 진행 가능하다.
3. **QRIS Enter phone 비활성 버그** (PAY-TEND-QRIS-PRE-01 · B1 11-30)는 M1-1129-B 에서 고쳐야 한다는 결정이 있지만 2026-11-30 00:16 실기에서 여전히 재현됨 — M1 에서 확인 필요.
4. **QRIS confirm-before-payment → Rp 0 버그** (PAY-PHONE-EARN-PRE-BUG-01 · B3)는 로열티 계산 타이밍 문제로 서버 로직 수정이 필요하다. 별도 발부 권장.
5. **PAY-BUILD-02 미정 1칸**은 Kyu 에게 질문이 필요하다: Cart/Checkout 에서 캐셔가 Ask phone 을 누르면 CD 가 무엇을 보여야 하는지 (building phase에서 phone entry 허용 여부).
