// R0-1129-Q · Kyu 11-29 14:25 실기 신고 — MASTER (origin/main @ 60ef61a0) 거동.
// 브랜치와 동일한 시나리오를 master 위에서 돌려 비교. v1.5 신 필드(cd_release_requested_at/
// cd_released_at) 는 master 에는 없으므로 제거하고 동일 flow 로 테스트.
import { isPhoneEntryOpen, pickBestSnapshot } from "../lifecycle";

const NOW = new Date("2026-11-29T07:25:00.000Z");
const A = {
  id: "ordsnap_A",
  order_id: "order_A",
  pos_order_num: 226,
  register_session_id: "rss_1",
  snapshot_state: "paid" as const,
  updated_at: new Date(NOW.getTime() - 60 * 60_000).toISOString(),
  paid_at: new Date(NOW.getTime() - 60 * 60_000).toISOString(),
  link_open_until: new Date(NOW.getTime() + 2 * 60 * 60_000).toISOString(),
  customer_phone: "+6281111111111",
  customer_flow_state: "confirmed" as const,
  customer_flow_confirmed_at: new Date(NOW.getTime() - 59 * 60_000).toISOString(),
  skipped_at: null,
  phone_deferred: false,
};
const B = {
  id: "ordsnap_B",
  order_id: "order_B",
  pos_order_num: 236,
  register_session_id: "rss_1",
  snapshot_state: "active" as const,
  updated_at: new Date(NOW.getTime() - 3_000).toISOString(),
  paid_at: null,
  link_open_until: null,
  customer_phone: null,
  customer_flow_state: null,
  customer_flow_confirmed_at: null,
  skipped_at: null,
  phone_deferred: false,
};

describe("R0-1129-Q · Kyu 14:25 — MASTER 거동", () => {
  test("isPhoneEntryOpen(A @ 60min · customer_phone 세팅) — master 기존 로직", () => {
    // 60분 > PHONE_ENTRY_ABANDON_MS(120s) · customer_phone 세팅 · customer_flow_state='confirmed'
    //   master: inPhoneFlow(entering/first_visit/confirming)에 'confirmed' 가 없으므로
    //           customer_phone 세팅만으로 false 반환.
    expect(isPhoneEntryOpen(A as any, NOW)).toBe(false);
  });

  test("[핵심] pickBestSnapshot([A confirmed, B active]) = master — A 승 (rank 1.5: paid + customer_flow_state='confirmed')", () => {
    // master 랭킹: isPhoneEntryOpen=false → rank 1 아님. paid+confirmed → rank 1.5.
    //   B active → rank 2. → A 승.
    const picked = pickBestSnapshot([A, B] as any[], NOW);
    expect(picked?.order_id).toBe("order_A");
  });

  test("master: Hand over 안 눌림 · 자동 해제 수단 없음 — A 가 CD 를 영원히 점유", () => {
    // master 는 cd_released_at 컬럼이 없으므로 'release-cd' / 'request-cd-release' 로 끌어내릴
    //   방법 자체가 없다. fork#307 의 Sell focus reset 래치(미머지) 또는 POS 수동 reset(없음)
    //   가 유일한 탈출로.
    const picked = pickBestSnapshot([A, B] as any[], NOW);
    expect(picked?.order_id).toBe("order_A");
  });

  test("master: paid_age > PHONE_ENTRY_ABANDON_MS + customer_phone=null + 무상호작용 → isPhoneEntryOpen=false", () => {
    // master 는 2분 자동 해제 가드가 있다 (삭제 대상).
    const stale = { ...A, customer_phone: null, customer_flow_state: null };
    expect(isPhoneEntryOpen(stale as any, NOW)).toBe(false);
  });
});
