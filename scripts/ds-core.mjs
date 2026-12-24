#!/usr/bin/env node
// scripts/ds-core.mjs — M1-1213-M · 설계심 켜기/끄기(ds) 판단 로직. 프로세스를 띄우거나 끄지 않는다.
//
// CLI (ds.sh · ds-lib.sh 가 부른다):
//   node ds-core.mjs idle --log <jsonl> --inbox <dir> --watch <json> --at <sec> --now <sec> --idle <sec> --warn <sec> [--peek]
//        → "<none|warn|off> <마지막 사용 sec> <남은 sec>"   (--peek = 기억 파일을 쓰지 않음 · 경고도 소비하지 않음)
//   node ds-core.mjs parse '<텔레그램 글>'            → all-on | all-off | status | sync-on | sync-off | sync-status | app-on <앱> | app-off <앱> | app-status [앱] | app-key | help | none
//        설계심 이름(M2-1219-DE): all-on|off = 전부 · unit-on|off|status <anchor|point|wing> · renamed <새 이름> = 옛 이름(pos · customer)
//   node ds-core.mjs app-reply <파일>                 → sim-up 출력에서 텔레그램에 보내도 되는 줄만
//   node ds-core.mjs allowed <user_id> <access.json>  → 종료코드 0(허용) · 1(아님)
//   node ds-core.mjs notify '<글>'                    → peer-watch 의 sendTelegram 으로 1통
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// ── "쓴다" = 사람의 조작 ─────────────────────────────────────────────────────
// 화면이 열려 있기만 해도 저절로 오는 요청은 세지 않는다. 여기 없는 요청(상품 담기 · 결제 · 화면 열기 · 메뉴 이동)은 조작으로 센다.
//   근거: Air 상시 관찰 기록 27시간 31,704줄 — 조작 없이 이어진 것은 앞의 세 주소뿐이었다.
//   /admin/users/me = 설계심 서버가 (재배포로) 뜰 때 스스로 1번 부르는 것.
export const POLLING = [
  /^\/customer-display\/snapshots\/active$/,
  /^\/admin\/pos\/registers\/[^/]+\/snapshot$/,
  /^\/admin\/pos\/orders\/[^/]+\/qris-status$/,
  /^\/admin\/users\/me$/,
];
export function isOperation(method, urlPath) {
  const m = String(method).toUpperCase();
  if (m === 'OPTIONS' || m === 'HEAD') return false;
  const p = String(urlPath).split('?')[0].replace(/\/+$/, '');
  return !(m === 'GET' && POLLING.some((re) => re.test(p)));
}

const FIRST_SCAN = 20 * 1024 * 1024; // 첫 회는 끝 20MB 만 (기록은 수백 MB 까지 자란다)
const CHUNK = 1024 * 1024;
const LINE = /^\{"at":"([^"]+)","method":"([^"]+)","path":"([^"]*)"/;

/** offset 뒤에 붙은 줄만 읽어 마지막 조작 시각(sec)을 찾는다. 반환 {offset, lastOp} — offset 은 완성된 줄 끝. */
export function scanLog(file, offset = null) {
  let size;
  try { size = fs.statSync(file).size; } catch { return { offset: 0, lastOp: 0 }; }
  let pos = offset == null || offset > size ? Math.max(0, size - FIRST_SCAN) : offset;
  let lastOp = 0, rest = Buffer.alloc(0);
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.alloc(CHUNK);
    for (let n; pos < size && (n = fs.readSync(fd, buf, 0, CHUNK, pos)) > 0;) {
      pos += n;
      const data = Buffer.concat([rest, buf.subarray(0, n)]);
      const end = data.lastIndexOf(10);
      if (end < 0) { rest = data; continue; }
      for (const l of data.subarray(0, end).toString('utf8').split('\n')) {
        const m = LINE.exec(l);
        if (m && isOperation(m[2], m[3])) lastOp = Math.max(lastOp, Math.floor(Date.parse(m[1]) / 1000) || 0);
      }
      rest = Buffer.from(data.subarray(end + 1));
    }
  } finally { fs.closeSync(fd); }
  return { offset: pos - rest.length, lastOp };
}

