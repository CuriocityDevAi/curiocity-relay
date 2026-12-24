// scripts/lib/machine-guard.mjs · R0-1219-FB · 이 맥이 러너를 돌려도 되는 기기인가
//
// 12-24 사고: 맥북이 다시 켜지면서 옛 러너가 살아났고, 설정 파일이 없어 자기를 air 로 여기고 전 허브 일감을 집었다.
//
// ① checkMachine — 실제 기기 이름이 Air 가 아니고 config.json 에 device + hubs_only 가 없으면 시작하지 않는다.
//    이름을 못 읽으면 막지 않는다: 잘못 막으면 Air 한 대에 걸린 허브가 전부 멈춘다.
// ② overlapHubs / createHold — 켜질 때 같은 기기 이름을 쓰는 다른 맥의 5분 안 신호가 같은 허브를 맡고 있으면 그 허브를 집지 않는다.
//    신호가 5분 넘게 끊기면 저절로 풀린다.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';

export const SIGNAL_FRESH_MS = 5 * 60_000;
const READ_TRIES_MAX = 10; // 계속 못 읽으면 그만 본다 — tick 마다 최대 20초씩 붙잡지 않게
// AIR-M1 · AIR-M1.local · 네트워크에서 이름이 겹쳤을 때 macOS 가 붙이는 "AIR-M1 (2)" · "AIR-M1-2".
const AIR_NAME = /^air-m1(?![a-z0-9])/i;

/** { computerName, hostname } — 못 읽은 것은 null. HUB_RUNNER_MACHINE_NAME 은 시험용("" = 둘 다 못 읽음). */
export function readMachineNames({ env = process.env, exec = execFileSync, host = hostname } = {}) {
  if (env.HUB_RUNNER_MACHINE_NAME !== undefined) {
    const v = env.HUB_RUNNER_MACHINE_NAME.trim() || null;
    return { computerName: v, hostname: v };
  }
  const attempt = (f) => { try { return String(f()).trim() || null; } catch { return null; } };
  return {
    computerName: attempt(() => exec('/usr/sbin/scutil', ['--get', 'ComputerName'], { stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 })),
    hostname: attempt(host),
  };
}

export const machineLabel = (names) => names.computerName || names.hostname || null;

/** @returns {{ok:true, why:string} | {ok:false, reason:string}} */
export function checkMachine({ names, dev }) {
  if (dev.present && dev.device_set && dev.hubs_only) return { ok: true, why: 'configured' };
  if ([names.computerName, names.hostname].some((n) => n && AIR_NAME.test(n))) return { ok: true, why: 'air' };
  // hostname 은 공유기가 바꿔 놓을 수 있어, 그것만으로 "Air 가 아니다" 라고 하지 않는다.
  if (!names.computerName) return { ok: true, why: 'name-unknown' };
  return { ok: false, reason: `이 맥(${names.computerName})은 Air 가 아니고 ~/.hub-runner/config.json 에 device + hubs_only 가 없음 → 일감을 집지 않고 끝냄` };
}

/** launchd 가 30초마다 되살려도 같은 까닭은 한 번만 말한다. 처음이면 true. */
export function noteRefusalOnce(file, reason) {
  try { if (readFileSync(file, 'utf8') === reason) return false; } catch { /* 처음 */ }
  try { writeFileSync(file, reason, 'utf8'); } catch { /* 못 적으면 다음에 또 말할 뿐 */ }
  return true;
}
export function clearRefusal(file) {
  if (existsSync(file)) rmSync(file, { force: true });
}

/**
 * 내 상태 브랜치에 마지막으로 올라온 보고. 브랜치나 파일이 없으면 null · 원격을 못 읽으면 던진다(호출자가 다음 tick 에 다시 본다).
 * @param git (args) => stdout
 */
export function readSignal(git, branch) {
  if (!git(['ls-remote', '--heads', 'origin', branch])) return null;
  git(['fetch', '-q', 'origin', `+refs/heads/${branch}:refs/remotes/origin/${branch}`]);
  let s;
  try { s = JSON.parse(git(['show', `refs/remotes/origin/${branch}:state.json`])); } catch { return null; }
  return { machine: s.machine || null, runner: s.runner || '?', at: Date.parse(s.last_tick) || 0, hubs: Object.keys(s.hubs || {}) };
}

/**
 * 같은 기기 이름(device)을 쓰는 다른 맥이 5분 안에 신호를 보냈고 내 허브와 겹치면 그 허브들.
 * device 가 서로 다르면 볼 필요가 없다: air 가 아닌 기기는 shared_hubs 에 든 허브만, 그것도 예약 커밋을 이겨야 집는다(M2-1212-I).
 * 그 예약은 device 이름으로 주인을 가리므로, 이름이 같은 두 맥은 못 막는다 — 12-24 사고가 이 경우(둘 다 air).
 * machine 이 없는 신호(옛 러너 · 내가 갱신 전에 남긴 것)는 누구 것인지 알 수 없어 내 것으로 본다.
 */
export function overlapHubs({ signal, machine, hubs, now }) {
  if (!signal?.machine || !machine || signal.machine === machine) return [];
  if (now - signal.at >= SIGNAL_FRESH_MS) return [];
  return signal.hubs.filter((h) => hubs.includes(h));
}

/**
 * 켜질 때 한 번 정해지는 보류. 한 번이라도 제대로 읽어 겹침이 없으면 그 뒤로는 다시 보지 않는다(도는 러너는 안 건드린다).
 * update() 를 tick 마다 부르고, held() 에 든 허브는 집지 않는다.
 */
export function createHold({ read, machine, log = () => {}, clock = Date.now }) {
  let active = true;
  let readFails = 0;
  const seen = new Map(); // 허브 → { at, who }. 두 기기가 같은 브랜치를 번갈아 덮어도 마지막 신호를 기억한다.
  return {
    held: () => new Set(seen.keys()),
    update(hubs) {
      if (!active) return;
      const before = [...seen.keys()].join();
      let ok = true;
      try {
        const signal = read();
        for (const h of overlapHubs({ signal, machine, hubs, now: clock() })) seen.set(h, { at: signal.at, who: `${signal.machine} ${signal.runner}` });
      } catch (e) {
        ok = false;
        if (!readFails) log(`다른 기기 신호를 못 읽음 · 막지 않고 다음 tick 에 다시 봄 · ${String(e?.message || e).split('\n')[0]}`);
        readFails += 1;
      }
      for (const [h, v] of seen) if (clock() - v.at >= SIGNAL_FRESH_MS) seen.delete(h);
      const after = [...seen.keys()].join();
      if (after !== before) {
        log(after
          ? `다른 기기가 같은 허브를 맡는 중 → 집지 않음 · ${[...seen].map(([h, v]) => `${h}=${v.who}`).join(' · ')} · 신호가 5분 끊기면 이어받음`
          : '다른 기기 신호 5분 넘게 없음 → 보류 풀림');
      }
      if (!seen.size && (ok || readFails >= READ_TRIES_MAX)) active = false;
    },
  };
}
