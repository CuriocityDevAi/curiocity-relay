// sim/core/replay/adapter-manifest.mjs — M0-1217-AA (U3): 어댑터가 "무엇을 어떤 순서로 띄우고 · 서버가 몇 개인지" 를 선언에서 읽는다.
//   v3 = sim/apps/<id>/manifest.json (contract "sim-adapter/3") · 있으면 이것을 쓴다.
//   v2 = sim/apps/<id>/manifest.yaml + sim.config.json 의 forwards · intercept · replay.ports.backend · replay.backend_lane (옛 자리) · v3 가 없을 때만.
//   구성(kind "composition") = 어댑터 여럿을 한 벌로 묶는 manifest.json (M3-1219-AV). 이름 · 서버 · 설정을 합친 모양은 아래 loadAdapter 가 만든다.
//     구성이 더 적을 수 있는 칸 (M1-1219-BR): layout { order, big } = 칸 차례 · 처음 크게 보일 칸 · compose[].steps = 묶은 어댑터의 단계 갈아 끼우기.
//   코어(이 파일 · stack.mjs · serve.mjs)에 앱 이름 · 포트 · 스크립트 경로 문자열을 두지 않는다 — 전부 선언에서 온다.

import fs from 'node:fs';
import path from 'node:path';

export const CONTRACT_V3 = 'sim-adapter/3';

/** `${name}` · `${name:-기본}` 자리표시를 채운다. 모르는 이름은 빈 문자열(기본이 있으면 기본). */
export function expand(tpl, vars) {
  if (typeof tpl !== 'string') return tpl;
  return tpl.replace(/\$\{([A-Za-z_][\w.]*)(?::-([^}]*))?\}/g, (_, k, dflt) => (vars[k] != null && vars[k] !== '' ? String(vars[k]) : (dflt ?? '')));
}