/** 셸에서 누른 저장(말풍선 · 캡처 · 승인 · 실패 표시 · 길 상태)이 남긴 파일의 마지막 시각(sec). standin.json 은 서버가 쓰므로 뺀다. */
export function lastInboxWrite(inbox) {
  let last = 0;
  for (const dir of ['', 'approvals', 'failures']) {
    let names = [];
    try { names = fs.readdirSync(path.join(inbox, dir)); } catch { continue; }
    for (const n of names) {
      if (!n.endsWith('.json') || n === 'standin.json') continue;
      try { last = Math.max(last, Math.floor(fs.statSync(path.join(inbox, dir, n)).mtimeMs / 1000)); } catch { /* 사이에 사라짐 */ }
    }
  }
  return last;
}

/** at = 마지막 `ds on` 시각. 경고는 같은 "마지막 사용" 에 대해 한 번만. */
export function idleDecision({ now, at, lastOp, warnedFor = 0, idle = 3600, warn = 600 }) {
  const lastUse = Math.max(at || 0, lastOp || 0);
  const left = lastUse + idle - now;
  const action = left <= 0 ? 'off' : left <= warn && warnedFor !== lastUse ? 'warn' : 'none';
  return { action, lastUse, left: Math.max(0, left) };
}

export function parseCommand(text) {
  const t = String(text ?? '').normalize('NFKC').trim().toLowerCase().replace(/[.!?]+$/, '').trim();
  const m = /^\/?ds(?:\s+([\s\S]*))?$/.exec(t);
  if (!m) return 'none';
  const arg = (m[1] ?? '').trim();
  if (!arg) return 'status';
  // M2-1217-AL: 원장 자동 동기화 — 봇은 ds… 글을 모두 ds.sh tg 로 보낸다 · 'ds sync' 만 = 상태
  const sync = /^sync(?:\s+(\S+))?$/.exec(arg);
  if (sync) return ['on', 'off', 'status'].includes(sync[1] ?? 'status') ? `sync-${sync[1] ?? 'status'}` : 'help';
  // M0-1219-BX: 다른 앱의 설계심. 열쇠는 이 길로 받지 않는다 — 앱 이름도 뒤에 붙은 글자도 넘기지 않는다.
  if (/^\S+\s+key(?:\s|$)/.test(arg)) return 'app-key';
  const old = /^(\S+)(?:\s|$)/.exec(arg)[1];
  if (Object.hasOwn(RENAMED, old)) return `renamed ${RENAMED[old]}`;
  const app = /^([a-z0-9][a-z0-9-]*)\s+(on|off|status)$/.exec(arg);
  if (UNITS.includes(app?.[1])) return `unit-${app[2]} ${app[1]}`;
  if (app?.[1] === 'app') return app[2] === 'status' ? 'app-status' : 'help';
  if (app && !NOT_APPS.includes(app[1])) return `app-${app[2]} ${app[1]}`;
  return { on: 'all-on', off: 'all-off', status: 'status' }[arg] ?? 'help';
}
// M2-1219-DE: 켜고 끄는 이름. 옛 이름은 실행하지 않고 새 이름만 알려 준다.
export const UNITS = ['anchor', 'point', 'wing'];
export const RENAMED = { pos: 'anchor', customer: 'point' };
const NOT_APPS = ['on', 'off', 'status', 'sync', 'watch', 'key', 'help'];

/** sim-up 이 화면에 찍은 글 → 텔레그램에 보낼 글. 켜짐 줄 뒤에는 관리 화면 비밀번호가 붙어 나오므로 앞의 두 줄만 남긴다(대화 기록에 남는다).
 *  names = { 폴더 이름: 짧은 이름 } — 봇은 영문자만 넘기므로 폰에서 칠 수 있는 이름으로 바꾼다. */
