// 손님 화면 스냅샷 도우미 4개
// 판단은 vendor/sync-logic.js 의 실제 순수 함수를 사용.
// 저장 부분만 메모리(store)로.
//
// 의존: sim/apps/meros-pos-cd/vendor/sync-logic.js (vendor.sh 로 생성)
//   없으면 경고만 출력하고 fallback 로직으로 작동 (테스트 용이)
//
// service.ts 대응:
//   upsertActiveSnapshot ← createOrUpdateActiveSnapshot (service.ts:350)
//   getActiveSnapshot    ← getActiveSnapshotForRegister (service.ts:605)
//   setCustomerFlow      ← setCustomerFlow (service.ts:1334)
//   releaseCd            ← releaseCdForRegister (service.ts:1700)

import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let _vendor = null;
try {
  const vendorPath = path.resolve(__dirname, '../../vendor/sync-logic.js');
  const { createRequire: cr } = await import('module');
  // ESM dynamic import
  _vendor = await import(vendorPath);
} catch {
  // vendor 없음 — fallback 사용
}

function vendor(name, fallback) {
  return _vendor?.[name] ?? fallback;
}

// fallback 순수 함수들 (vendor 없을 때)
const fallbackEvaluateLifecycle = (s, now) => {
  if (s.snapshot_state === 'expired') return 'drop';
  const age = now.getTime() - new Date(s.updated_at).getTime();
  if (s.snapshot_state === 'active') return age > 24 * 60 * 60 * 1000 ? 'expire' : 'keep';
  return 'keep';
};

const fallbackPickBestSnapshot = (snapshots) => {
  if (!snapshots.length) return null;
  // phone_entry_open > active > paid
  const withPhone = snapshots.filter(s => s.phone_entry_open);
  if (withPhone.length) return withPhone[0];
  const active = snapshots.filter(s => s.snapshot_state === 'active');
  if (active.length) return active[0];
  const paid = snapshots.filter(s => s.snapshot_state === 'paid');
  return paid[0] ?? snapshots[0];
};

const fallbackIsPostSettlementStale = (s, now) => {
  if (s.snapshot_state !== 'paid') return false;
  const STALE_MS = 30_000;
  if (!s.paid_at) return false;
  const paidAge = now.getTime() - new Date(s.paid_at).getTime();
  if (paidAge < STALE_MS) return false;
  const flow = s.customer_flow_state;
  return flow === 'skipped' || flow === 'confirmed' || flow === 'none' || !flow;
};

const fallbackDerivePaymentPhase = (s) => {
  if (!s) return 'building';
  if (s.snapshot_state === 'paid') return 'paid';
  const screen = s.pos_screen ?? '';
  if (screen.includes('payment') || screen.includes('tender') || screen.includes('cash') || screen.includes('qris')) return 'tendering';
  return 'building';
};

const fallbackDeriveTender = (s) => {
  if (!s) return null;
  if (!s.payment_method && !s.qr_string) return null;
  return { method: s.payment_method ?? 'cash', remaining: null, qr_string: s.qr_string ?? null };
};

const fallbackDeriveCustomerFlow = (s) => {
  if (!s) return { state: 'none', actions: [] };
  return { state: s.customer_flow_state ?? 'none', actions: [] };
};

const fallbackSerializeSnapshot = (s, now) => ({ ...s, server_now: now.toISOString() });

function getVendorFn(name, fallback) {
  return _vendor?.[name] ?? fallback;
}