/** ready_signal 틀 → 로그 줄 앞부분 정규식. 아는 자리표시는 글자 그대로, 모르는 것(예: 부트가 정하는 sha7)은 공백 아닌 아무 글자. */
export function readyPattern(tpl, vars) {
  let out = '^';
  let last = 0;
  for (const m of tpl.matchAll(/\$\{([A-Za-z_][\w.]*)(?::-([^}]*))?\}/g)) {
    out += escapeRe(tpl.slice(last, m.index));
    const v = vars[m[1]] ?? m[2];
    out += v != null && v !== '' ? escapeRe(String(v)) : '\\S+';
    last = m.index + m[0].length;
  }
  return new RegExp(out + escapeRe(tpl.slice(last)), 'm');
}
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 옛 manifest.yaml 에서 `boot:` 블록의 한 칸만 읽는다 (yaml 라이브러리 없음 · 한 줄 값만). */
function yamlBootScalar(text, key) {
  const block = /^boot:\s*\n((?:[ \t]+.*\n?)*)/m.exec(text)?.[1] ?? '';
  const raw = new RegExp(`^[ \\t]+${key}:[ \\t]*(.+)$`, 'm').exec(block)?.[1]?.trim();
  if (raw == null) return undefined;
  return raw.replace(/^(['"])(.*)\1$/, '$2');
}

/**
 * 어댑터 디렉터리에서 실행 선언을 읽는다.
 * @returns {{ contract: 'v3'|'v2', id: string, file: string, backends: object[], boot: { steps: object[] }, manifest: object|null, primary?: string }}  primary 는 구성에만 있다
 */
export function loadAdapterManifest(appDir, config = null) {
  const v3File = path.join(appDir, 'manifest.json');
  if (fs.existsSync(v3File)) {
    const manifest = JSON.parse(fs.readFileSync(v3File, 'utf8'));
    if (manifest.contract !== CONTRACT_V3) throw new Error(`${path.basename(appDir)}/manifest.json 의 contract 가 ${CONTRACT_V3} 가 아님 (${manifest.contract ?? '없음'})`);
    if (manifest.kind === 'composition') return composeServers(appDir, manifest);
    return { contract: 'v3', id: manifest.id, file: v3File, backends: manifest.backends ?? [], boot: manifest.boot ?? { steps: [] }, manifest };
  }
  config ??= JSON.parse(fs.readFileSync(path.join(appDir, 'sim.config.json'), 'utf8'));
  const yamlFile = path.join(appDir, 'manifest.yaml');
  const yaml = fs.existsSync(yamlFile) ? fs.readFileSync(yamlFile, 'utf8') : '';
  return { contract: 'v2', id: config.id, file: yamlFile, ...fromV2(config, yaml), manifest: null };
}

// ── 구성: 어댑터 여럿을 한 벌로 (M3-1219-AV) ─────────────────────────────────
// 서버 · 띄우는 단계의 이름은 "<어댑터>.<이름>" 이 된다(구성이 직접 적은 것은 "<구성 id>.<이름>"). 칸(레인) 이름은 그대로 둔다 — 겹치면 멈춘다.
/** 구성을 잘못 적음. why 에는 선언에 적힌 이름만 들어간다 — 로그에 그대로 적어도 된다. */
export class ComposeError extends Error { constructor(id, why) { super(`구성 ${id}: ${why}`); this.why = this.message; } }
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const serverOf = (b) => b.shared_id ?? b.name;

/** 구성이 묶는 어댑터들 [{ id, dir, lanes?, backend_from?, steps? }] — 적은 순서대로. */
function membersOf(appDir, manifest) {
  const stop = (why) => { throw new ComposeError(manifest.id, why); };
  const list = manifest.compose ?? [];
  if (!list.length) stop('compose 가 비었음');
  return list.map(({ adapter, ...rest }, i) => {
    const dir = path.join(appDir, '..', adapter);
    if (list.findIndex((m) => m.adapter === adapter) !== i) stop(`어댑터 '${adapter}' 를 두 번 적음`);
    if (!fs.existsSync(path.join(dir, 'sim.config.json'))) stop(`어댑터 '${adapter}' 가 없음`);
    if (fs.existsSync(path.join(dir, 'manifest.json')) && readJson(path.join(dir, 'manifest.json')).kind === 'composition') stop(`'${adapter}' 도 구성임 — 구성 안에 구성은 넣지 않는다`);
    return { id: adapter, dir, ...rest };
  });
}

/**
 * 구성이 묶은 어댑터 하나의 띄우는 단계를 갈아 끼운다 (M1-1219-BR). compose 한 줄의 steps = { "<단계 이름>": { 바꿀 칸 … } }.
 *   적은 칸만 바꾸고 나머지(ready_signal 등)는 그 어댑터 것을 쓴다. 그 어댑터에 없는 단계 이름이면 까닭을 대며 멈춘다.
 *   다른 어댑터의 단계는 건드리지 않는다 — 이 함수는 그 한 줄의 단계 목록만 받는다. 어댑터 폴더의 파일은 바뀌지 않는다.
 */
export function swapSteps(steps, member, stop = (why) => { throw new Error(why); }) {
  const swap = member.steps;
  if (swap == null) return steps;
  if (!isMap(swap)) stop(`어댑터 '${member.id}' 의 steps 는 { 단계 이름: { 바꿀 칸 } } 모양이어야 함`);
  for (const [name, patch] of Object.entries(swap)) {
    if (!steps.some((s) => s.name === name)) stop(`어댑터 '${member.id}' 에 단계 '${name}' 이 없음 — ${steps.map((s) => s.name).join(' · ') || '단계 없음'} 가운데 하나`);
    if (!isMap(patch)) stop(`어댑터 '${member.id}' 의 단계 '${name}' 을 바꿀 값이 { 칸: 값 } 모양이 아님`);
    if ('name' in patch && patch.name !== name) stop(`어댑터 '${member.id}' 의 단계 '${name}' 의 이름은 바꾸지 않는다`);
  }
  return steps.map((s) => (swap[s.name] ? { ...s, ...swap[s.name] } : s));
}

/**
 * 구성이 정한 칸 차례 · 처음 크게 보일 칸 (M1-1219-BR). layout = { order?: [칸 id …], big?: [칸 id …] }.
 *   큰 칸이 맨 앞(적은 차례대로) · 그다음 order · 나머지는 원래 차례. 큰 칸에는 big: true 를 단다(셸이 처음 크기를 키운다).
 *   layout 이 없으면 apps 를 그대로 돌려준다. 없는 칸 · 두 번 적은 칸은 까닭을 대며 멈춘다.
 */
export function layoutLanes(apps, layout, stop = (why) => { throw new Error(why); }) {
  if (layout == null) return apps;
  if (!isMap(layout)) stop('layout 은 { order, big } 모양이어야 함');
  const ids = apps.map((a) => a.id), known = ids.join(' · ') || '칸 없음';
  const list = (key) => {
    const v = layout[key] ?? [];
    if (!Array.isArray(v)) stop(`layout.${key} 는 칸 id 목록이어야 함`);
    v.forEach((id, i) => {
      if (!ids.includes(id)) stop(`layout.${key} 의 칸 '${id}' 이 구성에 없음 — ${known} 가운데 하나`);
      if (v.indexOf(id) !== i) stop(`layout.${key} 에 칸 '${id}' 을 두 번 적음`);
    });
    return v;
  };
  const big = list('big'), order = list('order');
  const first = [...big, ...order.filter((id) => !big.includes(id))];
  const byId = Object.fromEntries(apps.map((a) => [a.id, a]));
  return [...first.map((id) => (big.includes(id) ? { ...byId[id], big: true } : byId[id])), ...apps.filter((a) => !first.includes(a.id))];
}

/** 구성의 서버들과 띄우는 차례. 나눠 쓰는 서버(backend_from · 같은 shared_id)는 주인이 앞에 온다 → planBoot 가 한 번만 띄운다. */
function composeServers(appDir, manifest) {
  const stop = (why) => { throw new ComposeError(manifest.id, why); };
  const own = { id: manifest.id, dir: appDir, backends: manifest.backends ?? [], steps: manifest.boot?.steps ?? [] };
  const parts = [own, ...membersOf(appDir, manifest).map((m) => { const a = loadAdapterManifest(m.dir); return { ...m, backends: a.backends, steps: swapSteps(a.boot.steps, m, stop) }; })];
  const find = (full) => { const at = full.indexOf('.'), part = parts.find((p) => p.id === full.slice(0, at)); return { part, b: part?.backends.find((x) => x.name === full.slice(at + 1)) }; };

  // 남의 서버를 쓰는 어댑터는 그 주인 뒤에 둔다.
  const order = [], visiting = new Set();
  const visit = (p) => {
    if (order.includes(p)) return;
    if (visiting.has(p)) stop(`backend_from 이 돌고 돎 (${[...visiting].map((x) => x.id).join(' → ')} → ${p.id})`);
    visiting.add(p);
    for (const [mine, theirs] of Object.entries(p.backend_from ?? {})) {
      if (!p.backends.some((b) => b.name === mine)) stop(`어댑터 '${p.id}' 에 서버 '${mine}' 이 없음`);
      const { part, b } = find(theirs);
      if (!b) stop(`backend_from 이 가리킨 서버 '${theirs}' 가 없음`);
      if (part === p) stop(`backend_from 은 다른 어댑터의 서버를 가리켜야 함 (${theirs})`);
      visit(part);
    }
    visiting.delete(p); order.push(p);
  };
  parts.forEach(visit);

  const backends = [];
  for (const p of order) for (const b of p.backends) {
    const env = envNames(b), owner = backends.find((x) => x.name === p.backend_from?.[b.name]);
    if (owner) owner.shared_id ??= owner.name;
    backends.push({ ...b, name: `${p.id}.${b.name}`, host_env: env.host, port_env: env.port, ...(owner ? { shared_id: owner.shared_id } : {}) });
  }
  // 다른 서버가 같은 env 이름 · 같은 경로를 쓰면 요청이 조용히 엉뚱한 서버로 간다.
  for (const [i, b] of backends.entries()) for (const a of backends.slice(0, i)) {
    if (serverOf(a) === serverOf(b)) continue;
    const both = trimmed(a).find((p) => trimmed(b).includes(p));
    if (a.port_env === b.port_env) stop(`서로 다른 서버 '${a.name}' · '${b.name}' 의 포트 env 이름이 같음 (${b.port_env}) — 같은 서버면 backend_from 으로 잇는다`);
    if (both !== undefined) stop(`서로 다른 서버 '${a.name}' · '${b.name}' 가 같은 경로를 받음 (${both || '/'}) — 같은 서버면 backend_from 으로 잇는다`);
  }
  if (backends.length && !backends.some((b) => b.name === manifest.primary)) stop(`primary(첫째 서버)${manifest.primary ? ` '${manifest.primary}' 가 없음` : ' 를 적어야 함'} — ${backends.map((b) => b.name).join(' · ')} 가운데 하나`);
  const steps = order.flatMap((p) => p.steps.map((s) => ({
    ...s, name: `${p.id}.${s.name}`,
    ...(s.backend ? { backend: `${p.id}.${s.backend}` } : {}),
    ...(s.recipe ? { recipe: path.relative(appDir, path.join(p.dir, s.recipe)) } : {}),
  })));
  return { contract: 'v3', id: manifest.id, file: path.join(appDir, 'manifest.json'), backends, boot: { steps }, manifest, primary: manifest.primary };
}

const isMap = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** 설정 조각들을 하나로: 목록은 잇고 · 묶음은 안쪽까지 합치고 · 글자와 수는 먼저 적은 것. */
export const mergeParts = (parts) => parts.filter((p) => p != null).reduce((a, b) => {
  if (a === null) return b;
  if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
  if (isMap(a) && isMap(b)) return { ...b, ...Object.fromEntries(Object.entries(a).map(([k, v]) => [k, k in b ? mergeParts([v, b[k]]) : v])) };
  return a;
}, null);

const BY_NAME = ['dist_env', 'dist_default', 'build_sources', 'lane_url_rewrites', 'cell_labels']; // 이름 → 값. 같은 이름에 다른 값이면 멈춘다
const LISTS = ['intercept', 'proxy_hosts', 'reset_keys'];
const OF_PRIMARY = ['bootstrap', 'replay', 'standin', 'clock', 'end_path', 'private_inputs']; // 한 벌에 하나뿐인 것 — 첫째 서버를 쓰는 어댑터 것

/**
 * 어댑터 폴더 하나(구성이면 묶인 것 전부)의 설정과 실행 선언.
 *   config    셸과 서버가 읽는 sim.config.json 모양. 구성의 id · 제목 · 채널 · 승인한 길은 구성 자신의 것만 쓴다(물려받지 않는다)
 *   dirs      이름표 · 액션 지도 같은 파일을 찾을 폴더들 (자기 폴더가 먼저)
 *   laneFrom  칸 이름 → 그 칸을 가져온 어댑터의 { dir, config }
 *   unused    한 벌에 하나뿐이라 쓰지 않은 칸들 ["<어댑터>.<칸>"]
 */
export function loadAdapter(appDir, own = readJson(path.join(appDir, 'sim.config.json'))) {
  const adapter = loadAdapterManifest(appDir, own);
  const home = { id: own.id, dir: appDir, config: own };
  if (adapter.manifest?.kind !== 'composition') return { config: own, adapter, dirs: [appDir], laneFrom: laneTable([[home, own.apps ?? []]]), unused: [] };

  const stop = (why) => { throw new ComposeError(adapter.id, why); };
  if (own.id !== adapter.id) stop(`sim.config.json 의 id 가 다름 (${own.id})`);
  const members = membersOf(appDir, adapter.manifest).map((m) => ({ ...m, config: readJson(path.join(m.dir, 'sim.config.json')) }));
  const picked = [...members.map((m) => {
    const apps = m.config.apps ?? [], none = (m.lanes ?? []).find((id) => !apps.some((a) => a.id === id));
    if (none) stop(`어댑터 '${m.id}' 에 칸 '${none}' 이 없음`);
    return [m, m.lanes ? apps.filter((a) => m.lanes.includes(a.id)) : apps];
  }), [home, own.apps ?? []]];
  const config = { ...own, apps: layoutLanes(picked.flatMap(([, apps]) => apps), adapter.manifest.layout, stop) };
  const laneFrom = laneTable(picked, (id, a, b) => stop(`칸 이름 '${id}' 이 겹침 (${a} · ${b})`));

  for (const key of BY_NAME) {
    const all = {}, by = {};
    for (const m of members) for (const [k, v] of Object.entries(m.config[key] ?? {})) {
      if (k in (own[key] ?? {})) continue; // 구성이 적은 것이 이긴다
      if (k in all && JSON.stringify(all[k]) !== JSON.stringify(v)) stop(`${key}.${k} 가 ${by[k]} 와 ${m.id} 에서 다름`);
      all[k] = v; by[k] = m.id;
    }
    if (Object.keys(all).length) config[key] = { ...all, ...own[key] };
  }
  for (const key of LISTS) if (members.some((m) => m.config[key])) config[key] = [...new Set([own, ...members.map((m) => m.config)].flatMap((c) => c[key] ?? []))];
  const together = mergeParts([own, ...members.map((m) => m.config)].map((c) => c.screens_together));
  if (together) config.screens_together = together;

  const server = Object.fromEntries(adapter.backends.map((b) => [b.name, serverOf(b)]));
  const onPrimary = members.filter((m) => adapter.backends.some((b) => b.name.startsWith(`${m.id}.`) && server[b.name] === server[adapter.primary]));
  const unused = [];
  for (const key of OF_PRIMARY) {
    const giver = onPrimary.find((m) => m.config[key]);
    unused.push(...members.filter((m) => m !== giver && m.config[key] && key !== 'private_inputs').map((m) => `${m.id}.${key}`)); // 가리기 규칙은 칸마다 제 것을 쓴다(laneFrom)
    if (!giver) continue;
    const given = giver.config[key];
    // 파일 자리는 그 어댑터 폴더 기준으로 적혀 있다.
    config[key] = { ...given, ...(given.seed_files ? { seed_files: given.seed_files.map((f) => path.relative(appDir, path.join(giver.dir, f))) } : {}), ...own[key] };
  }
  return { config, adapter, dirs: [appDir, ...members.map((m) => m.dir)], laneFrom, unused };
}
function laneTable(picked, clash = () => {}) {
  const table = {};
  for (const [from, apps] of picked) for (const { id } of apps) {
    if (Object.hasOwn(table, id)) clash(id, table[id].id, from.id);
    table[id] = from;
  }
  return table;
}

/** v2 의 흩어진 칸을 v3 모양(backends · boot.steps)으로 모은다. 코어에 박힌 기본 이름은 여기서도 쓰지 않는다 — 어댑터가 적은 값만. */
export function fromV2(config, yaml = '') {
  const fwd = config.forwards;
  const backends = [];
  if (fwd) {
    backends.push({
      name: 'app',
      host_env: fwd.host_env, host_default: fwd.host_default ?? '127.0.0.1',
      port_env: fwd.port_env, port_default: fwd.port_default,
      proxy_prefixes: config.intercept ?? [],
      replay_ports: config.replay?.ports?.backend ?? [],
      ...(fwd.admin_token_file_env || fwd.admin_token_file_template
        ? { auth: { header: 'Authorization', prefixes: ['/admin'], token_file_env: fwd.admin_token_file_env, token_file_template: fwd.admin_token_file_template } }
        : {}),
    });
  }
  const cmd = yamlBootScalar(yaml, 'cmd'), ready = yamlBootScalar(yaml, 'ready_signal');
  const steps = cmd && ready && backends.length
    ? [{ name: 'boot', backend: 'app', cmd, ready_signal: ready, ...(config.replay?.backend_lane ? { ref_from: config.replay.backend_lane } : {}) }]
    : [];
  return { backends, boot: { steps } };
}

/** 백엔드 하나가 쓸 host · port · 관찰 프록시 설정 (serve.mjs). env 이름은 어댑터 선언 → 없으면 SIM_BACKEND_<NAME>_HOST/_PORT. */
export function backendAddress(b, env = process.env, vars = {}) {
  const { host: hostEnv, port: portEnv } = envNames(b);
  const host = env[hostEnv] ?? b.host_default ?? '127.0.0.1';
  const port = parseInt(env[portEnv] ?? String(b.port_default ?? ''), 10);
  const a = b.auth ?? {};
  const tokenFile = (a.token_file_env && env[a.token_file_env]) || (a.token_file_template ? expand(a.token_file_template, { ...vars, port }) : '') || null;
  return { name: b.name, host, port, hostEnv, portEnv, prefixes: trimmed(b), tokenFile };
}
const trimmed = (b) => (b.proxy_prefixes ?? []).map((s) => s.replace(/\/$/, ''));
function envNames(b) {
  const NAME = b.name.toUpperCase().replace(/[^A-Z0-9]/g, '_');
  return { host: b.host_env ?? `SIM_BACKEND_${NAME}_HOST`, port: b.port_env ?? `SIM_BACKEND_${NAME}_PORT` };
}

/** 백엔드 전부의 주소. 같은 서버(shared_id)를 나눠 쓰는 것들은 주인의 주소를 쓴다. */
export function backendAddresses({ backends }, env = process.env, vars = {}) {
  const owner = {};
  return backends.map((b) => {
    const mine = backendAddress(b, env, vars), first = b.shared_id ? (owner[b.shared_id] ??= mine) : mine;
    return first === mine ? mine : backendAddress(b, { ...env, [mine.hostEnv]: first.host, [mine.portEnv]: String(first.port) }, vars);
  });
}

/** 요청 경로가 어느 백엔드로 가나 — 선언 순서대로 첫 번째로 맞는 백엔드. 없으면 null. */
export function routeBackend(addrs, urlPath) {
  return addrs.find((a) => a.prefixes.some((p) => urlPath === p || urlPath.startsWith(p + '/') || urlPath.startsWith(p + '?'))) ?? null;
}

/**
 * 띄울 순서를 정한다 — 순수 함수(시험용). 같은 shared_id 를 가진 백엔드는 한 번만 띄우고 나머지는 그 포트를 나눠 쓴다(Q1 · backend_from 의 자리).
 * 백엔드가 있는데 띄우는 단계가 없으면 그 백엔드 이름을 대며 멈춘다.
 * @returns {{ steps: object[], alias: Record<string,string> }}  alias = 나눠 쓰는 백엔드 이름 → 실제로 띄우는 백엔드 이름
 */
export function planBoot({ backends = [], boot = { steps: [] } }) {
  const byName = Object.fromEntries(backends.map((b) => [b.name, b]));
  const alias = {}, owner = {};
  for (const b of backends) {
    if (!b.shared_id) continue;
    if (owner[b.shared_id]) alias[b.name] = owner[b.shared_id];
    else owner[b.shared_id] = b.name;
  }
  const steps = [];
  const booted = new Set();
  for (const s of boot.steps ?? []) {
    if (s.backend && !byName[s.backend]) throw new Error(`boot 단계 '${s.name}' 가 없는 백엔드 '${s.backend}' 를 띄우려 함`);
    if (s.backend && alias[s.backend]) continue; // 나눠 쓰는 쪽 — 주인 백엔드가 이미 띄운다
    if (s.backend && booted.has(s.backend)) throw new Error(`백엔드 '${s.backend}' 를 띄우는 boot 단계가 둘 이상`);
    if (s.backend) booted.add(s.backend);
    steps.push(s);
  }
  const missing = backends.filter((b) => !alias[b.name] && !booted.has(b.name)).map((b) => b.name);
  if (missing.length) throw new Error(`띄우는 boot 단계가 없는 백엔드: ${missing.join(' · ')}`);
  return { steps, alias };
}

/** 사이드카 json 의 a.b.c 값. */
export const pick = (obj, dotted) => dotted.split('.').reduce((o, k) => o?.[k], obj);
