// POS ↔ CD 싱크 상태 기계 (XState v5 · M0-1130-S · M0-1130-T 에서 adapter 분리)
//
// 설계서 (specs/flows/pos-cd-sync.yaml · 35칸) 의 "결정됨" 34 칸을 상태 트리에
// 옮긴다. PAY-BUILD-02 는 meta.undecided=true 로 자리만 둔다.
//
// 각 상태 meta:
//   - expect = { cd_shows, pos_chip, locked, server_saved } (yaml 'expect' 그대로)
//   - cells = ["PAY-...-01"] (이 상태가 실현하는 설계서 칸 id 들)
//   - undecided?: true (미정 칸)
//   - codeDiffers?: "..." (설계서와 코드가 다를 때 · 현재 yaml 상 전부 결정됨 → 0건)
//
// 이벤트는 EVENTS.md 확정본 사용. 자세한 매핑은 그 문서.

import { setup, createMachine } from "xstate";
// 설계심(코어)이 경로 지도를 만들 때 쓰는 제품 특화 라벨·분류는 여기서 한꺼번에 재노출.
export { EVENT_KO, titleOf, stepTitleOf, kindOf, terminalStates } from "./titles.js";

// 설계서 expect 를 짧게 쓰기 위한 상수.
const CD = {
  orderListInactive: "order-list 패널 (Enter phone number 비활성)",
  orderListEnterCash: "order-list 패널 · Enter phone 활성 (cash/card)",
  orderListEnterCard: "order-list 패널 · Enter phone 활성 (card)",
  orderListSplit: "좌 1/3 remaining · 우 2/3 order-list + Enter phone 활성",
  qrisPrePlaceholder: "qris-full placeholder (Preparing…) · Enter phone 활성",
  qrisFullWithQr: "qris-full (큰 QR + 금액 + mini 카트 + Enter phone 활성)",
  keypadEmpty: "keypad 패널 (entering_empty · 입력창 '08')",
  keypadPartial: "keypad 패널 (entering_partial · 입력 중 번호)",
  firstVisit: "first_visit 패널 (신규 · 번호 + 포인트 잔액)",
  confirming: "confirm 패널 (기존 · 번호 + 포인트 잔액)",
  earnedFull: "earned 패널 (Points earned · 적립액 · 새 잔액) + 좌 1/3 mini 영수증",
  skippedPanel5s: "skipped 패널 (5초 · 재입력 버튼)",
  skippedReceipt: "mini-receipt + Enter phone number 재입력 버튼",
  failedPanel: "failed 패널 (결제 실패 메시지)",
  receiptFull: "receipt-full (영수증 전체) → payment-complete → 3초 뒤 keypad sheet",
  miniReceiptKeypad: "좌 1/3 mini 영수증 · 우 2/3 keypad 유지",
  miniReceiptConfirm: "좌 1/3 mini 영수증 · 우 2/3 confirm 패널 유지",
  miniReceiptFirstVisit: "좌 1/3 mini 영수증 · 우 2/3 first_visit 유지",
  miniReceiptEntering: "좌 1/3 mini 영수증 · 우 2/3 entering keypad 유지",
  holdForOccupant: "CD 는 이전 손님(#1) 화면 유지",
};

const CHIP = {
  none: "칩 없음 (Sell 탭)",
  askPhone: "① Ask phone (회색 · pill)",
  waiting: "② Waiting (회색 · '…')",
  typing: "③ Typing (파랑 · 번호 + '…' 점 3개)",
  done: "④ Done (초록 · 체크 · '번호 · +Rp N' · Re-enter)",
  doneBeforePaid: "④ Done (초록 · 체크) · 결제 완료 후 금액 표시",
  skipped: "⑤ Skipped + Ask again",
  busyOther: "⑥ Busy (노랑 · 자물쇠 · '#1 · 입력 중…')",
  confirmPending: "'…' 점 계속 또는 Awaiting confirm",
  irrelevant: "무관",
};

