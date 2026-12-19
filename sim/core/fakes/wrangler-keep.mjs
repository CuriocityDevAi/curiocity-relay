// M0-1219-E · U10 · wrangler 설정에서 복사본에 남길 칸 목록. 여기 없는 칸은 이름이 무엇이든 빠진다(지울 칸을 세지 않는다).
// 남기는 기준: 앱을 로컬에서 띄우는 데 쓰이고 · 값이 비밀일 자리가 아님. 칸을 늘릴 때는 값이 앱에 닿는지부터 본다.
// 빠지는 칸 중 앱 코드가 받아 쓰는 것(바인딩 · 코드에 박는 값 · 빌드)은 없는 채로 띄우면 다른 앱이 되므로 까닭과 함께 멈춘다.

const S = 'scalar'; // 글 · 수 · 참거짓, 또는 그 목록
const P = 'path'; // 앱 리포 안을 가리키는 경로

export const KEEP = Object.freeze({
  name: S, main: P, base_dir: P, tsconfig: P, pages_build_output_dir: P, compatibility_date: S, compatibility_flags: S,
  no_bundle: S, find_additional_modules: S, preserve_file_names: S, minify: S, keep_names: S, node_compat: S, legacy_env: S, jsx_factory: S, jsx_fragment: S,
  rules: [{ type: S, globs: S, fallthrough: S }],
  dev: { ip: S, port: S, inspector_port: S, local_protocol: S },
  triggers: { crons: S },
  assets: { directory: P, binding: S, html_handling: S, not_found_handling: S, run_worker_first: S },
  kv_namespaces: [{ binding: S, id: S, preview_id: S }],
  d1_databases: [{ binding: S, database_name: S, database_id: S, preview_database_id: S, migrations_table: S, migrations_dir: P }],
  r2_buckets: [{ binding: S, bucket_name: S, preview_bucket_name: S }],
  durable_objects: { bindings: [{ name: S, class_name: S, script_name: S }] },
  migrations: [{ tag: S, new_classes: S, new_sqlite_classes: S, deleted_classes: S, renamed_classes: [{ from: S, to: S }] }],
  queues: { producers: [{ binding: S, queue: S }], consumers: [{ queue: S, max_batch_size: S, max_batch_timeout: S, max_retries: S, dead_letter_queue: S }] },
  workflows: [{ binding: S, name: S, class_name: S }],
  services: [{ binding: S, service: S, entrypoint: S }],
  analytics_engine_datasets: [{ binding: S, dataset: S }],
  version_metadata: { binding: S },
});

// 빠지면 앱이 달라지는 칸. 이름을 몰라도 안에 binding(s) 이 있으면 같은 것으로 본다.
const NEEDED = new Set(['hyperdrive', 'define', 'build', 'alias', 'site', 'containers', 'send_email', 'ratelimits', 'wasm_modules', 'text_blobs', 'data_blobs']);

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isScalar = (v) => ['string', 'number', 'boolean'].includes(typeof v);
const empty = (v) => v == null || (typeof v === 'object' && !Object.keys(v).length);
const hasBinding = (v) => v !== null && typeof v === 'object' && Object.entries(v).some(([k, x]) => k === 'binding' || k === 'bindings' || hasBinding(x));

function pick(v, shape, fixPath) {
  if (shape === S) return isScalar(v) || (Array.isArray(v) && v.every(isScalar)) ? v : undefined;
  if (shape === P) return typeof v === 'string' ? fixPath(v) : undefined;
  if (Array.isArray(shape)) return Array.isArray(v) ? v.map((x) => pick(x, shape[0], fixPath)).filter((x) => x !== undefined) : undefined;
  if (!isObj(v)) return undefined;
  return Object.fromEntries(Object.keys(shape).filter((k) => Object.hasOwn(v, k)).map((k) => [k, pick(v[k], shape[k], fixPath)]).filter(([, x]) => x !== undefined));
}

function section(raw, values, fixPath) {
  for (const [k, v] of Object.entries(raw)) {
    if (Object.hasOwn(KEEP, k) || k === 'vars' || k === 'env' || empty(v)) continue;
    if (NEEDED.has(k) || hasBinding(v)) throw new Error(`${/^[a-z0-9_]{1,30}$/.test(k) ? k : '모르는'} 칸은 앱이 받아 쓰는데 남길 칸 목록에 없다(진짜 값이 들어갈 수 있는 자리)`);
  }
  return { ...pick(raw, KEEP, fixPath), vars: values };
}

/**
 * 읽은 설정 → 남길 칸 + 가짜 vars 만 든 설정. 앱이 꼭 쓰는 칸이 빠지면 던진다.
 * @param fixPath 경로 칸의 글 → 복사본에서 쓸 글(밖이면 던짐)
 * @param dropped 주면, 그런 칸이 든 환경(env.x)은 던지지 않고 통째로 빼고 여기에 { 이름: 까닭 } 을 적는다(그 환경으로 띄울 때만 멈추게)
 */
export function keepConfig(raw, values, fixPath = (p) => p, dropped = null) {
  const out = section(raw, values, fixPath);
  if (!isObj(raw.env)) return out;
  out.env = {};
  for (const [k, e] of Object.entries(raw.env)) {
    if (!isObj(e)) continue;
    try { out.env[k] = section(e, values, fixPath); } catch (err) { if (!dropped) throw err; dropped[k] = err.message; }
  }
  return out;
}
