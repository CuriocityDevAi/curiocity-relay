#!/usr/bin/env node
// scripts/ds-core.mjs — M1-1213-M · 설계심 켜기/끄기(ds) 판단 로직. 프로세스를 띄우거나 끄지 않는다.
//
// CLI (ds.sh · ds-lib.sh 가 부른다):
//   node ds-core.mjs idle --log <jsonl> --inbox <dir> --watch <json> --at <sec> --now <sec> --idle <sec> --warn <sec> [--peek]
//        → "<none|warn|off> <마지막 사용 sec> <남은 sec>"   (--peek = 기억 파일을 쓰지 않음 · 경고도 소비하지 않음)
//   node ds-core.mjs parse '<텔레그램 글>'            → on | off | status | sync-on | sync-off | sync-status | help | none
//   node ds-core.mjs allowed <user_id> <access.json>  → 종료코드 0(허용) · 1(아님)
//   node ds-core.mjs notify '<글>'                    → peer-watch 의 sendTelegram 으로 1통
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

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
  return ['on', 'off', 'status'].includes(arg) ? arg : 'help';
}

export function isAllowed(userId, access) {
  return Boolean(userId) && Array.isArray(access?.allowFrom) && access.allowFrom.map(String).includes(String(userId));
}

// ── CLI ────────────────────────────────────────────────────────────────────
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) ?? {}; } catch { return {}; } };

async function main([cmd, ...args]) {
  if (cmd === 'parse') { console.log(parseCommand(args[0])); return 0; }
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
  console.error('사용: ds-core.mjs idle|parse|allowed|notify');
  return 2;
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  process.exitCode = await main(process.argv.slice(2));
}
