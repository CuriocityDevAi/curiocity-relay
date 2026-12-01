/**
 * M1-1130-V · POS /admin/* 처리기 (첫 범위: 기본판매 · 번호입력 · QRIS)
 *
 * CONTRACT §7: ctx = {params, query, body, headers, store, now(), emit()}
 * 응답: {status, body}
 *
 * 스냅샷 도우미 4개 (server/cd/snapshots.js · M2 구현 중 — 없으면 테스트에서 가짜 주입)
 */

import {
  upsertActiveSnapshot,
  getActiveSnapshot,
  setCustomerFlow,
  releaseCd,
  deriveCdOccupancyState,
} from '../cd/snapshots.js';

// ── 내부 헬퍼 ─────────────────────────────────────────────────────────────

function nanoid() {
  return Math.random().toString(36).slice(2, 11);
}

function ok(body) {
  return { status: 200, body };
}

function created(body) {
  return { status: 201, body };
}

function notFound(msg = 'Not found') {
  return { status: 404, body: { message: msg } };
}

function notImpl(path) {
  console.warn(`[sim/pos] 501 미구현 경로: ${path}`);
  return { status: 501, body: { message: `시뮬레이터 미구현: ${path}` } };
}

/** store 헬퍼: 없으면 초기화 */
function ensureList(store, key) {
  if (!store[key]) store[key] = [];
  return store[key];
}

/** 주문 ID → draft_orders 또는 orders 에서 찾기 */
function findOrder(store, orderId) {
  const draft = ensureList(store, 'draft_orders').find((o) => o.id === orderId);
  if (draft) return draft;
  return ensureList(store, 'orders').find((o) => o.id === orderId) ?? null;
}

/** draft_order total 계산 (item price * qty 합) */
function calcTotal(draftOrder) {
  return (draftOrder.items ?? []).reduce((s, it) => s + it.unit_price * it.quantity, 0);
}

// ── 경로 처리기 ────────────────────────────────────────────────────────────

