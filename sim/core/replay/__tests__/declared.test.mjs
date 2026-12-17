// M2-1218-B (U4) — 재생 규칙이 코드가 아니라 앱 설정의 선언(replay.fill · pickers · fixtures · states · clean.lane · stays/holds[].lane)에서 오는지.
//   실행: node --test sim/core/replay/__tests__/declared.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { selectPaths, walkable } from '../select.mjs';
import { replayRules } from '../declared.mjs';
import { ROOT } from '../stack.mjs';

const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const SCHEMA = readJson(path.join(ROOT, 'specs/sim/replay-rules.schema.json'));
const SEED = { source: 'fallback_seed', dev_db_copy: false, files_sha256: 'f', data_sha256: 'd' };

/** 레인 · 상태 · 단계를 받아 채널 사본을 만든다. 기록은 v3 모양(state · prefix_by_lane) 또는 v2 모양(customer · fake_phone). */
function channel(paths, { lane = 'a', record = (state) => ({ state }) } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'declared-test-'));
  for (const [id, { steps, state = 'none', values }] of Object.entries(paths)) {
    const d = path.join(dir, 'paths', id);
    fs.mkdirSync(d, { recursive: true });
    const replay = { schema: 1, seed: SEED, start: { region: 'R', currency: 'idr', register: 'open', login: { [lane]: 'signed_in' } }, ...record(state) };
    fs.writeFileSync(path.join(d, 'path.json'), JSON.stringify({ id, name: id, status: 'approved', step_count: steps.length, replay }));
    fs.writeFileSync(path.join(d, 'trace.jsonl'), steps.map((s) => JSON.stringify(s) + '\n').join(''));
    fs.writeFileSync(path.join(d, 'expected.json'), JSON.stringify({ steps: steps.map((s) => ({ n: s.n, values: values ?? [{ app: lane, testid: 'sum', assert_type: 'exact', expected: 'Rp 1', visible: true }] })), alerts: [] }));
  }
  return dir;
}
const at = (lane) => (n, o = {}) => ({ n, app: lane, kind: 'click', selector: `[data-testid="t${n}"]`, testid: `t${n}`, name: null, label: null, value: null, screen: 's', wait_for: [{ app: lane, testid: 'x' }], ...o });
const seeded = (fn) => { const was = Math.random; let s = 7; Math.random = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; try { return fn(); } finally { Math.random = was; } };
const plan = (dir, rules) => seeded(() => selectPaths(dir, { rules }).map(({ id, state, reason, env, hint, spec }) => ({ id, state, reason, env, hint, spec })));

// 어댑터 설정 — 앱 이름을 박지 않고 sim/apps/*/sim.config.json 중 replay.fill 을 선언한 것을 모두 돈다.
const ADAPTERS = fs.readdirSync(path.join(ROOT, 'sim/apps')).map((id) => path.join(ROOT, 'sim/apps', id, 'sim.config.json')).filter((f) => fs.existsSync(f)).map(readJson);
const DECLARED = ADAPTERS.filter((c) => Array.isArray(c.replay?.fill));
const lanesOf = (c) => (c.apps ?? []).map((a) => a.id);

test('코어(select.mjs)에는 빈 낱말만 — 칸 · 상태 · 레인 · 업무 낱말 0', () => {
  const src = fs.readFileSync(path.join(ROOT, 'sim/core/replay/select.mjs'), 'utf8');
  const words = [...new Set(['customer', 'phone', 'pin', ...ADAPTERS.flatMap((c) => [...lanesOf(c), ...(c.private_inputs?.slots ?? []).map((x) => x.kind)])])];
  assert.ok(words.length > 3);
  assert.deepEqual(src.match(new RegExp(`\\b(${words.join('|')})\\b`, 'gi')) ?? [], []);
});

