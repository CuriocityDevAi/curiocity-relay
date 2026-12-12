#!/usr/bin/env bash
# M2-1212-F · 계획서 대사표의 파일:줄 근거가 기준 커밋에 있는지 검사 (읽기 전용).
S=${STOREPORT_DIR:-$HOME/projects/storeport}; F=${FORK_DIR:-$HOME/projects/agilo-medusa-pos-fork}
SS=062e467; FS=84e3a7e; pass=0; fail=0
chk() { # repo sha file line needle
  if git -C "$1" show "$2:$3" 2>/dev/null | sed -n "${4}p" | grep -qF -- "$5"; then pass=$((pass+1)); else fail=$((fail+1)); echo "FAIL $3:$4 '$5'"; fi
}
P=components/customer-display/CustomerPhoneStatus.tsx
chk $F $FS $P 152 'Ask phone on display'
chk $F $FS $P 325 'Ask phone on display'
chk $F $FS $P 445 'Ask phone again'
chk $F $FS components/cart/CartSheet.tsx 91 '<CustomerPhoneStatus'
chk $F $FS 'app/checkout/[draftOrderId].tsx' 355 '<CustomerPhoneStatus'
chk $F $FS components/payment/SuccessReceiptAnim.tsx 175 'ask-phone-on-display'
chk $F $FS 'app/checkout/success/[orderId].tsx' 349 '<LinkCustomerSheet'
chk $F $FS 'app/orders/[orderId].tsx' 980 'setLateLinkOpen(true)'
chk $F $FS 'app/orders/[orderId].tsx' 989 '<PhoneEntryButton'
chk $F $FS components/order-chips/OrderChipDetail.tsx 92 'handleAskOnDisplay'
chk $F $FS components/orders/LateLinkCustomerSheet.tsx 246 'late-link-phone-entry'
C=apps/customer-display; B=apps/commerce-core/src
chk $S $SS $C/src/screens/OrderListScreen.tsx 154 'enter-phone-button'
chk $S $SS $C/src/screens/QrisScreen.tsx 271 'qris-enter-phone-button'
chk $S $SS $C/app/index.tsx 533 'cdPhase !== "paid"'
chk $S $SS $C/app/index.tsx 535 'setReceiptToKeypad(true)'
chk $S $SS $C/src/components/cd-sync/KeypadPanel.tsx 166 'loyalty points only'
chk $S $SS $C/src/components/cd-sync/SkippedPanel.tsx 61 'skipped-enter-phone-button'
chk $S $SS $C/src/components/cd-sync/LeftPaymentPanel.tsx 266 'earned'
chk $S $SS $B/modules/register_session/lifecycle.ts 604 'deriveCustomerFlowActions'
chk $S $SS $B/lib/loyalty/snapshot-earn.ts 62 'enabled'
chk $S $SS $B/lib/loyalty/earn.ts 175 'enabled'
echo "anchors pass=$pass fail=$fail"; [ $fail -eq 0 ]
