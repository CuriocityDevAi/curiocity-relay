// sim/apps/meros-pos-cd/proposals/P-1130-1718/server/routes-overlay.js
//
// M0-1130-AI · 제안 P-1130-1718 가짜 서버 제안판 — 설계심 로딩용.
//   기본 가짜 서버(server/pos/index.js · server/cd/routes.js) 위에, POS/CD 가 매 폴링에서
//   부르는 경로 앞에 applyPhoneTimeouts 를 끼워 R-A·R-B 서버 전이를 가짜 서버에도 반영한다.
//   같은 입력 → 같은 응답 모양(JSON 스키마 유지). 다른 경로는 base 통과.
//
//   경로는 시제품 POS/CD 빌드가 실제로 부르는 경로에 맞춤:
//     POS poll            : GET  /admin/pos/registers/:id/snapshot            (overlay · R-A·R-B 판정 → base 위임)
//     CD  poll            : GET  /customer-display/snapshots/active           (overlay · R-A·R-B 판정 → base 위임)
//     CD  번호 입력 중     : PATCH /customer-display/snapshots/:id              (overlay · last_digit_at 세팅 — R-B 기준 시각)
//     POS 수기 번호 입력   : POST /admin/pos/orders/:id/customer                (overlay · R-D — customer_flow='confirming')
//     POS Hand over 요청  : POST /admin/pos/orders/:id/request-cd-release     (기본 라우트 · cd_release_requested_at 세팅 — base 재사용)
//
//   호출: serve.mjs 가 current proposal id 를 받으면 proposals/<id>/server/routes-overlay.js
//        를 dynamic import 해 base posRoutes/cdRoutes 위에 spread 한다.

import { routes as basePosRoutes } from '../../../server/pos/index.js';
import { cdRoutes as baseCdRoutes } from '../../../server/cd/routes.js';
import { applyPhoneTimeouts, isHandoverResetDue, isKeypadIdleSkipDue } from './phone-timeouts.js';

const DEFAULT_HANDOVER_WAIT_SEC = 30;
const DEFAULT_KEYPAD_TIMEOUT_SEC = 30;

function getPhoneTimeoutSettings(store) {
  const cfg = store.display_config ?? {};
  return {
    handover_wait_sec: Number(cfg.handover_wait_sec ?? DEFAULT_HANDOVER_WAIT_SEC),
    keypad_timeout_sec: Number(cfg.keypad_timeout_sec ?? DEFAULT_KEYPAD_TIMEOUT_SEC),
  };
}

export const cdRoutesProposal = {
  ...baseCdRoutes,

  // CD 1초 폴링 — applyPhoneTimeouts 를 먼저 돌려 R-A·R-B 가 떨어졌으면 snapshot 에 반영.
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
      const snaps = Array.isArray(ctx.store.snapshots) ? ctx.store.snapshots : [];
      const idx = snaps.findIndex((s) => s.id === ctx.params.id);
      if (idx !== -1) {
        snaps[idx].last_digit_at = now.toISOString();
        if (typeof ctx.store.patch === 'function') ctx.store.patch({ snapshots: snaps });
      }
    }
    return r;
  },
};

export const posRoutesProposal = {
  ...basePosRoutes,

  // POS 1초 폴링 — applyPhoneTimeouts 를 먼저 돌려 R-A·R-B 가 떨어졌으면 snapshot 에 반영.
  //   POS 가 보는 snapshot 응답은 base 와 같은 모양 유지.
  'GET /admin/pos/registers/:id/snapshot': (ctx) => {
    const now = ctx.now();
    applyPhoneTimeouts(ctx.store, now, getPhoneTimeoutSettings(ctx.store));
    return basePosRoutes['GET /admin/pos/registers/:id/snapshot'](ctx);
  },

  // R-D — 캐셔 수기 번호 입력 (LateLinkCustomerSheet · POST …/customer) 이 성공하면
  //   활성 스냅샷에 customer_flow_state='confirming' 을 세팅해 CD 가 ConfirmPanel 을 띄우게 한다.
  //   base 라우트는 order.customer 만 세팅하고 응답한다. overlay 는 응답 모양을 바꾸지 않고
  //   snapshot 쪽에만 추가로 손을 댄다.
  'POST /admin/pos/orders/:id/customer': (ctx) => {
    const r = basePosRoutes['POST /admin/pos/orders/:id/customer'](ctx);
    const now = ctx.now();
    const { phone } = ctx.body ?? {};
    if (r.status === 200 && typeof phone === 'string' && phone.length > 0) {
      const snaps = Array.isArray(ctx.store.snapshots) ? ctx.store.snapshots : [];
      const idx = snaps.findIndex((s) => s.order_id === ctx.params.id);
      if (idx !== -1) {
        snaps[idx].customer_phone = phone;
        snaps[idx].customer_flow_state = 'confirming';
        snaps[idx].phone_entry_state = 'done';
        snaps[idx].updated_at = now.toISOString();
        if (typeof ctx.store.patch === 'function') ctx.store.patch({ snapshots: snaps });
      }
    }
    return r;
  },
};

// serve.mjs 가 import 해서 쓰는 조립 함수 — base 전체 routes map 위에 overlay 를 올린다.
export function assembleRoutes({ basePosRoutes: bp, baseCdRoutes: bc }) {
  return { ...bp, ...bc, ...posRoutesProposal, ...cdRoutesProposal };
}

export { applyPhoneTimeouts, isHandoverResetDue, isKeypadIdleSkipDue };
