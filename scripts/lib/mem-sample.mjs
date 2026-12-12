#!/usr/bin/env node
// scripts/lib/mem-sample.mjs · macOS 메모리 샘플러 (M2-1118-I)
// vm_stat · sysctl vm.swapusage · sysctl kern.memorystatus_vm_pressure_level — 설치 필요 도구 없음.
// 못 읽은 값은 null + read_error 에 이름을 남긴다(정상으로 꾸미지 않음) · 예외는 안 던짐 → 러너 계속 동작.

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);
const GB = 1024 ** 3;

// 평소 2ms 대(Air 실측 200회 최대 2.3ms). 메모리가 바닥난 기기에서는 프로세스를 띄우는 것부터 느려지므로, 하필 위험할 때 2초 제한에 걸려
// "읽기 실패" 가 되지 않게 10초로 둔다(부르는 쪽 주기는 2분·5분이라 겹치지 않는다).
const CMD_TIMEOUT_MS = 10_000;

async function runCmd(cmd, args) {
  try {
    const { stdout } = await execFileP(cmd, args, { timeout: CMD_TIMEOUT_MS });
    return stdout;
  } catch {
    return null;
  }
}

export function parseVmStat(out) {
  if (!out) return null;
  const psm = out.match(/page size of (\d+) bytes/);
  if (!psm) return null;
  const pageSize = parseInt(psm[1]);

  function pages(label) {
    const esc = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = out.match(new RegExp(esc + '\\s*:\\s*([\\d]+)\\.'));
    return m ? parseInt(m[1]) : 0;
  }

  return {
    pageSize,
    free: pages('Pages free'),
    speculative: pages('Pages speculative'),
    wired: pages('Pages wired down'),
    active: pages('Pages active'),
    inactive: pages('Pages inactive'),
    // physical RAM occupied by compressor (current, not cumulative)
    compressorPhysical: pages('Pages occupied by compressor'),
    anonymous: pages('Anonymous pages'),
    purgeable: pages('Pages purgeable'),
  };
}

/** 실제 사용(바이트) = 앱(anonymous − purgeable) + wired + 압축이 차지한 자리. 파일 캐시는 뺀다. 줄이 없으면 null. */
export function realUsedBytes(v) {
  if (!v || !v.anonymous || !v.wired) return null;
  return (Math.max(0, v.anonymous - v.purgeable) + v.wired + v.compressorPhysical) * v.pageSize;
}

function parseSysctlTotal(out) {
  if (!out) return null;
  const m = out.match(/hw\.memsize[:\s]+(\d+)/);
  return m ? parseInt(m[1]) : null;
}

export function parseSysctlSwap(out) {
  if (!out) return null;
  const m = out.match(/used\s*=\s*([\d.]+)M/);
  return m ? +(parseFloat(m[1]) / 1024).toFixed(2) : null;
}

// 커널 sysctl 값. 1·2·4 의 뜻은 SDK 헤더 dispatch/source.h 의 DISPATCH_MEMORYPRESSURE_NORMAL 0x01 · WARN 0x02 · CRITICAL 0x04 로 확인되는 데까지만 안다.
// (활성 상태 보기의 색과 같은 값인지는 확인하지 않음 · Air 에서 실제로 본 값은 1 뿐)
// 예전에는 memory_pressure -Q 의 여유 % 로 추정했는데, 스왑 17GB 인 때도 normal 로 나왔다(mem-log 2026-11-27).
const PRESSURE_LEVEL = { 1: 'normal', 2: 'warn', 4: 'critical' };
export function parsePressure(out) {
  const m = /vm_pressure_level[:\s]+(\d+)/.exec(out || '');
  return (m && PRESSURE_LEVEL[m[1]]) || null;
}

export async function sampleMem({ run = runCmd } = {}) {
  const [vmStatOut, sysctlTotalOut, sysctlSwapOut, pressureOut] = await Promise.all([
    run('/usr/bin/vm_stat', []),
    run('/usr/sbin/sysctl', ['hw.memsize']),
    run('/usr/sbin/sysctl', ['vm.swapusage']),
    run('/usr/sbin/sysctl', ['kern.memorystatus_vm_pressure_level']),
  ]);

  const vmStat = parseVmStat(vmStatOut);
  const totalBytes = parseSysctlTotal(sysctlTotalOut);
  const gb = (bytes) => +(bytes / GB).toFixed(2);
  const realUsed = realUsedBytes(vmStat);
  const mem = {
    total_gb: totalBytes ? gb(totalBytes) : null,
    used_gb: realUsed == null ? null : gb(realUsed), // M0-1212-J 부터 캐시를 뺀 값. 그 전 기록(used_with_cache_gb 없음)의 used_gb 는 캐시 포함.
    used_with_cache_gb: vmStat && totalBytes ? gb(totalBytes - (vmStat.free + vmStat.speculative) * vmStat.pageSize) : null,
    compressed_gb: vmStat ? gb(vmStat.compressorPhysical * vmStat.pageSize) : null,
    swap_used_gb: parseSysctlSwap(sysctlSwapOut),
    pressure: parsePressure(pressureOut),
    at: new Date().toISOString(),
  };
  const failed = Object.keys(mem).filter((k) => mem[k] === null);
  return failed.length ? { ...mem, read_error: failed } : mem;
}

// standalone: node scripts/lib/mem-sample.mjs
if (process.argv[1] === new URL(import.meta.url).pathname) {
  sampleMem().then((m) => {
    console.log(JSON.stringify(m, null, 2));
    if (m.read_error) { console.error(`읽기 실패: ${m.read_error.join(', ')}`); process.exit(1); }
  }).catch((e) => { console.error(e); process.exit(1); });
}
