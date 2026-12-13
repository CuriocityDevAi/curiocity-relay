// scripts/lib/alert-beat.mjs · 이 기기의 메모리 경보 장치(peer-watch)가 살아 있는지 (M0-1213-A)
// 경보 장치는 5분마다 판정을 마치고 ~/.peer-watch/mem-alert.json 을 쓴다 → 그 파일의 수정 시각 = 마지막으로 끝까지 돈 때.
// 러너가 이 값을 all.json `alert_watch` 로 올리고, iMac 의 `peer-watch --target air` 가 낡았는지 본다. 예외는 던지지 않는다.
import { readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const alertStateFile = (home = homedir()) => join(home, '.peer-watch', 'mem-alert.json');

/** { at: ISO|null(기록 없음), send_fail: null | { since: ISO, result: 'failed'|'no-config', kind } } — 문자 내용은 싣지 않는다(all.json 은 공개) */
export function readAlertBeat(home = homedir()) {
  const f = alertStateFile(home);
  let at = null; let send_fail = null;
  try { at = statSync(f).mtime.toISOString(); } catch { /* 없음 */ }
  try {
    const u = JSON.parse(readFileSync(f, 'utf8')).unsent;
    if (u) send_fail = { since: new Date(u.since).toISOString(), result: u.result, kind: u.kind };
  } catch { /* 깨짐 · 없음 */ }
  return { at, send_fail };
}
