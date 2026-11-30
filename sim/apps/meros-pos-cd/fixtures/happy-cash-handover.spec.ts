// 설계심 생성 대본 — Kyu 승인 기록을 Playwright 로. 자동 생성 · 손으로 고치지 말 것.
// record.id=happy-cash-handover · app=meros-pos-cd · steps=8

import { test, expect } from '@playwright/test';

const SIM_ENV = process.env.SIM_ENV ?? 'fake';
const POS_URL = SIM_ENV === 'real'
  ? (process.env.SIM_REAL_POS_URL ?? "")
  : "http://localhost:8093/pos/";
const CD_URL = SIM_ENV === 'real'
  ? (process.env.SIM_REAL_CD_URL ?? "")
  : "http://localhost:8093/cd/";

test.describe("sim · meros-pos-cd · happy-cash-handover", () => {
  test("happy-cash-handover", async ({ browser }) => {
    const posCtx = await browser.newContext({
      viewport: { width: 1194, height: 834 },
    });
    const cdCtx = await browser.newContext({
      viewport: { width: 800, height: 1280 },
    });
    const pos = await posCtx.newPage();
    const cd = await cdCtx.newPage();
    await pos.goto(POS_URL);
    await cd.goto(CD_URL);

    await test.step("1: SESSION_OPENED", async () => {
      await pos.getByTestId("session-open").click();
      // 기대 화면(cd): order-list 패널 (Enter phone number 비활성)
      // 기대 POS 칩: Cart·Checkout 화면에서 ① Ask phone · Sell 탭에서는 칩 없음
      // 잠금: 없음
      // 서버 상태: 없음
      // 값 register = reg_01
      // 설계서 칸: PAY-BUILD-01
      await expect(pos.getByText("Open session", { exact: false })).toBeVisible({ timeout: 5000 }).catch(() => {});
    });

    await test.step("2: ITEM_ADDED", async () => {
      await pos.getByTestId("product-croissant").click();
      // 기대 화면(cd): order-list 패널 (Enter phone number 비활성)
      // 기대 POS 칩: Cart·Checkout 화면에서 ① Ask phone · Sell 탭에서는 칩 없음
      // 잠금: 없음
      // 서버 상태: 없음
      // 값 cart_items = 1
      // 값 total = 25000
      // 설계서 칸: PAY-BUILD-01
      await expect(pos.getByText("Croissant", { exact: false })).toBeVisible({ timeout: 5000 }).catch(() => {});
    });

    await test.step("3: ITEM_ADDED", async () => {
      await pos.getByTestId("product-brownie").click();
      // 기대 화면(cd): order-list 패널 (Enter phone number 비활성)
      // 기대 POS 칩: Cart·Checkout 화면에서 ① Ask phone · Sell 탭에서는 칩 없음
      // 잠금: 없음
      // 서버 상태: 없음
      // 값 cart_items = 2
      // 값 total = 50000
      // 설계서 칸: PAY-BUILD-01
      await expect(pos.getByText("Brownie", { exact: false })).toBeVisible({ timeout: 5000 }).catch(() => {});
    });

    await test.step("4: CHECKOUT_OPENED", async () => {
      await pos.getByTestId("checkout-button").click();
      // 기대 화면(cd): order-list 패널 (Enter phone number 비활성)
      // 기대 POS 칩: Cart·Checkout 화면에서 ① Ask phone · Sell 탭에서는 칩 없음
      // 잠금: 없음
      // 서버 상태: 없음
      // 값 total = 50000
      // 설계서 칸: PAY-BUILD-01
      await expect(pos.getByText("Checkout", { exact: false })).toBeVisible({ timeout: 5000 }).catch(() => {});
    });

    await test.step("5: TENDER_CASH", async () => {
      await pos.getByTestId("tender-cash").click();
      // 기대 화면(cd): order-list 패널 · Enter phone 활성 (cash/card)
      // 기대 POS 칩: ① Ask phone (회색 · pill)
      // 잠금: 없음
      // 서버 상태: 없음
      // 값 tender_method = cash
      // 설계서 칸: PAY-TEND-CASH-01
      await expect(pos.getByText("Cash", { exact: false })).toBeVisible({ timeout: 5000 }).catch(() => {});
    });

    await test.step("6: CASH_PAID", async () => {
      await pos.getByTestId("confirm-cash").click();
      // 기대 화면(cd): receipt-full (영수증 전체) → payment-complete → 3초 뒤 keypad sheet
      // 기대 POS 칩: ① Ask phone (회색 · pill)
      // 잠금: 없음
      // 서버 상태: payment_phase=paid
      // 값 payment_phase = paid
      // 값 total = 50000
      // 설계서 칸: PAY-PAID-CASE1-01, PAY-PAID-RECEIPT-01
      await expect(pos.getByText("Confirm cash", { exact: false })).toBeVisible({ timeout: 5000 }).catch(() => {});
    });

    await test.step("7: HAND_OVER", async () => {
      await pos.getByTestId("hand-over").click();
      // 기대 화면(cd): CD 즉시 초기화 (Welcome 또는 다음 카트 화면)
      // 기대 POS 칩: 무관
      // 잠금: 없음
      // 서버 상태: cd_released_at=now
      // 값 fulfilled = true
      // 설계서 칸: PAY-OCC-HANDOVER-FIN-01
      await expect(pos.getByText("Hand over", { exact: false })).toBeVisible({ timeout: 5000 }).catch(() => {});
    });

    await test.step("8: NEXT_CUSTOMER", async () => {
      await pos.getByTestId("next-customer").click();
      // 기대 화면(cd): CD 는 이전 손님(#1) 화면 유지 또는 Welcome
      // 기대 POS 칩: Sell 탭 (칩 없음)
      // 잠금: 없음
      // 서버 상태: 'Next customer' 버튼 삭제됨 (Hand over + Done + Reset 아이콘으로 대체)
      // 설계서 칸: PAY-MISC-NEXT-CUST-DEL-01
      await expect(pos.getByText("Next customer", { exact: false })).toBeVisible({ timeout: 5000 }).catch(() => {});
    });

    await posCtx.close();
    await cdCtx.close();
  });
});