export function appReply(text, names = {}) {
  const lines = String(text ?? '').split('\n').map((l) => l.trimEnd()).filter(Boolean);
  const bad = lines.findIndex((l) => l.startsWith('✗ ')), up = lines.findIndex((l) => /^(떴음|이미 켜져 있음) · | 켜짐 · .*https?:|^⚠ .*응답이 없음/.test(l));
  let out;
  if (bad >= 0) out = [lines[bad] + (lines[bad].endsWith(':') && lines[bad + 1] ? ` ${lines[bad + 1].trim()}` : '')];
  else if (up >= 0) {
    const hub = lines.slice(up + 2).filter((l) => /^허브가 켬( · 가짜 AI)?$/.test(l)); // 누가 켰는지는 보내도 되는 줄 (R0-1219-FG)
    const doors = lines.slice(up + 2).filter((l) => /^[^:]+: https?:\/\/[^\s@]+$/.test(l)); // 여는 주소뿐인 줄 (M2-1219-DU)
    out = [...lines.slice(up, up + 2), ...hub, ...doors, ...(lines.length > up + 2 + hub.length + doors.length ? ['관리 화면 로그인 값은 터미널에서만 보여요.'] : [])];
  }
  else out = lines;
  return out.join('\n').replace(/(?<=^|[\s'])[a-z0-9][a-z0-9-]*(?=$|[\s'])/gm, (w) => (Object.hasOwn(names, w) ? names[w] : w));
}
/** { 폴더 이름: 짧은 이름 } — 설정만 읽는다 (sim-up.mjs 는 이 파일을 import 하므로 거꾸로 부르면 서로 기다린다) */
function shortNames() {
  const dir = process.env.SIM_UP_APPS ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../sim/apps');
  let ids = []; try { ids = fs.readdirSync(dir); } catch { /* 없음 */ }
  return Object.fromEntries(ids.map((id) => [id, readJson(path.join(dir, id, 'sim.config.json')).short]).filter(([, short]) => short));
}

export function isAllowed(userId, access) {
  return Boolean(userId) && Array.isArray(access?.allowFrom) && access.allowFrom.map(String).includes(String(userId));
}

// ── CLI ────────────────────────────────────────────────────────────────────
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) ?? {}; } catch { return {}; } };

async function main([cmd, ...args]) {
  if (cmd === 'parse') { console.log(parseCommand(args[0])); return 0; }
  if (cmd === 'app-reply') { console.log(appReply(fs.readFileSync(args[0], 'utf8'), shortNames())); return 0; }
  if (cmd === 'allowed') return isAllowed(args[0], readJson(args[1])) ? 0 : 1;
  if (cmd === 'notify') {
    const { sendTelegram } = await import('./peer-watch.mjs');
    let r = await sendTelegram(args[0]);
    // 일시적 연결 끊김으로 경고 문자가 사라지지 않게 2번까지 더 (2026-12-13 실측: ECONNRESET 1회)
    for (const wait of [3000, 10_000]) {
      if (r !== 'failed') break;
      await new Promise((ok) => setTimeout(ok, wait));
      r = await sendTelegram(args[0]);
    }
    console.log(r);
    return r === 'sent' ? 0 : 1;
  }
  if (cmd === 'idle') {
    const o = {};
    for (let i = 0; i < args.length; i++) if (args[i] === '--peek') o.peek = true; else o[args[i].slice(2)] = args[++i];
    const w = readJson(o.watch);
    const s = scanLog(o.log, w.offset ?? null);
    const lastOp = Math.max(w.lastOp ?? 0, s.lastOp, lastInboxWrite(o.inbox));
    const d = idleDecision({ now: +o.now, at: +o.at, lastOp, warnedFor: w.warnedFor ?? 0, idle: +o.idle, warn: +o.warn });
    if (!o.peek) {
      const next = { offset: s.offset, lastOp, warnedFor: d.action === 'warn' ? d.lastUse : (w.warnedFor ?? 0) };
      fs.writeFileSync(`${o.watch}.tmp`, JSON.stringify(next));
      fs.renameSync(`${o.watch}.tmp`, o.watch);
    }
    console.log(`${d.action} ${d.lastUse} ${d.left}`);
    return 0;
  }
  console.error('사용: ds-core.mjs idle|parse|allowed|notify|app-reply');
  return 2;
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  process.exitCode = await main(process.argv.slice(2));
}
