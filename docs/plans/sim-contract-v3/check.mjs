#!/usr/bin/env node
// docs/plans/sim-contract-v3/check.mjs — M2-1217-AF · 설계심 어댑터 계약 v3 초안 확인(코드 아님 · 계획서 부속).
//   리포에 ajv 가 없어서(설치 금지) 초안이 쓰는 JSON Schema 부분만 아는 작은 검증기를 둔다.
//   1) 스키마 2개가 JSON 으로 유효  2) 견본 6개가 스키마 통과  3) 견본 안 이름 맞물림(레인 · 백엔드 · 사이드카 · 구성)
//   4) 지금 main 의 meros-pos-cd · sample-toy 설정을 v3 로 옮긴 결과가 스키마 통과 + meros 견본과 칸마다 같음(이행표 증명)
//   5) 스키마 enum 에 레인 id(pos · cd) 가 박혀 있지 않음(U6 · A4)
// 사용: node docs/plans/sim-contract-v3/check.mjs   (종료 코드 0 = 전부 초록)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(HERE, f), 'utf8'));
const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
const same = (a, b) => JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b));
function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
  return v;
}

/** 초안이 쓰는 키워드만: type const enum required properties additionalProperties items minItems minProperties pattern minimum $ref allOf anyOf oneOf not if/then. */
export function validate(schema, value, root = schema, at = '$') {
  const errs = [];
  if (schema === true) return errs;
  if (schema === false) return [`${at}: 허용 안 됨`];
  if (schema.$ref) {
    const target = schema.$ref.replace(/^#\//, '').split('/').reduce((o, k) => o?.[k], root);
    if (!target) return [`${at}: $ref 못 찾음 ${schema.$ref}`];
    errs.push(...validate(target, value, root, at));
  }
  const t = typeOf(value);
  if (schema.type && !(schema.type === t || (schema.type === 'number' && t === 'integer'))) return [...errs, `${at}: ${schema.type} 이어야 함(${t})`];
  if ('const' in schema && !same(schema.const, value)) errs.push(`${at}: ${JSON.stringify(schema.const)} 이어야 함`);
  if (schema.enum && !schema.enum.some((e) => same(e, value))) errs.push(`${at}: ${JSON.stringify(value)} 는 ${schema.enum.join('|')} 밖`);
  if (t === 'string' && schema.pattern && !new RegExp(schema.pattern, 'u').test(value)) errs.push(`${at}: 모양 ${schema.pattern} 아님`);
  if ((t === 'integer' || t === 'number') && schema.minimum !== undefined && value < schema.minimum) errs.push(`${at}: ${schema.minimum} 이상`);
  if (t === 'array') {
    if (schema.minItems && value.length < schema.minItems) errs.push(`${at}: ${schema.minItems}개 이상`);
    if (schema.items) value.forEach((v, i) => errs.push(...validate(schema.items, v, root, `${at}[${i}]`)));
  }
  if (t === 'object') {
    for (const k of schema.required ?? []) if (!(k in value)) errs.push(`${at}: ${k} 없음`);
    if (schema.minProperties && Object.keys(value).length < schema.minProperties) errs.push(`${at}: 칸 ${schema.minProperties}개 이상`);
    const props = schema.properties ?? {};
    for (const [k, v] of Object.entries(value)) {
      if (k in props) errs.push(...validate(props[k], v, root, `${at}.${k}`));
      else if (schema.additionalProperties !== undefined) errs.push(...validate(schema.additionalProperties, v, root, `${at}.${k}`));
    }
  }
  for (const s of schema.allOf ?? []) errs.push(...validate(s, value, root, at));
  if (schema.anyOf && !schema.anyOf.some((s) => !validate(s, value, root, at).length)) errs.push(`${at}: anyOf 하나도 안 맞음`);
  if (schema.oneOf && schema.oneOf.filter((s) => !validate(s, value, root, at).length).length !== 1) errs.push(`${at}: oneOf 정확히 하나여야 함`);
  if (schema.not && !validate(schema.not, value, root, at).length) errs.push(`${at}: not 에 걸림(레인 종류와 다른 칸이 같이 있음 등)`);
  if (schema.if && !validate(schema.if, value, root, at).length && schema.then) errs.push(...validate(schema.then, value, root, at));
  return errs;
}

/** 견본 안 이름 맞물림 — 스키마로 못 보는 것. */
export function crossCheck({ manifest: m, config: c }, adapters = {}) {
  const errs = [];
  const need = (ok, msg) => { if (!ok) errs.push(msg); };
  if (m.kind === 'composition') {
    const ids = m.compose.map((x) => x.adapter);
    for (const x of m.compose) {
      const a = adapters[x.adapter];
      need(a, `구성: 어댑터 ${x.adapter} 견본 없음`);
      if (!a) continue;
      const laneIds = a.manifest.lanes.map((l) => l.id);
      for (const l of x.lanes ?? []) need(laneIds.includes(l), `구성: ${x.adapter} 에 레인 ${l} 없음`);
      for (const [mine, theirs] of Object.entries(x.backend_from ?? {})) {
        const [aid, bname] = theirs.split('.');
        need(a.manifest.backends.some((b) => b.name === mine), `구성: ${x.adapter} 에 백엔드 ${mine} 없음`);
        need(adapters[aid]?.manifest.backends.some((b) => b.name === bname), `구성: ${theirs} 백엔드 없음`);
      }
    }
    if (m.clock_group?.lead) need(ids.includes(m.clock_group.lead), `구성: 시계 기준 ${m.clock_group.lead} 가 compose 밖`);
    for (const link of m.links ?? []) for (const end of [link.from, link.to]) {
      need(ids.includes(end.adapter), `선 ${link.id}: ${end.adapter} 가 compose 밖`);
      const a = adapters[end.adapter];
      if (a && end.lane) need(a.manifest.lanes.some((l) => l.id === end.lane), `선 ${link.id}: ${end.adapter} 에 레인 ${end.lane} 없음`);
      if (a && end.event) need(a.manifest.lanes.some((l) => l.kind === 'events' && l.events.sources.some((s) => s.name === end.event)), `선 ${link.id}: ${end.adapter} events 레인에 ${end.event} 없음`);
    }
    return errs;
  }
  const lanes = m.lanes.map((l) => l.id), backs = m.backends.map((b) => b.name), fakes = (m.fakes ?? []).map((f) => f.name);
  const builds = Object.keys(m.build_sources ?? {}), callbacks = m.external_callbacks.map((x) => x.name);
  need(c, 'config 반쪽 없음');
  if (!c) return errs;
  need(c.id === m.id, `id 다름 ${c.id} ≠ ${m.id}`);
  need(new Set(lanes).size === lanes.length, '레인 id 겹침');
  for (const k of Object.keys(c.lanes)) need(lanes.includes(k), `config.lanes.${k} 가 manifest 레인에 없음`);
  for (const l of m.lanes) {
    if (l.backend) need(backs.includes(l.backend), `레인 ${l.id}: 백엔드 ${l.backend} 없음`);
    if (l.kind === 'web' && l.web.source?.build) need(builds.includes(l.web.source.build), `레인 ${l.id}: build_sources.${l.web.source.build} 없음`);
    if (l.kind === 'chat') {
      const ps = l.chat.participants.map((p) => p.id);
      need(new Set(ps).size === ps.length, `레인 ${l.id}: 참가자 id 겹침`);
      if (l.chat.channel.fake) need(fakes.includes(l.chat.channel.fake), `레인 ${l.id}: 가짜 통로 ${l.chat.channel.fake} 없음`);
      if (l.chat.channel.inbound?.backend) need(backs.includes(l.chat.channel.inbound.backend), `레인 ${l.id}: inbound 백엔드 없음`);
      for (const v of l.chat.views ?? []) need(ps.includes(v.as), `레인 ${l.id}: 보기 ${v.id} 의 참가자 ${v.as} 없음`);
    }
    if (l.kind === 'events') for (const s of l.events.sources) {
      if (s.backend) need(backs.includes(s.backend), `레인 ${l.id}: 줄 출처 ${s.name} 백엔드 없음`);
      if (s.callback) need(callbacks.includes(s.callback), `레인 ${l.id}: 줄 출처 ${s.name} 의 콜백 ${s.callback} 없음`);
    }
  }
  if (m.front) {
    const points = [m.front.upstream, ...(m.front.rewrite ?? []).map((r) => r.from), ...(m.front.routes ?? []).map((r) => r.to)];
    for (const name of [m.front.backend, ...points.filter((p) => p.startsWith('backend:')).map((p) => p.slice(8))]) need(backs.includes(name), `front: 백엔드 ${name} 없음`);
  }
  for (const s of m.boot.steps) {
    if (s.backend) need(backs.includes(s.backend), `부트 ${s.name}: 백엔드 ${s.backend} 없음`);
    if (s.ref_from) need(builds.includes(s.ref_from), `부트 ${s.name}: ref_from ${s.ref_from} 가 build_sources 에 없음`);
  }
  for (const [k, b] of Object.entries(m.bootstrap?.lanes ?? {})) {
    need(lanes.includes(k), `bootstrap.lanes.${k} 레인 없음`);
    if (b.header?.backend) need(backs.includes(b.header.backend), `bootstrap.lanes.${k}: 헤더 백엔드 없음`);
    if (b.login?.backend) need(backs.includes(b.login.backend), `bootstrap.lanes.${k}: 로그인 백엔드 없음`);
  }
  if (m.clock?.backend) need(backs.includes(m.clock.backend), `시계 백엔드 ${m.clock.backend} 없음`);
  for (const o of m.observe ?? []) {
    if (o.backend) need(backs.includes(o.backend), `관찰 ${o.kind}: 백엔드 없음`);
    if (o.lane) need(lanes.includes(o.lane), `관찰 ${o.kind}: 레인 ${o.lane} 없음`);
  }
  const r = c.replay ?? {};
  const laneRefs = [...(r.states ?? []).map((x) => x.lane), r.clean?.lane, ...(r.also_see ?? []).flatMap((x) => [x.with.lane, x.see.lane]), ...(r.stays ?? []).map((x) => x.lane), ...(r.holds ?? []).map((x) => x.lane), ...Object.keys(r.fill?.find((f) => f.prefix_by_lane)?.prefix_by_lane ?? {})].filter(Boolean);
  for (const x of laneRefs) need(lanes.includes(x), `replay 가 모르는 레인 ${x}`);
  const slots = (c.private_inputs?.slots ?? []).map((s) => s.kind);
  for (const f of r.fill ?? []) need(slots.includes(f.slot), `replay.fill.${f.slot} 가 private_inputs.slots 에 없음`);
  for (const f of r.fill ?? []) if (f.known?.fixture) need(r.fixtures?.[f.known.fixture], `replay.fill.${f.slot}: fixture ${f.known.fixture} 없음`);
  for (const p of r.pickers ?? []) need(r.fixtures?.[p.fixture], `replay.pickers: fixture ${p.fixture} 없음`);
  return errs;
}

// ── 이행: 지금(v2 · main) sim.config.json + manifest.yaml 몇 줄 → v3 ─────────────────────────
const mapLane = (x) => { const { app, ...rest } = x; return { lane: app, ...rest }; };
/** manifest.yaml 에서 이행에 필요한 몇 줄만 읽는다(yaml 라이브러리 없음 · 최상위 블록 안 `key: value` 한 줄). */
export function yamlScalar(text, block, key) {
  const m = new RegExp(`^${block}:\\n((?:[ #].*\\n|\\n)*)`, 'm').exec(text);
  const line = m && new RegExp(`^  ${key}:\\s*(.+)$`, 'm').exec(m[1]);
  return line ? line[1].replace(/\s+#.*$/, '').replace(/^(['"])(.*)\1$/, '$2') : undefined;
}

export function convertV2(old, yamlText, { health = '/' } = {}) {
  const fwd = old.forwards ?? {};
  const backName = 'app';
  const backend = {
    name: backName,
    host_env: fwd.host_env ?? 'SIM_BACKEND_APP_HOST',
    host_default: fwd.host_default ?? fwd.host ?? '127.0.0.1',
    port_env: fwd.port_env ?? 'SIM_BACKEND_APP_PORT',
    port_default: fwd.port_default ?? fwd.port,
    health: { path: health },
  };
  const prefixes = old.intercept?.length ? old.intercept : fwd.prefixes;
  if (prefixes?.length) backend.proxy_prefixes = prefixes;
  if (old.replay?.ports?.backend) backend.replay_ports = old.replay.ports.backend;
  if (fwd.admin_token_file_env) backend.auth = { header: 'Authorization', value: { from: 'sidecar', file: 'admin-token', path: 'token', format: 'Bearer ${value}' }, prefixes: ['/admin'], token_file_env: fwd.admin_token_file_env, token_file_template: fwd.admin_token_file_template };
  const lanes = old.apps.map((a) => {
    const external = !!a.externalUrl;
    const bridge = { mode: external ? 'external' : 'same_origin', testid_attr: 'data-testid' };
    if (old.preload_rewrite?.hostnames_to_rewrite) bridge.rewrite_hosts = old.preload_rewrite.hostnames_to_rewrite;
    if (old.preload_rewrite?.localStorage_set) bridge.preload_set = old.preload_rewrite.localStorage_set;
    if (old.lane_url_rewrites?.[a.id]) bridge.url_rewrite = old.lane_url_rewrites[a.id];
    const web = { url: external ? a.externalUrl : a.mountPath ?? `/${a.dist}/`, viewport: a.size, bridge };
    if (!external) web.source = { build: a.id, ...(a.mountPath ? { mount_path: a.mountPath } : {}) };
    return { id: a.id, kind: 'web', label: a.label, backend: backName, web };
  });
  const build_sources = old.build_sources && Object.fromEntries(Object.entries(old.build_sources).map(([k, v]) => {
    if (old.dist_env?.[k] && old.dist_env[k] !== v.dist_env) throw new Error(`dist_env.${k} 가 build_sources 와 다름 — 한 집으로 못 합침`);
    return [k, { ...v, ...(old.dist_default?.[k] ? { dist_default: old.dist_default[k] } : {}) }];
  }));
  const bootstrap = old.bootstrap && {
    sidecar: old.bootstrap.sidecar_template, sidecar_env: old.bootstrap.sidecar_env,
    lanes: Object.fromEntries(Object.entries(old.bootstrap.lanes).map(([k, v]) => [k, { storage: 'localStorage', prefix: v.prefix, keys: v.keys }])),
  };
  const r = old.replay;
  const replay = r && {
    seed_files: r.seed_files, data: r.data, region: r.region, register: r.register,
    sim_ports: r.ports.sim, reset: r.reset,
    states: r.customer.map(mapLane),
    fixtures: { test_customer: r.test_customer },
    fill: [
      { slot: 'phone', prefix_by_lane: r.fake_phone, fresh: { digits: 8 }, known: { when_state: 'returning', fixture: 'test_customer', field: 'phone_tail', with_prefix: true }, env: 'SIM_REPLAY_PHONE', single_lane_only: '번호를 두 화면에서 넣은 길은 아직 다시 걸을 수 없음', length_must_match: true },
      { slot: 'pin', unreplayable: 'PIN 을 누른 길 — 새 DB 에 넣을 시험용 PIN 이 없음' },
    ],
    pickers: [{ row_prefix: r.customer_row, fixture: 'test_customer', id_env: 'SIM_REPLAY_GUEST', fallback: 'label' }],
    clean: { lane: r.clean.app, idle: r.clean.idle, absent: r.clean.absent, first_step_reason: '1단계가 앞 손님 화면에서 누른 것 — [버리기] 뒤에 처음부터 다시 걷고 승인 필요' },
    also_see: r.also_see.map((x) => ({ ...x, with: mapLane(x.with), see: mapLane(x.see) })),
    stays: r.stays.map(mapLane), holds: r.holds.map(mapLane), breaks: r.breaks,
  };
  const st = old.screens_together && { ...old.screens_together, shared_parts: old.screens_together.shared_parts.map(mapLane) };
  const config = Object.fromEntries(Object.entries({
    contract: 'sim-config/3', id: old.id, title: old.title, brand_title: old.brand_title, channel: old.channel,
    lanes: Object.fromEntries(old.apps.map((a) => [a.id, { short_label: a.label, frameDefault: a.frameDefault, presets: a.presets }])),
    screens_together: st, cell_labels: old.cell_labels, paths: old.paths, spec: old.spec, seed: old.seed, model: old.model,
    standin: old.standin, end_path: old.end_path, intake: { default_app: old.id }, private_inputs: old.private_inputs, replay,
  }).filter(([, v]) => v !== undefined));
  const bootCmd = yamlScalar(yamlText, 'boot', 'cmd'), ready = yamlScalar(yamlText, 'boot', 'ready_signal');
  const manifest = Object.fromEntries(Object.entries({
    contract: 'sim-adapter/3', kind: 'adapter', id: old.id, title: /^title:\s*['"]?(.+?)['"]?\s*$/m.exec(yamlText)?.[1] ?? old.title,
    lanes, backends: [backend],
    boot: { steps: [{ name: 'app', backend: backName, cmd: bootCmd, ready_signal: ready, ...(r?.backend_lane ? { ref_from: r.backend_lane } : {}) }] },
    bootstrap, build_sources,
    flows: [{ path: /^flows:\n\s+- path:\s*['"]?([^'"\n]+)/m.exec(yamlText)[1] }],
    external_callbacks: [],
  }).filter(([, v]) => v !== undefined));
  return { manifest, config };
}

/** meros 견본에서 이행 결과와 비교하는 칸(나머지는 manifest.yaml 에서 손으로 옮긴 칸 · 아래 YAML_KEPT 로 따로 확인). */
const CONVERTED_MANIFEST = ['lanes', 'backends', 'bootstrap', 'build_sources'];

function main() {
  let fail = 0;
  const log = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fail++; };
  const schemas = {};
  for (const f of ['manifest.v3.schema.json', 'sim.config.v3.schema.json']) {
    try { schemas[f] = read(f); log(true, `JSON 유효 · ${f}`); } catch (e) { log(false, `JSON 깨짐 · ${f} · ${e.message}`); }
  }
  const M = schemas['manifest.v3.schema.json'], C = schemas['sim.config.v3.schema.json'];
  // 5) U6 · 스키마 enum 에 레인 id 금지
  const enums = []; JSON.stringify([M, C], (k, v) => { if (k === 'enum') enums.push(v); return v; });
  log(!enums.some((e) => e.includes('pos') || e.includes('cd')), `스키마 enum 에 레인 id(pos · cd) 없음 · enum ${enums.length}개 확인`);

  const files = ['meros-pos-cd.v3.example.json', 'wing.example.json', 'todoboss-web-admin.example.json', 'todoboss-mobile-web.example.json', 'careagent.example.json', 'cross-app.example.json'];
  const ex = Object.fromEntries(files.map((f) => [f, read(f)]));
  const adapters = Object.fromEntries(Object.values(ex).filter((e) => e.manifest.kind === 'adapter').map((e) => [e.manifest.id, e]));
  let passed = 0;
  for (const [f, e] of Object.entries(ex)) {
    const errs = [...validate(M, e.manifest).map((x) => 'manifest' + x.slice(1)), ...(e.config ? validate(C, e.config).map((x) => 'config' + x.slice(1)) : []), ...crossCheck(e, adapters)];
    const todo = JSON.stringify(e).match(/TODO\(Kyu\)/g)?.length ?? 0;
    log(!errs.length, `견본 통과 · ${f} · 레인 ${e.manifest.lanes?.length ?? e.manifest.compose.length + '(구성)'} · TODO(Kyu) ${todo}개${errs.length ? '\n     ' + errs.join('\n     ') : ''}`);
    if (!errs.length) passed++;
  }

  // 4) 이행: 지금 main 의 설정을 v3 로 옮겨 통과하는지 · meros 견본과 같은지
  const meros = ex['meros-pos-cd.v3.example.json'];
  for (const app of ['meros-pos-cd', 'sample-toy']) {
    const old = JSON.parse(fs.readFileSync(path.join(ROOT, 'sim/apps', app, 'sim.config.json'), 'utf8'));
    const yamlText = fs.readFileSync(path.join(ROOT, 'sim/apps', app, 'manifest.yaml'), 'utf8');
    const v3 = convertV2(old, yamlText, { health: app === 'meros-pos-cd' ? '/health' : '/' });
    const errs = [...validate(M, v3.manifest).map((x) => 'manifest' + x.slice(1)), ...validate(C, v3.config).map((x) => 'config' + x.slice(1)), ...crossCheck(v3)];
    log(!errs.length, `이행 · main 의 sim/apps/${app} → v3 스키마 통과${errs.length ? '\n     ' + errs.join('\n     ') : ''}`);
    if (app === 'meros-pos-cd') {
      log(same(v3.config, meros.config), '이행 · meros 견본 config = main 설정을 옮긴 결과와 칸마다 같음');
      for (const k of CONVERTED_MANIFEST) log(same(v3.manifest[k], meros.manifest[k]), `이행 · meros 견본 manifest.${k} = 옮긴 결과와 같음`);
      const step = meros.manifest.boot.steps[0];
      log(step.cmd === v3.manifest.boot.steps[0].cmd && step.ready_signal === v3.manifest.boot.steps[0].ready_signal, '이행 · boot cmd · ready_signal 이 manifest.yaml 과 같음');
      const dropped = Object.keys(old).filter((k) => !['apps', 'forwards', 'intercept', 'bootstrap', 'dist_env', 'dist_default', 'build_sources', 'preload_rewrite', 'lane_url_rewrites'].includes(k) && !(k in v3.config));
      log(!dropped.length, `이행 · 옛 config 최상위 칸 ${Object.keys(old).length}개 모두 자리 있음${dropped.length ? ' · 빠짐 ' + dropped : ''}`);
    }
  }
  // 7) M0-1217-AA (U3): 정본 스키마(specs/sim/manifest.schema.json)로도 — 어댑터 견본 · 실제 sim/apps/*/manifest.json
  const canon = JSON.parse(fs.readFileSync(path.join(ROOT, 'specs/sim/manifest.schema.json'), 'utf8'));
  for (const [f, e] of Object.entries(ex).filter(([, e]) => e.manifest.kind === 'adapter')) {
    const errs = validate(canon, e.manifest);
    log(!errs.length, `정본 스키마 통과 · ${f}${errs.length ? '\n     ' + errs.join('\n     ') : ''}`);
  }
  for (const app of fs.readdirSync(path.join(ROOT, 'sim/apps')).filter((a) => fs.existsSync(path.join(ROOT, 'sim/apps', a, 'manifest.json')))) {
    const errs = validate(canon, JSON.parse(fs.readFileSync(path.join(ROOT, 'sim/apps', app, 'manifest.json'), 'utf8')));
    log(!errs.length, `정본 스키마 통과 · sim/apps/${app}/manifest.json${errs.length ? '\n     ' + errs.join('\n     ') : ''}`);
  }
  // 6) 검증기가 진짜로 잡는지 — 틀린 견본 6개는 모두 빨강이어야 한다
  const bad = {
    'chat 레인 bubble 빠짐': (e) => { delete e.manifest.lanes[0].chat.bubble; },
    'chat 레인에 web 칸': (e) => { e.manifest.lanes[0].web = { url: 'x', viewport: { w: 300, h: 300 }, bridge: { mode: 'external' } }; },
    'storage=sessionStorage': (e) => { e.manifest.bootstrap = { lanes: { talk: { storage: 'sessionStorage', keys: {} } } }; },
    'header storage 인데 header 칸 없음': (e) => { e.manifest.bootstrap = { lanes: { talk: { storage: 'header', keys: {} } } }; },
    'kind=wa(옛 이름)': (e) => { e.manifest.lanes[0].kind = 'wa'; },
    'backend 이름 틀림(교차)': (e) => { e.manifest.lanes[0].backend = 'nope'; },
  };
  for (const [n, f] of Object.entries(bad)) {
    const e = structuredClone(ex['careagent.example.json']); f(e);
    log([...validate(M, e.manifest), ...crossCheck(e)].length > 0, `틀린 견본을 잡음 · ${n}`);
  }
  console.log(`\n합계: 견본 ${passed}/${files.length} 통과 · 틀린 견본 ${Object.keys(bad).length}개 · 실패 줄 ${fail}`);
  process.exit(fail ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
