#!/usr/bin/env node
// scripts/sim-channel-migrate-app.mjs — M0-1217-PB (설계심 범용화 U1): 채널의 옛 평평한 자리 → 앱 자리 이관.
//
//   node scripts/sim-channel-migrate-app.mjs --app <어댑터 id> [--test] [--apply] [--dir <채널 clone>]
//
//   기본 = dry-run: 옮길 것 목록 · 개수 · 충돌만 출력하고 아무 파일도 바꾸지 않는다.
//   --apply : git mv 로 <종류>/<id>/ 로 옮기고 기록(말풍선 · path.json · case.json · expected.json)에 app_id 를 채운 커밋 1개.
//             push 하지 않는다 (사람이 push). 충돌이 하나라도 있으면 아무것도 안 바꾸고 종료 코드 2.
//   --test  : <종류>/_test/ 만 따로 → <종류>/<id>/_test/ (없으면 _test 는 건드리지 않는다).
//   --dir   : 채널 clone (기본 SIM_CHANNEL_DIR · 없으면 ~/projects/curiocity-sim-channel).
//   두 번 돌려도 같은 결과 — 이미 옮긴 것은 다시 옮기지 않고, 채울 app_id 도 없으면 커밋하지 않는다.
//
// 누구 것인가: 기록에 app_id 가 있으면 그 앱 · 없으면 그 어댑터가 설정에 channel.legacy_flat 을 선언했을 때만 그 앱.
//   기록이 아닌 파일(acks · replies · verdicts · picks · proposals · intake …)은 이름 앞의 BB-/FC- 번호의 기록을 따라가고,
//   번호가 없으면 legacy_flat 규칙. _ 로 시작하는 공용 파일(intake/_watch.json 등)과 다른 앱의 자리 폴더는 건드리지 않는다.
//   앱 이름은 코드에 없다 — 어댑터 목록은 sim/apps/*/sim.config.json 에서 읽는다.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** 채널의 종류(맨 위 폴더) — sim/core/store 가 쓰는 자리 전부. */
export const TOPS = ['bubbles', 'paths', 'fails', 'acks', 'intake', 'replies', 'verdicts', 'picks', 'proposals', 'merges', 'cancels'];
/** app_id 를 채우는 기록 파일 (종류 · 기록 폴더 안 이름 또는 말풍선 json). */
const RECORD_FILES = { paths: ['path.json', 'expected.json'], fails: ['case.json'] };
const SAFE_ID = /^[\w-]{1,80}$/;
const OWNER_ID = /^((?:BB|FC)-\d{8}-\d{4}-[0-9a-f]{4})/;

const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

/** 어댑터 목록 (sim/apps/*\/sim.config.json) → { id → { legacyFlat } }. */
export function adapters(appsRoot = path.join(REPO_ROOT, 'sim/apps')) {
  const out = {};
  for (const d of fs.existsSync(appsRoot) ? fs.readdirSync(appsRoot) : []) {
    const c = readJson(path.join(appsRoot, d, 'sim.config.json'));
    if (c?.id) out[c.id] = { legacyFlat: c.channel?.legacy_flat === true };
  }
  return out;
}

/**
 * 옮길 것 계획 (파일을 바꾸지 않는다).
 * @returns {{ moves:{top:string, from:string, to:string}[], conflicts:{from:string,to:string}[], fills:string[], skipped:{rel:string, why:string}[] }}
 *   from/to/fills = 채널 안 상대 자리 · fills = 옮긴 뒤(또는 이미 새 자리에서) app_id 를 채울 기록
 */
