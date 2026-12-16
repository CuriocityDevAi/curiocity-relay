// scripts/token-meter/device.mjs · M1-1217-F — token-meter 를 기기별로 나누는 순수 함수.
//
// 12-10 장비 배치: Air(AIR-M1 · air) = 허브 러너 + 모든 허브 · iMac(IMAC-M1 · imac) = CI + 예비 허브 ·
// 맥북프로(MBP-M1 · mbp) = 개인용. 측정기는 허브 로그(~/.hub-runner) 와 세션(~/.claude/projects) 이 있는
// 기기에서만 의미가 있다. 기기 이름은 device-config(~/.hub-runner/config.json 의 device) 한 곳에서 읽는다.
//
//   · 이 기기가 집은 일감(claim.device · 없으면 air) 만 센다 — 다른 기기 일감은 여기서 log-not-found 가 된다.
//   · 파일은 기기별: air = status/tokens/<날짜>.jsonl (지금까지 이름 그대로) · 그 밖 = <날짜>.<device>.jsonl.
//     Air 와 iMac 이 같은 날 돌아도 서로의 파일을 덮지 않는다.
//   · 로그를 가리키는 일감이 있는데 그 로그가 하나도 이 기기에 없으면 = 허브가 돌지 않는 기기(예: 설정 없는 MBP 가
//     air 로 여겨짐) → 쓰지 않는다. 12-11~16 기록이 전부 log-not-found 로 덮인 원인.

import { loadDeviceConfig, deviceConfigPath, claimDevice, DEFAULT_DEVICE } from '../lib/device-config.mjs';

export { DEFAULT_DEVICE };

/** 이 기기 이름. 설정이 깨졌으면 null (호출자는 아무것도 쓰지 않는다). */
export function localDevice({ path = deviceConfigPath(), readText } = {}) {
  const dev = loadDeviceConfig(readText ? { path, readText } : { path });
  return dev.ok ? dev.device : null;
}

export function tokensFileName(dateStr, device) {
  return device === DEFAULT_DEVICE ? `${dateStr}.jsonl` : `${dateStr}.${device}.jsonl`;
}

export function claimOnDevice(claim, device) {
  return claimDevice(claim) === device;
}

/**
 * 이 기기에서 쓴 기록이 믿을 만한가.
 * 로그를 가리킨 기록(= note 가 oke-cloud 가 아닌 것) 이 하나 이상 있고 그 전부가 log-not-found 면 false.
 */
export function hasLocalEvidence(records) {
  const withLog = records.filter((r) => r.note !== 'oke-cloud: 측정 불가');
  if (withLog.length === 0) return true;
  return withLog.some((r) => r.note !== 'log-not-found');
}
