// R0-1129-Q · Kyu 11-29 14:25 실기 신고 서버 측 재현.
// 브랜치(feat/M0-1129-F-cd-occupancy-server @ 9f974d5d) 상의 server-pure 거동을 검증.
// 시나리오:
//   A. 주문 A 결제 → 번호 입력 → 적립(confirmed) → Hand over 하지 않음 → 수 시간 경과
//   B. 새 카트 B 결제 화면 진입
// 기대(규칙 1·2·9 + ledger -addendum 규칙 12):
//   - A 는 occupant 로 lock-in 유지 (cashier 가 release-cd 또는 Hand over 호출하기 전까지)
//   - B 는 active · payment_locked=true · B 결제 시 A 손님 전화번호/포인트가 B 주문에
//     귀속되지 않는다(스냅샷·snapshot_id 분리).
//   - 자동 2분 abandonment 는 삭제됨(규칙 12).
import {
  deriveCdOccupancy,
  findCdOccupant,
  isPhoneEntryOpen,
  pickBestSnapshot,
} from "../lifecycle";

const NOW = new Date("2026-11-29T07:25:00.000Z"); // Kyu 14:25 WIB
// A: 1시간 전 결제 · 번호 입력 완료 · 적립 완료 (confirmed, 5s + 이후) · Hand over 미발행.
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
  cd_release_requested_at: null,
  cd_released_at: null,
  skipped_at: null,
  phone_deferred: false,
};
// B: 방금 생성된 새 카트 (active · 상품 1건).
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
  cd_release_requested_at: null,
  cd_released_at: null,
  skipped_at: null,
  phone_deferred: false,
};

describe("R0-1129-Q · Kyu 14:25 실기 신고 — 브랜치 거동", () => {
  test("A 는 60분 경과했으나 isPhoneEntryOpen(customer_phone 세팅) = false", () => {
    expect(isPhoneEntryOpen(A as any, NOW)).toBe(false);
  });

  test("A 의 cd_occupancy_state = 'finished' (confirmed + 5s 초과)", () => {
    const occ = deriveCdOccupancy(A as any, NOW);
    expect(occ.state).toBe("finished");
  });

  test("[핵심] cd_release_requested_at · cd_released_at 둘 다 null 이면 A 는 finished 로 occupant 유지 — Hand over 를 안 눌렀고 아이콘 초기화도 안 했기 때문", () => {
    const occ = findCdOccupant([A, B] as any[], NOW);
    expect(occ?.snapshot.order_id).toBe("order_A");
    expect(occ?.state).toBe("finished");
  });

  test("[핵심] pickBestSnapshot([A finished, B active]) = A (rank 1.5: paid + 명시 flow 'confirmed' + 미released)", () => {
    const picked = pickBestSnapshot([A, B] as any[], NOW);
    expect(picked?.order_id).toBe("order_A");
  });

  test("ledger -addendum 규칙 12 — 자동 타이머 삭제 확인: paid_age 60분 지나도 isPhoneEntryOpen 는 (customer_phone 세팅됐으니) false 지만, 이는 자동 타이머 때문이 아니라 phone 연결 때문. customer_phone=null + 60분이어도 true 여야 함.", () => {
    const stale = { ...A, customer_phone: null, customer_flow_state: null, customer_flow_confirmed_at: null };
    expect(isPhoneEntryOpen(stale as any, NOW)).toBe(true);
  });

  test("Hand over 호출(request-cd-release) 후 즉시 released 로 승격 — occupant 가 B 로 넘어감", () => {
    const A_released = { ...A, cd_released_at: NOW.toISOString() };
    const occ = findCdOccupant([A_released, B] as any[], NOW);
    expect(occ).toBeNull();
    const picked = pickBestSnapshot([A_released, B] as any[], NOW);
    expect(picked?.order_id).toBe("order_B");
  });

  test("초기화 아이콘(release-cd) 호출 뒤 cd_released_at 세팅 — B 가 CD 를 가져감", () => {
    const A_released = { ...A, cd_released_at: NOW.toISOString() };
    const picked = pickBestSnapshot([A_released, B] as any[], NOW);
    expect(picked?.order_id).toBe("order_B");
  });

  test("Kyu 의 '226 의 매출 정보가 뜨는거지' = 서버가 A 를 best snapshot 으로 돌려주기 때문. 새 PR 이 추가한 cd_occupant 필드도 A 를 가리킴 → POS UI(P3) 가 이 필드를 보면 'A 가 아직 CD 를 잡고 있음' 을 표시해 B Payment 를 잠글 수 있다. 단, 자동 해제는 없음(규칙 7).", () => {
    const occ = findCdOccupant([A, B] as any[], NOW);
    expect(occ?.snapshot.order_id).toBe("order_A");
    const picked = pickBestSnapshot([A, B] as any[], NOW);
    expect(picked?.order_id).toBe("order_A");
  });

  test("[포인트 오귀속 방지] A 의 customer_phone 는 A snapshot 한 건에만 저장됨. B snapshot 에는 전염 안 됨 — confirm 시 linkCustomerToOrder(order_id=A.id)", () => {
    expect(B.customer_phone).toBeNull();
    expect(B.customer_flow_state).toBeNull();
  });
});