test('replay.fill 을 선언한 어댑터: 6절 칸이 v3 이름 · 스키마 칸 밖의 이름 없음 · 레인은 그 어댑터의 레인 · 가리는 칸마다 채울 법', () => {
  assert.ok(DECLARED.length >= 1, 'v3 선언을 쓰는 어댑터가 하나는 있어야 함');
  const keys = (def) => Object.keys(SCHEMA.$defs[def].properties);
  for (const c of DECLARED) {
    const r = c.replay, lanes = lanesOf(c), at = `${c.id} replay`;
    for (const k of ['test_customer', 'customer_row']) assert.equal(r[k], undefined, `${at}.${k} 는 옛 칸 — fixtures · pickers 로`);
    if (r.clean) assert.deepEqual([typeof r.clean.lane, r.clean.app], ['string', undefined], `${at}.clean.lane`);
    for (const x of [...(r.stays ?? []), ...(r.holds ?? [])]) assert.deepEqual([typeof x.lane, x.app], ['string', undefined], `${at} stays/holds lane`);
    for (const f of r.fill) {
      assert.deepEqual(Object.keys(f).filter((k) => !keys('fill').includes(k)), [], `${at}.fill[${f.slot}]`);
      assert.deepEqual(Object.keys(f.known ?? {}).filter((k) => !keys('known').includes(k)), [], `${at}.fill[${f.slot}].known`);
      if (f.known) assert.ok(r.fixtures?.[f.known.fixture]?.[f.known.field] != null, `${at}.fixtures.${f.known.fixture}.${f.known.field}`);
    }
    for (const p of r.pickers ?? []) assert.deepEqual(Object.keys(p).filter((k) => !keys('picker').includes(k)), [], `${at}.pickers`);
    for (const x of r.states ?? []) assert.deepEqual(Object.keys(x).sort(), ['lane', 'state', 'testid'], `${at}.states`);
    for (const l of [r.clean?.lane, ...(r.states ?? []).map((x) => x.lane), ...(r.stays ?? []).map((x) => x.lane), ...(r.holds ?? []).map((x) => x.lane), ...r.fill.flatMap((f) => Object.keys(f.prefix_by_lane ?? {}))].filter(Boolean)) assert.ok(lanes.includes(l), `${at} 레인 ${l} 이 apps 에 없음`);
    for (const { kind } of c.private_inputs?.slots ?? []) {
      const f = r.fill.find((x) => x.slot === kind);
      assert.ok(f, `${c.id}: ${kind} 칸을 친 길은 재생 불가가 된다 — 왜: replay.fill 에 slot "${kind}" 줄이 없어 다시 걸을 때 무엇으로 채울지 모름`);
      assert.ok(f.unreplayable || f.fresh || f.known, `${c.id}: replay.fill[${kind}] 에 unreplayable · fresh · known 중 하나가 있어야 함`);
    }
  }
});

