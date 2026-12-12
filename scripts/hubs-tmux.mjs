#!/usr/bin/env node
// scripts/hubs-tmux.mjs · 허브마다 tmux 세션 하나 (hub-m0 · hub-m1 · hub-m2 · hub-m3 · hub-r0) (M1-1211-B ③ · Kyu 11:41 결정 B)
//
// 두 가지 역할:
//   1) 세션 관리:   hubs-tmux.mjs ensure [--cwd <dir>]   → 빠진 hub-* 세션 생성 (있는 세션은 건드리지 않음)
//                   hubs-tmux.mjs status                  → 5세션 요약 (airstat · MBP hubs 용)
//   2) cmux 호환 어댑터: 러너(hub-runner)의 cmux-split 경로가 쓰는 cmux CLI 부분집합을 tmux 로 번역.
//      러너는 runner-config display=tmux (또는 display_backend=tmux) 이면 cmux_bin 대신 이 파일을 호출한다.
//      ref 대응: workspace:1 ↔ hub-* 세션 묶음("Hubs") · surface:N / pane:N ↔ tmux pane id %N.
//      러너가 rename-tab 으로 "M0 · …" 제목을 붙이면 그 칸의 세션 이름도 hub-m0 으로 맞춘다.
//
// 왜 tmux: cmux 는 화면(GUI) 없을 때 만든 칸이 tty 를 못 받아 "Terminal surface not found" (12-10 실측).
//   tmux 서버는 GUI 와 무관 → 뚜껑 닫힘·재부팅(launchd 자동 생성) 후에도 5세션 유지.
// 칸 제목: claude 가 터미널 제목 escape 로 덮어쓰지 못하게 allow-set-title off · 칸마다 @hub 옵션 저장.

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const PREFIX = process.env.HUBS_TMUX_PREFIX || 'hub-';
export const WORKSPACE_REF = 'workspace:1';
const WORKSPACE_NAME = 'Hubs';
export const HUBS_ORDER = ['m0', 'm1', 'm2', 'm3', 'r0'];
const DEFAULT_CWD = join(homedir(), 'projects', 'curiocity-relay');
const SIZE = ['-x', '200', '-y', '50'];

function tmuxBin() {
  if (process.env.TMUX_BIN) return process.env.TMUX_BIN;
  for (const p of ['/opt/homebrew/bin/tmux', '/usr/local/bin/tmux', '/usr/bin/tmux']) if (existsSync(p)) return p;
  return 'tmux';
}

// HUBS_TMUX_SOCKET=<name> → tmux -L <name> (selftest 격리용 · 운영 기본 서버는 건드리지 않음)
function tmux(args, { allowFail = false, input } = {}) {
  const sock = process.env.HUBS_TMUX_SOCKET ? ['-L', process.env.HUBS_TMUX_SOCKET] : [];
  // R0-1212-H nit: launchd 에서는 LANG 이 없어 tmux 서버가 C 로케일로 뜨면 한글·박스 문자가 깨짐 → UTF-8 고정
  //   (tmux 서버는 첫 클라이언트의 환경을 물려받는다)
  const r = spawnSync(tmuxBin(), [...sock, ...args], { env: { ...process.env, LANG: 'en_US.UTF-8' }, input, stdio: [input == null ? 'ignore' : 'pipe', 'pipe', 'pipe'], timeout: 5000 });
  const out = { ok: r.status === 0, stdout: r.stdout?.toString() || '', stderr: r.stderr?.toString() || r.error?.message || '' };
  if (!out.ok && !allowFail) throw new Error(`tmux ${args[0]} 실패: ${out.stderr.trim().split('\n')[0]}`);
  return out;
}

const hubSession = (hub) => `${PREFIX}${hub}`;
const exists = (name) => tmux(['has-session', '-t', `=${name}`], { allowFail: true }).ok;

export function listHubSessions() {
  const r = tmux(['list-sessions', '-F', '#{session_name}'], { allowFail: true });
  if (!r.ok) return [];
  return r.stdout.split('\n').filter((n) => n.startsWith(PREFIX));
}

function paneId(ref) {
  const m = String(ref || '').match(/(?:surface|pane):(\d+)/);
  return m ? `%${m[1]}` : null;
}
const surfaceRef = (pid) => `surface:${String(pid).replace('%', '')}`;