// ────────────────────────────────────────────────────────────────────────
//  이벤트 목록 (EVENTS.md 확정본)
// ────────────────────────────────────────────────────────────────────────
export const EVENT_NAMES = [
  "SESSION_OPENED",
  "ITEM_ADDED",
  "ITEM_REMOVED",
  "CHECKOUT_OPENED",
  "TENDER_CASH",
  "TENDER_CARD",
  "TENDER_SPLIT",
  "TENDER_QRIS",
  "QR_GENERATED",
  "PHONE_ASKED",
  "PHONE_TYPED",
  "PHONE_OK",
  "PHONE_OK_FIRSTVISIT",
  "PHONE_YES",
  "PHONE_SKIP",
  "PHONE_CHANGE",
  "PHONE_REENTER",
  "PHONE_ASKAGAIN",
  "CASH_PAID",
  "QRIS_PAID",
  "QRIS_CANCELLED",
  "PAYMENT_FAILED",
  "RECEIPT_SHOWN",
  "HAND_OVER",
  "CD_RELEASED",
  "RESET_ICON_CLICKED",
  "NEXT_CUSTOMER",
  "NEXT_CART_PAY_ATTEMPT",
  "TICK_5S",
  "TICK_20S_IDLE",
];

// ────────────────────────────────────────────────────────────────────────
//  상태 기계
// ────────────────────────────────────────────────────────────────────────
export const posCdMachine = setup({
  types: {
    events: {},
    context: {},
  },
}).createMachine({
  id: "pos-cd",
  initial: "idle",
  states: {
    // ── 세션 전
    idle: {
      meta: {
        expect: {
          cd_shows: "Welcome (대기)",
          pos_chip: CHIP.none,
          locked: "없음",
          server_saved: "없음",
        },
        cells: [],
      },
      on: {
        SESSION_OPENED: "building_none",
      },
    },

    // ── A. Building
    building_none: {
      meta: {
        expect: {
          cd_shows: CD.orderListInactive,
          pos_chip:
            "Cart·Checkout 화면에서 ① Ask phone · Sell 탭에서는 칩 없음",
          locked: "없음",
          server_saved: "없음",
        },
        cells: ["PAY-BUILD-01"],
      },
      on: {
        ITEM_ADDED: "building_none",
        ITEM_REMOVED: "building_none",
        CHECKOUT_OPENED: "building_none",
        PHONE_ASKED: "building_entering_undecided",
        TENDER_CASH: "tendering_cash_none",
        TENDER_CARD: "tendering_card_none",
        TENDER_SPLIT: "tendering_split_none",
        TENDER_QRIS: "tendering_qris_pre",
      },
    },

    building_entering_undecided: {
      meta: {
        expect: {
          cd_shows: "미정",
          pos_chip: "미정",
          locked: "없음",
          server_saved: "미정",
        },
        cells: ["PAY-BUILD-02"],
        undecided: true,
      },
      // 결정 안 됨 — 전이를 내지 않음 (막다른 자리). Kyu 승인 후 M1 가 채움.
      on: {},
    },

    // ── B. Tendering (flow=none)
    tendering_cash_none: {
      meta: {
        expect: {
          cd_shows: CD.orderListEnterCash,
          pos_chip: CHIP.askPhone,
          locked: "없음",
          server_saved: "없음",
        },
        cells: ["PAY-TEND-CASH-01"],
      },
      on: {
        PHONE_ASKED: "phone_entering_empty_tender",
        CASH_PAID: "paid_case1_receipt_full",
        PAYMENT_FAILED: "paid_failed_none",
      },
    },
    tendering_card_none: {
      meta: {
        expect: {
          cd_shows: CD.orderListEnterCard,
          pos_chip: CHIP.askPhone,
          locked: "없음",
          server_saved: "없음",
        },
        cells: ["PAY-TEND-CARD-01"],
      },
      on: {
        PHONE_ASKED: "phone_entering_empty_tender",
        CASH_PAID: "paid_case1_receipt_full",
        PAYMENT_FAILED: "paid_failed_none",
      },
    },
    tendering_split_none: {
      meta: {
        expect: {
          cd_shows: CD.orderListSplit,
          pos_chip: CHIP.askPhone,
          locked: "없음",
          server_saved: "없음",
        },
        cells: ["PAY-TEND-SPLIT-01"],
      },
      on: {
        PHONE_ASKED: "phone_entering_empty_tender",
        CASH_PAID: "paid_case1_receipt_full",
      },
    },
    tendering_qris_pre: {
      meta: {
        expect: {
          cd_shows: CD.qrisPrePlaceholder,
          pos_chip: CHIP.askPhone,
          locked: "없음",
          server_saved: "없음",
        },
        cells: ["PAY-TEND-QRIS-PRE-01"],
      },
      on: {
        PHONE_ASKED: "phone_entering_empty_tender",
        QR_GENERATED: "tendering_qris_qr",
        QRIS_CANCELLED: "paid_failed_none",
      },
    },
    tendering_qris_qr: {
      meta: {
        expect: {
          cd_shows: CD.qrisFullWithQr,
          pos_chip: CHIP.askPhone,
          locked: "없음",
          server_saved: "qr_string, payment_reference",
        },
        cells: ["PAY-TEND-QRIS-QR-01"],
      },
      on: {
        PHONE_ASKED: "phone_entering_empty_tender",
        QRIS_PAID: "paid_case1_receipt_full",
        QRIS_CANCELLED: "paid_failed_none",
      },
    },

    // ── C. Phone entry (tendering phase)
    phone_entering_empty_tender: {
      meta: {
        expect: {
          cd_shows: CD.keypadEmpty,
          pos_chip: CHIP.waiting,
          locked: "없음",
          server_saved: "phone_entry_open: true · customer_flow.state=entering",
        },
        // PAY-OCC-TIMEOUT-DEL-01: 20초 무입력에 키패드가 열린 채 아무 변화 없음.
        //   self-loop TICK_20S_IDLE 로 구현됨 → 이 상태의 '아무것도 안 함'
        //   속성 자체가 그 칸의 expect 다.
        cells: ["PAY-PHONE-ASK-01", "PAY-PHONE-WAIT-01", "PAY-OCC-TIMEOUT-DEL-01"],
      },
      on: {
        PHONE_TYPED: "phone_entering_partial_tender",
        PHONE_SKIP: "phone_skipped_inprog_tender",
        TICK_20S_IDLE: "phone_entering_empty_tender",
        CASH_PAID: "paid_entering_case2",
        QRIS_PAID: "paid_entering_case2",
      },
    },
    phone_entering_partial_tender: {
      meta: {
        expect: {
          cd_shows: CD.keypadPartial,
          pos_chip: CHIP.typing,
          locked: "없음",
          server_saved: "phone_partial=현재 입력 번호 (실시간 0.3s 이내)",
        },
        // PAY-PHONE-CHANGE-01: '번호 수정' 후 keypad 에 이전 번호 미리 채움 →
        //   결과 상태는 phone_entering_partial_tender 와 동일한 '키패드 + 번호
        //   채워진' 상태. 전이 PHONE_CHANGE 가 이 상태로 돌아오면 그 칸의 expect
        //   를 실현한다.
        cells: ["PAY-PHONE-TYPE-01", "PAY-PHONE-CHANGE-01"],
      },
      on: {
        PHONE_TYPED: "phone_entering_partial_tender",
        PHONE_OK: "phone_confirming_tender",
        PHONE_OK_FIRSTVISIT: "phone_first_visit_tender",
        PHONE_SKIP: "phone_skipped_inprog_tender",
        CASH_PAID: "paid_entering_case2",
        QRIS_PAID: "paid_entering_case2",
        TICK_20S_IDLE: "phone_entering_partial_tender",
      },
    },
    phone_confirming_tender: {
      meta: {
        expect: {
          cd_shows: CD.confirming,
          pos_chip: CHIP.confirmPending,
          locked: "없음",
          server_saved:
            "phone_partial=번호 전체 · customer_flow.state=confirming",
        },
        cells: ["PAY-PHONE-OK-01"],
      },
      on: {
        PHONE_YES: "phone_confirmed_pending",
        PHONE_CHANGE: "phone_entering_partial_tender",
        CASH_PAID: "paid_confirming_case2",
        QRIS_PAID: "paid_confirming_case2",
      },
    },
    phone_first_visit_tender: {
      meta: {
        expect: {
          cd_shows: CD.firstVisit,
          pos_chip: CHIP.confirmPending,
          locked: "없음",
          server_saved:
            "phone_partial=번호 전체 · customer_flow.state=first_visit",
        },
        cells: ["PAY-PHONE-OK-01"],
      },
      on: {
        PHONE_YES: "phone_confirmed_pending",
        PHONE_CHANGE: "phone_entering_partial_tender",
        CASH_PAID: "paid_firstvisit_case2",
        QRIS_PAID: "paid_firstvisit_case2",
      },
    },

    // 번호 확정 (Yes) · 결제 아직
    phone_confirmed_pending: {
      meta: {
        expect: {
          cd_shows: "confirmed 유지 · 결제 완료 시 earned 로 전환",
          pos_chip: CHIP.doneBeforePaid,
          locked: "없음",
          server_saved: "customer_flow.state=confirmed",
        },
        cells: ["PAY-PHONE-CONF-BEFORE-01"],
      },
      on: {
        CASH_PAID: "phone_confirmed_paid_earned_inprog",
        QRIS_PAID: "phone_earned_pre_bug",
        PAYMENT_FAILED: "paid_failed_confirmed",
        QRIS_CANCELLED: "paid_failed_confirmed",
      },
    },

    // 번호 확정 + 결제 완료 (earned · 5초 전 in_progress)
    phone_confirmed_paid_earned_inprog: {
      meta: {
        expect: {
          cd_shows: CD.earnedFull,
          pos_chip: CHIP.done,
          locked: "없음",
          server_saved:
            "customer_flow.state=confirmed · loyalty_points_earned=N · cd_occupancy=in_progress",
        },
        cells: [
          "PAY-PHONE-CONF-PAID-01",
          "PAY-PAID-CONF-01",
          "PAY-PAID-RECEIPT-01",
        ],
      },
      on: {
        TICK_5S: "earned_finished",
        PHONE_REENTER: "paid_entering_reenter",
        HAND_OVER: "handover_inprog",
        RESET_ICON_CLICKED: "reset_released",
        NEXT_CART_PAY_ATTEMPT: "next_cart_locked",
      },
    },

    // QRIS pre-confirm 버그 분기 (fix 후 earned 올바르게 적립)
    phone_earned_pre_bug: {
      meta: {
        expect: {
          cd_shows: CD.earnedFull + " (올바른 적립액 · storeport#506)",
          pos_chip: CHIP.done,
          locked: "없음",
          server_saved: "loyalty_points_earned=N (결제 완료 금액 기준)",
        },
        cells: ["PAY-PHONE-EARN-PRE-BUG-01"],
      },
      on: {
        TICK_5S: "earned_finished",
        HAND_OVER: "handover_inprog",
        PHONE_REENTER: "paid_entering_reenter",
        RESET_ICON_CLICKED: "reset_released",
        NEXT_CART_PAY_ATTEMPT: "next_cart_locked",
      },
    },

    // earned 5초 경과
    earned_finished: {
      meta: {
        expect: {
          cd_shows: CD.earnedFull + " (유지)",
          pos_chip: CHIP.done,
          locked: "없음 (Hand over 차단 해제)",
          server_saved: "cd_occupancy_state=finished",
        },
        cells: ["PAY-OCC-EARN-5S-01"],
      },
      on: {
        HAND_OVER: "handover_finished",
        NEXT_CART_PAY_ATTEMPT: "next_cart_unlocked",
        RESET_ICON_CLICKED: "reset_released",
        PHONE_REENTER: "paid_entering_reenter",
      },
    },

    // Skip · tendering 중 (5초 전)
    phone_skipped_inprog_tender: {
      meta: {
        expect: {
          cd_shows: CD.skippedPanel5s,
          pos_chip: CHIP.skipped,
          locked: "없음",
          server_saved:
            "customer_flow.state=skipped · cd_occupancy=in_progress (5초 이내)",
        },
        cells: ["PAY-PHONE-SKIP-01"],
      },
      on: {
        PHONE_ASKAGAIN: "phone_entering_partial_tender",
        CASH_PAID: "paid_skipped_inprog",
        QRIS_PAID: "paid_skipped_inprog",
        TICK_5S: "phone_skipped_finished_tender",
      },
    },
    phone_skipped_finished_tender: {
      meta: {
        expect: {
          cd_shows: "order-list 복귀 (아직 tendering)",
          pos_chip: CHIP.skipped,
          locked: "없음",
          server_saved: "cd_occupancy_state=finished",
        },
        cells: ["PAY-OCC-SKIP-5S-01"],
      },
      on: {
        PHONE_ASKAGAIN: "phone_entering_partial_tender",
        CASH_PAID: "paid_skipped_finished",
        QRIS_PAID: "paid_skipped_finished",
      },
    },

    // ── D. Paid phase
    paid_case1_receipt_full: {
      meta: {
        expect: {
          cd_shows: CD.receiptFull,
          pos_chip: CHIP.askPhone,
          locked: "없음",
          server_saved: "payment_phase=paid",
        },
        cells: ["PAY-PAID-CASE1-01", "PAY-PAID-RECEIPT-01"],
      },
      on: {
        PHONE_ASKED: "paid_entering",
        HAND_OVER: "handover_finished",
        RESET_ICON_CLICKED: "reset_released",
        NEXT_CART_PAY_ATTEMPT: "next_cart_unlocked",
        NEXT_CUSTOMER: "next_customer_wait",
      },
    },
    paid_entering_case2: {
      meta: {
        expect: {
          cd_shows: CD.miniReceiptEntering,
          pos_chip: CHIP.typing,
          locked: "없음",
          server_saved: "payment_phase=paid · customer_flow.state 유지",
        },
        cells: ["PAY-PAID-CASE2-01"],
      },
      on: {
        PHONE_TYPED: "paid_entering_case2",
        PHONE_OK: "paid_confirming_case2",
        PHONE_OK_FIRSTVISIT: "paid_firstvisit_case2",
        PHONE_SKIP: "paid_skipped_inprog",
        HAND_OVER: "handover_inprog",
        RESET_ICON_CLICKED: "reset_released",
        NEXT_CART_PAY_ATTEMPT: "next_cart_locked",
      },
    },
    paid_confirming_case2: {
      meta: {
        expect: {
          cd_shows: CD.miniReceiptConfirm,
          pos_chip: "Awaiting confirm",
          locked: "없음",
          server_saved: "payment_phase=paid · customer_flow.state=confirming",
        },
        cells: ["PAY-PAID-CASE2-01", "PAY-PHONE-OK-01"],
      },
      on: {
        PHONE_YES: "phone_confirmed_paid_earned_inprog",
        PHONE_CHANGE: "paid_entering_case2",
        HAND_OVER: "handover_inprog",
      },
    },
    paid_firstvisit_case2: {
      meta: {
        expect: {
          cd_shows: CD.miniReceiptFirstVisit,
          pos_chip: "Awaiting confirm",
          locked: "없음",
          server_saved: "payment_phase=paid · customer_flow.state=first_visit",
        },
        cells: ["PAY-PAID-CASE2-01", "PAY-PHONE-OK-01"],
      },
      on: {
        PHONE_YES: "phone_confirmed_paid_earned_inprog",
        PHONE_CHANGE: "paid_entering_case2",
        HAND_OVER: "handover_inprog",
      },
    },
    paid_entering: {
      // Paid case1 에서 ASK_PHONE 으로 키패드 슬라이드-인 후 손님이 입력 시작 전.
      meta: {
        expect: {
          cd_shows: "좌 1/3 mini 영수증 · 우 2/3 keypad entering_empty",
          pos_chip: CHIP.waiting,
          locked: "없음",
          server_saved: "phone_entry_open=true · customer_flow.state=entering",
        },
        cells: ["PAY-PAID-CASE1-01", "PAY-PHONE-ASK-01"],
      },
      on: {
        PHONE_TYPED: "paid_entering_case2",
        PHONE_SKIP: "paid_skipped_inprog",
        HAND_OVER: "handover_inprog",
      },
    },
    paid_entering_reenter: {
      // Re-enter 후 이전 번호가 채워진 상태 (확인됨 → entering).
      meta: {
        expect: {
          cd_shows: CD.miniReceiptEntering + " (이전 번호 미리 채움)",
          pos_chip: CHIP.typing,
          locked: "없음",
          server_saved:
            "customer_flow.state=entering · phone_partial=이전 번호 (customer_phone 보존)",
        },
        cells: ["PAY-PHONE-REENTER-01"],
      },
      on: {
        PHONE_OK: "paid_confirming_case2",
        PHONE_SKIP: "paid_skipped_inprog",
        PHONE_TYPED: "paid_entering_case2",
      },
    },
    paid_skipped_inprog: {
      meta: {
        expect: {
          cd_shows: CD.skippedPanel5s,
          pos_chip: CHIP.skipped,
          locked: "없음",
          server_saved: "cd_occupancy_state=in_progress (5초 이내)",
        },
        cells: ["PAY-PHONE-SKIP-01"],
      },
      on: {
        TICK_5S: "paid_skipped_finished",
        HAND_OVER: "handover_inprog",
        PHONE_ASKAGAIN: "paid_entering_askagain",
      },
    },
    paid_skipped_finished: {
      meta: {
        expect: {
          cd_shows: CD.skippedReceipt + " (Welcome 금지)",
          pos_chip: CHIP.skipped,
          locked: "없음",
          server_saved: "cd_occupancy_state=finished (mini-receipt 유지)",
        },
        cells: ["PAY-PAID-SKIP-01", "PAY-OCC-SKIP-5S-01"],
      },
      on: {
        HAND_OVER: "handover_finished",
        PHONE_ASKAGAIN: "paid_entering_askagain",
        NEXT_CART_PAY_ATTEMPT: "next_cart_unlocked",
        NEXT_CUSTOMER: "next_customer_wait",
      },
    },
    paid_entering_askagain: {
      // Ask again (skipped → entering) · 이전 partial 복원
      meta: {
        expect: {
          cd_shows:
            "keypad (이전 partial 복원 · 없으면 '08')",
          pos_chip: CHIP.waiting + " 또는 " + CHIP.typing,
          locked: "없음",
          server_saved:
            "customer_flow.state=entering · phone_partial=이전 partial 복원",
        },
        cells: ["PAY-PHONE-ASKAGAIN-01"],
      },
      on: {
        PHONE_TYPED: "paid_entering_case2",
        PHONE_OK: "paid_confirming_case2",
        PHONE_SKIP: "paid_skipped_inprog",
      },
    },
    paid_failed_confirmed: {
      meta: {
        expect: {
          cd_shows: CD.failedPanel + " (earned 대신)",
          pos_chip: CHIP.skipped + " 또는 별도 fail 상태",
          locked: "없음",
          server_saved: "payment_phase=failed",
        },
        cells: ["PAY-PAID-FAIL-01"],
      },
      on: {
        HAND_OVER: "handover_finished",
        RESET_ICON_CLICKED: "reset_released",
        NEXT_CUSTOMER: "next_customer_wait",
      },
    },
    paid_failed_none: {
      meta: {
        expect: {
          cd_shows: CD.failedPanel,
          pos_chip: "별도 fail 상태",
          locked: "없음",
          server_saved: "payment_phase=failed",
        },
        cells: ["PAY-PAID-FAIL-01"],
      },
      on: {
        HAND_OVER: "handover_finished",
        RESET_ICON_CLICKED: "reset_released",
        NEXT_CUSTOMER: "next_customer_wait",
      },
    },

    // ── E. Occupancy · Hand over · Lock
    handover_inprog: {
      meta: {
        expect: {
          cd_shows: CD.earnedFull + " 또는 현재 상태 유지 (강제 초기화 없음)",
          pos_chip: "회색 '#N · Hand over' (카트 칩 줄)",
          locked: "다음 카트 Payment 잠금 유지 (CD 점유 중)",
          server_saved:
            "cd_release_requested_at=now · cd_released_at=null · fulfilled=true",
        },
        cells: ["PAY-OCC-HANDOVER-PROG-01", "PAY-OCC-CHIP-HANDOVER-01"],
      },
      on: {
        TICK_5S: "handover_finished",
        CD_RELEASED: "next_customer_wait",
        NEXT_CART_PAY_ATTEMPT: "next_cart_locked",
      },
    },
    handover_finished: {
      meta: {
        expect: {
          cd_shows: "CD 즉시 초기화 (Welcome 또는 다음 카트 화면)",
          pos_chip: CHIP.irrelevant,
          locked: "없음",
          server_saved: "cd_released_at=now",
        },
        cells: ["PAY-OCC-HANDOVER-FIN-01"],
      },
      on: {
        NEXT_CUSTOMER: "next_customer_wait",
        CD_RELEASED: "next_customer_wait",
      },
    },
    reset_released: {
      meta: {
        expect: {
          cd_shows: "CD 즉시 초기화",
          pos_chip: "초기화 아이콘 사라짐 또는 ① 복귀",
          locked: "없음",
          server_saved:
            "cd_released_at=now · 주문(fulfillment) 자체는 건드리지 않음",
        },
        cells: ["PAY-OCC-RESET-ICON-01"],
      },
      on: {
        NEXT_CUSTOMER: "next_customer_wait",
      },
    },
    next_cart_locked: {
      meta: {
        expect: {
          cd_shows: CD.holdForOccupant,
          pos_chip: CHIP.busyOther,
          locked:
            "Payment 버튼 비활성 · 캡션 '손님 화면: #1 번호 입력 중' + 초기화 아이콘",
          server_saved: "payment_locked=true · cd_occupant.pos_order_num=1",
        },
        cells: ["PAY-OCC-NEXT-CART-LOCK-01", "PAY-OCC-CHIP-OTHER-01"],
      },
      on: {
        TICK_5S: "next_cart_unlocked",
        RESET_ICON_CLICKED: "next_cart_unlocked",
      },
    },
    next_cart_unlocked: {
      meta: {
        expect: {
          cd_shows: "CD #1 → 해제 → #2 화면 전환",
          pos_chip: "#2 ① Ask phone",
          locked: "Payment 버튼 활성화",
          server_saved: "cd_released_at=now · payment_locked=false",
        },
        cells: ["PAY-OCC-NEXT-CART-UNLOCK-01"],
      },
      on: {
        NEXT_CUSTOMER: "next_customer_wait",
      },
    },

    // ── F. Terminal — 다음 손님 대기 (경로 종료 노드)
    next_customer_wait: {
      meta: {
        expect: {
          cd_shows: CD.holdForOccupant + " 또는 Welcome",
          pos_chip: "Sell 탭 (칩 없음)",
          locked: "없음",
          server_saved:
            "'Next customer' 버튼 삭제됨 (Hand over + Done + Reset 아이콘으로 대체)",
        },
        cells: ["PAY-MISC-NEXT-CUST-DEL-01"],
        terminal: true,
      },
      type: "final",
    },
  },
});

// 코어 CLI 는 `mod.machine` 으로만 불러 쓰므로 공용 이름으로도 재노출.
export const machine = posCdMachine;

export default posCdMachine;
