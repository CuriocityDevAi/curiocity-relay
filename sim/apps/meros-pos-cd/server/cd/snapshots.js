/**
 * 스냅샷 도우미 4개 — M2 구현 예정
 * CONTRACT §7: upsertActiveSnapshot · getActiveSnapshot · setCustomerFlow · releaseCd
 *
 * 이 파일은 M2 가 완전히 구현한다. 지금은 최소 동작만 제공해 테스트가 돌아가도록 한다.
 */

export function upsertActiveSnapshot(store, patch = {}) {
  if (!store._snap) {
    store._snap = {
      id: `snap_${Math.random().toString(36).slice(2, 8)}`,
      register_id: patch.register_id ?? null,
      snapshot_state: 'active',
      pre_entry: false,
      polled_at: null,
      server_now: patch.server_now ?? new Date().toISOString(),
    };
  }
  Object.assign(store._snap, patch);
  return store._snap;
}

export function getActiveSnapshot(store) {
  return store._snap ?? null;
}

export function setCustomerFlow(store, flow) {
  if (store._snap) store._snap.customer_flow = flow;
}

export function releaseCd(store, _opts) {
  store._snap = null;
}
