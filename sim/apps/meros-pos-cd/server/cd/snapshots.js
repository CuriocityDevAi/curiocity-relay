// 손님 화면 스냅샷 도우미 4개
// 이중 호출 규약 지원:
//   POS 경로 (pos/index.js): 2-arg 형식 — (store, patchObject)
//   CD  경로 (cd/routes.js): 3-arg 형식 — (store, now, input)
//
// POS store = liveStore (plain object + get/patch/set method) → store.snapshots 직접 변경
// CD  store = same liveStore, but uses store.get()/store.patch() for clean JSON round-trip

import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let _vendor = null;
try {
  const vendorPath = path.resolve(__dirname, '../../vendor/sync-logic.js');
  _vendor = await import(vendorPath);
} catch {
  // vendor 없음 — fallback 사용
}

function getVendorFn(name, fallback) {
  return _vendor?.[name] ?? fallback;
}

// fallback 순수 함수들 (vendor 없을 때)
const fallbackEvaluateLifecycle = (s, now) => {
  if (s.snapshot_state === 'expired') return 'drop';
  const age = now.getTime() - new Date(s.updated_at || now).getTime();
  if (s.snapshot_state === 'active') return age > 24 * 60 * 60 * 1000 ? 'expire' : 'keep';
  return 'keep';
};

