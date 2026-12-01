// 손님 화면 7개 경로
// M2-1130-U REQ 4 — /customer-display/* 처리기
//
// 경로 출처 (M2-1130-S 리포트 REQ 3):
//   GET  /customer-display/snapshots/active        snapshot-source.ts:81
//   POST /customer-display/customer-flow           snapshot-api.ts:19
//   PATCH /customer-display/snapshots/:id          snapshot-api.ts:52
//   POST /customer-display/snapshots/:id/skip-phone snapshot-api.ts:84
//   POST /customer-display/pair                    pairing.ts:119
//   GET  /customer-display/me                      pairing.ts:153
//   GET  /customer-display/display-config          display-config-source.ts:43
//
// 인증: X-Device-Token 헤더 — 가짜 서버는 고정 토큰(SIM_DEVICE_TOKEN) 항상 통과
// pair/me/토큰 고정 통과 (CONTRACT v2 §9 흉내 내야 하는 부분)

import {
  upsertActiveSnapshot,
  getActiveSnapshot,
  setCustomerFlow,
  releaseCd,
} from './snapshots.js';

const SIM_DEVICE_TOKEN = 'sim-device-token-fixed';
const SIM_REGISTER_ID = 'sim-register-session-001';
const SIM_DISPLAY_CONFIG = {
  currency: 'IDR',
  locale: 'id-ID',
  store_name: 'Soopsok Sweets',
  keypad_timeout_sec: 0,
  closing_time: '22:00',
  config_version: 1,
};

function authPass(headers) {
  // 고정 토큰 항상 통과
  return true;
}

