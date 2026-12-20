// sim/tests/meros-pos-cd/screen-name.test.js
// M0-1207-S: 화면 이름 판별 단위 테스트
// 판별 근거: testid 또는 URL path prefix (paths[]) → 한국어 이름

import { describe, it, expect } from "vitest";
import { createRequire } from "module";
import { dirname, join } from "path";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const _require = createRequire(import.meta.url);
const actionMap = _require("../../apps/meros-pos-cd/build/action-map.json");
const screens = actionMap.screens;

// 사본이 아니라 renderer.js 의 실제 함수를 잘라 와서 검사한다 (브라우저 스크립트라 import 불가).
const renderer = readFileSync(join(__dirname, "../../core/shell/renderer.js"), "utf8");
const fnSource = (name) => {
  const m = renderer.match(new RegExp(`^function ${name}\\([\\s\\S]*?^}`, "m"));
  if (!m) throw new Error(`renderer.js 에 ${name} 없음`);
  return m[0];
};
const { resolveScreen, screenNameOf } = new Function(
  "state",
  ["shortenScreenPath", "_pathBase", "_pathMatches", "_resolveScreenObj", "screenNameByPath", "timelineScreenName"]
    .map(fnSource).join("\n") +
    "\nreturn { resolveScreen: _resolveScreenObj, screenNameOf: timelineScreenName };",
)({ config: { apps: [] } });

// 이름을 못 찾으면 null (안내 문구가 아니라 판별 결과)
function screenName(step) {
  const s = resolveScreen(screens, step);
  return s ? s.name || s.id : null;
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

// ─── 모르는 경로 · 경계 (M0-1211-A) ──────────────────────────────────────────
describe("타임라인 표시 · 모르는 경로", () => {
  const cases = [
    ["/", "초기 화면"],
    ["/(tabs)/", "초기 화면"],
    ["/products", "알 수 없는 화면 (/products)"],
    ["/no-such-screen", "알 수 없는 화면 (/no-such-screen)"],
    ["/(tabs)/products", "알 수 없는 화면 (/(tabs)/products)"],
    ["/sellers", "알 수 없는 화면 (/sellers)"],
    ["/products/prod_01ABCDEFGH", "알 수 없는 화면 (/products/prod_01ABCDEFGH)"],
    ["/orders", "주문 목록"],
    ["/orders/abc", "주문 상세"],
  ];
  for (const [screen, expected] of cases) {
    it(`${screen} → ${expected}`, () => {
      expect(screenNameOf(screens, { app: "pos", screen })).toBe(expected);
    });
  }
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
