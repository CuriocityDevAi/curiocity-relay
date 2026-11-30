// 가상 시계 — now() / advance(ms) / 예약 타이머
// createClock({start?}) → { now, advance, schedule, cancel, tick }

export function createClock({ start } = {}) {
  let _now = start instanceof Date ? start.getTime() : (typeof start === 'number' ? start : Date.now());
  const _timers = new Map(); // id → { at, cb }
  let _nextId = 1;

  function now() {
    return new Date(_now);
  }

  function advance(ms) {
    if (typeof ms !== 'number' || ms < 0) throw new Error('advance: ms must be >= 0');
    const target = _now + ms;
    // 경과 시간 안에 만료되는 타이머를 오름차순으로 실행
    const due = [..._timers.entries()]
      .filter(([, t]) => t.at <= target)
      .sort((a, b) => a[1].at - b[1].at);
    for (const [id, t] of due) {
      _now = t.at;
      _timers.delete(id);
      t.cb();
    }
    _now = target;
  }

  function schedule(delayMs, cb) {
    const id = _nextId++;
    _timers.set(id, { at: _now + delayMs, cb });
    return id;
  }

  function cancel(id) {
    _timers.delete(id);
  }

  // 단순 현재 ms 반환 (number) — ctx.now() 의 대체 경로
  function nowMs() {
    return _now;
  }

  return { now, advance, schedule, cancel, nowMs };
}
