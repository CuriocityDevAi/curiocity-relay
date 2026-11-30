// MEROS POS↔CD 경로의 한국어 제목·단계 제목·종류 분류.
//
// 코어는 제품 무관. 이 파일만 바꾸면 다른 제품(CareAgent · Wing · Todoboss)에
// 쓰이는 공용 코어는 그대로 남는다.
//
// kind 분류 규칙(설계심 단계 카드에 색으로 구분):
//   - exception  = 결제 실패가 섞인 경로
//   - cancel     = QRIS 취소 · 리셋 아이콘 (되돌리기) 이 섞인 경로
//   - timeout    = TICK_20S_IDLE (무입력 20초)
//   - skip       = 손님이 Skip 한 경로
//   - happy      = 그 외(기본 판매 성공 흐름)

export const EVENT_KO = {
  SESSION_OPENED: "시작",
  ITEM_ADDED: "상품",
  ITEM_REMOVED: "상품제거",
  CHECKOUT_OPENED: "체크아웃",
  TENDER_CASH: "현금",
  TENDER_CARD: "카드",
  TENDER_SPLIT: "나눠결제",
  TENDER_QRIS: "QRIS",
  QR_GENERATED: "QR생성",
  PHONE_ASKED: "번호묻기",
  PHONE_TYPED: "번호입력",
  PHONE_OK: "OK",
  PHONE_OK_FIRSTVISIT: "OK(신규)",
  PHONE_YES: "Yes",
  PHONE_SKIP: "Skip",
  PHONE_CHANGE: "번호수정",
  PHONE_REENTER: "Re-enter",
  PHONE_ASKAGAIN: "Ask again",
  CASH_PAID: "현금결제완료",
  QRIS_PAID: "QRIS결제완료",
  QRIS_CANCELLED: "QRIS취소",
  PAYMENT_FAILED: "결제실패",
  RECEIPT_SHOWN: "영수증",
  HAND_OVER: "Hand over",
  CD_RELEASED: "CD해제",
  RESET_ICON_CLICKED: "리셋아이콘",
  NEXT_CUSTOMER: "다음손님",
  NEXT_CART_PAY_ATTEMPT: "#2결제시도",
  TICK_5S: "5초",
  TICK_20S_IDLE: "20초무입력",
};

export function titleOf(events) {
  return events.map((e) => EVENT_KO[e] || e).join(" → ");
}

export function stepTitleOf(event /* , i, events */) {
  return EVENT_KO[event] || event;
}

export function kindOf(events) {
  const set = new Set(events);
  if (set.has("PAYMENT_FAILED")) return "exception";
  if (set.has("QRIS_CANCELLED") || set.has("RESET_ICON_CLICKED")) return "cancel";
  if (set.has("TICK_20S_IDLE")) return "timeout";
  if (set.has("PHONE_SKIP")) return "skip";
  return "happy";
}

export const terminalStates = ["next_customer_wait"];
