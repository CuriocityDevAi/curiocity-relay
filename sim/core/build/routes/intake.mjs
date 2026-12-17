// GET /sim/intake?ids=BB-…,FC-… — M0-1217-PA (설계심 2단계 일감 E · 계획서 docs/plans/sim-stage2-plan-20261217.md 4(d)).
// 감시 장치가 채널에 남긴 접수 기록(intake/<id>.json · intake/_watch.json)을 그대로 돌려준다. 화면은 이것만 보고 상태를 보인다.
//   - 채널 체크아웃은 매번 받아 오지 않는다: 마지막으로 받은 지 60초가 안 됐으면 그대로 읽는다 (60초 캐시).
//   - 옛 확인(acks/ · /sim/bubble-acks)은 지우지 않고 acked 로 같이 준다. intake 가 있으면 화면은 intake 를 먼저 본다.
// 읽기만 한다 → "사용"으로 세지 않는다.
import { pullLatest, readIntake, checkAcks } from '../../store/channel.mjs';

export const INTAKE_CACHE_MS = 60_000;
const MAX_IDS = 50;

export function parseIds(raw) {
  const ids = (typeof raw === 'string' ? raw : '').split(',').map((s) => s.trim()).filter((s) => /^[\w-]{1,80}$/.test(s) && !s.startsWith('_'));
  return [...new Set(ids)].slice(0, MAX_IDS);
}

/** 시험이 시계 · 받아 오기 · 읽기를 바꿔 끼울 수 있게 만든다. */
export function makeIntakeRoutes({ pull = pullLatest, read = readIntake, acks = checkAcks, now = () => Date.now() } = {}) {
  let pulledAt = -Infinity;
  let running = null; // 탭 여러 개가 동시에 물어도 한 번만 받는다
  return [
    {
      method: 'GET', path: '/sim/intake',
      handle: async ({ query, ctx }) => {
        const ids = parseIds(query?.ids);
        let fresh = false;
        if (ctx?.channelOn && now() - pulledAt >= INTAKE_CACHE_MS) {
          running ??= Promise.resolve().then(() => pull()).catch(() => null).finally(() => { pulledAt = now(); running = null; });
          await running;
          fresh = true;
        }
        const { items, watch } = read(ids);
        const acked = ids.length ? (acks(ids)?.acked ?? []) : [];
        return { ok: true, items, watch, acked, pulled: fresh, pulled_at: Number.isFinite(pulledAt) ? new Date(pulledAt).toISOString() : null };
      },
    },
  ];
}

export default makeIntakeRoutes();
