// sim/core/replay/declared.mjs — M2-1218-B (U4): 재생 규칙을 앱 설정의 선언(v3 칸)으로 읽는다.
//   코어(select.mjs)는 slot · fixture · state · lane 이라는 빈 낱말만 안다. 무엇을 어떻게 채우는지는 설정 replay.{fill,pickers,fixtures,states} 에 있다.
//   옛 설정(v2 칸 이름)도 읽는다 — 그때 코어에 박혀 있던 규칙을 그대로 선언으로 바꿔 준다. 어댑터 3개가 v3 로 옮겨지면(U6 끝) LEGACY 를 지운다.
//   계획서: docs/plans/sim-adapter-contract-v3-20261217.md 6절.

import fs from 'node:fs';

/** v2 설정 · v2 저장 기록의 칸 이름. 이 파일 밖 코어에서 이 이름을 쓰지 않는다. */
const LEGACY = {
  slot: 'phone', secret: 'pin', fixture: 'test_customer', field: 'phone_tail', state: 'returning',
  env: 'SIM_REPLAY_PHONE', id_env: 'SIM_REPLAY_GUEST', digits: 8,
  prefix: 'fake_phone', row: 'customer_row', states: 'customer',
  says: {
    single_lane_only: '번호를 두 화면에서 넣은 길은 아직 다시 걸을 수 없음',
    lookup_mixed: '손님 찾기와 번호 입력이 섞인 길은 아직 다시 걸을 수 없음',
    missing: '시드에 심어 둔 시험 손님이 설정(replay.test_customer)에 없음',
    length: '걸을 때 친 번호({typed}자리)와 시험 손님의 번호({want}자리)가 달라 그 손님을 다시 부를 수 없음',
    secret: 'PIN 을 누른 길 — 새 DB 에 넣을 시험용 PIN 이 없음',
    first_step: '1단계가 앞 손님 화면에서 누른 것 — [버리기] 뒤에 처음부터 다시 걷고 승인 필요',
    typed: '번호 입력', picked: '손님 찾기',
  },
};

const SCHEMA = new URL('../../../specs/sim/replay-rules.schema.json', import.meta.url);
let defs;
const warned = new Set();

/** 설정 fill · pickers 에 적힌 모르는 칸 이름들(오타) — 스키마(specs/sim/replay-rules.schema.json)의 칸과 견준다. 예: 'fill[x].prefix_by_lan'. */
export function unknownKeys(raw) {
  defs ??= fs.existsSync(SCHEMA) ? JSON.parse(fs.readFileSync(SCHEMA, 'utf8')).$defs : null;
  if (!defs) return [];
  const extra = (o, props, at) => Object.keys(o ?? {}).filter((k) => !k.startsWith('_') && !(k in props)).map((k) => `${at}.${k}`);
  return [
    ...(raw?.fill ?? []).flatMap((f) => [...extra(f, defs.fill.properties, `fill[${f.slot}]`), ...extra(f.fresh, defs.fill.properties.fresh.properties, `fill[${f.slot}].fresh`), ...extra(f.known, defs.known.properties, `fill[${f.slot}].known`)]),
    ...(raw?.pickers ?? []).flatMap((p, i) => extra(p, defs.picker.properties, `pickers[${i}]`)),
  ];
}

const lane = (o) => (o && o.lane === undefined && o.app !== undefined ? (({ app, ...rest }) => ({ ...rest, lane: app }))(o) : o);

/**
 * 설정 replay 칸 → 코어가 쓰는 모양. v3 칸이 있으면 그대로, 없으면 v2 칸에서 만든다(칸마다 따로 — 반쯤 옮긴 설정도 읽는다).
 *   declared = 설정이 fill 을 직접 적었는지(v3). 그때만 "적히지 않은 칸을 친 길"을 재생 불가로 본다 — v2 는 예전처럼 안 본다.
 * @returns {{ fill: object[], declared: boolean, pickers: object[], fixtures: object, states: object[], clean: object|undefined, stays: object[], holds: object[] } & object}
 */
export function replayRules(raw = {}) {
  const r = raw ?? {};
  for (const k of unknownKeys(r)) if (!warned.has(k)) { warned.add(k); console.warn(`⚠ 설정 replay.${k} 는 모르는 칸 이름이라 쓰이지 않음 — 오타인지 볼 것 (specs/sim/replay-rules.schema.json)`); }
  const fixtures = r.fixtures ?? (r[LEGACY.fixture] ? { [LEGACY.fixture]: r[LEGACY.fixture] } : {});
  const fill = r.fill ?? [
    {
      slot: LEGACY.slot, env: LEGACY.env, hint: LEGACY.says.typed,
      prefix_by_lane: r[LEGACY.prefix] ?? {},
      fresh: { digits: LEGACY.digits },
      known: { when_state: LEGACY.state, fixture: LEGACY.fixture, field: LEGACY.field, with_prefix: true, missing: LEGACY.says.missing },
      lookup_mixed: LEGACY.says.lookup_mixed, single_lane_only: LEGACY.says.single_lane_only, length_must_match: LEGACY.says.length,
    },
    { slot: LEGACY.secret, unreplayable: LEGACY.says.secret },
  ];
  const pickers = r.pickers ?? [{ row_prefix: r[LEGACY.row] ?? null, fixture: LEGACY.fixture, id_env: LEGACY.id_env, fallback: 'label', hint: LEGACY.says.picked }];
  const states = r.states ?? (r[LEGACY.states] ?? []).map(lane);
  const clean = r.clean && { ...lane(r.clean), first_step_reason: r.clean.first_step_reason ?? LEGACY.says.first_step };
  return { ...r, fill, declared: Array.isArray(r.fill), pickers, fixtures, states, clean, stays: (r.stays ?? []).map(lane), holds: (r.holds ?? []).map(lane) };
}

/** 저장된 길(path.json · case.json 의 replay)이 걸을 때 어떤 상태였는지 — v3 기록 `state` · v2 기록 `customer.state`. */
export const recordedState = (replay) => replay?.state ?? replay?.[LEGACY.states]?.state ?? null;

/** 저장된 길이 걸을 때 쓴 레인별 앞자리 — v3 기록 `prefix_by_lane` · v2 기록 `fake_phone`. 없으면 null(설정의 선언을 쓴다). */
export const recordedPrefix = (replay) => replay?.prefix_by_lane ?? (replay && LEGACY.prefix in replay ? replay[LEGACY.prefix] ?? {} : null);