export function plan(channelDir, { app, legacyFlat = false, test = false, apps = [] }) {
  if (!SAFE_ID.test(app ?? '') || app.startsWith('_')) throw new Error(`--app 이 맞지 않음: ${app}`);
  const appDirs = new Set([app, ...apps]);
  const sub = test ? ['_test'] : [];
  const oldDir = (top) => path.join(top, ...sub);
  const newDir = (top) => path.join(top, app, ...sub);
  const has = (rel) => fs.existsSync(path.join(channelDir, rel));

  // 번호(BB-/FC-) → 앱 — 옛 자리 기록에서
  const owners = new Map();
  const ownerOf = (rec) => rec?.app_id ?? (legacyFlat ? app : null);
  const bdir = path.join(channelDir, oldDir('bubbles'));
  if (fs.existsSync(bdir)) for (const f of fs.readdirSync(bdir)) {
    const m = OWNER_ID.exec(f);
    if (m && f.endsWith('.json') && !owners.has(m[1])) owners.set(m[1], ownerOf(readJson(path.join(bdir, f))));
  }
  const fdir = path.join(channelDir, oldDir('fails'));
  if (fs.existsSync(fdir)) for (const id of fs.readdirSync(fdir)) {
    if (OWNER_ID.test(id)) owners.set(id, ownerOf(readJson(path.join(fdir, id, 'case.json'))));
  }

  const moves = [], conflicts = [], skipped = [], fills = [];
  for (const top of TOPS) {
    const dir = path.join(channelDir, oldDir(top));
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir).sort()) {
      const from = path.join(oldDir(top), name);
      if (name.startsWith('.') || name.startsWith('_')) { if (name !== '_test') skipped.push({ rel: from, why: '공용 파일' }); continue; }
      if (appDirs.has(name)) continue; // 앱 자리 폴더 (이 앱 것이든 다른 앱 것이든)
      let owner;
      if (top === 'bubbles' && name === 'files') {
        // 첨부 폴더는 말풍선 번호별로
        for (const id of fs.readdirSync(path.join(dir, name)).sort()) {
          const f = path.join(from, id), to = path.join(newDir(top), 'files', id);
          const o = owners.has(id) ? owners.get(id) : (legacyFlat ? app : null);
          if (o !== app) { skipped.push({ rel: f, why: `다른 앱(${o ?? '모름'})` }); continue; }
          (has(to) ? conflicts : moves).push({ top, from: f, to });
        }
        continue;
      }
      if (top === 'paths' || top === 'fails') owner = ownerOf(readJson(path.join(dir, name, RECORD_FILES[top][0])));
      else if (top === 'bubbles') owner = ownerOf(readJson(path.join(dir, name)));
      else { const m = OWNER_ID.exec(name); owner = m && owners.has(m[1]) ? owners.get(m[1]) : (legacyFlat ? app : null); }
      if (owner !== app) { skipped.push({ rel: from, why: `다른 앱(${owner ?? '모름'})` }); continue; }
      const to = path.join(newDir(top), name);
      (has(to) ? conflicts : moves).push({ top, from, to });
    }
  }
  // app_id 채울 기록 — 옮긴 뒤 자리 기준 + 이미 새 자리에 있지만 app_id 가 없는 것
  const needsFill = (abs) => { const r = readJson(abs); return r && typeof r === 'object' && !Array.isArray(r) && r.app_id == null; };
  const recordsUnder = (top, rel) => (top === 'bubbles' ? (/\.json$/.test(rel) && !rel.includes(`${path.sep}files${path.sep}`) ? [rel] : []) : (RECORD_FILES[top] ?? []).map((f) => path.join(rel, f)));
  for (const m of moves) for (const r of recordsUnder(m.top, m.from)) if (fs.existsSync(path.join(channelDir, r)) && needsFill(path.join(channelDir, r))) fills.push(path.join(m.to, path.relative(m.from, r)));
  for (const top of ['bubbles', 'paths', 'fails']) {
    const dir = path.join(channelDir, newDir(top));
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (name === '_test' || name === 'files') continue;
      for (const r of recordsUnder(top, path.join(newDir(top), name))) if (fs.existsSync(path.join(channelDir, r)) && needsFill(path.join(channelDir, r))) fills.push(r);
    }
  }
  return { moves, conflicts, fills, skipped };
}

const git = (args, cwd) => execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();

