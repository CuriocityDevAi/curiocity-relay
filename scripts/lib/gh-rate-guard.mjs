// scripts/lib/gh-rate-guard.mjs · M1-1207-E — GitHub API rate-limit guard (singleton).
//
// 모든 gh API 호출부가 공유하는 싱글턴 상태.
//   · noteRateLimitHit(resetEpochSec?): 403 수신 시 호출 → reset 시각까지 차단.
//   · isThrottled(): 차단 중(403 대기) 또는 남은 양 < 20% 이면 true.
//   · refreshRateLimit(): `gh api rate_limit` 으로 현재 잔량 갱신 (10분 간격 상한).
//     rate_limit 엔드포인트는 GitHub 문서상 호출 비용 0 (할당량 미차감).
//   · getThrottleState(): 현재 상태 스냅샷 (로그용).

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const LOW_RATE_THRESHOLD = 0.20;      // remaining/limit < 20% → throttle
const RATE_CHECK_INTERVAL_MS = 10 * 60_000;  // rate_limit API 호출 최소 간격
const DEFAULT_PAUSE_MS = 60 * 60_000; // reset 시각 모를 때 기본 차단 1시간

let _pauseUntilMs = 0;
let _remaining = null;
let _limit = null;
let _lastCheckAt = 0;

export function isThrottled(now = Date.now()) {
  if (now < _pauseUntilMs) return true;
  if (_remaining != null && _limit != null && _limit > 0) {
    return (_remaining / _limit) < LOW_RATE_THRESHOLD;
  }
  return false;
}

// resetEpochSec: GitHub `X-RateLimit-Reset` 헤더 값 (epoch 초).
// 없으면 DEFAULT_PAUSE_MS 뒤로 차단.
export function noteRateLimitHit(resetEpochSec) {
  const resetMs = resetEpochSec
    ? resetEpochSec * 1000 + 60_000   // reset + 60s 버퍼
    : Date.now() + DEFAULT_PAUSE_MS;
  if (resetMs > _pauseUntilMs) _pauseUntilMs = resetMs;
  _remaining = 0;
}

// `gh api rate_limit` 호출 (할당량 차감 없음). 최근 10분 이내 갱신됐으면 skip.
// remaining < 20% 이면 noteRateLimitHit 으로 차단 창 세팅.
// opts.execFn: 테스트 주입용. 없으면 실제 gh CLI 사용.
export async function refreshRateLimit(now = Date.now(), opts = {}) {
  if (now - _lastCheckAt < RATE_CHECK_INTERVAL_MS) return null;
  _lastCheckAt = now;
  try {
    let stdout;
    if (opts.execFn) {
      stdout = await opts.execFn();
    } else {
      ({ stdout } = await execFileAsync('gh', ['api', 'rate_limit'], {
        timeout: 8_000,
        maxBuffer: 64 * 1024,
      }));
    }
    const data = JSON.parse(stdout);
    const core = data?.resources?.core;
    if (!core) return null;
    _remaining = core.remaining;
    _limit = core.limit;
    if (_remaining <= 0 && core.reset) {
      noteRateLimitHit(core.reset);
    }
    return { remaining: _remaining, limit: _limit };
  } catch {
    return null;
  }
}

export function getThrottleState(now = Date.now()) {
  return {
    throttled: isThrottled(now),
    pause_until: _pauseUntilMs > now ? new Date(_pauseUntilMs).toISOString() : null,
    remaining: _remaining,
    limit: _limit,
  };
}

// 테스트 전용 초기화.
export function _resetRateGuard() {
  _pauseUntilMs = 0;
  _remaining = null;
  _limit = null;
  _lastCheckAt = 0;
}
