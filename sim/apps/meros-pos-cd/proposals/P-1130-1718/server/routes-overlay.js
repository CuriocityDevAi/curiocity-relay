// sim/apps/meros-pos-cd/proposals/P-1130-1718/server/routes-overlay.js
//
// M1-1130-AI · 제안 P-1130-1718 가짜 서버 제안판.
//   기본 가짜 서버(server/cd/routes.js)를 그대로 쓰되, GET /customer-display/snapshots/active
//   앞에 phone-timeouts finalizer 를 끼워 R-A·R-B 서버 전이를 가짜 서버에도 반영한다.
//   같은 입력 → 같은 응답 모양(JSON 스키마 유지). 다른 경로는 통과.
//
//   호출: 설계심 assemble --proposal P-1130-1718 --server-patch proposals/P-1130-1718/server/routes-overlay.js
//   (M0-1130-AH assemble.mjs 가 --server-patch 를 meta 에 기록. 실제 번들러 통합은
//    승인 후 M0 몫 — 이 파일은 승인 전 "형식 제안" 으로 올려둔다.)
//
//   PATCH /customer-display/snapshots/:id · POST /customer-display/customer-flow 는
//   스냅샷의 last_digit_at 을 R-B 판정 기준 시각으로 채우도록 확장.

import { cdRoutes as baseCdRoutes } from '../../../server/cd/routes.js';
import { applyPhoneTimeouts } from './phone-timeouts.js';

// settings 는 store.display_config 에 들어있는 값에서 꺼낸다. 미설정이면 30초 기본.
function getPhoneTimeoutSettings(store) {
  const cfg = store.display_config ?? {};
  return {
    handover_wait_sec: Number(cfg.handover_wait_sec ?? 30),
    keypad_timeout_sec: Number(cfg.keypad_timeout_sec ?? 30),
  };
}

export const cdRoutesProposal = {
  ...baseCdRoutes,

  'GET /customer-display/snapshots/active': (ctx) => {
    const now = ctx.now();
    applyPhoneTimeouts(ctx.store, now, getPhoneTimeoutSettings(ctx.store));
    return baseCdRoutes['GET /customer-display/snapshots/active'](ctx);
  },

  // R-B 판정 기준 시각(last_digit_at) 세팅. 기본 라우트의 phone_partial 갱신 뒤
  //   같은 시각으로 last_digit_at 을 세팅한다.
  'PATCH /customer-display/snapshots/:id': (ctx) => {
    const now = ctx.now();
    const body = ctx.body ?? {};
    const r = baseCdRoutes['PATCH /customer-display/snapshots/:id'](ctx);
    if (body.phone_partial !== undefined && r.status === 200) {
      const state = ctx.store.get();
      const snaps = (state.snapshots ?? []).slice();
      const idx = snaps.findIndex((s) => s.id === ctx.params.id);
      if (idx !== -1) {
        snaps[idx] = {
          ...snaps[idx],
          last_digit_at: now.toISOString(),
        };
        ctx.store.patch({ snapshots: snaps });
      }
    }
    return r;
  },

  // R-A 판정 기준 시각(cd_release_requested_at) 은 기본 가짜 서버에 Hand over
  //   엔드포인트가 없어서 노출하지 않는다. 제안판 용 Hand over 신호 라우트를 추가:
  //   POST /customer-display/snapshots/:id/request-release — storeport
  //   cd_release_requested_at = now 와 동형.
  'POST /customer-display/snapshots/:id/request-release': (ctx) => {
    const { id } = ctx.params;
    const now = ctx.now();
    const state = ctx.store.get();
    const idx = (state.snapshots ?? []).findIndex((s) => s.id === id);
    if (idx === -1) return { status: 404, body: { error: 'Snapshot not found' } };
    const snaps = state.snapshots.slice();
    snaps[idx] = {
      ...snaps[idx],
      cd_release_requested_at: now.toISOString(),
      updated_at: now.toISOString(),
    };
    ctx.store.patch({ snapshots: snaps });
    ctx.emit('CD_RELEASE_REQUESTED', { snapshot_id: id });
    return { status: 200, body: { ok: true, snapshot_id: id } };
  },

  // R-D — 캐셔 수기 입력 → '이 번호 맞으세요?' 확인 패널. 손님 번호를 연결하지만
  //   customer_flow_state='confirming' 으로 들어가 CD 가 ConfirmPanel 을 띄운다.
  //   기본 가짜 서버 POST /customer-display/customer-flow 는 action='phone_ok' 가
  //   is_first_visit 판정을 거쳐 confirming 또는 first_visit 로 가는 "손님" 경로.
  //   POS 수기 입력은 "캐셔" 경로이므로 확인 패널만 띄우고 first_visit 건너뛴다.
  'POST /admin/pos/snapshots/:id/manual-phone': (ctx) => {
    const { id } = ctx.params;
    const now = ctx.now();
    const { phone } = ctx.body ?? {};
    if (!phone || typeof phone !== 'string') {
      return { status: 400, body: { error: 'phone required' } };
    }
    const state = ctx.store.get();
    const idx = (state.snapshots ?? []).findIndex((s) => s.id === id);
    if (idx === -1) return { status: 404, body: { error: 'Snapshot not found' } };
    const snaps = state.snapshots.slice();
    snaps[idx] = {
      ...snaps[idx],
      customer_phone: phone,
      customer_flow_state: 'confirming',
      customer_flow_source: 'pos',
      phone_entry_state: 'done',
      updated_at: now.toISOString(),
    };
    ctx.store.patch({ snapshots: snaps });
    ctx.emit('MANUAL_PHONE', { snapshot_id: id });
    return { status: 200, body: { ok: true, customer_flow: 'confirming' } };
  },
};

export { applyPhoneTimeouts };
