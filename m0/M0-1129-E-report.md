DONE

# M0-1129-E · 손님 화면 점유 규칙 — 계획서 + 명세서 개정안

## 산출물
- 계획서: `plans/cd-occupancy-20261129.md` (relay · 신규 · 341 줄)
- 명세서 개정: `specs/screens/customer-display.md` · `pos-payment-flow.md` · `pos-order-detail.md`
- 명세서 PR: **relay#88** — https://github.com/CuriocityDevAi/curiocity-relay/pull/88
- 브랜치: `m0/M0-1129-E` · commit `13aff052e`
- **머지 안 함** (지시 준수). 제품 코드·테스트 수정 0 건.

## 처리 범위 (§[REQ] 1~5 전부)
1. **대사표** — 규칙 1~10 각각에 "지금 동작(파일:줄) / 판정" 표. 핵심 확인 3건:
   - ① 손님 1 입력 중 POS 새 주문 차단은 **현재 없음** (`agilo-medusa-pos-fork/api/hooks/draft-orders.tsx:157` 가 자유롭게 draft 생성). QRIS 만 busy 배너 (`tender-qris/[draftOrderId].tsx:360-384`).
   - ② Hand over·Sell 복귀 시 CD reset 보내는 곳 = **현재 없음 (명시적으로는)**. `app/checkout/success/[orderId].tsx:117-124` useEffect cleanup 이 `setPosScreenHint(null)` 만 호출. fork#307 (미머지) 가 Sell 포커스에서 `customer-flow action=reset` 발사 추가.
   - ③ CD 가 어느 주문을 보여줄지 = `apps/commerce-core/src/modules/register_session/lifecycle.ts:168-203` `pickBestSnapshot` (phone_entry_open > active > paid). Stale 가드 = `isPostSettlementStale` (lifecycle.ts:82-118).
2. **상태 모델 제안** — `cd_occupancy_state ∈ {none, in_progress, finished, released}` · 서버 단일 원천 · 2 신규 컬럼 (`cd_release_requested_at` · `cd_released_at`) · 2 신규 엔드포인트 (`request-cd-release` · `release-cd`) · `pickBestSnapshot` 랭킹 변경 · 타이머 주인 = 서버 시각 (`customer_flow_confirmed_at` · `skipped_at`). API v1.5 draft 포함. 자세히 계획서 §2.
3. **경계 사례 표** — 16건 (E1~E16) 한 줄 기대 동작 · 그중 4건이 규칙끼리 충돌 → **Kyu 결정 필요 (아래 목록)**.
4. **화면 명세서 개정안** — PR #88 에 포함. 변경 행 근거 = `[cd-occ]` 꼬리표 + ledger 파일명.
5. **구현 분할안** — 5 PR (P1 서버 상태 · P2 CD 5s · P3 POS 잠금 UI · P4 Sell release · P5 docs=이번). 머지 순서·안전성 분석 포함. fork#307·relay#85 **둘 다 닫고 새로 열기** 권고 (즉시-reset 설계가 규칙 1 과 충돌).

## Kyu 결정 필요