/** 계획대로 옮기고 커밋 1개 (push 안 함). 충돌이 있으면 아무것도 안 바꾼다. */
export function apply(channelDir, p, { app, test = false }) {
  if (p.conflicts.length) return { ok: false, committed: false, error: `충돌 ${p.conflicts.length}개 — 같은 자리에 이미 있음` };
  if (!p.moves.length && !p.fills.length) return { ok: true, committed: false, note: '옮길 것 없음' };
  for (const m of p.moves) {
    fs.mkdirSync(path.dirname(path.join(channelDir, m.to)), { recursive: true });
    const tracked = git(['ls-files', '--', m.from], channelDir);
    if (tracked) git(['mv', '-k', '--', m.from, m.to], channelDir);
    if (fs.existsSync(path.join(channelDir, m.from))) { fs.renameSync(path.join(channelDir, m.from), path.join(channelDir, m.to)); } // 추적 안 된 것 (무시 목록 사진 등)
  }
  for (const rel of p.fills) {
    const abs = path.join(channelDir, rel), r = readJson(abs);
    if (r && r.app_id == null) fs.writeFileSync(abs, JSON.stringify({ ...r, app_id: app }, null, 2));
  }
  git(['add', '-A', '-f', '--', ...new Set([...p.moves.map((m) => m.to), ...p.fills])], channelDir); // 옛 자리 지움은 git mv 가 이미 올렸다
  if (!git(['status', '--porcelain'], channelDir)) return { ok: true, committed: false, note: '바뀐 것 없음' };
  git(['commit', '-q', '-m', `migrate: ${app}${test ? ' _test' : ''} ${p.moves.length}개 → <종류>/${app}/ · app_id ${p.fills.length}개`], channelDir);
  return { ok: true, committed: true, sha: git(['rev-parse', '--short', 'HEAD'], channelDir) };
}

function parseArgs(argv) {
  const a = { apply: false, test: false };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--apply') a.apply = true;
    else if (k === '--test') a.test = true;
    else if (k === '--dry-run') a.apply = false;
    else if (k === '--app') a.app = argv[++i];
    else if (k === '--dir') a.dir = argv[++i];
    else if (k === '--apps-root') a.appsRoot = argv[++i];
    else throw new Error(`모르는 인자: ${k}`);
  }
  return a;
}

export async function main(argv) {
  const a = parseArgs(argv);
  const dir = path.resolve(a.dir ?? process.env.SIM_CHANNEL_DIR ?? path.join(os.homedir(), 'projects', 'curiocity-sim-channel'));
  if (!fs.existsSync(path.join(dir, '.git'))) throw new Error('채널 clone 이 아님 (--dir)');
  const all = adapters(a.appsRoot);
  if (!all[a.app]) throw new Error(`설정에 없는 어댑터: ${a.app} (있는 것: ${Object.keys(all).join(' · ') || '없음'})`);
  const opts = { app: a.app, legacyFlat: all[a.app].legacyFlat, test: a.test, apps: Object.keys(all) };
  const run = () => {
    const p = plan(dir, opts);
    console.log(`[migrate] ${a.app}${a.test ? ' (_test)' : ''} · 옮길 것 ${p.moves.length}개 · app_id 채울 기록 ${p.fills.length}개 · 충돌 ${p.conflicts.length}개 · 건너뜀 ${p.skipped.length}개`);
    for (const m of p.moves) console.log(`  옮김 ${m.from} → ${m.to}`);
    for (const c of p.conflicts) console.log(`  충돌 ${c.from} → ${c.to} (이미 있음)`);
    for (const s of p.skipped) console.log(`  건너뜀 ${s.rel} · ${s.why}`);
    if (!a.apply) { console.log('[migrate] dry-run — 아무것도 바꾸지 않음 (--apply 로 실행)'); return p.conflicts.length ? 2 : 0; }
    const r = apply(dir, p, opts);
    console.log(`[migrate] ${r.ok ? (r.committed ? `커밋 ${r.sha} (push 안 함)` : r.note) : r.error}`);
    return r.ok ? 0 : 2;
  };
  if (!a.apply) return run();
  // 서버와 같은 clone 이면 저장 줄과 부딪히지 않게 채널 잠금 안에서
  process.env.SIM_CHANNEL_DIR = dir;
  const { withChannelLock } = await import('../sim/core/store/channel.mjs');
  return withChannelLock(async () => run());
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main(process.argv.slice(2)).then((code) => process.exit(code ?? 0), (e) => { console.error(`[migrate] 오류 — ${e.message}`); process.exit(1); });
}