// 모든 hub-* 세션의 칸 (세션 순서 = HUBS_ORDER 우선, 나머지는 이름순).
export function listPanes() {
  const order = (n) => { const i = HUBS_ORDER.indexOf(n.slice(PREFIX.length)); return i < 0 ? 100 : i; };
  const sessions = listHubSessions().sort((a, b) => order(a) - order(b) || a.localeCompare(b));
  const fmt = '#{pane_id}\t#{@hub}\t#{pane_title}\t#{pane_current_command}\t#{session_name}\t#{session_attached}';
  const out = [];
  for (const s of sessions) {
    const r = tmux(['list-panes', '-s', '-t', `=${s}`, '-F', fmt], { allowFail: true });
    if (!r.ok) continue;
    for (const l of r.stdout.split('\n').filter(Boolean)) {
      const [id, hub, title, cmd, session, attached] = l.split('\t');
      out.push({ id, hub: hub || null, title: title || '', cmd, session, attached: Number(attached) || 0 });
    }
  }
  return out;
}

function displayTitle(p) {
  if (p.hub && !new RegExp(`^${p.hub}\\b`, 'i').test(p.title)) return `${p.hub.toUpperCase()} · ${p.title || 'idle'}`;
  return p.title;
}

function applySessionOptions(name) {
  const t = `=${name}`;
  tmux(['set-option', '-t', t, 'status-left', '[#{session_name}] '], { allowFail: true });
  tmux(['set-option', '-t', t, 'status-left-length', '20'], { allowFail: true });
  tmux(['set-option', '-t', t, 'status-right', '#{pane_title} '], { allowFail: true });
  tmux(['set-option', '-t', t, 'status-right-length', '80'], { allowFail: true });
  tmux(['set-option', '-t', t, 'history-limit', '20000'], { allowFail: true });
  tmux(['set-option', '-w', '-t', `${t}:`, 'allow-set-title', 'off'], { allowFail: true });
  tmux(['set-option', '-w', '-t', `${t}:`, 'allow-rename', 'off'], { allowFail: true });
}

function setPaneHub(pid, hub, title) {
  tmux(['set-option', '-p', '-t', pid, '@hub', hub], { allowFail: true });
  tmux(['select-pane', '-t', pid, '-T', title], { allowFail: true });
}

// 새 세션 1칸 생성 → pane id 반환.
function newSession(name, cwd) {
  const pid = tmux(['new-session', '-d', '-s', name, '-n', name, ...SIZE, '-c', cwd || DEFAULT_CWD, '-P', '-F', '#{pane_id}']).stdout.trim();
  applySessionOptions(name);
  return pid;
}

function tempSessionName() {
  for (let i = 1; i < 100; i++) { const n = `${PREFIX}new-${i}`; if (!exists(n)) return n; }
  return `${PREFIX}new-${Date.now()}`;
}

// 빠진 hub-* 세션 생성 (있는 세션은 건드리지 않음).
export function ensureSessions(cwd = DEFAULT_CWD) {
  const created = [];
  for (const h of HUBS_ORDER) {
    const name = hubSession(h);
    if (exists(name)) { applySessionOptions(name); continue; }
    const pid = newSession(name, cwd);
    setPaneHub(pid, h, `${h.toUpperCase()} · idle`);
    created.push(h);
  }
  return { created, panes: listPanes() };
}

// 러너가 칸에 hub 제목을 붙이면 세션 이름도 hub-<hub> 로 정렬 (이미 다른 세션이 그 이름이면 그대로 둠).
function alignSessionName(pid, hub) {
  const cur = tmux(['display-message', '-p', '-t', pid, '#{session_name}'], { allowFail: true }).stdout.trim();
  const want = hubSession(hub);
  if (!cur || cur === want || exists(want)) return;
  tmux(['rename-session', '-t', `=${cur}`, want], { allowFail: true });
  tmux(['rename-window', '-t', `=${want}:`, want], { allowFail: true });
}

// ---------- cmux 호환 어댑터 ----------
function opt(args, name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
}

// 제어 키 = 해당 바이트 (M1-1211-D ①: send-keys 대신 paste-buffer 로 넣으므로 키 이름이 아닌 바이트).
export const KEY_BYTES = {
  'ctrl-c': '\x03', 'ctrl-u': '\x15', 'ctrl-d': '\x04', 'ctrl-l': '\x0c',
  escape: '\x1b', esc: '\x1b', enter: '\r', return: '\r', tab: '\t',
};