// ─────────────────────────────────────────────────────────────
// upsertActiveSnapshot
// service.ts:350 createOrUpdateActiveSnapshot 의 저장 부분 메모리 버전
// ─────────────────────────────────────────────────────────────
export function upsertActiveSnapshot(store, now, input) {
  const state = store.get();
  const snapshots = state.snapshots ?? [];
  const existing = snapshots.find(
    s => s.register_session_id === input.register_session_id &&
         (s.snapshot_state === 'active' || (input.order_id && s.order_id === input.order_id))
  );

  if (existing) {
    const idx = snapshots.indexOf(existing);
    const updated = {
      ...existing,
      ...input,
      id: existing.id,
      updated_at: now.toISOString(),
    };
    // paid → snapshot_state 는 그대로
    if (existing.snapshot_state === 'paid' && input.snapshot_state) {
      updated.snapshot_state = existing.snapshot_state;
    }
    snapshots[idx] = updated;
    store.patch({ snapshots });
    return updated;
  }

  const created = {
    id: `snap_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    snapshot_state: 'active',
    updated_at: now.toISOString(),
    items: [],
    ...input,
  };
  store.patch({ snapshots: [...snapshots, created] });
  return created;
}

// ─────────────────────────────────────────────────────────────
// getActiveSnapshot
// service.ts:605 getActiveSnapshotForRegister 의 메모리 버전
// ─────────────────────────────────────────────────────────────
export function getActiveSnapshot(store, now) {
  const evaluateLifecycle = getVendorFn('evaluateLifecycle', fallbackEvaluateLifecycle);
  const pickBestSnapshot = getVendorFn('pickBestSnapshot', fallbackPickBestSnapshot);
  const isPostSettlementStale = getVendorFn('isPostSettlementStale', fallbackIsPostSettlementStale);
  const derivePaymentPhase = getVendorFn('derivePaymentPhase', fallbackDerivePaymentPhase);
  const deriveTender = getVendorFn('deriveTender', fallbackDeriveTender);
  const deriveCustomerFlow = getVendorFn('deriveCustomerFlow', fallbackDeriveCustomerFlow);
  const serializeSnapshot = getVendorFn('serializeSnapshot', fallbackSerializeSnapshot);

  const state = store.get();
  const rows = state.snapshots ?? [];
  const alive = [];

  for (const s of rows) {
    const decision = evaluateLifecycle(s, now);
    if (decision === 'drop') continue;
    if (decision === 'expire') {
      // 메모리 만료
      const snapshots = store.get().snapshots.map(x =>
        x.id === s.id ? { ...x, snapshot_state: 'expired' } : x
      );
      store.patch({ snapshots });
      continue;
    }
    if (isPostSettlementStale(s, now)) continue;
    alive.push(s);
  }

  const picked = pickBestSnapshot(alive, now);
  if (!picked) return null;

  // polled_at 갱신
  const snapshots = store.get().snapshots.map(x =>
    x.id === picked.id ? { ...x, polled_at: now.toISOString() } : x
  );
  store.patch({ snapshots });

  const withDerived = {
    ...picked,
    polled_at: now.toISOString(),
    payment_phase: derivePaymentPhase(picked),
    customer_flow: deriveCustomerFlow(picked, now),
    tender: deriveTender(picked),
  };

  return serializeSnapshot(withDerived, now);
}

// ─────────────────────────────────────────────────────────────
// setCustomerFlow
// service.ts:1334 setCustomerFlow 의 메모리 버전
// ─────────────────────────────────────────────────────────────
export function setCustomerFlow(store, now, id, patch) {
  const state = store.get();
  const snapshots = state.snapshots ?? [];
  const idx = snapshots.findIndex(s => s.id === id);
  if (idx === -1) return null;

  const updates = {
    customer_flow_state: patch.state,
    updated_at: now.toISOString(),
  };
  if (patch.source !== undefined) updates.customer_flow_source = patch.source;
  if (patch.is_first_visit !== undefined) updates.customer_flow_first_visit = patch.is_first_visit;
  if (patch.confirmed_at !== undefined) updates.customer_flow_confirmed_at = patch.confirmed_at?.toISOString?.() ?? patch.confirmed_at;
  if (patch.phone_entry_state !== undefined) updates.phone_entry_state = patch.phone_entry_state;
  if (patch.skipped_at !== undefined) updates.skipped_at = patch.skipped_at?.toISOString?.() ?? patch.skipped_at;
  if (patch.customer_phone !== undefined) updates.customer_phone = patch.customer_phone;

  snapshots[idx] = { ...snapshots[idx], ...updates };
  store.patch({ snapshots });
  return snapshots[idx];
}

// ─────────────────────────────────────────────────────────────
// releaseCd
// service.ts:1700 releaseCdForRegister 의 메모리 버전
// ─────────────────────────────────────────────────────────────
export function releaseCd(store, now, register_session_id) {
  const state = store.get();
  const snapshots = state.snapshots ?? [];

  // paid + cd_released_at 없는 occupant 중 첫 번째 해제
  const idx = snapshots.findIndex(
    s => s.snapshot_state === 'paid' &&
         s.register_session_id === register_session_id &&
         !s.cd_released_at
  );
  if (idx === -1) {
    return { ok: true, released_order_id: null, released_snapshot_id: null };
  }

  const target = snapshots[idx];
  snapshots[idx] = {
    ...target,
    cd_released_at: now.toISOString(),
    phone_partial: null,
    updated_at: now.toISOString(),
  };
  store.patch({ snapshots });

  return {
    ok: true,
    released_order_id: target.order_id ?? null,
    released_snapshot_id: target.id,
  };
}
