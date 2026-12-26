// scripts/lib/device-config.mjs · M2-1212-I · 기기별 러너 설정 (리포 밖 · ~/.hub-runner/config.json)
//
// 파일이 없으면 = 지금까지와 똑같이 (device=air · 전 허브 · 리포 runner-config 그대로).
//
// {
//   "device": "imac",            // 기기 이름. 없으면 air(기본 기기)
//   "hubs_only": ["r0"],         // 이 기기는 이것만          ┐ 둘 중 하나
//   "hubs_except": ["r0"],       // 이 기기는 이것만 빼고     ┘
//   "display": "background",     // 화면 없는 실행 (runner-config.display 를 이 기기에서만 덮음)
//   "claude_bin": "/…/claude",
//   "hubs": { "r0": { "cwd": "/…/pos-r0", "env": { "TEST_DB_NAME": "…" } } },   // 기기마다 다른 경로·환경 변수
//   "extra_rule": "…"            // 이 기기에서 도는 허브 프롬프트 머리에 붙는 한 줄 (예: CI 포트 금지)
// }
//
// 읽기 실패 원칙: 파일이 "없음" 과 "깨짐" 을 구분한다. 깨졌으면 기본값으로 돌아가지 않는다 —
// iMac 이 설정을 못 읽었다고 전 허브를 집으면 Air 와 겹친다. 호출자는 마지막 정상값을 쓰고, 없으면 아무 허브도 안 맡는다.

import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const DEFAULT_DEVICE = 'air';
export const ALL_HUBS = ['m0', 'm1', 'm2', 'm3', 'r0'];

export function deviceConfigPath(env = process.env) {
  return env.HUB_RUNNER_DEVICE_CONFIG || join(homedir(), '.hub-runner', 'config.json');
}

function hubList(v, key) {
  if (v === undefined || v === null) return null;
  if (!Array.isArray(v)) throw new Error(`${key} 는 배열이어야 함`);
  const out = v.map((h) => String(h).toLowerCase());
  const bad = out.filter((h) => !ALL_HUBS.includes(h));
  if (bad.length) throw new Error(`${key} 에 모르는 허브: ${bad.join(', ')}`);
  return out;
}

export function parseDeviceConfig(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('객체가 아님');
  const device = raw.device === undefined ? DEFAULT_DEVICE : String(raw.device).toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,30}$/.test(device)) throw new Error(`device 이름 형식 오류: ${device}`);
  const only = hubList(raw.hubs_only, 'hubs_only');
  const except = hubList(raw.hubs_except, 'hubs_except');
  if (only && except) throw new Error('hubs_only 와 hubs_except 를 같이 쓸 수 없음');
  // 기본 기기가 아닌데 맡을 허브를 안 적으면 전 허브를 집게 된다 → 오류로 본다.
  if (device !== DEFAULT_DEVICE && !only) throw new Error(`device=${device} 는 hubs_only 필수`);
  return {
    ok: true,
    present: true,
    device,
    device_set: raw.device !== undefined, // R0-1219-FB: 이름을 직접 적었나 (machine-guard)
    hubs_only: only,
    hubs_except: except,
    display: raw.display ? String(raw.display) : null,
    claude_bin: raw.claude_bin ? String(raw.claude_bin) : null,
    hubs: raw.hubs && typeof raw.hubs === 'object' ? raw.hubs : {},
    extra_rule: raw.extra_rule ? String(raw.extra_rule).replace(/\s+/g, ' ').trim() : null,
  };
}

/** @returns {{ok:true, present:boolean, device:string, ...} | {ok:false, error:string, path:string}} */
export function loadDeviceConfig({ path = deviceConfigPath(), readText = (p) => readFileSync(p, 'utf8') } = {}) {
  let text;
  try {
    text = readText(path);
  } catch (e) {
    if (e?.code === 'ENOENT') {
      return { ok: true, present: false, device: DEFAULT_DEVICE, hubs_only: null, hubs_except: null, display: null, claude_bin: null, hubs: {} };
    }
    return { ok: false, error: String(e?.message || e), path };
  }
  try {
    return parseDeviceConfig(JSON.parse(text));
  } catch (e) {
    return { ok: false, error: String(e?.message || e), path };
  }
}

export function resolveHubs(dev, all = ALL_HUBS) {
  if (!dev?.ok) return [];
  if (dev.hubs_only) return all.filter((h) => dev.hubs_only.includes(h));
  if (dev.hubs_except) return all.filter((h) => !dev.hubs_except.includes(h));
  return [...all];
}

/** 리포 runner-config 위에 기기 설정을 얹는다. 기기 설정이 없으면 raw 를 그대로 돌려준다. */
export function applyDeviceConfig(raw, dev) {
  if (!dev?.ok || !dev.present) return raw;
  const out = { ...raw, hubs: { ...(raw.hubs || {}) } };
  if (dev.display) { out.display = dev.display; delete out.display_backend; }
  if (dev.claude_bin) out.claude_bin = dev.claude_bin;
  for (const [hub, over] of Object.entries(dev.hubs)) out.hubs[hub] = { ...(out.hubs[hub] || {}), ...over };
  return out;
}

/** 큐 머리(첫 12줄) `기기: imac` → 그 기기만 집는다. 줄이 없으면 null(아무 기기나). */
export function parseQueueDevice(text) {
  const m = String(text || '').split('\n').slice(0, 12).join('\n').match(/^기기:\s*([A-Za-z0-9-]+)/m);
  return m ? m[1].toLowerCase() : null;
}

export const claimDevice = (claim) => claim?.device || DEFAULT_DEVICE;
export const isDefaultDevice = (dev) => (dev?.device || DEFAULT_DEVICE) === DEFAULT_DEVICE;
/** 상태 보고 브랜치 — 기기마다 다른 브랜치라 force-push 가 서로를 덮지 않는다. */
export const statusBranchFor = (device) => (device === DEFAULT_DEVICE ? 'runner-status' : `runner-status-${device}`);
