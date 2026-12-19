// M3-1219-K · U10 · 앱 리포에서 임시 자리로 복사해도 되는 파일. 설정이나 값 파일을 알아보려 하지 않는다: 여기 없으면 무엇이든 복사하지 않는다.
// toml · json · yaml · txt · 확장자 없는 파일은 일부러 없다. 앱이 꼭 필요한 것은 설정의 fake_files 에 사람이 적는다.
// package.json 은 코드를 돌리는 데 쓰이는 칸만 골라 새로 쓴다.
import path from 'node:path';

export const VALUE_FILE = /^\.(env|dev\.vars|npmrc)/i;
/** wrangler 가 설정으로 읽는 이름(3 은 점 없이 끝 글자만 본다). */
export const CONFIG_NAME = /(toml|jsonc?)$/i;
export const WRANGLER_NAMES = Object.freeze(['wrangler.json', 'wrangler.jsonc', 'wrangler.toml']);

const CODE = new Set(['.js', '.mjs', '.cjs', '.jsx', '.ts', '.mts', '.cts', '.tsx', '.vue', '.svelte', '.astro', '.wasm']);
const STATIC = new Set(['.html', '.htm', '.css', '.scss', '.sass', '.less', '.svg', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.ico',
  '.woff', '.woff2', '.ttf', '.otf', '.mp3', '.mp4', '.webm', '.wav', '.ogg']);

export const isCode = (name) => CODE.has(path.extname(name).toLowerCase());
/** 앱 코드 · 정적 파일인가(이름의 확장자만 본다). */
export const isAllowed = (name) => !VALUE_FILE.test(name) && (isCode(name) || STATIC.has(path.extname(name).toLowerCase()));
/** 설치한 패키지(node_modules) 안: 코드가 제 json · 확장자 없는 실행 파일을 쓰므로 받되, 설정 모양 이름은 뺀다. json 을 설정으로 지목하는 길은 launch-args.mjs 가 막는다. */
export const isAllowedInPackage = (name) => !VALUE_FILE.test(name) && !/(toml|jsonc)$/i.test(name) && !/^wrangler.*\.json$/i.test(name);

/**
 * 설정 fake_files → 더 복사할 파일. 칸 = 앱 리포 뿌리 기준 상대 경로 하나, 또는 한 폴더의 한 종류("db/migrations/*.sql").
 * @returns {{ rules: Array<{text, test(rel)}>, problems: string[] }}
 */
export function readFakeFiles(list) {
  if (list == null) return { rules: [], problems: [] };
  if (!Array.isArray(list)) return { rules: [], problems: ['fake_files: 배열이 아니다'] };
  const rules = [];
  const problems = [];
  list.forEach((text, i) => {
    const bad = (why) => { problems.push(`fake_files[${i}]: ${why}`); };
    if (typeof text !== 'string' || !text.trim()) return bad('경로가 아니다');
    const rel = path.posix.normalize(text.trim());
    if (path.isAbsolute(rel) || rel.split('/').includes('..')) return bad(`${text} — 리포 뿌리 기준 상대 경로로 적을 것`);
    if (rel.split('/').includes('node_modules')) return bad(`${text} — 패키지 파일은 적지 않는다`);
    const name = path.posix.basename(rel);
    const star = /^\*\.([a-z0-9]+)$/i.exec(name);
    if ((star ? path.posix.dirname(rel) : rel).includes('*')) return bad(`${text} — 별표는 "폴더/*.sql" 모양만 된다`);
    if (star && CONFIG_NAME.test(name)) return bad(`${text} — toml · json 은 파일마다 하나씩 적는다`);
    if (rel.split('/').some((n) => VALUE_FILE.test(n)) || /^wrangler\./i.test(name)) return bad(`${text} — 값 파일 · wrangler 설정은 적을 수 없다(가짜로 새로 쓴다)`);
    if (name === 'package.json') return bad(`${text} — 늘 새로 쓴다`);
    const dir = path.posix.dirname(rel);
    const ext = star && `.${star[1]}`;
    rules.push({ text, test: (p) => (star ? path.posix.dirname(p) === dir && path.posix.extname(p) === ext && !VALUE_FILE.test(path.posix.basename(p)) : p === rel) });
  });
  return { rules, problems };
}

const PKG_KEEP = ['name', 'version', 'private', 'type', 'main', 'module', 'browser', 'types', 'exports', 'imports', 'sideEffects'];
const PLAIN_WORD = /^[A-Za-z0-9@._/:][A-Za-z0-9@._/:-]*$/;
/** 낱말만으로 된 스크립트인가. 인자(-x) · 값 붙이기(A=b) · 따옴표 · 이어 붙인 명령이 있으면 아니다. */
export const isPlainScript = (text) => typeof text === 'string' && text.trim() !== '' && text.trim().split(/ +/).every((w) => PLAIN_WORD.test(w));

/** package.json 글 → 남길 칸과 낱말뿐인 스크립트만 든 글. 못 읽으면 null. */
export function cleanPackage(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { return null; }
  if (!raw || typeof raw !== 'object') return null;
  const out = Object.fromEntries(PKG_KEEP.filter((k) => Object.hasOwn(raw, k)).map((k) => [k, raw[k]]));
  const scripts = Object.entries(raw.scripts && typeof raw.scripts === 'object' ? raw.scripts : {}).filter(([, s]) => isPlainScript(s));
  return JSON.stringify({ ...out, scripts: Object.fromEntries(scripts) }, null, 2);
}
