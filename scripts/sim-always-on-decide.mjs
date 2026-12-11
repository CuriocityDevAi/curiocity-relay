#!/usr/bin/env node
// scripts/sim-always-on-decide.mjs — M2-1211-F · 설계심 상시(Air) 판단 로직.
//
// sim-always-on.sh 가 매 tick 마다 부르는 "순수 판단" 모듈. 프로세스를 띄우거나 끄지 않는다.
// 셸은 사실(state · 원격 sha · 러너 상태 · 관찰 로그 시각 · 메모리 여유 · 슬롯 생존)을 모아 넘기고,
// 여기서 할 일(none · hold · deploy · recover)과 대상 슬롯을 돌려받는다.
//
// CLI:
//   node sim-always-on-decide.mjs decide  '<facts-json>'      → {action, reason, target_slot, target_key}
//   node sim-always-on-decide.mjs health  '<codes-json>'      → {ok, failed:[...]}
//   node sim-always-on-decide.mjs commit  '<commit-json>'     → 새 state JSON (전환 성공/실패 반영)
//   node sim-always-on-decide.mjs status  '<state-json>' [url] → 한 줄 상태

export const SLOTS = ['A', 'B'];
export const BUSY_WINDOW_MS = 10 * 60 * 1000; // 최근 10분 설계심 요청이 있으면 보류
export const MIN_FREE_PCT = 25;               // 빌드 피크 2.7GB — 메모리 여유 25% 미만이면 보류

export function otherSlot(slot) {
  return slot === 'A' ? 'B' : 'A';
}

// 원격 sha 3종(relay · storeport · fork)을 한 키로. 하나라도 비면 null(조회 실패).
export function shaKey(remote) {
  if (!remote) return null;
  const parts = [remote.relay, remote.storeport, remote.fork];
  if (parts.some(s => typeof s !== 'string' || !/^[0-9a-f]{7,40}$/.test(s))) return null;
  return parts.map(s => s.slice(0, 7)).join('-');
}

// 러너 state.json 에서 진행 중인 허브 목록.
export function busyHubs(runnerState) {
  const hubs = runnerState?.hubs;
  if (!hubs || typeof hubs !== 'object') return [];
  const out = [];
  for (const [name, h] of Object.entries(hubs)) {
    if (h && typeof h === 'object' && h.current) out.push(`${name}:${h.current}`);
  }
  return out;
}

/**
 * @param {object} f
 * @param {object} f.state        ~/.hub-runner/sim-always-on/state.json (없으면 {})
 * @param {object} f.remote       {relay, storeport, fork} 원격 sha (조회 실패 시 빈 값)
 * @param {boolean} f.liveAlive   live 슬롯 serve·storeport 헬스 OK 여부
 * @param {object} f.runnerState  러너 state.json (없으면 null)
 * @param {number|null} f.lastRequestMs  설계심 관찰 로그 마지막 기록 시각(epoch ms)
 * @param {number|null} f.memFreePct     memory_pressure 여유 %
 * @param {number} f.nowMs
 * @param {boolean} [f.force]     --deploy-now (보류 규칙 무시 · 실패 기록은 존중 안 함)
 */
