// sim/apps/meros-pos-cd/__tests__/screen-name.test.js
// M0-1207-S: 화면 이름 판별 단위 테스트
// 판별 근거: testid 또는 URL path prefix (paths[]) → 한국어 이름

import { describe, it, expect } from "vitest";
import { createRequire } from "module";
import { dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const _require = createRequire(import.meta.url);
const actionMap = _require("../build/action-map.json");
const screens = actionMap.screens;

// renderer.js 의 _resolveScreenObj 와 동일한 로직 (테스트용 순수 함수)
function resolveScreen(screens, step) {
  if (!step) return null;
  if (step.screen) {
    const exact = screens.find((x) => x.app === step.app && x.id === step.screen);
    if (exact) return exact;
  }
  if (step.testid) {
    for (const s of screens) {
      if (s.app !== step.app) continue;
      if ((s.non_action_testids || []).includes(step.testid)) return s;
      const walk = (acts) => {
        for (const a of acts) {
          if ((a.testids || []).includes(step.testid)) return true;
          if (Array.isArray(a.children) && walk(a.children)) return true;
        }
        return false;
      };
      if (walk(Array.isArray(s.actions) ? s.actions : [])) return s;
    }
  }
  if (step.screen && step.screen.startsWith("/")) {
    let best = null, bestLen = 0;
    for (const s of screens) {
      if (s.app !== step.app) continue;
      for (const p of (s.paths || [])) {
        if (typeof p === "string" && step.screen.startsWith(p) && p.length > bestLen) {
          best = s;
          bestLen = p.length;
        }
      }
    }
    if (best) return best;
  }
  return null;
}

function screenName(step) {
  const s = resolveScreen(screens, step);
  return s ? s.name : null;
}

// ─── 한국어 이름 전수 ────────────────────────────────────────────────────────
describe("화면 이름 · 한국어 전수", () => {
  for (const s of screens) {
    it(`${s.id}: 한국어 이름 존재 · 영어 대문자 단독 금지`, () => {
      expect(s.name, `${s.id} name 없음`).toBeTruthy();
      expect(/^[A-Z][A-Z ]+$/.test(s.name), `${s.id} = "${s.name}" 영어 대문자 ID`).toBe(false);
    });
  }
});

// ─── POS 화면: testid 판별 ───────────────────────────────────────────────────
describe("POS 화면 · testid 판별", () => {
  it("sell-top-bar → 판매 (pos.initial 아님)", () => {
    const name = screenName({ app: "pos", testid: "sell-top-bar" });
    expect(name).toBe("판매");
  });
  it("meros-logo-wordmark → 초기 화면", () => {
    expect(screenName({ app: "pos", testid: "meros-logo-wordmark" })).toBe("초기 화면");
  });
  it("product-list → 판매", () => {
    expect(screenName({ app: "pos", testid: "product-list" })).toBe("판매");
  });
  it("product-detail-add-to-cart → 판매", () => {
    expect(screenName({ app: "pos", testid: "product-detail-add-to-cart" })).toBe("판매");
  });
  it("cart-items → 장바구니", () => {
    expect(screenName({ app: "pos", testid: "cart-items" })).toBe("장바구니");
  });
  it("cart-pay → 장바구니", () => {
    expect(screenName({ app: "pos", testid: "cart-pay" })).toBe("장바구니");
  });
  it("checkout-pay-cash → 결제 수단", () => {
    expect(screenName({ app: "pos", testid: "checkout-pay-cash" })).toBe("결제 수단");
  });
  it("checkout-pay-qris → 결제 수단", () => {
    expect(screenName({ app: "pos", testid: "checkout-pay-qris" })).toBe("결제 수단");
  });
  it("cash-process → 현금 결제", () => {
    expect(screenName({ app: "pos", testid: "cash-process" })).toBe("현금 결제");
  });
  it("cash-numpad → 현금 결제", () => {
    expect(screenName({ app: "pos", testid: "cash-numpad" })).toBe("현금 결제");
  });
  it("qris-screen (pos) → QRIS 결제", () => {
    expect(screenName({ app: "pos", testid: "qris-screen" })).toBe("QRIS 결제");
  });
  it("qris-simulate-btn → QRIS 결제", () => {
    expect(screenName({ app: "pos", testid: "qris-simulate-btn" })).toBe("QRIS 결제");
  });
  it("payment-success → 결제 완료", () => {
    expect(screenName({ app: "pos", testid: "payment-success" })).toBe("결제 완료");
  });
  it("hand-over → 결제 완료", () => {
    expect(screenName({ app: "pos", testid: "hand-over" })).toBe("결제 완료");
  });
  it("payment-slip-card → 결제 완료", () => {
    expect(screenName({ app: "pos", testid: "payment-slip-card" })).toBe("결제 완료");
  });
});

// ─── POS 화면: path 판별 ─────────────────────────────────────────────────────
describe("POS 화면 · URL path 판별", () => {
  it("/(tabs)/sell → 판매", () => {
    expect(screenName({ app: "pos", screen: "/(tabs)/sell" })).toBe("판매");
  });
  it("/sell → 판매", () => {
    expect(screenName({ app: "pos", screen: "/sell" })).toBe("판매");
  });
  it("/checkout/order_01ABCDEFGH → 결제 수단", () => {
    expect(screenName({ app: "pos", screen: "/checkout/order_01ABCDEFGH" })).toBe("결제 수단");
  });
  it("/checkout/tender-cash/order_01ABC → 현금 결제", () => {
    expect(screenName({ app: "pos", screen: "/checkout/tender-cash/order_01ABC" })).toBe("현금 결제");
  });
  it("/checkout/tender-qris/order_01ABC → QRIS 결제", () => {
    expect(screenName({ app: "pos", screen: "/checkout/tender-qris/order_01ABC" })).toBe("QRIS 결제");
  });
  it("/checkout/split-tender/order_01ABC → 나눠 결제", () => {
    expect(screenName({ app: "pos", screen: "/checkout/split-tender/order_01ABC" })).toBe("나눠 결제");
  });
  it("/checkout/success/order_01ABC → 결제 완료", () => {
    expect(screenName({ app: "pos", screen: "/checkout/success/order_01ABC" })).toBe("결제 완료");
  });
  it("/(tabs)/orders → 주문 목록", () => {
    expect(screenName({ app: "pos", screen: "/(tabs)/orders" })).toBe("주문 목록");
  });
  it("/(tabs)/settings → 설정", () => {
    expect(screenName({ app: "pos", screen: "/(tabs)/settings" })).toBe("설정");
  });
  it("/checkout/unknown-new/id → 결제 수단 (상위 fallback)", () => {
    expect(screenName({ app: "pos", screen: "/checkout/unknown-new/id" })).toBe("결제 수단");
  });
});

// ─── CD 화면: testid 판별 ───────────────────────────────────────────────────
describe("CD 화면 · testid 판별", () => {
  it("main-screen → 대기 화면", () => {
    expect(screenName({ app: "cd", testid: "main-screen" })).toBe("대기 화면");
  });
  it("order-list-screen → 장바구니 화면", () => {
    expect(screenName({ app: "cd", testid: "order-list-screen" })).toBe("장바구니 화면");
  });
  it("cart-screen → 장바구니 화면", () => {
    expect(screenName({ app: "cd", testid: "cart-screen" })).toBe("장바구니 화면");
  });
  it("keypad-screen → 번호 입력", () => {
    expect(screenName({ app: "cd", testid: "keypad-screen" })).toBe("번호 입력");
  });
  it("first-visit-panel → 첫 방문 확인", () => {
    expect(screenName({ app: "cd", testid: "first-visit-panel" })).toBe("첫 방문 확인");
  });
  it("confirm-panel → 번호 확인", () => {
    expect(screenName({ app: "cd", testid: "confirm-panel" })).toBe("번호 확인");
  });
  it("qris-screen (cd) → QRIS 화면", () => {
    expect(screenName({ app: "cd", testid: "qris-screen" })).toBe("QRIS 화면");
  });
  it("payment-complete-panel → 결제 완료", () => {
    expect(screenName({ app: "cd", testid: "payment-complete-panel" })).toBe("결제 완료");
  });
  it("earned-panel → 적립 완료", () => {
    expect(screenName({ app: "cd", testid: "earned-panel" })).toBe("적립 완료");
  });
  it("skipped-panel → Skip 완료", () => {
    expect(screenName({ app: "cd", testid: "skipped-panel" })).toBe("Skip 완료");
  });
  it("failed-panel → 결제 실패", () => {
    expect(screenName({ app: "cd", testid: "failed-panel" })).toBe("결제 실패");
  });
  it("receipt-screen → 영수증", () => {
    expect(screenName({ app: "cd", testid: "receipt-screen" })).toBe("영수증");
  });
  it("mini-receipt-store-name → 미니 영수증", () => {
    expect(screenName({ app: "cd", testid: "mini-receipt-store-name" })).toBe("미니 영수증");
  });
  it("enter-phone-button → 장바구니 화면", () => {
    expect(screenName({ app: "cd", testid: "enter-phone-button" })).toBe("장바구니 화면");
  });
  it("del-button → 번호 입력", () => {
    expect(screenName({ app: "cd", testid: "del-button" })).toBe("번호 입력");
  });
  it("skip-button → 번호 입력", () => {
    expect(screenName({ app: "cd", testid: "skip-button" })).toBe("번호 입력");
  });
  it("qris-enter-phone-button → QRIS 화면", () => {
    expect(screenName({ app: "cd", testid: "qris-enter-phone-button" })).toBe("QRIS 화면");
  });
});

// ─── 이름 없는 화면 0 보장 ───────────────────────────────────────────────────
describe("이름 없는 화면 0 (알려진 경로·testid 전수)", () => {
  const knownSteps = [
    // POS testids
    { app: "pos", testid: "sell-top-bar" },
    { app: "pos", testid: "meros-logo-wordmark" },
    { app: "pos", testid: "product-list" },
    { app: "pos", testid: "cart-pay" },
    { app: "pos", testid: "checkout-pay-cash" },
    { app: "pos", testid: "checkout-pay-qris" },
    { app: "pos", testid: "cash-process" },
    { app: "pos", testid: "payment-success" },
    { app: "pos", testid: "hand-over" },
    // POS paths
    { app: "pos", screen: "/(tabs)/sell" },
    { app: "pos", screen: "/sell" },
    { app: "pos", screen: "/checkout/order_01ABCDE" },
    { app: "pos", screen: "/checkout/tender-cash/order_01ABCDE" },
    { app: "pos", screen: "/checkout/tender-qris/order_01ABCDE" },
    { app: "pos", screen: "/checkout/split-tender/order_01ABCDE" },
    { app: "pos", screen: "/checkout/success/order_01ABCDE" },
    // CD testids
    { app: "cd", testid: "main-screen" },
    { app: "cd", testid: "order-list-screen" },
    { app: "cd", testid: "keypad-screen" },
    { app: "cd", testid: "confirm-panel" },
    { app: "cd", testid: "first-visit-panel" },
    { app: "cd", testid: "qris-screen" },
    { app: "cd", testid: "payment-complete-panel" },
    { app: "cd", testid: "earned-panel" },
    { app: "cd", testid: "skipped-panel" },
    { app: "cd", testid: "failed-panel" },
    { app: "cd", testid: "receipt-screen" },
    { app: "cd", testid: "mini-receipt-store-name" },
  ];

  for (const step of knownSteps) {
    const label = step.testid ? `testid:${step.testid}` : `path:${step.screen}`;
    it(`${step.app} · ${label} → 이름 있음`, () => {
      const name = screenName(step);
      expect(name, `${JSON.stringify(step)} 이름 없음`).not.toBeNull();
    });
  }
});
