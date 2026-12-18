// M3-1218-A · U10 · manifest `fakes[]` 읽기 (DOM 없음 · 순수 함수).
// 가짜는 앱 밖 세계(헌장 A2)만 흉내 낸다. 앱 코드는 건드리지 않고 환경 변수로 앱의 바깥 API 주소를 가짜로 돌린다.
// 코어 코드라 앱 이름 · 업무 용어를 쓰지 않는다. 무엇을 가로챌지 · 어느 환경 변수인지는 전부 설정에서 온다.
import path from 'node:path';
import { realScript } from './processes.mjs';
import { CREDENTIAL_KINDS, FAKE_VALUE_HINT, isFakeValue } from './credentials.mjs';

/** 지금 아는 주입 방식. env_base_url = 앱이 읽는 "바깥 API 주소" 환경 변수에 가짜 주소를 넣는다. */
export const INJECT_KINDS = Object.freeze(['env_base_url']);
/**
 * 가짜 칸의 kind. 앱은 다른 프로세스(예: wrangler dev · workerd)로 돌아 같은 프로세스 가로채기(MSW)가 닿지 않는다.
 * 그래서 어느 kind 든 실제 구현은 "작은 HTTP 서버 + 주소 주입" 이다. 견본의 "msw" 는 옛 이름으로 받아 같은 길로 보낸다
 * (이름과 달리 MSW 를 쓰지 않는다 · 새 설정은 "http" 를 쓴다).
 */
export const FAKE_KINDS = Object.freeze(['http', 'msw']);

const TODO = /TODO/;
const NAME = /^[a-z][a-z0-9-]*$/;
const ENV = /^[A-Z][A-Z0-9_]*$/;