export function decide(f) {
  const state = f.state ?? {};
  const now = f.nowMs ?? Date.now();
  const live = state.live ?? null; // {slot, key, ...}
  const key = shaKey(f.remote);

  // 1) live 가 없거나 죽었다 → 복구. 보류 규칙(허브 바쁨 · 최근 요청)은 적용하지 않는다:
  //    죽은 서버를 그대로 두는 것이 더 나쁘다. 다만 메모리가 극단적으로 모자라면 보류.
  if (!live || !f.liveAlive) {
    const targetKey = key ?? live?.key ?? null;
    if (!targetKey) return { action: 'hold', reason: 'remote-sha-unknown', target_slot: null, target_key: null };
    if (f.memFreePct != null && f.memFreePct < 10) {
      return { action: 'hold', reason: `mem-free-${f.memFreePct}%<10`, target_slot: null, target_key: targetKey };
    }
    // 죽은 live 는 같은 슬롯에서 다시 띄운다(포트를 tailscale serve 가 가리키므로 전환 불필요 · 다운 상태라 겹침 없음).
    const slot = live?.slot ?? 'A';
    return { action: 'recover', reason: live ? 'live-down' : 'no-live', target_slot: slot, target_key: targetKey };
  }

  // 2) 원격 sha 조회 실패 → 이번 회차 아무 것도 안 함.
  if (!key) return { action: 'none', reason: 'remote-sha-unknown', target_slot: null, target_key: null };

  // 3) 이미 최신.
  if (key === live.key) return { action: 'none', reason: 'up-to-date', target_slot: null, target_key: key };

  // 4) 같은 sha 로 이미 실패 → 다음 sha 까지 재시도 안 함.
  if (!f.force && state.failed?.key === key) {
    return { action: 'none', reason: `failed-before:${key}`, target_slot: null, target_key: key };
  }

  if (!f.force) {
    // 5) 허브 바쁨 보류.
    const busy = busyHubs(f.runnerState);
    if (busy.length) return { action: 'hold', reason: `hub-busy:${busy.join(',')}`, target_slot: null, target_key: key };
    // 6) Kyu 사용 중 보류 (최근 10분 설계심 요청).
    if (f.lastRequestMs != null && now - f.lastRequestMs < BUSY_WINDOW_MS) {
      const ago = Math.round((now - f.lastRequestMs) / 1000);
      return { action: 'hold', reason: `recent-request:${ago}s`, target_slot: null, target_key: key };
    }
    // 7) 메모리 여유 부족 보류 (빌드 피크 2.7GB + B 슬롯 1.15GB).
    if (f.memFreePct != null && f.memFreePct < MIN_FREE_PCT) {
      return { action: 'hold', reason: `mem-free-${f.memFreePct}%<${MIN_FREE_PCT}`, target_slot: null, target_key: key };
    }
  }

  return { action: 'deploy', reason: `new-sha:${live.key}->${key}`, target_slot: otherSlot(live.slot), target_key: key };
}

// 헬스: 모든 코드가 200 이어야 OK.
export function healthOk(codes) {
  const failed = Object.entries(codes ?? {}).filter(([, c]) => String(c) !== '200').map(([k, c]) => `${k}=${c}`);
  const ok = Object.keys(codes ?? {}).length > 0 && failed.length === 0;
  return { ok, failed };
}

/**
 * 재배포/복구 결과를 state 에 반영.
 * @param {object} c {state, action, slot, key, remote, healthy, nowIso, log}
 * 성공 → live = 새 슬롯, failed 지움. 실패 → live 그대로(A 유지), failed 기록.
 */
export function commit(c) {
  const state = { ...(c.state ?? {}) };
  if (c.healthy) {
    state.previous = state.live ?? null;
    state.live = { slot: c.slot, key: c.key, remote: c.remote ?? null, since: c.nowIso };
    state.last_deploy = { at: c.nowIso, action: c.action, slot: c.slot, key: c.key, ok: true };
    delete state.failed;
    delete state.last_hold;
  } else {
    state.failed = { key: c.key, slot: c.slot, at: c.nowIso, log: c.log ?? null, action: c.action };
    state.last_deploy = { at: c.nowIso, action: c.action, slot: c.slot, key: c.key, ok: false };
    // recover 실패면 live 는 죽은 상태 그대로 둔다(다음 tick 에 다시 recover).
  }
  return state;
}

export function statusLine(state, url, ports) {
  const live = state?.live;
  const slot = live?.slot ?? '-';
  const p = live && ports?.[live.slot] ? ` (sp ${ports[live.slot].sp} · sim ${ports[live.slot].sim})` : '';
  const ld = state?.last_deploy
    ? `${state.last_deploy.at} ${state.last_deploy.action} ${state.last_deploy.ok ? 'OK' : 'FAIL'}`
    : '-';
  const fail = state?.failed ? ` · 실패보류 ${state.failed.key}` : '';
  const hold = state?.last_hold ? ` · 보류 ${state.last_hold.reason}` : '';
  return `slot=${slot}${p} · sha=${live?.key ?? '-'} · 마지막 재배포=${ld}${fail}${hold} · ${url}`;
}

// ── CLI ────────────────────────────────────────────────────────────────────
const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const [cmd, json, extra] = process.argv.slice(2);
  const input = json ? JSON.parse(json) : {};
  let out;
  if (cmd === 'decide') out = decide(input);
  else if (cmd === 'health') out = healthOk(input);
  else if (cmd === 'commit') out = commit(input);
  else if (cmd === 'status') {
    const { state, ports } = input;
    process.stdout.write(statusLine(state, extra ?? '', ports) + '\n');
    process.exit(0);
  } else {
    process.stderr.write('사용: sim-always-on-decide.mjs decide|health|commit|status <json>\n');
    process.exit(2);
  }
  process.stdout.write(JSON.stringify(out) + '\n');
}