const fallbackPickBestSnapshot = (snapshots) => {
  if (!Array.isArray(snapshots) || !snapshots.length) return null;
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

// ─────────────────────────────────────────────────────────────
// 내부 헬퍼: snapshots 배열 직접 접근 (liveStore 는 rawState 그 자체)
// ─────────────────────────────────────────────────────────────
function getSnapsArray(store) {
  if (!Array.isArray(store.snapshots)) store.snapshots = [];
  return store.snapshots;
}

function nanoid() {
  return Math.random().toString(36).slice(2, 11);
}

// ─────────────────────────────────────────────────────────────
// upsertActiveSnapshot
//
// 2-arg POS 호출: upsertActiveSnapshot(store, patchObject)
//   → store.snapshots 를 직접 수정, 반환 객체 = live reference
//
// 3-arg CD 호출: upsertActiveSnapshot(store, now, input)
//   → store.get()/store.patch() 사용
// ─────────────────────────────────────────────────────────────
export function upsertActiveSnapshot(store, nowOrPatch, input) {
  let now, patch;
  if (input === undefined) {
    // 2-arg: pos/index.js 경로
    patch = nowOrPatch;
    const rawNow = patch?.server_now;
    now = rawNow instanceof Date ? rawNow : rawNow ? new Date(rawNow) : new Date();
  } else {
    // 3-arg: cd/routes.js 경로
    now = nowOrPatch;
    patch = input;
  }

  const snaps = getSnapsArray(store);
  const existing = snaps.find(
    s => (patch.register_session_id && s.register_session_id === patch.register_session_id &&
          (s.snapshot_state === 'active' || s.snapshot_state === 'paid')) ||
         (patch.order_id && s.order_id === patch.order_id)
  );

  if (existing) {
    Object.assign(existing, {
      ...patch,
      id: existing.id,
      updated_at: now.toISOString(),
    });
    if (existing.snapshot_state === 'paid' && patch.snapshot_state && patch.snapshot_state !== 'expired') {
      existing.snapshot_state = 'paid';
    }
    // CD store round-trip 동기화
    if (typeof store.patch === 'function') store.patch({ snapshots: snaps });
    return existing;
  }

  const created = {
    id: `snap_${nanoid()}`,
    snapshot_state: 'active',
    updated_at: now.toISOString(),
    items: [],
    ...patch,
  };
  snaps.push(created);
  if (typeof store.patch === 'function') store.patch({ snapshots: snaps });
  return created;
}

// ─────────────────────────────────────────────────────────────
// deriveCdOccupancyState (storeport lifecycle.ts:203 와 동형)
//   paid snapshot 한 건 → 'none' | 'in_progress' | 'finished' | 'released'
//   finalizer(request-cd-release) 가 'finished' 승격 시점 판정에 사용.
// ─────────────────────────────────────────────────────────────
const CD_POINTS_EARNED_WINDOW_MS = 5000;
const CD_SKIPPED_WINDOW_MS = 5000;

function isPhoneEntryOpenInline(snap, now) {
  if (snap.snapshot_state !== 'paid') return false;
  if (!snap.link_open_until) return false;
  if (new Date(snap.link_open_until).getTime() <= now.getTime()) return false;
  const inPhoneFlow =
    snap.customer_flow_state === 'entering' ||
    snap.customer_flow_state === 'first_visit' ||
    snap.customer_flow_state === 'confirming';
  if (!inPhoneFlow) {
    if (snap.customer_phone) return false;
    if (snap.skipped_at) return false;
    if (snap.phone_deferred) return false;
  }
  if (snap.cd_released_at) return false;
  return true;
}

export function deriveCdOccupancyState(snap, now) {
  if (!snap) return 'none';
  if (snap.snapshot_state !== 'paid') return 'none';
  if (snap.cd_released_at) return 'released';
  const flow = snap.customer_flow_state ?? 'none';
  if (flow === 'entering' || flow === 'first_visit' || flow === 'confirming') return 'in_progress';
  if (flow === 'confirmed') {
    const t = snap.customer_flow_confirmed_at ? new Date(snap.customer_flow_confirmed_at).getTime() : 0;
    if (!t) return 'finished';
    return (now.getTime() - t) < CD_POINTS_EARNED_WINDOW_MS ? 'in_progress' : 'finished';
  }
  if (flow === 'skipped') {
    const t = snap.skipped_at ? new Date(snap.skipped_at).getTime() : 0;
    if (!t) return 'finished';
    return (now.getTime() - t) < CD_SKIPPED_WINDOW_MS ? 'in_progress' : 'finished';
  }
  if (isPhoneEntryOpenInline(snap, now)) return 'in_progress';
  return 'finished';
}

// ─────────────────────────────────────────────────────────────
// finalizeReleaseRequests
//   polling 마다 호출. cd_release_requested_at 가 세팅된 paid snapshot 중
//   derive 결과가 'finished' 인 것을 cd_released_at = now 로 승격.
//   storeport service.ts:1707 finalizeReleaseRequestsForRegister 와 동형.
// ─────────────────────────────────────────────────────────────
export function finalizeReleaseRequests(store, now) {
  const snaps = getSnapsArray(store);
  const resolvedNow = now instanceof Date ? now : new Date(now);
  let mutated = false;
  for (const s of snaps) {
    if (s.snapshot_state !== 'paid') continue;
    if (!s.cd_release_requested_at) continue;
    if (s.cd_released_at) continue;
    const state = deriveCdOccupancyState(s, resolvedNow);
    if (state === 'finished') {
      s.cd_released_at = resolvedNow.toISOString();
      s.updated_at = resolvedNow.toISOString();
      mutated = true;
    }
  }
  if (mutated && typeof store.patch === 'function') store.patch({ snapshots: snaps });
  return mutated;
}

// ─────────────────────────────────────────────────────────────
// getActiveSnapshot
//
// 1-arg POS 호출: getActiveSnapshot(store)
//   → live reference (direct mutation 가능)
//
// 2-arg CD 호출: getActiveSnapshot(store, now)
//   → lifecycle 평가 + serialization 된 복사본
// ─────────────────────────────────────────────────────────────
export function getActiveSnapshot(store, now) {
  const evaluateLifecycle = getVendorFn('evaluateLifecycle', fallbackEvaluateLifecycle);
  const pickBestSnapshot = getVendorFn('pickBestSnapshot', fallbackPickBestSnapshot);
  const isPostSettlementStale = getVendorFn('isPostSettlementStale', fallbackIsPostSettlementStale);
  const derivePaymentPhase = getVendorFn('derivePaymentPhase', fallbackDerivePaymentPhase);
  const deriveTender = getVendorFn('deriveTender', fallbackDeriveTender);
  const deriveCustomerFlow = getVendorFn('deriveCustomerFlow', fallbackDeriveCustomerFlow);
  const serializeSnapshot = getVendorFn('serializeSnapshot', fallbackSerializeSnapshot);

  const resolvedNow = now instanceof Date ? now : new Date();

  const snaps = getSnapsArray(store);

  if (now === undefined) {
    // 1-arg POS 호출: live reference 반환
    const active = snaps.find(s => s.snapshot_state === 'active' || s.snapshot_state === 'paid');
    return active ?? null;
  }

  // 2-arg CD 호출: polling 마다 release 요청 finalize → lifecycle 평가 → serialized 복사본
  finalizeReleaseRequests(store, resolvedNow);
  const alive = [];
  for (const s of snaps) {
    const decision = evaluateLifecycle(s, resolvedNow);
    if (decision === 'drop') continue;
    if (decision === 'expire') {
      s.snapshot_state = 'expired';
      if (typeof store.patch === 'function') store.patch({ snapshots: snaps });
      continue;
    }
    if (isPostSettlementStale(s, resolvedNow)) continue;
    alive.push(s);
  }

  const picked = pickBestSnapshot(alive, resolvedNow);
  if (!picked) return null;

  // polled_at 갱신 (live)
  picked.polled_at = resolvedNow.toISOString();
  if (typeof store.patch === 'function') store.patch({ snapshots: snaps });

  const withDerived = {
    ...picked,
    polled_at: resolvedNow.toISOString(),
    payment_phase: derivePaymentPhase(picked),
    customer_flow: deriveCustomerFlow(picked, resolvedNow),
    tender: deriveTender(picked),
  };

  return serializeSnapshot(withDerived, resolvedNow);
}

// ─────────────────────────────────────────────────────────────
// setCustomerFlow
//
// 2-arg POS 호출: setCustomerFlow(store, flow)
//   → active snapshot 의 customer_flow 직접 갱신
//
// 4-arg CD 호출: setCustomerFlow(store, now, id, patch)
// ─────────────────────────────────────────────────────────────
export function setCustomerFlow(store, nowOrFlow, id, patch) {
  const snaps = getSnapsArray(store);

  if (id === undefined) {
    // 2-arg POS: setCustomerFlow(store, flow)
    const flow = nowOrFlow;
    const active = snaps.find(s => s.snapshot_state === 'active' || s.snapshot_state === 'paid');
    if (active) {
      active.customer_flow = flow;
      if (typeof store.patch === 'function') store.patch({ snapshots: snaps });
    }
    return active ?? null;
  }

  // 4-arg CD: setCustomerFlow(store, now, id, patch)
  const now = nowOrFlow;
  const idx = snaps.findIndex(s => s.id === id);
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

  Object.assign(snaps[idx], updates);
  if (typeof store.patch === 'function') store.patch({ snapshots: snaps });
  return snaps[idx];
}

// ─────────────────────────────────────────────────────────────
// releaseCd
//
// 2-arg POS 호출: releaseCd(store, optsObject)
//   optsObject = { register_id?, released_at? }
//
// 3-arg CD 호출: releaseCd(store, now, register_session_id)
// ─────────────────────────────────────────────────────────────
export function releaseCd(store, nowOrOpts, register_session_id) {
  const snaps = getSnapsArray(store);

  let resolvedNow, sessionId;
  if (register_session_id === undefined) {
    // 2-arg POS: releaseCd(store, opts)
    const opts = nowOrOpts ?? {};
    resolvedNow = opts.released_at instanceof Date ? opts.released_at : opts.released_at ? new Date(opts.released_at) : new Date();
    sessionId = opts.register_session_id ?? opts.register_id ?? null;
  } else {
    // 3-arg CD: releaseCd(store, now, register_session_id)
    resolvedNow = nowOrOpts instanceof Date ? nowOrOpts : new Date(nowOrOpts);
    sessionId = register_session_id;
  }

  // paid + cd_released_at 없는 occupant 중 첫 번째 해제
  const idx = snaps.findIndex(
    s => s.snapshot_state === 'paid' &&
         (!sessionId || s.register_session_id === sessionId) &&
         !s.cd_released_at
  );

  if (idx === -1) {
    // paid 가 없으면 active snapshot 도 해제 처리 (hand-over 직후 경우)
    const activeIdx = snaps.findIndex(
      s => s.snapshot_state === 'active' &&
           (!sessionId || s.register_session_id === sessionId)
    );
    if (activeIdx !== -1) {
      snaps[activeIdx].cd_released_at = resolvedNow.toISOString();
      snaps[activeIdx].updated_at = resolvedNow.toISOString();
      if (typeof store.patch === 'function') store.patch({ snapshots: snaps });
      return { ok: true, released_order_id: snaps[activeIdx].order_id ?? null, released_snapshot_id: snaps[activeIdx].id };
    }
    return { ok: true, released_order_id: null, released_snapshot_id: null };
  }

  const target = snaps[idx];
  snaps[idx] = {
    ...target,
    cd_released_at: resolvedNow.toISOString(),
    phone_partial: null,
    updated_at: resolvedNow.toISOString(),
  };
  if (typeof store.patch === 'function') store.patch({ snapshots: snaps });

  return {
    ok: true,
    released_order_id: target.order_id ?? null,
    released_snapshot_id: target.id,
  };
}