| # | 질문 (쉬운 말) | 오케 권장안 |
|---|---|---|
| **K1** | `PHONE_ENTRY_ABANDON_MS` (결제 후 2분 동안 번호 입력 반응 없으면 서버가 자동 해제) 유지할지. | **삭제**. 규칙 7 "자동 시간 초과 없음" 과 충돌. 캐셔가 눈으로 보고 초기화 아이콘 누르면 됨. |
| **K2** | 1번 Skip → 5s 뒤 "finished" → #2 Payment 시작 중 1번이 "다시 입력" 누르면 재점유? | **거부**. `cd_released_at` 세팅된 뒤 들어오는 start_entry 는 서버가 거절. 손님 화면 재입력 버튼 밑에 "뒤에서 다음 손님 결제 중" 1줄 안내. |
| **K3** | #2·#3 동시 cart · 1번 끝났을 때 Payment 둘 다 해제? | **둘 다 해제**. CD 는 한 번에 한 손님만 보지만 Payment 는 캐셔 판단. 먼저 결제한 쪽이 CD paid 로 승격, 다른 쪽은 phone_deferred=true (기존 규칙 B). |
| **K4** | Hand over 뒤 released 됐는데 손님이 다시 와서 "번호 넣을게요" → CD 재점유 허용? | **매니저 PIN 경로로만**. Order 상세 → Phone entry 버튼 (M0-1126-M, V4-7) 이미 존재. 자동 재점유는 혼선. |
| **K5** | (원장 미정) "Hand over 안 끝난 주문" 표시 위치. | **카트 칩 줄에 회색 `#1 · Hand over` 칩** (원장 오케 권장). 누르면 그 주문 Payment successful 화면 복귀. 팝업 비권장. **이 라운드에선 명세에 자리만 둠 · 확정 없음** (원장 지시). |

## 구현 PR 분할

| # | 리포 | 브랜치 | 요점 | 선행 |
|---|---|---|---|---|
| **P1** | storeport | `feat/M0-1129-F-cd-occupancy-server` | 서버 상태 모델 · `deriveCdOccupancy` · `pickBestSnapshot` 수정 · 2 신규 엔드포인트 · migrations · v1.5 계약서 | — |
| **P2** | storeport | `feat/M0-1129-G-cd-5s-fixes` | CD Skipped 3→5초 · paid 분기 영수증+재입력 유지 · keypad 20s timeout 삭제 (규칙 7) | P1 |
| **P3** | POS fork | `feat/M1-1129-G-payment-lock-ui` | Payment 잠금 UI + 번호 칩 점유 표시 + 공용 초기화 아이콘 + Next customer 삭제 + Hand over = request-cd-release 호출 | P1 |
| **P4** | POS fork | `feat/M1-1129-H-sell-auto-release` | Sell 포커스에서 "직전 success 주문" 1회 request-cd-release · fork#307 latch 재활용 | P1 + P3 |
| **P5** | relay | `m0/M0-1129-E` (= 이번 PR#88) | 명세+계획서 등재 | — |

## 기존 리허설 영향
- 기대값 변경 (근거 = decision-cd-occupancy-20261129.md):
  - `case1` earned 패널 "≥1s" → **5s 노출** 어설션 조이기.
  - `m3-1129-c-handover` : Hand over 즉시 CD Welcome → **진행 중이면 유지 · 끝난 뒤 Welcome**.
  - `m1-1129-e-success-buttons` : `SUCC-AUTO-RESET-CD` → **`SUCC-AUTO-RELEASE` (request-release + 서버 판정 대기)**.
- 신규 (계획서 §5.4): 9건 — deriveCdOccupancy / pick-best / Skipped-5s / 20s-timeout 삭제 / payment-lock 3결제수단 / reset-cd-icon / sell-release-case2-보존 / E7-two-pending / E16-race-release-pay.

## 상시 조항 ⓒ
- 커밋·push·PR 발의 = 승인 없이 진행 (완료).
- 기술 선택지: 서버 단일 원천(권장) vs 클라이언트 fire-and-forget. 채택 = 서버 단일 원천. 이유 = 재접속·새로고침 시 결정적 복원, race 가드(E16) 필요, Kyu 원장 "서버 단일 원천 권장" 과 일치.
- 멈춤 조건 해당 없음.

## 미확인 (명시)
- 실기 확인 안 함 (계획서 라운드 · 실기 회부 지시 없음).
- `cd_release_requested_at` 세팅 뒤 "Hand over 안 끝난 주문" 칩 노출 세부는 K5 결정 뒤 별도 라운드.

## 상태
- 머지 금지 준수 · /loop·예약 깨우기 미사용 · 커밋 메시지에 느낌표 없음.