/** "host" · "host/path/*" · "https://host/..." → 호스트 이름(소문자). 못 읽으면 null. */
export function hostOf(pattern) {
  if (typeof pattern !== 'string' || !pattern.trim()) return null;
  const s = pattern.trim().replace(/^[a-z]+:\/\//i, '');
  const host = s.split('/')[0].split(':')[0].toLowerCase();
  return /^[a-z0-9.-]+$/.test(host) && host.includes('.') ? host : null;
}

/**
 * 이 호스트 이름이 가로챌 호스트(또는 그 아래 호스트)인가. 이름으로만 맞춘다:
 * IP 를 바로 쓰거나 목록에 없는 별칭(CNAME 등)으로 가는 요청은 걸리지 않는다(막는 범위의 한계 · 문서화).
 */
export function matchesHostName(host, hosts) {
  const h = String(host ?? '').toLowerCase().replace(/\.$/, '');
  if (!h) return null;
  return hosts.find((x) => h === x || h.endsWith(`.${x}`)) || null;
}

/** 이 URL 이 가로챌 호스트(또는 그 아래 호스트)로 가는가. */
export function matchesHost(url, hosts) {
  let h;
  try { h = new URL(String(url)).hostname; } catch { return null; }
  return matchesHostName(h, hosts);
}

/**
 * manifest(또는 fakes 배열) → 검사한 가짜 목록.
 * 빈칸 · TODO · 모르는 kind/inject 는 조용히 넘기지 않고 problems 에 모은다(하나라도 있으면 띄우지 않는다).
 * @returns {{ fakes: Array<{name,kind,serves,intercepts,hosts,inject,env,credentials,options}>, problems: string[] }}
 */
export function readFakes(input) {
  const list = Array.isArray(input) ? input : Array.isArray(input?.fakes) ? input.fakes : [];
  const problems = [];
  const fakes = [];
  const seenName = new Set();
  const seenEnv = new Set();
  list.forEach((f, i) => {
    const at = `fakes[${i}]`;
    if (!f || typeof f !== 'object') { problems.push(`${at}: 칸이 객체가 아니다`); return; }
    const bad = [];
    if (typeof f.name !== 'string' || !NAME.test(f.name)) bad.push(`name(${JSON.stringify(f.name)}) 모양이 틀렸다`);
    else if (seenName.has(f.name)) bad.push(`name ${f.name} 이 두 번 나온다`);
    if (!FAKE_KINDS.includes(f.kind)) bad.push(`kind(${JSON.stringify(f.kind)}) 를 모른다 · 아는 것: ${FAKE_KINDS.join(', ')}`);
    if (!INJECT_KINDS.includes(f.inject)) bad.push(`inject(${JSON.stringify(f.inject)}) 를 모른다 · 아는 것: ${INJECT_KINDS.join(', ')}`);
    if (typeof f.env !== 'string' || TODO.test(f.env) || !ENV.test(f.env)) bad.push(`env(${JSON.stringify(f.env)}) 가 환경 변수 이름이 아니다(TODO 그대로면 앱이 진짜 주소로 나간다)`);
    else if (seenEnv.has(f.env)) bad.push(`env ${f.env} 를 두 가짜가 같이 쓴다`);
    const intercepts = Array.isArray(f.intercepts) ? f.intercepts : [];
    if (!intercepts.length) bad.push('intercepts 가 비었다');
    const hosts = [];
    for (const p of intercepts) {
      const h = TODO.test(String(p)) ? null : hostOf(p);
      if (!h) bad.push(`intercepts 의 ${JSON.stringify(p)} 에서 호스트를 못 읽었다`);
      else if (!hosts.includes(h)) hosts.push(h);
    }
    const credentials = [];
    for (const c of Array.isArray(f.credentials) ? f.credentials : []) {
      if (!CREDENTIAL_KINDS.includes(c?.kind)) bad.push(`credentials 의 kind(${JSON.stringify(c?.kind)}) 를 모른다 · 아는 것: ${CREDENTIAL_KINDS.join(', ')}`);
      else if (typeof c.env !== 'string' || TODO.test(c.env) || !ENV.test(c.env)) bad.push(`credentials ${c.kind}: env 가 환경 변수 이름이 아니다`);
      else if (seenEnv.has(c.env) || c.env === f.env || credentials.some((x) => x.env === c.env)) bad.push(`credentials: env ${c.env} 가 겹친다`);
      // 값은 글에 넣지 않는다(진짜 토큰이 로그에 남지 않게)
      else if (!isFakeValue(c.kind, c.value)) bad.push(`credentials ${c.env}: 가짜 값이 아니다 — 띄우지 않는다(가짜 = ${FAKE_VALUE_HINT[c.kind]})`);
      else credentials.push({ env: c.env, kind: c.kind, value: c.value });
    }
    if (bad.length) { problems.push(...bad.map((b) => `${at}(${f.name ?? '?'}): ${b}`)); return; }
    seenName.add(f.name); seenEnv.add(f.env); for (const c of credentials) seenEnv.add(c.env);
    fakes.push({
      name: f.name, kind: f.kind, serves: typeof f.serves === 'string' ? f.serves : null,
      intercepts: [...intercepts], hosts, inject: f.inject, env: f.env, credentials, options: f.options && typeof f.options === 'object' ? f.options : {},
    });
  });
  return { fakes, problems };
}

/** 막는 장치를 붙일 수 있는 실행기. */
export const RUNTIMES = Object.freeze(['node', 'workerd']);
/** workerd 를 띄우는 node 도구. 여기에 장치가 붙어도 앱(workerd)은 막히지 않으므로 node 앱으로 선언할 수 없다. */
const WORKERD_LAUNCHER = /\/node_modules\/(\.bin\/)?(wrangler|miniflare|workerd)(\.(cmd|ps1))?(\/|$)/;

/**
 * manifest `fake_runtimes[]` → 막아야 할 프로그램 목록. 칸 = { runtime: node|workerd, process: 파일 경로 }.
 *   process = 리포 뿌리(root) 기준 상대 경로. node 는 띄우는 파일 · workerd 는 워커의 시작 파일. 뿌리에 있는 파일은 "./server.mjs".
 * 이름이 아니라 경로인 이유: 이름만 같은 다른 프로그램에 붙은 장치가 앱 것으로 세어진다. 견줄 때는 심볼릭 링크를 푼 값(file)을 쓴다.
 * 선언이 아예 없으면 runtimes = null(hub verdict 가 빨강) · 모양이 틀리면 problems.
 */
export function readRuntimes(list, { root } = {}) {
  if (list == null || (Array.isArray(list) && !list.length)) return { runtimes: null, problems: [] };
  if (!Array.isArray(list)) return { runtimes: null, problems: ['fake_runtimes: 배열이 아니다'] };
  if (typeof root !== 'string' || !path.isAbsolute(root)) return { runtimes: null, problems: ['fake_runtimes: 리포 뿌리(root · 전체 경로)를 받지 못해 경로를 풀 수 없다'] };
  const problems = [];
  const runtimes = [];
  list.forEach((r, i) => {
    const at = `fake_runtimes[${i}]`;
    const name = typeof r?.process === 'string' ? r.process.trim().replace(/\\/g, '/') : '';
    const bad = (why) => { problems.push(`${at}: ${why}`); };
    if (!RUNTIMES.includes(r?.runtime)) return bad(`runtime(${JSON.stringify(r?.runtime)}) 를 모른다 · { runtime, process } 로 적는다 · 아는 것: ${RUNTIMES.join(', ')}`);
    if (!name || TODO.test(name)) return bad(`process(${JSON.stringify(r.process)}) 가 없다`);
    if (!name.includes('/')) return bad(`${name} 는 이름뿐이다 — 경로로 적을 것(리포 뿌리 기준 · 뿌리에 있으면 ./${name})`);
    if (path.isAbsolute(name) || name.split('/').includes('..')) return bad(`${name} — 리포 뿌리 기준 상대 경로로 적을 것(앞의 / · .. 안 됨)`);
    const file = realScript(name, root);
    if (!file) return bad(`${name} 파일이 리포 뿌리 아래에 없다`);
    if (r.runtime === 'node' && [`/${name}`, file].some((f) => WORKERD_LAUNCHER.test(f))) return bad(`${name} 는 workerd 를 띄우는 도구다 — 앱이 도는 실행기(workerd)를 적는다`);
    if (runtimes.some((x) => x.runtime === r.runtime && x.file === file)) return bad(`${r.runtime}(${name}) 가 두 번 나온다(링크를 풀면 같은 파일)`);
    runtimes.push({ runtime: r.runtime, process: name, file });
  });
  return { runtimes, problems };
}

/** 모든 가짜의 가로챌 호스트(새는 길 막기 목록). */
export function blockedHosts(fakes) {
  return [...new Set(fakes.flatMap((f) => f.hosts))].sort();
}
