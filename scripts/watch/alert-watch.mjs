// scripts/watch/alert-watch.mjs  M0-1213-A — 경보 장치를 지켜보는 판정 (순수 함수 · 네트워크 없음)
// iMac 이 Air 러너의 all.json 을 읽어, Air 메모리 경보 장치가 멈췄거나 문자를 못 보내고 있으면 iMac 이 대신 문자를 보낸다.
import { ASK, BLIND_REPEAT_MS, clock, DAY_CAP, fiveLines, signalText, spanText, swapText } from './mem-watch.mjs';

export const BEAT_STALE_MS = 30 * 60_000;   // 5분마다 남는 기록이 이만큼 없으면 멈춘 것
export const SEND_FAIL_MS = 10 * 60_000;    // 발송 실패가 이만큼 이어지면(2번 이상 실패) 알린다

const KIND_KO = {
  'swap-start': '디스크를 빌려 쓰기 시작', 'swap-more': '디스크를 크게 빌려 씀', 'pressure-warn': '메모리가 모자라기 시작', 'pressure-critical': '메모리가 거의 바닥',
  'pressure-flap': '모자랐다 괜찮았다 되풀이', recover: '다시 넉넉해짐', 'read-fail': '메모리를 못 읽음', 'read-recover': '다시 읽기 시작',
};

/**
 * 나이는 all.json 의 기록 시각(all.at)과 비교한다 — 둘 다 Air 시계라 iMac 과 시계가 달라도 맞다.
 * 옛 러너(alert_watch 없음)거나 러너 보고 자체가 낡았으면 판단하지 않는다(후자는 "상태 보고 없음" 경보가 담당).
 * 하루 상한: 24시간에 DAY_CAP 통 보냈으면 그 뒤 고장 문자는 12시간 간격만. "다시 정상" 은 상한 한 통 전부터 생략(마지막 문자가 "정상" 이 되지 않게).
 * prev = { kind, at(보낸 때), since, toldAt(마지막 고장 문자), sent: [보낸 때…] } | {} . @returns {{ kind: null|'watch-stopped'|'watch-cant-send'|'watch-recover', state, observed, info }}
 */
export function decideAlertWatch(prev, all, nowMs) {
  const s = prev && typeof prev === 'object' ? prev : {};
  const allMs = Date.parse(all?.at);
  const sent = (Array.isArray(s.sent) ? s.sent : []).filter((t) => t <= nowMs && nowMs - t < 24 * 3600_000);
  if (!all?.alert_watch || !(Math.abs(nowMs - allMs) <= BEAT_STALE_MS)) return { kind: null, state: s, observed: s, info: {} };
  const { at, send_fail: fail } = all.alert_watch;
  const beatMs = at ? Date.parse(at) : NaN;
  const age = Math.abs(allMs - beatMs);                      // 시계가 앞섰다 돌아온 미래 시각도 낡은 것으로
  const info = { age, beatMs, fail, failMs: fail ? allMs - Date.parse(fail.since) : 0 };
  const kind = !(age <= BEAT_STALE_MS) ? 'watch-stopped' : fail && !(info.failMs < SEND_FAIL_MS) ? 'watch-cant-send' : null;
  if (!kind) {
    if (s.kind && fail) return { kind: null, state: s, observed: s, info }; // 막 다시 실패하기 시작 — 아직 "다시 정상" 이 아니다
    if (typeof s.kind !== 'string') return { kind: null, state: s, observed: s, info };
    const quiet = { sent, toldAt: s.toldAt };
    if (sent.length >= DAY_CAP - 1) return { kind: null, state: quiet, observed: s, info };
    return { kind: 'watch-recover', state: { ...quiet, sent: [...sent, nowMs] }, observed: s, info: { ...info, was: s } };
  }
  const told = (s.kind === kind && s.at <= nowMs && nowMs - s.at < BLIND_REPEAT_MS)
    || (sent.length >= DAY_CAP && s.toldAt <= nowMs && nowMs - s.toldAt < BLIND_REPEAT_MS);
  return { kind: told ? null : kind, state: told ? s : { kind, at: nowMs, since: s.since ?? nowMs, toldAt: nowMs, sent: [...sent, nowMs] }, observed: s, info };
}

export function alertWatchMessage(kind, all, { device, info, nowMs }) {
  const running = { hubs: all.hubs ? Object.entries(all.hubs).filter(([, v]) => v?.current).map(([hub, v]) => ({ hub, id: v.current })) : null, sim: null };
  const mem = all.mem ? `지금 ${device} 에서 잰 값: ${signalText(all.mem)} · 스왑(디스크를 빌려 쓴 양) ${swapText(all.mem.swap_used_gb)}` : '지금 메모리 값 모름';
  const T = {
    'watch-stopped': () => [
      `${device} 메모리 경보 장치가 멈췄거나 기록을 못 남기고 있어요 — ${device} 가 위험해져도 문자가 안 갈 수 있어요`,
      [Number.isFinite(info.age) ? `${spanText(info.age)}째 확인 기록 없음(원래 5분마다) · 마지막 확인 ${clock(info.beatMs)}` : '확인 기록이 아예 없음(원래 5분마다)', mem],
      '지금 조치 — 일은 계속 돌지만 위험을 알려 줄 장치가 없어요. 다시 돌면 알려 드려요',
      ASK(`${device} 메모리 경보 장치가 멈췄어, 다시 켜줘`),
    ],
    'watch-cant-send': () => [
      `${device} 가 경보 문자를 보내려다 계속 실패하고 있어요 — ${device} 가 위험해져도 문자가 안 갈 수 있어요`,
      [`${spanText(info.failMs || 60_000)}째 실패(${info.fail?.result === 'no-config' ? '텔레그램 설정이 없음' : '텔레그램에 연결이 안 되거나 거절됨'})`, `못 보낸 문자: ${KIND_KO[info.fail?.kind] || '알 수 없음'}`, mem],
      `지금 조치 — 이 문자는 iMac 이 대신 보낸 거예요. ${device} 문자가 다시 나가면 알려 드려요`,
      ASK(`${device} 텔레그램 문자가 안 나가, 고쳐줘`),
    ],
    'watch-recover': () => [
      `${device} 메모리 경보 장치가 다시 정상이에요 — 위험하면 다시 문자가 가요`,
      [`첫 문자 뒤 ${spanText(nowMs - (info.was?.since ?? nowMs))} 만에 돌아옴`, mem],
      '끝난 일 — 지켜볼 것 없음',
      '아무것도 안 해도 돼요',
    ],
  };
  return fiveLines(T[kind](), running);
}