export const cdRoutes = {
  // 1. GET /customer-display/snapshots/active
  //    1초 폴링 · 응답 {snapshot, server_now, config_version}
  'GET /customer-display/snapshots/active': (ctx) => {
    if (!authPass(ctx.headers)) return { status: 401, body: { error: 'Unauthorized' } };
    const now = ctx.now();
    const snapshot = getActiveSnapshot(ctx.store, now);
    ctx.emit('SNAPSHOT_POLLED', { snapshot_id: snapshot?.id ?? null });
    return {
      status: 200,
      body: {
        snapshot: snapshot ?? null,
        server_now: now.toISOString(),
        config_version: SIM_DISPLAY_CONFIG.config_version,
      },
    };
  },

  // 2. POST /customer-display/customer-flow
  //    액션 전송 {action, phone?} · 응답 {ok, customer_flow}
  'POST /customer-display/customer-flow': (ctx) => {
    if (!authPass(ctx.headers)) return { status: 401, body: { error: 'Unauthorized' } };
    const now = ctx.now();
    const { action, phone } = ctx.body ?? {};

    const snapshot = getActiveSnapshot(ctx.store, now);
    if (!snapshot) {
      return { status: 404, body: { error: 'No active snapshot' } };
    }

    let patch = null;
    switch (action) {
      case 'start_entry':
        patch = { state: 'entering', phone_entry_state: 'waiting', skipped_at: null };
        ctx.emit('PHONE_ASKED', { snapshot_id: snapshot.id });
        break;
      case 'phone_ok':
        // 기존 고객이면 confirming, 신규면 first_visit (가짜 서버는 is_first_visit 로 판정)
        if (snapshot.is_first_visit) {
          patch = { state: 'first_visit', phone_entry_state: 'done', customer_phone: phone };
          ctx.emit('PHONE_OK', { snapshot_id: snapshot.id, is_first_visit: true });
        } else {
          patch = { state: 'confirming', phone_entry_state: 'done', customer_phone: phone };
          ctx.emit('PHONE_OK', { snapshot_id: snapshot.id, is_first_visit: false });
        }
        break;
      case 'confirm':
        patch = {
          state: 'confirmed',
          confirmed_at: now,
          phone_entry_state: 'done',
        };
        ctx.emit('PHONE_YES', { snapshot_id: snapshot.id });
        break;
      case 'skip':
        patch = { state: 'skipped', phone_entry_state: 'skipped', skipped_at: now };
        ctx.emit('PHONE_SKIP', { snapshot_id: snapshot.id });
        break;
      case 'change_number':
        patch = { state: 'entering', phone_entry_state: 'waiting' };
        ctx.emit('PHONE_CHANGE', { snapshot_id: snapshot.id });
        break;
      case 'reenter':
        patch = { state: 'entering', phone_entry_state: 'waiting' };
        ctx.emit('PHONE_REENTER', { snapshot_id: snapshot.id });
        break;
      case 'ask_again':
        patch = { state: 'entering', phone_entry_state: 'waiting', skipped_at: null };
        ctx.emit('PHONE_ASKAGAIN', { snapshot_id: snapshot.id });
        break;
      default:
        return { status: 400, body: { error: `Unknown action: ${action}` } };
    }

    const updated = setCustomerFlow(ctx.store, now, snapshot.id, patch);
    return {
      status: 200,
      body: { ok: true, customer_flow: updated?.customer_flow_state ?? patch.state },
    };
  },

  // 3. PATCH /customer-display/snapshots/:id
  //    phone_partial 갱신 or skipped:true
  'PATCH /customer-display/snapshots/:id': (ctx) => {
    if (!authPass(ctx.headers)) return { status: 401, body: { error: 'Unauthorized' } };
    const { id } = ctx.params;
    const now = ctx.now();
    const body = ctx.body ?? {};

    const state = ctx.store.get();
    const idx = (state.snapshots ?? []).findIndex(s => s.id === id);
    if (idx === -1) return { status: 404, body: { error: 'Snapshot not found' } };

    const snapshots = state.snapshots.slice();
    if (body.phone_partial !== undefined) {
      snapshots[idx] = { ...snapshots[idx], phone_partial: body.phone_partial, phone_entry_state: 'typing', updated_at: now.toISOString() };
      ctx.emit('PHONE_TYPED', { snapshot_id: id, partial: body.phone_partial });
    }
    if (body.skipped === true) {
      snapshots[idx] = { ...snapshots[idx], skipped_at: now.toISOString(), phone_entry_state: 'skipped', updated_at: now.toISOString() };
    }
    ctx.store.patch({ snapshots });
    return { status: 200, body: { ok: true, snapshot: snapshots[idx] } };
  },

  // 4. POST /customer-display/snapshots/:id/skip-phone
  //    No thanks / 타임아웃
  'POST /customer-display/snapshots/:id/skip-phone': (ctx) => {
    if (!authPass(ctx.headers)) return { status: 401, body: { error: 'Unauthorized' } };
    const { id } = ctx.params;
    const now = ctx.now();

    const state = ctx.store.get();
    const idx = (state.snapshots ?? []).findIndex(s => s.id === id);
    if (idx === -1) return { status: 404, body: { error: 'Snapshot not found' } };

    const snapshots = state.snapshots.slice();
    const snap = snapshots[idx];
    if (snap.pre_entry || snap.customer_phone) {
      return { status: 200, body: { ok: true, ignored: true } };
    }

    const currentFlow = snap.customer_flow_state;
    const shouldUpdateFlow = currentFlow === 'entering' || currentFlow === 'first_visit' || currentFlow === 'confirming';
    snapshots[idx] = {
      ...snap,
      skipped_at: now.toISOString(),
      phone_entry_state: 'skipped',
      ...(shouldUpdateFlow ? { customer_flow_state: 'skipped' } : {}),
      updated_at: now.toISOString(),
    };
    ctx.store.patch({ snapshots });
    ctx.emit('PHONE_SKIP', { snapshot_id: id });
    return { status: 200, body: { ok: true, ignored: false } };
  },

  // 5. POST /customer-display/pair
  //    기기 등록 · 응답 device_token (고정)
  'POST /customer-display/pair': (ctx) => {
    // pair/me 는 고정 통과
    return {
      status: 200,
      body: {
        device_token: SIM_DEVICE_TOKEN,
        register_session_id: SIM_REGISTER_ID,
      },
    };
  },

  // 6. GET /customer-display/me
  //    기기 확인 · 응답 register_id
  'GET /customer-display/me': (ctx) => {
    return {
      status: 200,
      body: {
        ok: true,
        register_id: SIM_REGISTER_ID,
      },
    };
  },

  // 7. GET /customer-display/display-config
  //    매장 설정 조회
  'GET /customer-display/display-config': (ctx) => {
    const state = ctx.store.get();
    return {
      status: 200,
      body: state.display_config ?? SIM_DISPLAY_CONFIG,
    };
  },
};