function targetPane(args) {
  return paneId(opt(args, '--surface'));
}

let bufSeq = 0;
// 읽기 전용 client(hubview = attach -r)가 붙어 있으면 send-keys 는 그 client 를 대상으로 잡아
// "client is read-only" 로 거절된다(M1-1211-C 실측). paste-buffer 는 client 와 무관하게 pane 에 직접 쓴다.
//   · 고유 버퍼 이름(다른 투입과 충돌 금지) · -d 로 붙인 뒤 삭제
//   · -S: 제어 문자 vis(3) 치환 끄기 (안 끄면 \x03 이 "^C" 글자로 들어가 인터럽트가 안 됨 · 실측)
//   · -p(bracketed paste) 안 씀: 클로드코드가 붙여넣기로 받아 Enter 가 실행 안 될 수 있음
export function pasteBytes(pid, bytes) {
  const name = `hubs-tmux-${process.pid}-${Date.now()}-${++bufSeq}`;
  tmux(['load-buffer', '-b', name, '-'], { input: Buffer.from(bytes, 'utf8') });
  const r = tmux(['paste-buffer', '-S', '-d', '-b', name, '-t', pid], { allowFail: true });
  if (!r.ok) {
    tmux(['delete-buffer', '-b', name], { allowFail: true });
    throw new Error(`tmux paste-buffer 실패: ${r.stderr.trim().split('\n')[0]}`);
  }
}

function pause(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }
const ENTER_GAP_MS = Number(process.env.HUBS_TMUX_ENTER_GAP_MS || 150);

export function sendText(pid, text) {
  // cmux send 의 "\n" = Enter. 글자 조각과 Enter(\r)를 따로 붙여넣는다 —
  // 한 덩어리로 넣으면 클로드코드가 빠른 입력을 붙여넣기로 보고 \r 을 줄바꿈으로 삼킬 수 있음.
  const parts = String(text).split('\n');
  parts.forEach((chunk, i) => {
    if (chunk) pasteBytes(pid, chunk);
    if (i < parts.length - 1) { if (chunk) pause(ENTER_GAP_MS); pasteBytes(pid, '\r'); }
  });
}

export function sendKey(pid, key) {
  const k = String(key);
  pasteBytes(pid, KEY_BYTES[k.toLowerCase()] ?? k);
}

