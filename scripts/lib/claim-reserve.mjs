// scripts/lib/claim-reserve.mjs · M2-1212-I · 두 기기가 같은 일감을 동시에 집는 경쟁 차단.
//
// 방법: origin/main 바로 위에 "started + reserved" claim 한 커밋을 만들어 일반 push(강제 아님).
//   GitHub 는 fast-forward 만 받으므로, 두 기기가 같은 부모에서 만들면 하나만 들어간다.
//   거절된 쪽은 다시 fetch → claim 이 이미 있으면 진 것, 다른 일로 main 이 움직인 것뿐이면 재시도.
// 작업 트리·인덱스는 건드리지 않는다(임시 인덱스). 이긴 뒤 호출자가 pull 로 받아 간다.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { claimDevice } from './device-config.mjs';

export const RESERVE_MAX_TRIES = 6;

/** 내 예약(아직 세션이 안 뜬 것)인가 — 같은 기기만 다시 집을 수 있다. */
export const isOwnReservation = (claim, device) =>
  claim?.state === 'started' && claim.reserved === true && claimDevice(claim) === device;

export const isPickable = (claim, device) =>
  !claim || claim.state === 'issued' || isOwnReservation(claim, device);

/**
 * @returns {{won:boolean, reason:string, owner?:string, tries:number}}
 *   reason: reserved | already-mine | taken | push-failed | fetch-failed | contention
 */
export function reserveClaim({ repoRoot, id, hub, device, note = '', maxTries = RESERVE_MAX_TRIES, beforePush = null, now = () => new Date().toISOString() }) {
  const path = `status/claims/${id}.json`;
  const git = (args, opts = {}) => execFileSync('git', args, {
    cwd: repoRoot, stdio: ['pipe', 'pipe', 'pipe'], timeout: 30_000, ...opts,
  }).toString().trim();
  const tmp = mkdtempSync(join(tmpdir(), 'claim-reserve-'));
  const env = { ...process.env, GIT_INDEX_FILE: join(tmp, 'index') };
  try {
    for (let tries = 1; tries <= maxTries; tries++) {
      let parent;
      try {
        git(['fetch', '--quiet', 'origin', 'main']);
        parent = git(['rev-parse', 'FETCH_HEAD']);
      } catch (e) {
        return { won: false, reason: 'fetch-failed', error: firstLine(e), tries };
      }
      let current = null;
      const listed = git(['ls-tree', '--name-only', parent, '--', path]);
      if (listed) {
        // 읽을 수 없는 claim 은 "비어 있음" 이 아니라 "남의 것" 으로 본다.
        try { current = JSON.parse(git(['show', `${parent}:${path}`])); } catch { return { won: false, reason: 'taken', owner: '?', tries }; }
      }
      if (isOwnReservation(current, device)) return { won: true, reason: 'already-mine', tries };
      if (!isPickable(current, device)) return { won: false, reason: 'taken', owner: claimDevice(current), state: current.state, tries };

      const payload = { id, hub, state: 'started', at: now(), note: note || `예약 · device=${device}`, device, reserved: true };
      const blob = git(['hash-object', '-w', '--stdin'], { input: JSON.stringify(payload, null, 2) + '\n' });
      git(['read-tree', parent], { env });
      git(['update-index', '--add', '--cacheinfo', `100644,${blob},${path}`], { env });
      const tree = git(['write-tree'], { env });
      const commit = git(['commit-tree', tree, '-p', parent, '-m', `claim(${hub}): ${id} reserved · device=${device}`]);
      if (beforePush) beforePush({ tries, commit });
      try {
        git(['push', '--quiet', 'origin', `${commit}:refs/heads/main`]);
        return { won: true, reason: 'reserved', commit, tries };
      } catch (e) {
        const err = `${e.stderr?.toString() || ''}${e.message || ''}`;
        // 앞서 나간 main 때문에 거절된 것만 재시도. 권한·네트워크 오류는 바로 포기(일감을 집지 않는다).
        if (!/rejected|non-fast-forward|fetch first|cannot lock ref|failed to update ref/i.test(err)) {
          return { won: false, reason: 'push-failed', error: firstLine(e), tries };
        }
      }
    }
    return { won: false, reason: 'contention', tries: maxTries };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

const firstLine = (e) => (e?.stderr?.toString() || e?.message || String(e)).trim().split('\n')[0].slice(0, 200);