test('옛 이름 거울이 있는 어댑터: 옛 설정(v2)과 새 선언(v3)이 같은 재생 계획을 낸다 — 기록도 v2 모양', () => {
  const mirrored = DECLARED.filter((c) => c.replay.fake_phone && c.replay.customer);
  assert.ok(mirrored.length >= 1, '거울이 있는 어댑터가 없음 — U5 에서 거울을 지웠으면 이 시험도 지운다');
  for (const c of mirrored) {
    const r = c.replay, f = r.fill.find((x) => x.fresh && x.known && x.prefix_by_lane), [picker] = r.pickers;
    const v2 = { ...Object.fromEntries(Object.entries(r).filter(([k]) => !['fill', 'pickers', 'states', 'fixtures'].includes(k))),
      test_customer: r.fixtures[f.known.fixture], customer_row: picker.row_prefix,
      clean: { app: r.clean.lane, idle: r.clean.idle, absent: r.clean.absent }, stays: r.stays.map(({ lane, ...x }) => ({ app: lane, ...x })), holds: r.holds.map(({ lane, ...x }) => ({ app: lane, ...x })) };
    const [T] = Object.keys(f.prefix_by_lane), O = lanesOf(c).find((l) => l !== r.clean.lane), U = Object.keys(f.prefix_by_lane).find((l) => l !== T);
    const S = at(O), K = at(T), want = (f.known.with_prefix ? f.prefix_by_lane[T] : '') + r.fixtures[f.known.fixture][f.known.field];
    const keys = (from, k, s = K) => Array.from({ length: k }, (_, i) => s(from + i, { testid: 'key-•', private: f.slot }));
    const other = r.states.find((x) => x.state !== f.known.when_state)?.state ?? 'none';
    const find = (n) => S(n, { testid: null, selector: 'input', kind: 'input', label: 'find', value: '•••', private: f.slot, lookup: true });
    const pick = (n) => S(n, { testid: null, selector: `[data-testid^="${picker.row_prefix}"]`, label: r.fixtures[picker.fixture].name, pick: true });
    const secret = r.fill.find((x) => x.unreplayable);
    const dir = channel({
      fresh: { steps: [S(1), ...keys(2, want.length)], state: other }, back: { steps: [S(1), ...keys(2, want.length)], state: f.known.when_state },
      short: { steps: [S(1), ...keys(2, want.length - 1)], state: f.known.when_state }, ...(U ? { two: { steps: [S(1), ...keys(2, 2), ...keys(4, 2, at(U))], state: other } } : {}),
      look: { steps: [S(1), find(2), pick(3)] }, ...(secret ? { secret: { steps: [S(1), S(2, { testid: 'key-•', private: secret.slot })] } } : {}),
      first: { steps: [at(r.clean.lane)(1, { testid: 'skip' }), S(2)] }, plain: { steps: [S(1), S(2)] },
    }, { lane: O, record: (state) => ({ customer: { state }, fake_phone: r.fake_phone }) });
    const a = plan(dir, v2), b = plan(dir, r), by = Object.fromEntries(b.map((p) => [p.id, p]));
    assert.deepEqual(b, a, c.id);
    assert.deepEqual(by.back.env, { [f.env]: want });
    assert.equal(by.look.env[f.env], String(r.fixtures[f.known.fixture][f.known.field]));
    assert.match(by.fresh.env[f.env], new RegExp(`^${f.prefix_by_lane[T]}\\d{${f.fresh.digits}}$`));
    assert.equal(by.short.reason, f.length_must_match.replace('{typed}', want.length - 1).replace('{want}', want.length));
    if (U) assert.equal(by.two.reason, f.single_lane_only);
    if (secret) assert.equal(by.secret.reason, secret.unreplayable);
    assert.equal(by.first.reason, r.clean.first_step_reason);
    assert.equal(by.plain.state, 'ready', by.plain.reason);
    // 망가뜨림: 이 칸의 fill 줄을 빼면 번호를 친 길은 까닭 글과 함께 재생 불가
    const cut = plan(dir, { ...r, fill: r.fill.filter((x) => x !== f) }).find((p) => p.id === 'back');
    assert.equal(cut.reason, `${Array.from({ length: want.length }, (_, i) => i + 2).join(', ')}단계에서 친 ${f.slot} 칸을 다시 걸을 때 무엇으로 채울지 설정(replay.fill)에 없음`);
  }
});

// 시험용 설정: 레인 3개(shop · desk · mail) · 메일 칸 · 회원 줄 고르기. 코어를 고치지 않고 설정만으로 채워져야 한다.
const MAIL = {
  states: [{ state: 'guest', lane: 'desk', testid: 'hello' }, { state: 'member', lane: 'desk', testid: 'welcome-back' }],
  fixtures: { member: { name: 'Test Member', email: 'member@example.com' } },
  fill: [{ slot: 'email', prefix_by_lane: { mail: 'sim+' }, fresh: { digits: 6, suffix: '@example.com' }, known: { when_state: 'member', fixture: 'member', field: 'email' }, env: 'SIM_REPLAY_EMAIL', hint: '메일 입력' }],
  pickers: [{ row_prefix: 'member-row_', fixture: 'member', id_env: 'SIM_REPLAY_MEMBER', fallback: 'label', hint: '회원 찾기' }],
  clean: { lane: 'desk', idle: 'idle', absent: ['old'], first_step_reason: '1단계가 창구 화면에서 누른 것' },
  stays: [{ lane: 'shop', testid: 'sum' }],
};