export const routes = {

  // ━━ Auth — 로그인·토큰 검증 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: contexts/auth.tsx:108 sdk.auth.login → POST /auth/user/emailpass
  // preload 로 건너뛰지만 혹시 호출될 경우 가짜 JWT 반환
  'POST /auth/user/emailpass': () => ok('sim_fake_jwt_ok_v1'),
  'POST /auth/token': () => ok({ token: 'sim_fake_jwt_ok_v1' }),

  // 근거: contexts/auth.tsx:220 sdk.admin.user.me() → GET /admin/users/me
  'GET /admin/users/me': (ctx) => {
    const user = (ctx.store.users ?? [])[0] ?? {
      id: 'user_01', email: 'demo@meros.id', first_name: 'Demo', last_name: 'Cashier', role: 'admin',
    };
    return ok({ user });
  },

  // ━━ 판매 채널 — settings.tsx:48-53 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // sdk.admin.salesChannel.retrieve(id) → GET /admin/sales-channels/:id
  'GET /admin/sales-channels': (ctx) => {
    const list = ctx.store.sales_channels ?? [];
    return ok({ sales_channels: list, count: list.length });
  },
  'GET /admin/sales-channels/:id': (ctx) => {
    const sc = (ctx.store.sales_channels ?? []).find((s) => s.id === ctx.params.id);
    if (!sc) return notFound('Sales channel not found');
    return ok({ sales_channel: sc });
  },

  // ━━ 재고 위치 — settings.tsx:54-59 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // sdk.admin.stockLocation.retrieve(id) → GET /admin/stock-locations/:id
  'GET /admin/stock-locations': (ctx) => {
    const list = ctx.store.stock_locations ?? [];
    return ok({ stock_locations: list, count: list.length });
  },
  'GET /admin/stock-locations/:id': (ctx) => {
    const sl = (ctx.store.stock_locations ?? []).find((s) => s.id === ctx.params.id);
    if (!sl) return notFound('Stock location not found');
    return ok({ stock_location: sl });
  },

  // ━━ 지역 — settings.tsx:60-65 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // sdk.admin.region.retrieve(id) → GET /admin/regions/:id
  'GET /admin/regions': (ctx) => {
    const list = ctx.store.regions ?? [];
    return ok({ regions: list, count: list.length });
  },
  'GET /admin/regions/:id': (ctx) => {
    const r = (ctx.store.regions ?? []).find((x) => x.id === ctx.params.id);
    if (!r) return notFound('Region not found');
    return ok({ region: r });
  },

  // ━━ 상품 목록 — api/hooks/products.ts:77 sdk.admin.product.list ━━━━━━━━━
  'GET /admin/products': (ctx) => {
    const products = ctx.store.products ?? [];
    const { limit = 50, offset = 0 } = ctx.query;
    const sliced = products.slice(Number(offset), Number(offset) + Number(limit));
    return ok({ products: sliced, count: products.length, limit: Number(limit), offset: Number(offset) });
  },
  'GET /admin/products/:id': (ctx) => {
    const p = (ctx.store.products ?? []).find((x) => x.id === ctx.params.id);
    if (!p) return notFound('Product not found');
    return ok({ product: p });
  },

  // ━━ 상품 변형 — api/hooks/products.ts:33 sdk.admin.productVariant.list ━━
  'GET /admin/product-variants': (ctx) => {
    const { id } = ctx.query;
    const ids = Array.isArray(id) ? id : (id ? [id] : []);
    const products = ctx.store.products ?? [];
    const variants = [];
    for (const p of products) {
      for (const v of p.variants ?? []) {
        if (!ids.length || ids.includes(v.id)) {
          variants.push({ ...v, inventory_quantity: p.inventory_quantity ?? 0, product_id: p.id });
        }
      }
    }
    return ok({ variants, count: variants.length });
  },

  // ━━ 세션 조회/생성 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/register-session.ts:80,102 · storeport register-sessions/route.ts

  'GET /admin/register-sessions': (ctx) => {
    const sessions = ensureList(ctx.store, 'register_sessions');
    const { status, stock_location_id } = ctx.query;
    let list = sessions;
    if (status) list = list.filter((s) => s.status === status);
    if (stock_location_id) list = list.filter((s) => s.stock_location_id === stock_location_id);
    return ok({ register_sessions: list });
  },

  // 시작 시 자동 open — opening_float 없으면 0
  // 근거: api/hooks/register-session.ts:102 POST body {stock_location_id, opening_float, ...}
  'POST /admin/register-sessions': (ctx) => {
    const { stock_location_id, opening_float = 0, sales_channel_id, opener_nickname } = ctx.body ?? {};
    const session = {
      id: `rsess_${nanoid()}`,
      stock_location_id: stock_location_id ?? 'sloc_01',
      sales_channel_id: sales_channel_id ?? null,
      status: 'open',
      opened_at: ctx.now(),
      opened_by_user_id: 'user_01',
      opening_float: opening_float ?? 0,
      closed_at: null,
      closed_by_user_id: null,
      counted_cash: null,
      expected_cash: null,
      difference: null,
      note: null,
      voided_at: null,
      voided_by_user_id: null,
      z_snapshot: null,
      opener_nickname: opener_nickname ?? null,
    };
    ensureList(ctx.store, 'register_sessions').push(session);
    ctx.emit('SESSION_OPENED', { session_id: session.id });
    return created({ register_session: session });
  },

  // ━━ 고객 (Medusa admin.customer) ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: draft-orders.tsx:207 — sdk.admin.customer.list / .create

  'GET /admin/customers': (ctx) => {
    const { email, limit = 20, offset = 0 } = ctx.query;
    const list = ctx.store.customers ?? [];
    const filtered = email ? list.filter((c) => c.email === email) : list;
    const sliced = filtered.slice(Number(offset), Number(offset) + Number(limit));
    return ok({ customers: sliced, count: filtered.length, limit: Number(limit), offset: Number(offset) });
  },

  'POST /admin/customers': (ctx) => {
    const { email, first_name, last_name, phone } = ctx.body ?? {};
    const existing = (ctx.store.customers ?? []).find((c) => c.email === email);
    if (existing) return created({ customer: existing });
    const newCustomer = {
      id: `cust_${nanoid()}`,
      email: email ?? null,
      first_name: first_name ?? null,
      last_name: last_name ?? null,
      phone: phone ?? null,
      phone_e164: null,
      phone_display: null,
      loyalty_consent_at: null,
      store_credit_balance: 0,
      addresses: [],
    };
    ensureList(ctx.store, 'customers').push(newCustomer);
    return created({ customer: newCustomer });
  },

  // ━━ Draft Orders ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/draft-orders.tsx:341,361

  'GET /admin/draft-orders': (ctx) => {
    const list = ensureList(ctx.store, 'draft_orders');
    const { limit = 20, offset = 0 } = ctx.query;
    const sliced = list.slice(Number(offset), Number(offset) + Number(limit));
    return ok({ draft_orders: sliced, count: list.length, limit: Number(limit), offset: Number(offset) });
  },

  'GET /admin/draft-orders/:id': (ctx) => {
    const draft = findOrder(ctx.store, ctx.params.id);
    if (!draft) return notFound('Draft order not found');
    const customer = draft.customer_id ? (ctx.store.customers ?? []).find((c) => c.id === draft.customer_id) ?? null : null;
    return ok({ draft_order: { ...draft, customer: customer ?? draft.customer ?? null } });
  },

  'GET /admin/orders/:id': (ctx) => {
    const order = findOrder(ctx.store, ctx.params.id);
    if (!order) return notFound('Order not found');
    const customer = order.customer_id ? (ctx.store.customers ?? []).find((c) => c.id === order.customer_id) ?? null : null;
    return ok({ order: { ...order, customer: customer ?? order.customer ?? null, custom_display_id: order.display_id } });
  },

  'POST /admin/draft-orders': (ctx) => {
    const { region_id, sales_channel_id, customer_id, metadata } = ctx.body ?? {};
    const draftOrders = ensureList(ctx.store, 'draft_orders');
    const customer = customer_id ? (ctx.store.customers ?? []).find((c) => c.id === customer_id) ?? null : null;
    const draftOrder = {
      id: `draft_${nanoid()}`,
      is_draft_order: true,
      status: 'draft',
      items: [],
      total: 0,
      display_id: draftOrders.length + 1,
      region_id: region_id ?? 'reg_01',
      sales_channel_id: sales_channel_id ?? 'sc_01',
      customer_id: customer_id ?? null,
      customer: customer,
      metadata: metadata ?? {},
      created_at: ctx.now(),
      updated_at: ctx.now(),
    };
    draftOrders.push(draftOrder);
    return created({ draft_order: draftOrder });
  },

  'PATCH /admin/draft-orders/:id': (ctx) => {
    const draft = findOrder(ctx.store, ctx.params.id);
    if (!draft) return notFound('Draft order not found');
    const { metadata, billing_address, shipping_address } = ctx.body ?? {};
    if (metadata !== undefined) draft.metadata = { ...(draft.metadata ?? {}), ...metadata };
    if (billing_address !== undefined) draft.billing_address = billing_address;
    if (shipping_address !== undefined) draft.shipping_address = shipping_address;
    draft.updated_at = ctx.now();
    return ok({ draft_order: draft });
  },

  'DELETE /admin/draft-orders/:id': (ctx) => {
    const list = ensureList(ctx.store, 'draft_orders');
    const idx = list.findIndex((o) => o.id === ctx.params.id);
    if (idx !== -1) list.splice(idx, 1);
    return ok({ id: ctx.params.id, object: 'draft-order', deleted: true });
  },

  // pos 커스텀 draft-orders (split-pending-orders.ts:40)
  'GET /admin/pos/draft-orders': (ctx) => {
    const list = ensureList(ctx.store, 'draft_orders');
    return ok({ draft_orders: list, count: list.length });
  },

  // 상품 담기 (oneshot) · 근거: draft-orders.tsx:732 — body: {add:[{variant_id,quantity}], update:[...]}
  'POST /admin/pos/draft-orders/:id/items': (ctx) => {
    const draftOrders = ensureList(ctx.store, 'draft_orders');
    let order = draftOrders.find((o) => o.id === ctx.params.id);
    if (!order) {
      order = {
        id: ctx.params.id,
        is_draft_order: true,
        status: 'draft',
        items: [],
        total: 0,
        display_id: draftOrders.length + 1,
        created_at: ctx.now(),
        updated_at: ctx.now(),
        metadata: {},
      };
      draftOrders.push(order);
    }

    const body = ctx.body ?? {};
    // oneshot: { add: [...], update: [...] }  or legacy: { variant_id, quantity, unit_price }
    const toAdd = body.add ?? (body.variant_id ? [{ variant_id: body.variant_id, quantity: body.quantity ?? 1, unit_price: body.unit_price }] : []);
    const toUpdate = body.update ?? [];

    const products = ctx.store.products ?? [];
    for (const item of toAdd) {
      const { variant_id, quantity } = item;
      const variant = products.flatMap((p) => p.variants ?? []).find((v) => v.id === variant_id);
      const unit_price = item.unit_price ?? variant?.prices?.[0]?.amount ?? 0;
      const existing = order.items.find((it) => it.variant_id === variant_id);
      if (existing) {
        existing.quantity += Number(quantity);
      } else {
        order.items.push({
          id: `item_${nanoid()}`,
          variant_id,
          quantity: Number(quantity),
          unit_price,
          title: variant?.title ?? variant_id,
        });
      }
    }
    for (const { item_id, quantity } of toUpdate) {
      const item = order.items.find((it) => it.id === item_id);
      if (item && quantity !== undefined) item.quantity = Number(quantity);
    }
    order.total = calcTotal(order);
    ctx.emit('ITEM_ADDED', { order_id: order.id, count: toAdd.length });
    return ok({ draft_order: order, elapsed_ms: 1 });
  },

  // edit 사이클 (beginEdit/addItems/updateItem/confirmEdit/cancelEdit) ← 폴백 경로
  'POST /admin/draft-orders/:id/edit': (ctx) => {
    const draft = findOrder(ctx.store, ctx.params.id);
    if (!draft) return notFound('Draft order not found');
    return ok({ draft_order: draft });
  },

  'POST /admin/draft-orders/:id/edit/items': (ctx) => {
    const draft = findOrder(ctx.store, ctx.params.id);
    if (!draft) return notFound('Draft order not found');
    const { items = [] } = ctx.body ?? {};
    const products = ctx.store.products ?? [];
    for (const { variant_id, quantity } of items) {
      const variant = products.flatMap((p) => p.variants ?? []).find((v) => v.id === variant_id);
      const unit_price = variant?.prices?.[0]?.amount ?? 0;
      const existing = draft.items.find((it) => it.variant_id === variant_id);
      if (existing) {
        existing.quantity += Number(quantity);
      } else {
        draft.items.push({
          id: `item_${nanoid()}`,
          variant_id,
          quantity: Number(quantity),
          unit_price,
          title: variant?.title ?? variant_id,
        });
      }
    }
    draft.total = calcTotal(draft);
    return ok({ draft_order: draft });
  },

  'POST /admin/draft-orders/:id/edit/items/item/:itemId': (ctx) => {
    const draft = findOrder(ctx.store, ctx.params.id);
    if (!draft) return notFound('Draft order not found');
    const { quantity } = ctx.body ?? {};
    const item = draft.items.find((it) => it.id === ctx.params.itemId);
    if (item && quantity !== undefined) {
      item.quantity = Number(quantity);
      draft.total = calcTotal(draft);
    }
    return ok({ draft_order: draft });
  },

  'POST /admin/draft-orders/:id/edit/confirm': (ctx) => {
    const draft = findOrder(ctx.store, ctx.params.id);
    if (!draft) return notFound('Draft order not found');
    return ok({ draft_order: draft });
  },

  'DELETE /admin/draft-orders/:id/edit': (ctx) => {
    return ok({ ok: true });
  },

  // draft → order 전환 · 근거: draft-orders.tsx:1366
  'POST /admin/draft-orders/:id/convert-to-order': (ctx) => {
    const draftOrders = ensureList(ctx.store, 'draft_orders');
    const idx = draftOrders.findIndex((o) => o.id === ctx.params.id);
    if (idx === -1) {
      const existing = ensureList(ctx.store, 'orders').find((o) => o.id === ctx.params.id);
      if (existing) return ok({ order: existing });
      return notFound('Draft order not found');
    }
    const draft = draftOrders.splice(idx, 1)[0];
    const order = {
      ...draft,
      is_draft_order: false,
      status: 'pending',
      payment_status: 'not_paid',
      fulfillment_status: 'not_fulfilled',
      converted_at: ctx.now(),
      updated_at: ctx.now(),
    };
    ensureList(ctx.store, 'orders').push(order);
    ctx.emit('ORDER_CREATED', { order_id: order.id });
    return ok({ order });
  },

  // ━━ 상품 목록 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/products.ts:77 — sdk.admin.product.list()

  'GET /admin/products': (ctx) => {
    const products = ctx.store.products ?? [];
    const { limit = 20, offset = 0 } = ctx.query;
    const sliced = products.slice(Number(offset), Number(offset) + Number(limit));
    // variants 에 manage_inventory/prices 보정
    const enriched = sliced.map((p) => ({
      ...p,
      variants: (p.variants ?? []).map((v) => ({
        ...v,
        manage_inventory: false,
        prices: v.prices ?? [],
      })),
      status: 'published',
    }));
    return ok({ products: enriched, count: products.length, limit: Number(limit), offset: Number(offset) });
  },

  'GET /admin/products/:id': (ctx) => {
    const products = ctx.store.products ?? [];
    const p = products.find((x) => x.id === ctx.params.id || x.handle === ctx.params.id);
    if (!p) return notFound('Product not found');
    return ok({ product: p });
  },

  'GET /admin/product-variants': (ctx) => {
    const products = ctx.store.products ?? [];
    const idFilter = ctx.query['id[]'] ? (Array.isArray(ctx.query['id[]']) ? ctx.query['id[]'] : [ctx.query['id[]']]) : null;
    const variants = products.flatMap((p) =>
      (p.variants ?? []).map((v) => ({ ...v, inventory_quantity: p.inventory_quantity ?? 0, manage_inventory: false }))
    );
    const filtered = idFilter ? variants.filter((v) => idFilter.includes(v.id)) : variants;
    return ok({ variants: filtered, count: filtered.length });
  },

  // ━━ 세팅 조회 (settings context) ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: contexts/settings.tsx:49-67 — sdk.admin.{salesChannel,stockLocation,region}.retrieve()

  'GET /admin/stock-locations': (ctx) => {
    const list = ctx.store.stock_locations ?? [];
    return ok({ stock_locations: list, count: list.length });
  },

  'GET /admin/stock-locations/:id': (ctx) => {
    const list = ctx.store.stock_locations ?? [];
    const loc = list.find((x) => x.id === ctx.params.id) ?? list[0];
    if (!loc) return notFound('Stock location not found');
    return ok({ stock_location: loc });
  },

  'GET /admin/sales-channels': (ctx) => {
    const list = ctx.store.sales_channels ?? [];
    return ok({ sales_channels: list, count: list.length });
  },

  'GET /admin/sales-channels/:id': (ctx) => {
    const list = ctx.store.sales_channels ?? [];
    const sc = list.find((x) => x.id === ctx.params.id) ?? list[0];
    if (!sc) return notFound('Sales channel not found');
    return ok({ sales_channel: sc });
  },

  'GET /admin/regions': (ctx) => {
    const list = ctx.store.regions ?? [];
    return ok({ regions: list, count: list.length });
  },

  'GET /admin/regions/:id': (ctx) => {
    const list = ctx.store.regions ?? [];
    const r = list.find((x) => x.id === ctx.params.id) ?? list[0];
    if (!r) return notFound('Region not found');
    return ok({ region: r });
  },

  // ━━ 재고 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/products.ts:123

  'GET /admin/inventory-items': (ctx) => {
    const { variant_id } = ctx.query;
    const products = ctx.store.products ?? [];
    let qty = 0;
    for (const p of products) {
      const v = (p.variants ?? []).find((v) => v.id === variant_id);
      if (v) { qty = p.inventory_quantity ?? 0; break; }
    }
    return ok({
      inventory_items: [{ id: `inv_${variant_id}`, variant_id, stocked_quantity: qty, reserved_quantity: 0 }],
    });
  },

  // ━━ POS 설정 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/pos-settings.ts:46

  'GET /admin/pos/settings': (ctx) => {
    const settings = ctx.store.pos_settings ?? {};
    return ok(settings);
  },

  // ━━ 사용자 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/users.ts:19

  'GET /admin/users/:id': (ctx) => {
    const users = ctx.store.users ?? [];
    const user = users.find((u) => u.id === ctx.params.id) ?? users[0];
    if (!user) return notFound('User not found');
    return ok({ user });
  },

  // ━━ Quote ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/pos-quote.ts:48,62
  // 응답: {subtotal, service_charge:{pct,amount}, tax:{label,pct,amount}, grand_total, store:{...}}

  'GET /admin/pos/orders/:id/quote': (ctx) => {
    const order = findOrder(ctx.store, ctx.params.id);
    if (!order) return notFound('Order not found');
    const settings = ctx.store.pos_settings ?? {};
    const subtotal = order.total ?? 0;
    const sc_pct = settings.sc_pct ?? 0;
    const pb1_pct = settings.pb1_pct ?? 0;
    const sc_amount = Math.round(subtotal * sc_pct / 100);
    const pb1_amount = Math.round((subtotal + sc_amount) * pb1_pct / 100);
    const grand_total = subtotal + sc_amount + pb1_amount;
    return ok({
      subtotal,
      service_charge: sc_pct > 0 ? { pct: sc_pct, amount: sc_amount } : null,
      tax: pb1_pct > 0 ? { label: 'PB1', pct: pb1_pct, amount: pb1_amount } : null,
      grand_total,
      store: { id: ctx.store.store?.id, name: ctx.store.store?.name, logo_url: ctx.store.store?.logo_url ?? null },
    });
  },

  // ━━ Checkout Snapshot ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/pos-loyalty.ts:140,152 · CONTRACT §7 upsertActiveSnapshot

  'POST /admin/pos/orders/:id/checkout-snapshot': (ctx) => {
    const body = ctx.body ?? {};
    const { register_session_id, stage, pos_screen, snapshot_state } = body;
    // pos_screen 우선순위: 명시적 필드 > stage 기반 추론
    const resolvedScreen = pos_screen ?? (stage === 'cart' ? 'cart' : 'checkout');
    // snapshot_state: 'paid' pos_screen 에서 자동 전이
    const resolvedState = snapshot_state ?? (resolvedScreen === 'paid' ? 'paid' : undefined);
    const patch = {
      order_id: ctx.params.id,
      register_session_id,
      pos_screen: resolvedScreen,
      server_now: ctx.now(),
    };
    if (resolvedState) patch.snapshot_state = resolvedState;
    // 추가 필드 직접 전달 (qr_string, amount, seq 등)
    for (const [k, v] of Object.entries(body)) {
      if (!['register_session_id', 'stage', 'pos_screen', 'snapshot_state'].includes(k)) {
        patch[k] = v;
      }
    }
    const snap = upsertActiveSnapshot(ctx.store, patch);
    return ok({ snapshot: snap });
  },

  'DELETE /admin/pos/orders/:id/checkout-snapshot': (ctx) => {
    // snapshot 만료 — CD 를 idle 로
    upsertActiveSnapshot(ctx.store, {
      order_id: ctx.params.id,
      pos_screen: null,
      snapshot_state: 'expired',
      server_now: ctx.now(),
    });
    return ok({ ok: true });
  },

  // ━━ Loyalty Sessions (pairing) ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/pos-loyalty.ts:110

  'POST /admin/pos/loyalty/sessions': (ctx) => {
    return ok({ pair_code: `DEMO${nanoid().slice(0, 4).toUpperCase()}`, expires_in_seconds: 300 });
  },

  // ━━ 고객 연결 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/pos-loyalty.ts:123, pos-orders.ts:196,213,226

  'POST /admin/pos/orders/:id/customer': (ctx) => {
    const order = findOrder(ctx.store, ctx.params.id);
    if (!order) return notFound('Order not found');
    const { phone } = ctx.body ?? {};
    const customer = (ctx.store.customers ?? []).find((c) => c.phone === phone || c.phone_e164 === phone);
    order.customer = customer ?? null;
    if (customer) order.customer_id = customer.id;
    return ok({ ok: true, customer: customer ?? null, created: !customer });
  },

  // ━━ 고객 검색 / 생성 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/customers.ts:66,100,125

  'GET /admin/pos/customers/search': (ctx) => {
    const { q = '' } = ctx.query;
    const customers = ctx.store.customers ?? [];
    const results = customers.filter(
      (c) => c.phone?.includes(q) || c.first_name?.includes(q) || c.last_name?.includes(q),
    );
    return ok({ customers: results, count: results.length });
  },

  'POST /admin/pos/customers/search': (ctx) => {
    const { q = '', phone } = ctx.body ?? {};
    const customers = ctx.store.customers ?? [];
    const term = phone ?? q;
    const results = customers.filter(
      (c) => c.phone?.includes(term) || c.phone_e164?.includes(term) || c.first_name?.includes(term),
    );
    return ok({ customers: results, count: results.length });
  },

  'POST /admin/pos/customers': (ctx) => {
    const { phone, first_name, last_name, email, consent } = ctx.body ?? {};
    const existing = (ctx.store.customers ?? []).find((c) => c.phone === phone || c.phone_e164 === phone);
    if (existing) return ok({ customer: existing, created: false, filled: [] });
    const newCustomer = {
      id: `cust_${nanoid()}`,
      email: email ?? null,
      first_name: first_name ?? null,
      last_name: last_name ?? null,
      phone,
      phone_e164: phone?.startsWith('0') ? `+62${phone.slice(1)}` : phone,
      phone_display: phone,
      loyalty_consent_at: consent ? ctx.now() : null,
      store_credit_balance: 0,
    };
    ensureList(ctx.store, 'customers').push(newCustomer);
    return ok({ customer: newCustomer, created: true, filled: [] });
  },

  // ━━ 번호 입력 요청 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/ask-phone-on-display.ts:31

  'POST /admin/pos/orders/:id/ask-phone-on-display': (ctx) => {
    const snap = getActiveSnapshot(ctx.store);
    if (snap) {
      snap.pos_screen = 'loyalty_entry';
      snap.phone_entry_state = 'waiting';
      snap.phone_partial = '';
      snap.server_now = ctx.now();
    }
    ctx.emit('PHONE_ASKED', { order_id: ctx.params.id });
    return ok({ ok: true });
  },

  // ━━ Tenders ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/pos-payments.ts:171
  // 응답: {ok, order_id, provider_id, amount, order_type, payment_collection_id,
  //        payment_session_id, payment_id, receipt_id, receipt_no, method}

  'POST /admin/pos/orders/:id/tenders': (ctx) => {
    const { provider_id, input = {}, amount, order_type = 'takeaway', register_session_id } = ctx.body ?? {};
    const order = findOrder(ctx.store, ctx.params.id);
    if (!order) return notFound('Order not found');

    const grandTotal = order.total ?? 0;
    const paidAmount = amount ?? grandTotal;
    const pcId = `pcol_${nanoid()}`;
    const psId = `psess_${nanoid()}`;

    // QRIS short-circuit: 결제 대기 상태로 반환 (qr_string · expires_at 필수)
    // 근거: storeport tenders/route.ts:1080-1114 · apps/pos/tender-cash:279 "QR data not returned"
    const isQris = typeof provider_id === 'string' && provider_id.startsWith('pp_xendit_qris_');
    if (isQris) {
      const prid = `prid_${nanoid()}`;
      const qrString = `00020101021226590016A00000066720110113${nanoid()}5204000053033605${String(paidAmount).padStart(6,'0')}5802ID5920MEROS DEMO JAKARTA6013JAKARTA PUSAT62070503***6304`;
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      if (!ctx.store.qris_sessions) ctx.store.qris_sessions = {};
      ctx.store.qris_sessions[ctx.params.id] = {
        ok: true, order_id: ctx.params.id, status: 'pending',
        qr_string: qrString, payment_collection_id: pcId, payment_session_id: psId,
        payment_request_id: prid, expires_at: expiresAt, amount: paidAmount, test_mode: true,
      };
      ctx.emit('QR_GENERATED', { order_id: ctx.params.id, payment_request_id: prid });
      return ok({
        ok: true, order_id: ctx.params.id, provider_id, amount: paidAmount,
        order_type, pending: true, method: 'qris',
        payment_collection_id: pcId, payment_session_id: psId,
        payment_request_id: prid, qr_string: qrString, expires_at: expiresAt,
        test_mode: true, tender_sequence: 1, paid_so_far: paidAmount, remaining: 0,
        is_complete: false, grand_total: grandTotal, converted: false,
        is_draft_order: Boolean(order.is_draft_order),
        receipt_id: null, receipt_no: null, receipt_kind: null,
      });
    }

    const receiptId = `rcpt_${nanoid()}`;
    const receiptNo = `R-${Date.now().toString().slice(-6)}`;

    if (!order.tenders) order.tenders = [];
    order.tenders.push({
      method: provider_id?.includes('cash') ? 'cash' : 'card',
      amount: paidAmount,
      received_amount: input.received_amount ?? paidAmount,
      at: ctx.now(),
      receipt_id: receiptId,
    });

    // receipt 저장 — snapshot 은 SuccessReceiptAnim 이 직접 접근 (snapshot.tenders 필수)
    const tenderMethod = provider_id?.includes('cash') ? 'cash' : 'card';
    const snapshotTender = {
      method: tenderMethod,
      amount: paidAmount,
      received_amount: input.received_amount ?? paidAmount,
      change: Math.max(0, (input.received_amount ?? paidAmount) - paidAmount),
      at: ctx.now(),
    };
    const storeInfo = ctx.store.store ?? {};
    const posSettings = ctx.store.pos_settings ?? {};
    const receiptItems = (order.items ?? []).map((it) => ({
      title: it.product_title ?? it.title ?? 'Item',
      variant_title: it.variant_title ?? null,
      quantity: it.quantity ?? 1,
      unit_price: it.unit_price ?? 0,
      total: it.unit_price * (it.quantity ?? 1),
      discount: 0,
    }));
    const subtotal = receiptItems.reduce((s, it) => s + it.unit_price * it.quantity, 0);
    const snapshot = {
      store: { name: storeInfo.name ?? 'Demo Store', address: posSettings.store_address ?? '', phone: null, npwp: null, logo_url: storeInfo.logo_url ?? null },
      header: storeInfo.header ?? '',
      footer: storeInfo.footer ?? '',
      logo_mode: 'wordmark',
      cashier: null,
      register_session_id: register_session_id ?? null,
      order_display_id: order.display_id ?? null,
      items: receiptItems,
      subtotal,
      discount_total: 0,
      tax: { show: false },
      grand_total: grandTotal,
      tenders: [snapshotTender],
      order_type: order_type ?? 'takeaway',
      preorder: null,
      labels: {
        subtotal: 'Subtotal', discount: 'Discount', total: 'Total',
        received: 'Received', change: 'Change', approval: 'Approval',
        copy_watermark: 'COPY', refund_watermark: 'REFUND',
      },
    };
    ensureList(ctx.store, 'receipts').push({
      id: receiptId,
      receipt_no: receiptNo,
      kind: 'sale',
      order_id: ctx.params.id,
      snapshot,
      delivered_via: null,
      reprint_count: 0,
      parent_receipt_id: null,
      issued_at: ctx.now(),
      cashier_user_id: ctx.body?.cashier_user_id ?? null,
      register_session_id: register_session_id ?? null,
      public_token: `pt_${nanoid()}`,
    });

    upsertActiveSnapshot(ctx.store, {
      order_id: ctx.params.id,
      register_session_id: register_session_id ?? null,
      pos_screen: 'paid',
      snapshot_state: 'paid',
      paid_at: ctx.now(),
      server_now: ctx.now(),
    });
    ctx.emit(provider_id?.includes('cash') ? 'CASH_PAID' : 'CARD_PAID', {
      order_id: ctx.params.id,
      receipt_id: receiptId,
      amount: paidAmount,
    });

    return ok({
      ok: true,
      order_id: ctx.params.id,
      provider_id,
      amount: paidAmount,
      order_type,
      payment_collection_id: pcId,
      payment_session_id: psId,
      payment_id: `pay_${nanoid()}`,
      receipt_id: receiptId,
      receipt_no: receiptNo,
      method: tenderMethod,
    });
  },

  // ━━ QRIS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/pos-qris.ts:57,70,87,109,121

  // QRIS 세션 생성
  'POST /admin/pos/orders/:id/qris-pending': (ctx) => {
    const order = findOrder(ctx.store, ctx.params.id);
    if (!order) return notFound('Order not found');
    const prid = `prid_${nanoid()}`;
    const session = {
      ok: true,
      order_id: ctx.params.id,
      status: 'pending',
      qr_string: `00020101021226590016A0000006672011011302${nanoid()}520400005303360540${order.total ?? 0}5802ID5920MEROS DEMO JAKARTA6013JAKARTA PUSAT62070503***6304`,
      payment_collection_id: `pcol_${nanoid()}`,
      payment_session_id: `psess_${nanoid()}`,
      payment_request_id: prid,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      amount: order.total ?? 0,
    };
    if (!ctx.store.qris_sessions) ctx.store.qris_sessions = {};
    ctx.store.qris_sessions[ctx.params.id] = { ...session, test_mode: true };
    ctx.emit('QR_GENERATED', { order_id: ctx.params.id, payment_request_id: prid });
    return ok(session);
  },

  // QRIS 기존 세션 조회
  'GET /admin/pos/orders/:id/qris-pending': (ctx) => {
    const session = ctx.store.qris_sessions?.[ctx.params.id];
    if (!session || session.status === 'paid' || session.status === 'cancelled') {
      return ok({ ok: true, order_id: ctx.params.id, status: 'none' });
    }
    return ok(session);
  },

  // QRIS 상태 폴링 — qris-status?payment_request_id=
  // 근거: api/hooks/pos-qris.ts:70 · 폴링 응답
  'GET /admin/pos/orders/:id/qris-status': (ctx) => {
    const session = ctx.store.qris_sessions?.[ctx.params.id];
    if (!session) return ok({ status: 'failed', order_id: ctx.params.id });
    return ok({
      status: session.status ?? 'pending',
      qr_string: session.qr_string,
      expires_at: session.expires_at,
      payment_request_id: session.payment_request_id,
      order_id: ctx.params.id,
      receipt_id: session.receipt_id ?? null,
      receipt_no: session.receipt_no ?? null,
      test_mode: session.test_mode ?? true,
    });
  },

  // QRIS 재발행
  // 근거: api/hooks/pos-qris.ts:87
  'POST /admin/pos/orders/:id/qris-regenerate': (ctx) => {
    const prid = `prid_${nanoid()}`;
    const order = findOrder(ctx.store, ctx.params.id);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    if (ctx.store.qris_sessions?.[ctx.params.id]) {
      ctx.store.qris_sessions[ctx.params.id].payment_request_id = prid;
      ctx.store.qris_sessions[ctx.params.id].expires_at = expiresAt;
      ctx.store.qris_sessions[ctx.params.id].status = 'pending';
    }
    ctx.emit('QR_GENERATED', { order_id: ctx.params.id, payment_request_id: prid });
    return ok({
      qr_string: `00020101021226590016A0000006672011011302${nanoid()}5204000053033605${order?.total ?? 0}5802ID5920MEROS DEMO6304`,
      expires_at: expiresAt,
      payment_request_id: prid,
      order_id: ctx.params.id,
    });
  },

  // QRIS 취소
  // 근거: api/hooks/pos-qris.ts:109
  'POST /admin/pos/orders/:id/qris-cancel': (ctx) => {
    if (ctx.store.qris_sessions?.[ctx.params.id]) {
      ctx.store.qris_sessions[ctx.params.id].status = 'cancelled';
    }
    ctx.emit('QRIS_CANCELLED', { order_id: ctx.params.id });
    return ok({ ok: true });
  },

  // QRIS 결제 시뮬레이션 (개발용) — 실제로 paid 상태로 전환
  // 근거: api/hooks/pos-qris.ts:121
  'POST /admin/pos/orders/:id/qris-simulate': (ctx) => {
    const session = ctx.store.qris_sessions?.[ctx.params.id];
    if (!session) return notFound('QRIS session not found');
    const receiptId = `rcpt_${nanoid()}`;
    const receiptNo = `R-${Date.now().toString().slice(-6)}`;
    session.status = 'paid';
    session.receipt_id = receiptId;
    session.receipt_no = receiptNo;
    const order = findOrder(ctx.store, ctx.params.id);
    if (order) {
      const storeInfo = ctx.store.store ?? {};
      ensureList(ctx.store, 'receipts').push({
        id: receiptId,
        order_id: ctx.params.id,
        receipt_no: receiptNo,
        kind: 'sale',
        snapshot: {
          store: { name: storeInfo.name ?? 'Meros Demo', address: storeInfo.address ?? null, phone: storeInfo.phone ?? null, npwp: null, logo_url: null },
          header: '',
          footer: '',
          logo_mode: 'wordmark',
          cashier: null,
          register_session_id: null,
          order_display_id: order.display_id ?? null,
          items: (order.items ?? []).map(it => ({
            title: it.title ?? it.variant?.product?.title ?? 'Item',
            variant_title: it.variant?.title ?? null,
            quantity: it.quantity ?? 1,
            unit_price: it.unit_price ?? 0,
            line_total: it.total ?? 0,
            discount: 0,
          })),
          subtotal: order.total ?? 0,
          discount_total: 0,
          tax: { show: false },
          grand_total: order.total ?? 0,
          tenders: [{ method: 'qris', amount: order.total ?? 0, at: ctx.now() }],
          order_type: 'takeaway',
          preorder: null,
          labels: { subtotal: 'Subtotal', discount: 'Discount', total: 'Total', received: 'Received', change: 'Change', approval: 'Approval' },
        },
        delivered_via: null,
        reprint_count: 0,
        parent_receipt_id: null,
        issued_at: ctx.now(),
        cashier_user_id: null,
        register_session_id: null,
        public_token: `pt_${nanoid()}`,
      });
    }
    ctx.emit('QRIS_PAID', { order_id: ctx.params.id, receipt_id: receiptId });
    upsertActiveSnapshot(ctx.store, {
      order_id: ctx.params.id,
      pos_screen: 'paid',
      snapshot_state: 'paid',
      paid_at: ctx.now(),
      server_now: ctx.now(),
    });
    return ok({ ok: true, status: 'PENDING', payment_request_id: session.payment_request_id, amount: session.amount });
  },

  // ━━ 결제 완료 (pos-complete) ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/register-session.ts:202,237, draft-orders.tsx:1378

  'POST /admin/register-sessions/:id/pos-complete': (ctx) => {
    const { order_id } = ctx.body ?? {};
    const order = findOrder(ctx.store, order_id);
    if (order) order.status = 'completed';
    return ok({ ok: true, session_id: ctx.params.id, order_id });
  },

  // ━━ fulfill ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/pos-payments.ts:251, pos-orders.ts:55

  'POST /admin/pos/orders/:id/fulfill': (ctx) => {
    const order = findOrder(ctx.store, ctx.params.id);
    if (order) order.fulfillment_status = 'fulfilled';
    return ok({ ok: true, fulfillment_id: `ful_${nanoid()}`, fulfilled_at: ctx.now() });
  },

  'POST /admin/register-sessions/:id/fulfill': (ctx) => {
    return ok({ ok: true, session_id: ctx.params.id });
  },

  // ━━ 영수증 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/pos-payments.ts:216, pos-orders.ts:34

  'GET /admin/pos/receipts/:id': (ctx) => {
    const receipts = ctx.store.receipts ?? [];
    const receipt = receipts.find((r) => r.id === ctx.params.id);
    if (!receipt) return notFound('Receipt not found');
    return ok({ receipt });
  },

  // ━━ 손님 화면 스냅샷 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/pos-loyalty.ts:57,83

  'GET /admin/pos/registers/:id/snapshot': (ctx) => {
    const snap = getActiveSnapshot(ctx.store);
    if (snap) snap.polled_at = ctx.now();
    return ok({ snapshot: snap ?? null });
  },

  // 근거: api/hooks/pos-loyalty.ts:171 · POST /admin/pos/customer-display/snapshots/:id
  'POST /admin/pos/customer-display/snapshots/:id': (ctx) => {
    const snap = upsertActiveSnapshot(ctx.store, { ...ctx.body, server_now: ctx.now() });
    return ok({ snapshot: snap });
  },

  // ━━ Customer Flow ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/customer-flow.ts:30, pos-loyalty.ts:214

  'POST /admin/pos/customer-flow': (ctx) => {
    const { action, register_session_id } = ctx.body ?? {};
    const snap = getActiveSnapshot(ctx.store);
    const flow = snap?.customer_flow ?? { state: 'none', phone: null, phone_masked: null, is_first_visit: false, points_balance: null, points_to_earn: null, points_earned: null, source: null, updated_at: ctx.now() };

    if (action === 'start_entry') {
      flow.state = 'entering';
      flow.updated_at = ctx.now();
      if (snap) { snap.phone_entry_state = 'waiting'; snap.phone_partial = ''; snap.pos_screen = 'loyalty_entry'; snap.server_now = ctx.now(); }
      ctx.emit('PHONE_ASKED', { register_session_id });
    } else if (action === 'cancel_entry') {
      flow.state = 'none';
      flow.updated_at = ctx.now();
      if (snap) { snap.phone_entry_state = undefined; snap.server_now = ctx.now(); }
    }

    if (snap) snap.customer_flow = flow;
    return ok({ ok: true, customer_flow: flow, snapshot: snap });
  },

  // ━━ Phone Entry (결제 완료 후) ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/customer-flow.ts:72

  'POST /admin/pos/orders/:id/phone-entry': (ctx) => {
    const snap = getActiveSnapshot(ctx.store);
    if (!snap) return ok({ eligible: false, reason: 'no_snapshot', snapshot: null });
    snap.phone_entry_state = 'waiting';
    snap.phone_partial = '';
    snap.pos_screen = 'loyalty_entry';
    snap.server_now = ctx.now();
    ctx.emit('PHONE_ASKED', { order_id: ctx.params.id });
    return ok({ eligible: true, idempotent: false, snapshot: snap });
  },

  // ━━ CD 점유 해제 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/customer-flow.ts:101

  'POST /admin/pos/orders/:id/request-cd-release': (ctx) => {
    // 실제 서버 순서(storeport service.ts:1680-1694 · requestCdReleaseForOrder):
    //   1) target paid snapshot 찾기 → cd_release_requested_at 기록
    //   2) deriveCdOccupancy 결과가 'finished' 면 즉시 cd_released_at 세팅
    //      → 응답 state = 'released'
    //   3) 'in_progress' (loyalty 5s 창 등) 면 요청만 남기고 응답 state = 'in_progress'
    //      → 다음 폴링에서 finalizeReleaseRequestsForRegister 가 승격
    const orderId = ctx.params.id;
    const now = ctx.now() instanceof Date ? ctx.now() : new Date(ctx.now());
    const snaps = Array.isArray(ctx.store.snapshots) ? ctx.store.snapshots : [];
    const target = snaps.find(s => s.order_id === orderId && s.snapshot_state === 'paid')
      ?? snaps.find(s => s.order_id === orderId);

    if (!target) return ok({ ok: false, reason: 'no_snapshot', snapshot: null });
    // 실제 서버는 target.paid_at 를 '결제 완료' 신호로 쓴다. 가짜 서버는 snapshot_state='paid'
    // 전이를 직접 세팅하므로 동치 — paid_at 가 없으면 지금 세팅 (멱등).
    if (target.snapshot_state !== 'paid') return ok({ ok: false, reason: 'not_paid', snapshot: null });
    if (!target.paid_at) target.paid_at = now.toISOString();
    if (target.cd_released_at) {
      return ok({ ok: true, state: 'released', snapshot: target });
    }

    target.cd_release_requested_at = target.cd_release_requested_at ?? now.toISOString();
    const occState = deriveCdOccupancyState(target, now);
    if (occState === 'finished') {
      target.cd_released_at = now.toISOString();
      target.updated_at = now.toISOString();
    }
    if (typeof ctx.store.patch === 'function') ctx.store.patch({ snapshots: snaps });
    ctx.emit('HAND_OVER', { order_id: orderId, requested_at: now.toISOString() });
    return ok({
      ok: true,
      state: occState === 'finished' ? 'released' : 'in_progress',
      snapshot: target,
    });
  },

  // 근거: api/hooks/customer-flow.ts:119

  'POST /admin/pos/registers/:id/release-cd': (ctx) => {
    releaseCd(ctx.store, { register_id: ctx.params.id, released_at: ctx.now() });
    ctx.emit('CD_RELEASED', { register_id: ctx.params.id, released_at: ctx.now() });
    return ok({ ok: true });
  },

  // ━━ 다음 손님 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 근거: api/hooks/pos-loyalty.ts:192

  'POST /admin/pos/registers/:id/next-customer': (ctx) => {
    releaseCd(ctx.store, { register_id: ctx.params.id, released_at: ctx.now() });
    ctx.emit('NEXT_CUSTOMER', { register_id: ctx.params.id });
    return ok({ ok: true });
  },

  // ━━ 미구현(제외) 경로 — 501 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // 첫 범위 밖: 환불 · x/z 리포트 · close session · cash-movements

  'GET /admin/register-sessions/:id/x-report': () => notImpl('x-report'),
  'GET /admin/register-sessions/:id/z-report/text': () => notImpl('z-report/text'),
  'POST /admin/register-sessions/:id/close': () => notImpl('close-session'),
  'POST /admin/register-sessions/:id/cash-movements': () => notImpl('cash-movements'),
  'POST /admin/pos/orders/:id/void': () => notImpl('void'),
  'POST /admin/pos/orders/:id/return': () => notImpl('return'),
  'POST /admin/pos/orders/:id/refund': () => notImpl('refund'),
  'GET /admin/pos/orders/:id/refund-status': () => notImpl('refund-status'),
  'POST /admin/pos/manager-pin/verify': () => notImpl('manager-pin/verify'),
  'POST /admin/pos/orders-list': () => notImpl('orders-list'),
};