export function cmuxCompat(argvIn) {
  const args = [...argvIn];
  const pw = args.indexOf('--password'); // 러너가 붙이는 --password <pw> 무시
  if (pw >= 0) args.splice(pw, 2);
  const cmd = args[0];
  const out = (s) => { if (s) process.stdout.write(s.endsWith('\n') ? s : s + '\n'); return 0; };
  switch (cmd) {
    case 'ping':
      return tmux(['-V'], { allowFail: true }).ok ? out('PONG') : 1;
    case 'list-workspaces':
      return out(listHubSessions().length ? `  ${WORKSPACE_REF}  ${WORKSPACE_NAME}` : '');
    case 'new-workspace': {
      // 첫 칸 = 임시 세션 (러너가 rename-tab 으로 hub 를 붙이면 hub-<hub> 로 이름 정렬)
      if (!listHubSessions().length) newSession(tempSessionName(), opt(args, '--cwd'));
      return out(`OK ${WORKSPACE_REF}`);
    }
    case 'tree': {
      const panes = listPanes();
      if (!panes.length) return out('');
      const lines = [`workspace ${WORKSPACE_REF} "${WORKSPACE_NAME}"`];
      for (const p of panes) {
        lines.push(`  pane pane:${p.id.slice(1)}`);
        lines.push(`    surface ${surfaceRef(p.id)} "${displayTitle(p).replace(/"/g, "'")}"`);
      }
      return out(lines.join('\n'));
    }
    case 'new-split':
    case 'new-pane':
      // 분할 대신 새 세션 1개 (허브당 세션 1개 원칙).
      return out(`OK ${surfaceRef(newSession(tempSessionName(), DEFAULT_CWD))}`);
    case 'new-surface': {
      // 칸 재생성(respawn): 같은 세션에 새 창을 만들고 @hub 를 물려줌 → 이어지는 close-surface 가 옛 칸을 닫음.
      const old = paneId(opt(args, '--pane'));
      if (!old) return 1;
      const q = (f) => tmux(['display-message', '-p', '-t', old, f], { allowFail: true }).stdout.trim();
      const hub = q('#{@hub}'); const cwd = q('#{pane_current_path}'); const sess = q('#{session_name}');
      if (!sess) return 1;
      const np = tmux(['new-window', '-t', `=${sess}:`, '-n', sess, '-c', cwd || DEFAULT_CWD, '-P', '-F', '#{pane_id}']).stdout.trim();
      tmux(['set-option', '-w', '-t', np, 'allow-set-title', 'off'], { allowFail: true });
      if (hub) setPaneHub(np, hub, `${hub.toUpperCase()} · idle`);
      return out(`OK ${surfaceRef(np)}`);
    }
    case 'close-surface': {
      const pid = paneId(opt(args, '--surface'));
      if (!pid) return 1;
      tmux(['kill-pane', '-t', pid], { allowFail: true });
      return out('OK');
    }
    case 'rename-tab': {
      const pid = paneId(opt(args, '--surface'));
      const dd = args.indexOf('--');
      const title = dd >= 0 ? args.slice(dd + 1).join(' ') : args[args.length - 1];
      if (!pid) return 1;
      const hm = title.match(/^(M0|M1|M2|M3|R0)\b/i);
      if (hm) {
        tmux(['set-option', '-p', '-t', pid, '@hub', hm[1].toLowerCase()], { allowFail: true });
        alignSessionName(pid, hm[1].toLowerCase());
      }
      return tmux(['select-pane', '-t', pid, '-T', title], { allowFail: true }).ok ? out('OK') : 1;
    }
    case 'send-key': {
      const pid = targetPane(args);
      const key = args[args.length - 1];
      if (!pid) return 1; // surface 미지정(옛 cmux-tab ctrl-c 일괄) 은 tmux 에서 미지원 — 오발송 방지
      sendKey(pid, key);
      return out('OK');
    }
    case 'send': {
      const pid = targetPane(args);
      if (!pid) return 1;
      sendText(pid, args[args.length - 1]);
      return out('OK');
    }
    case 'read-screen': {
      const pid = targetPane(args);
      if (!pid) return 1;
      const r = tmux(['capture-pane', '-p', '-J', '-t', pid], { allowFail: true });
      if (!r.ok) { process.stderr.write(r.stderr); return 1; }
      process.stdout.write(r.stdout);
      return 0;
    }
    case 'rename-workspace':
    case 'close-workspace':
      // 세션 묶음은 러너가 닫거나 이름을 바꾸지 않음 (Kyu 보기 세션 보호).
      return out('OK (tmux noop)');
    default:
      process.stderr.write(`hubs-tmux: 지원하지 않는 cmux 명령: ${cmd}\n`);
      return 2;
  }
}

// 한 줄 요약: "hubs 5/5 · m0 idle · m1 ⠐ M1-1211-B · …"
export function statusLine() {
  const panes = listPanes();
  const parts = HUBS_ORDER.map((h) => {
    const p = panes.find((x) => x.session === hubSession(h)) || panes.find((x) => x.hub === h);
    if (!p) return `${h} ✗없음`;
    const t = displayTitle(p).replace(/^(M0|M1|M2|M3|R0)\s*·\s*/i, '');
    return `${h} ${t}${p.cmd && p.cmd !== 'zsh' ? `(${p.cmd})` : ''}${p.attached ? '👁' : ''}`;
  });
  const n = HUBS_ORDER.filter((h) => exists(hubSession(h))).length;
  return `hubs ${n}/5 · ${parts.join(' · ')}`;
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop());
if (isMain) {
  const a = process.argv.slice(2);
  let code = 0;
  try {
    if (a[0] === 'ensure') {
      const r = ensureSessions(opt(a, '--cwd') || DEFAULT_CWD);
      console.log(`[hubs-tmux] ${new Date().toISOString()} ensure · ${r.created.length ? `생성 ${r.created.join(',')}` : '전부 존재'} · ${r.panes.map((p) => `${p.session}=${p.id}`).join(' ')}`);
    } else if (a[0] === 'status') {
      console.log(statusLine());
    } else {
      code = cmuxCompat(a);
    }
  } catch (e) {
    process.stderr.write(`${e.message}\n`);
    code = 1;
  }
  process.exit(code);
}