test('메일 칸 하나를 선언하면 코어를 안 고치고 채워진다 — 레인 3개 · 상태 이름 · 줄 고르기 env 도 설정에서', () => {
  const S = at('shop'), M = at('mail');
  const mail = (n) => M(n, { testid: 'mail-input', kind: 'input', value: '•••@•••', private: 'email' });
  const pick = (n) => S(n, { testid: null, selector: '[data-testid^="member-row_"]', label: 'Test Member', pick: true });
  const find = (n) => S(n, { testid: null, selector: 'input', kind: 'input', label: 'Find member', value: '•••', private: 'email', lookup: true });
  const dir = channel({
    guest: { steps: [S(1), mail(2)], state: 'guest' }, member: { steps: [S(1), mail(2)], state: 'member' },
    look: { steps: [S(1), find(2), pick(3)], state: 'guest' }, desk: { steps: [at('desk')(1), S(2)] },
  }, { lane: 'shop' });
  const got = Object.fromEntries(plan(dir, MAIL).map((p) => [p.id, p]));
  assert.match(got.guest.env.SIM_REPLAY_EMAIL, /^sim\+\d{6}@example\.com$/);
  assert.equal(got.guest.hint, '2단계 · 메일 입력');
  assert.deepEqual(got.member.env, { SIM_REPLAY_EMAIL: 'member@example.com' });
  assert.equal(got.look.state, 'ready', got.look.reason);
  assert.deepEqual(got.look.env, { SIM_REPLAY_EMAIL: 'member@example.com' });
  assert.equal(got.look.hint, '3단계 · 회원 찾기');
  assert.match(got.look.spec, /\[data-testid="member-row_' \+ process\.env\.SIM_REPLAY_MEMBER \+ '"\]/);
  assert.match(got.look.spec, /iframe#frame-desk[\s\S]*idle/);
  assert.equal(got.desk.reason, '1단계가 창구 화면에서 누른 것');
});

test('망가뜨림: 설정에서 fill 한 줄을 빼면 그 칸을 친 길은 왜 재생 못 하는지 글과 함께 재생 불가', () => {
  const S = at('shop'), M = at('mail');
  const dir = channel({ guest: { steps: [S(1), M(2, { testid: 'mail-input', kind: 'input', value: '•••', private: 'email' })], state: 'guest' }, plain: { steps: [S(1)] } }, { lane: 'shop' });
  const got = Object.fromEntries(plan(dir, { ...MAIL, fill: [] }).map((p) => [p.id, p]));
  assert.equal(got.guest.state, 'unreplayable');
  assert.equal(got.guest.reason, '2단계에서 친 email 칸을 다시 걸을 때 무엇으로 채울지 설정(replay.fill)에 없음');
  assert.equal(got.plain.state, 'ready', '칸을 안 친 길은 그대로');
});

test('replayRules: 반쯤 옮긴 설정도 칸마다 읽는다 · v3 기록(state · prefix_by_lane)을 v2 기록보다 먼저 본다', () => {
  const half = replayRules({ fill: MAIL.fill, customer_row: 'row_', clean: { app: 'b', idle: 'i', absent: [] }, holds: [{ app: 'a', testid: 'n' }] });
  assert.deepEqual([half.fill, half.pickers[0].row_prefix, half.clean.lane, half.holds[0].lane, half.declared], [MAIL.fill, 'row_', 'b', 'a', true]);
  assert.equal(replayRules({}).declared, false);
  const M = at('mail');
  const steps = [M(1, { testid: 'k', private: 'email' })];
  const replay = (o) => ({ schema: 1, seed: SEED, start: { region: 'R', currency: 'idr', register: 'open', login: { mail: 'in' } }, ...o });
  const fill = [{ slot: 'email', prefix_by_lane: { mail: 'cfg-' }, fresh: { digits: 2 }, env: 'E' }];
  const rules = { fill, clean: { lane: 'desk', idle: 'i', absent: [] } };
  assert.match(walkable({ replay: replay({ state: 'none', prefix_by_lane: { mail: 'rec-' } }), steps, rules }).env.E, /^rec-\d\d$/);
  assert.match(walkable({ replay: replay({ state: 'none' }), steps, rules }).env.E, /^cfg-\d\d$/);
});
