// M3-1219-E · 시험용 앱 리포: 값이 닿을 수 있는 자리마다 "진짜 모양" 지어낸 값을 둔다. 값마다 어느 자리 것인지 꼬리표가 있다.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// 조각으로 이어 비밀 검사기가 진짜로 보지 않게
export const REAL = `EA${'A'}${'Gx9'.repeat(8)}`;
export const real = (tag) => `${REAL}zz${tag}`;
/** 글 안에 닿은 진짜 모양 값의 꼬리표 목록 */
export const reached = (text) => [...new Set([...String(text).matchAll(new RegExp(`${REAL}zz([a-z0-9]+)`, 'g'))].map((m) => m[1]))].sort();

export function tempDir(prefix) { return fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), prefix))); }
export function write(root, files) {
  for (const [name, text] of Object.entries(files)) { const f = path.join(root, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); }
}
/** 폴더 안 모든 파일의 이름 · 내용 지문(원래 폴더가 그대로인지 견줌). wrangler 를 그냥 띄울 때 생기는 제 임시 파일(.wrangler · .mf)은 뺀다 */
export const snapshot = (dir) => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name))
  .filter((f) => !/\/\.(wrangler|mf)\//.test(f)).sort().map((f) => `${f} ${createHash('sha256').update(fs.readFileSync(f)).digest('hex')}`);
export const boxes = () => fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith('sim-fakes-box-'));

/** 부모 환경 변수와 홈 폴더에도 진짜 모양 값을 둔다 · 임시 폴더도 이 시험만의 것으로(같이 도는 시험의 자리를 세지 않게) · 되돌리는 함수를 준다 */
export function poisonParent() {
  const mine = tempDir('sim-fakes-test-');
  const home = path.join(mine, 'home');
  write(home, { '.env': `TOY_WA_TOKEN=${real('home')}\n`, '.dev.vars': `TOY_WA_TOKEN=${real('home')}\n`, '.npmrc': `//x.invalid/:_authToken=${real('home')}\n` });
  const set = { HOME: home, TMPDIR: mine, TOY_WA_TOKEN: real('parent'), OTHER_SECRET: real('parent'), CLOUDFLARE_API_TOKEN: real('parent') };
  const before = Object.fromEntries(Object.keys(set).map((k) => [k, process.env[k]]));
  Object.assign(process.env, set);
  return () => { for (const [k, v] of Object.entries(before)) if (v === undefined) delete process.env[k]; else process.env[k] = v; fs.rmSync(mine, { recursive: true, force: true }); };
}
