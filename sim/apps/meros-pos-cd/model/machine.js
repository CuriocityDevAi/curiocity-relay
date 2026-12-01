// AUTO-GENERATED from flow/pos-cd-sync.yaml — 손으로 고치지 말 것
// 생성: node sim/core/model/build-machine.mjs sim/apps/meros-pos-cd

import { setup } from "xstate";
export { EVENT_KO, titleOf, stepTitleOf, kindOf, terminalStates } from "./titles.js";

export const EVENT_NAMES = [
  "SESSION_OPENED",
  "ITEM_ADDED",
  "ITEM_REMOVED",
  "CHECKOUT_OPENED",
  "PHONE_ASKED",
  "TENDER_CASH",
  "TENDER_CARD",
  "TENDER_SPLIT",
  "TENDER_QRIS",
  "CASH_PAID",
  "PAYMENT_FAILED",
  "QR_GENERATED",
  "QRIS_CANCELLED",
  "QRIS_PAID",
  "PHONE_TYPED",
  "PHONE_SKIP",
  "TICK_20S_IDLE",
  "PHONE_OK",
  "PHONE_OK_FIRSTVISIT",
  "PHONE_YES",
  "PHONE_CHANGE",
  "TICK_5S",
  "PHONE_REENTER",
  "HAND_OVER",
  "RESET_ICON_CLICKED",
  "NEXT_CART_PAY_ATTEMPT",
  "PHONE_ASKAGAIN",
  "NEXT_CUSTOMER",
  "CD_RELEASED",
  "RECEIPT_SHOWN",
];

