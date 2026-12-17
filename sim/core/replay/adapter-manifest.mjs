// sim/core/replay/adapter-manifest.mjs — M0-1217-AA (U3): 어댑터가 "무엇을 어떤 순서로 띄우고 · 서버가 몇 개인지" 를 선언에서 읽는다.
//   v3 = sim/apps/<id>/manifest.json (contract "sim-adapter/3") · 있으면 이것을 쓴다.
//   v2 = sim/apps/<id>/manifest.yaml + sim.config.json 의 forwards · intercept · replay.ports.backend · replay.backend_lane (옛 자리) · v3 가 없을 때만.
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
 * @returns {{ contract: 'v3'|'v2', id: string, file: string, backends: object[], boot: { steps: object[] }, manifest: object|null }}
 */
export function loadAdapterManifest(appDir, config = null) {
  const v3File = path.join(appDir, 'manifest.json');
  if (fs.existsSync(v3File)) {
    const manifest = JSON.parse(fs.readFileSync(v3File, 'utf8'));
    if (manifest.contract !== CONTRACT_V3) throw new Error(`${path.basename(appDir)}/manifest.json 의 contract 가 ${CONTRACT_V3} 가 아님 (${manifest.contract ?? '없음'})`);
    return { contract: 'v3', id: manifest.id, file: v3File, backends: manifest.backends ?? [], boot: manifest.boot ?? { steps: [] }, manifest };
  }
  config ??= JSON.parse(fs.readFileSync(path.join(appDir, 'sim.config.json'), 'utf8'));
  const yamlFile = path.join(appDir, 'manifest.yaml');
  const yaml = fs.existsSync(yamlFile) ? fs.readFileSync(yamlFile, 'utf8') : '';
  return { contract: 'v2', id: config.id, file: yamlFile, ...fromV2(config, yaml), manifest: null };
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
  const NAME = b.name.toUpperCase().replace(/[^A-Z0-9]/g, '_');
  const hostEnv = b.host_env ?? `SIM_BACKEND_${NAME}_HOST`, portEnv = b.port_env ?? `SIM_BACKEND_${NAME}_PORT`;
  const host = env[hostEnv] ?? b.host_default ?? '127.0.0.1';
  const port = parseInt(env[portEnv] ?? String(b.port_default ?? ''), 10);
  const a = b.auth ?? {};
  const tokenFile = (a.token_file_env && env[a.token_file_env]) || (a.token_file_template ? expand(a.token_file_template, { ...vars, port }) : '') || null;
  return { name: b.name, host, port, hostEnv, portEnv, prefixes: (b.proxy_prefixes ?? []).map((s) => s.replace(/\/$/, '')), tokenFile };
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