export const machine = setup({
  types: {
    events: {},
    context: {},
  },
}).createMachine({
  id: "pos-cd",
  initial: "idle",
  states: {
    idle: {
      meta: {
        expect: {
          cd_shows: "Welcome (대기)",
          pos_chip: "칩 없음 (Sell 탭)",
          locked: "없음",
          server_saved: "없음",
        },
        spec_refs: [],
      },
      on: {
        SESSION_OPENED: "building_none",
      },
    },

    building_none: {
      meta: {
        expect: {
          cd_shows: "order-list 패널 (Enter phone number 비활성)",
          pos_chip: "Cart·Checkout 화면에서 ① Ask phone · Sell 탭에서는 칩 없음",
          locked: "없음",
          server_saved: "없음",
        },
        spec_refs: ["PAY-BUILD-01"],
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
        spec_refs: ["PAY-BUILD-02"],
        undecided: true,
      },
      on: {},
    },

    tendering_cash_none: {
      meta: {
        expect: {
          cd_shows: "order-list 패널 · Enter phone 활성 (cash/card)",
          pos_chip: "① Ask phone (회색 · pill)",
          locked: "없음",
          server_saved: "없음",
        },
        spec_refs: ["PAY-TEND-CASH-01"],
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
          cd_shows: "order-list 패널 · Enter phone 활성 (card)",
          pos_chip: "① Ask phone (회색 · pill)",
          locked: "없음",
          server_saved: "없음",
        },
        spec_refs: ["PAY-TEND-CARD-01"],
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
          cd_shows: "좌 1/3 remaining · 우 2/3 order-list + Enter phone 활성",
          pos_chip: "① Ask phone (회색 · pill)",
          locked: "없음",
          server_saved: "없음",
        },
        spec_refs: ["PAY-TEND-SPLIT-01"],
      },
      on: {
        PHONE_ASKED: "phone_entering_empty_tender",
        CASH_PAID: "paid_case1_receipt_full",
      },
    },

    tendering_qris_pre: {
      meta: {
        expect: {
          cd_shows: "qris-full placeholder (Preparing…) · Enter phone 활성",
          pos_chip: "① Ask phone (회색 · pill)",
          locked: "없음",
          server_saved: "없음",
        },
        spec_refs: ["PAY-TEND-QRIS-PRE-01"],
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
          cd_shows: "qris-full (큰 QR + 금액 + mini 카트 + Enter phone 활성)",
          pos_chip: "① Ask phone (회색 · pill)",
          locked: "없음",
          server_saved: "qr_string, payment_reference",
        },
        spec_refs: ["PAY-TEND-QRIS-QR-01"],
      },
      on: {
        PHONE_ASKED: "phone_entering_empty_tender",
        QRIS_PAID: "paid_case1_receipt_full",
        QRIS_CANCELLED: "paid_failed_none",
      },
    },

    phone_entering_empty_tender: {
      meta: {
        expect: {
          cd_shows: "keypad 패널 (entering_empty · 입력창 '08')",
          pos_chip: "② Waiting (회색 · '…')",
          locked: "없음",
          server_saved: "phone_entry_open: true · customer_flow.state=entering",
        },
        spec_refs: ["PAY-PHONE-ASK-01", "PAY-PHONE-WAIT-01", "PAY-OCC-TIMEOUT-DEL-01"],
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
          cd_shows: "keypad 패널 (entering_partial · 입력 중 번호)",
          pos_chip: "③ Typing (파랑 · 번호 + '…' 점 3개)",
          locked: "없음",
          server_saved: "phone_partial=현재 입력 번호 (실시간 0.3s 이내)",
        },
        spec_refs: ["PAY-PHONE-TYPE-01", "PAY-PHONE-CHANGE-01"],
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
          cd_shows: "confirm 패널 (기존 · 번호 + 포인트 잔액)",
          pos_chip: "'…' 점 계속 또는 Awaiting confirm",
          locked: "없음",
          server_saved: "phone_partial=번호 전체 · customer_flow.state=confirming",
        },
        spec_refs: ["PAY-PHONE-OK-01"],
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
          cd_shows: "first_visit 패널 (신규 · 번호 + 포인트 잔액)",
          pos_chip: "'…' 점 계속 또는 Awaiting confirm",
          locked: "없음",
          server_saved: "phone_partial=번호 전체 · customer_flow.state=first_visit",
        },
        spec_refs: ["PAY-PHONE-OK-01"],
      },
      on: {
        PHONE_YES: "phone_confirmed_pending",
        PHONE_CHANGE: "phone_entering_partial_tender",
        CASH_PAID: "paid_firstvisit_case2",
        QRIS_PAID: "paid_firstvisit_case2",
      },
    },

    phone_confirmed_pending: {
      meta: {
        expect: {
          cd_shows: "confirmed 유지 · 결제 완료 시 earned 로 전환",
          pos_chip: "④ Done (초록 · 체크) · 결제 완료 후 금액 표시",
          locked: "없음",
          server_saved: "customer_flow.state=confirmed",
        },
        spec_refs: ["PAY-PHONE-CONF-BEFORE-01"],
      },
      on: {
        CASH_PAID: "phone_confirmed_paid_earned_inprog",
        QRIS_PAID: "phone_earned_pre_bug",
        PAYMENT_FAILED: "paid_failed_confirmed",
        QRIS_CANCELLED: "paid_failed_confirmed",
      },
    },

    phone_confirmed_paid_earned_inprog: {
      meta: {
        expect: {
          cd_shows: "earned 패널 (Points earned · 적립액 · 새 잔액) + 좌 1/3 mini 영수증",
          pos_chip: "④ Done (초록 · 체크 · '번호 · +Rp N' · Re-enter)",
          locked: "없음",
          server_saved: "customer_flow.state=confirmed · loyalty_points_earned=N · cd_occupancy=in_progress",
        },
        spec_refs: ["PAY-PHONE-CONF-PAID-01", "PAY-PAID-CONF-01", "PAY-PAID-RECEIPT-01"],
      },
      on: {
        TICK_5S: "earned_finished",
        PHONE_REENTER: "paid_entering_reenter",
        HAND_OVER: "handover_inprog",
        RESET_ICON_CLICKED: "reset_released",
        NEXT_CART_PAY_ATTEMPT: "next_cart_locked",
      },
    },

    phone_earned_pre_bug: {
      meta: {
        expect: {
          cd_shows: "earned 패널 (Points earned · 적립액 · 새 잔액) + 좌 1/3 mini 영수증 (올바른 적립액 · storeport#506)",
          pos_chip: "④ Done (초록 · 체크 · '번호 · +Rp N' · Re-enter)",
          locked: "없음",
          server_saved: "loyalty_points_earned=N (결제 완료 금액 기준)",
        },
        spec_refs: ["PAY-PHONE-EARN-PRE-BUG-01"],
      },
      on: {
        TICK_5S: "earned_finished",
        HAND_OVER: "handover_inprog",
        PHONE_REENTER: "paid_entering_reenter",
        RESET_ICON_CLICKED: "reset_released",
        NEXT_CART_PAY_ATTEMPT: "next_cart_locked",
      },
    },

    earned_finished: {
      meta: {
        expect: {
          cd_shows: "earned 패널 (Points earned · 적립액 · 새 잔액) + 좌 1/3 mini 영수증 (유지)",
          pos_chip: "④ Done (초록 · 체크 · '번호 · +Rp N' · Re-enter)",
          locked: "없음 (Hand over 차단 해제)",
          server_saved: "cd_occupancy_state=finished",
        },
        spec_refs: ["PAY-OCC-EARN-5S-01"],
      },
      on: {
        HAND_OVER: "handover_finished",
        NEXT_CART_PAY_ATTEMPT: "next_cart_unlocked",
        RESET_ICON_CLICKED: "reset_released",
        PHONE_REENTER: "paid_entering_reenter",
      },
    },

    phone_skipped_inprog_tender: {
      meta: {
        expect: {
          cd_shows: "skipped 패널 (5초 · 재입력 버튼)",
          pos_chip: "⑤ Skipped + Ask again",
          locked: "없음",
          server_saved: "customer_flow.state=skipped · cd_occupancy=in_progress (5초 이내)",
        },
        spec_refs: ["PAY-PHONE-SKIP-01"],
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
          pos_chip: "⑤ Skipped + Ask again",
          locked: "없음",
          server_saved: "cd_occupancy_state=finished",
        },
        spec_refs: ["PAY-OCC-SKIP-5S-01"],
      },
      on: {
        PHONE_ASKAGAIN: "phone_entering_partial_tender",
        CASH_PAID: "paid_skipped_finished",
        QRIS_PAID: "paid_skipped_finished",
      },
    },

    paid_case1_receipt_full: {
      meta: {
        expect: {
          cd_shows: "receipt-full (영수증 전체) → payment-complete → 3초 뒤 keypad sheet",
          pos_chip: "① Ask phone (회색 · pill)",
          locked: "없음",
          server_saved: "payment_phase=paid",
        },
        spec_refs: ["PAY-PAID-CASE1-01", "PAY-PAID-RECEIPT-01"],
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
          cd_shows: "좌 1/3 mini 영수증 · 우 2/3 entering keypad 유지",
          pos_chip: "③ Typing (파랑 · 번호 + '…' 점 3개)",
          locked: "없음",
          server_saved: "payment_phase=paid · customer_flow.state 유지",
        },
        spec_refs: ["PAY-PAID-CASE2-01"],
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
          cd_shows: "좌 1/3 mini 영수증 · 우 2/3 confirm 패널 유지",
          pos_chip: "Awaiting confirm",
          locked: "없음",
          server_saved: "payment_phase=paid · customer_flow.state=confirming",
        },
        spec_refs: ["PAY-PAID-CASE2-01", "PAY-PHONE-OK-01"],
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
          cd_shows: "좌 1/3 mini 영수증 · 우 2/3 first_visit 유지",
          pos_chip: "Awaiting confirm",
          locked: "없음",
          server_saved: "payment_phase=paid · customer_flow.state=first_visit",
        },
        spec_refs: ["PAY-PAID-CASE2-01", "PAY-PHONE-OK-01"],
      },
      on: {
        PHONE_YES: "phone_confirmed_paid_earned_inprog",
        PHONE_CHANGE: "paid_entering_case2",
        HAND_OVER: "handover_inprog",
      },
    },

    paid_entering: {
      meta: {
        expect: {
          cd_shows: "좌 1/3 mini 영수증 · 우 2/3 keypad entering_empty",
          pos_chip: "② Waiting (회색 · '…')",
          locked: "없음",
          server_saved: "phone_entry_open=true · customer_flow.state=entering",
        },
        spec_refs: ["PAY-PAID-CASE1-01", "PAY-PHONE-ASK-01"],
      },
      on: {
        PHONE_TYPED: "paid_entering_case2",
        PHONE_SKIP: "paid_skipped_inprog",
        HAND_OVER: "handover_inprog",
      },
    },

    paid_entering_reenter: {
      meta: {
        expect: {
          cd_shows: "좌 1/3 mini 영수증 · 우 2/3 entering keypad 유지 (이전 번호 미리 채움)",
          pos_chip: "③ Typing (파랑 · 번호 + '…' 점 3개)",
          locked: "없음",
          server_saved: "customer_flow.state=entering · phone_partial=이전 번호 (customer_phone 보존)",
        },
        spec_refs: ["PAY-PHONE-REENTER-01"],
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
          cd_shows: "skipped 패널 (5초 · 재입력 버튼)",
          pos_chip: "⑤ Skipped + Ask again",
          locked: "없음",
          server_saved: "cd_occupancy_state=in_progress (5초 이내)",
        },
        spec_refs: ["PAY-PHONE-SKIP-01"],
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
          cd_shows: "mini-receipt + Enter phone number 재입력 버튼 (Welcome 금지)",
          pos_chip: "⑤ Skipped + Ask again",
          locked: "없음",
          server_saved: "cd_occupancy_state=finished (mini-receipt 유지)",
        },
        spec_refs: ["PAY-PAID-SKIP-01", "PAY-OCC-SKIP-5S-01"],
      },
      on: {
        HAND_OVER: "handover_finished",
        PHONE_ASKAGAIN: "paid_entering_askagain",
        NEXT_CART_PAY_ATTEMPT: "next_cart_unlocked",
        NEXT_CUSTOMER: "next_customer_wait",
      },
    },

    paid_entering_askagain: {
      meta: {
        expect: {
          cd_shows: "keypad (이전 partial 복원 · 없으면 '08')",
          pos_chip: "② Waiting (회색 · '…') 또는 ③ Typing (파랑 · 번호 + '…' 점 3개)",
          locked: "없음",
          server_saved: "customer_flow.state=entering · phone_partial=이전 partial 복원",
        },
        spec_refs: ["PAY-PHONE-ASKAGAIN-01"],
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
          cd_shows: "failed 패널 (결제 실패 메시지) (earned 대신)",
          pos_chip: "⑤ Skipped + Ask again 또는 별도 fail 상태",
          locked: "없음",
          server_saved: "payment_phase=failed",
        },
        spec_refs: ["PAY-PAID-FAIL-01"],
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
          cd_shows: "failed 패널 (결제 실패 메시지)",
          pos_chip: "별도 fail 상태",
          locked: "없음",
          server_saved: "payment_phase=failed",
        },
        spec_refs: ["PAY-PAID-FAIL-01"],
      },
      on: {
        HAND_OVER: "handover_finished",
        RESET_ICON_CLICKED: "reset_released",
        NEXT_CUSTOMER: "next_customer_wait",
      },
    },

    handover_inprog: {
      meta: {
        expect: {
          cd_shows: "earned 패널 (Points earned · 적립액 · 새 잔액) + 좌 1/3 mini 영수증 또는 현재 상태 유지 (강제 초기화 없음)",
          pos_chip: "회색 '#N · Hand over' (카트 칩 줄)",
          locked: "다음 카트 Payment 잠금 유지 (CD 점유 중)",
          server_saved: "cd_release_requested_at=now · cd_released_at=null · fulfilled=true",
        },
        spec_refs: ["PAY-OCC-HANDOVER-PROG-01", "PAY-OCC-CHIP-HANDOVER-01"],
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
          pos_chip: "무관",
          locked: "없음",
          server_saved: "cd_released_at=now",
        },
        spec_refs: ["PAY-OCC-HANDOVER-FIN-01"],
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
          server_saved: "cd_released_at=now · 주문(fulfillment) 자체는 건드리지 않음",
        },
        spec_refs: ["PAY-OCC-RESET-ICON-01"],
      },
      on: {
        NEXT_CUSTOMER: "next_customer_wait",
      },
    },

    next_cart_locked: {
      meta: {
        expect: {
          cd_shows: "CD 는 이전 손님(#1) 화면 유지",
          pos_chip: "⑥ Busy (노랑 · 자물쇠 · '#1 · 입력 중…')",
          locked: "Payment 버튼 비활성 · 캡션 '손님 화면: #1 번호 입력 중' + 초기화 아이콘",
          server_saved: "payment_locked=true · cd_occupant.pos_order_num=1",
        },
        spec_refs: ["PAY-OCC-NEXT-CART-LOCK-01", "PAY-OCC-CHIP-OTHER-01"],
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
        spec_refs: ["PAY-OCC-NEXT-CART-UNLOCK-01"],
      },
      on: {
        NEXT_CUSTOMER: "next_customer_wait",
      },
    },

    next_customer_wait: {
      meta: {
        expect: {
          cd_shows: "CD 는 이전 손님(#1) 화면 유지 또는 Welcome",
          pos_chip: "Sell 탭 (칩 없음)",
          locked: "없음",
          server_saved: "'Next customer' 버튼 삭제됨 (Hand over + Done + Reset 아이콘으로 대체)",
        },
        spec_refs: ["PAY-MISC-NEXT-CUST-DEL-01"],
        terminal: true,
      },
      type: "final",
    },
  },
});

export const posCdMachine = machine;
export default machine;
