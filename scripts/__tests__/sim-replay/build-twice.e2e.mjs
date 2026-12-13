// M3-1213-I — 처음 보는 SHA 를 진짜로 연달아 2번 굽는다 (POS · 손님 화면 각각 · 약 3분). 둘째가 화면 없는 빈 앱이면 빨강.
//   저장소 · 작업 폴더 · 캐시가 모두 임시 폴더라 상시 설계심의 빌드 저장소에 닿지 않는다.
// 실행: node --test scripts/__tests__/sim-replay/build-twice.e2e.mjs    다른 SHA: POS_SHAS=a,b CD_SHAS=a,b
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildLane, loadConfig } from '../../sim-build-fork.mjs';
import { pinShas } from '../../../sim/core/replay/stack.mjs';

const base = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-twice-'));
process.env.TMPDIR = path.join(base, 'tmp');
fs.mkdirSync(process.env.TMPDIR);
after(() => fs.rmSync(base, { recursive: true, force: true, maxRetries: 5 }));

const config = loadConfig('meros-pos-cd');
const LANES = { pos: (process.env.POS_SHAS ?? 'a5b3b15,cdfd15f').split(','), cd: (process.env.CD_SHAS ?? '8bc38dd,082bfdb').split(',') };
for (const [laneId, shas] of Object.entries(LANES)) {
  test(`${laneId}: 새 SHA ${shas.join(' → ')} 연달아 빌드 — 둘 다 화면이 다 있고 크기가 비슷하다`, async () => {
    const spec = config.build_sources[laneId], mirror = spec.local_mirror.replace(/^~/, os.homedir()), sizes = [];
    const git = (...a) => execFileSync('git', ['-C', mirror, ...a], { encoding: 'utf8' });
    for (const sha of shas) {
      const pin = `sim-twice-${process.pid}-${laneId}`, worktree = path.join(base, `${laneId}-${sha}`);
      git('update-ref', `refs/remotes/origin/${pin}`, pinShas({ build_sources: { [laneId]: spec } }, { [laneId]: sha })[laneId]);
      try {
        const { built, dist } = await buildLane({ appId: 'twice', laneId, port: 0, refOverride: pin, spec: { ...spec, worktree, dist_cache: path.join(base, 'dist') } });
        assert.equal(built, true);
        sizes.push(fs.readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.js')).reduce((n, f) => n + fs.statSync(path.join(dist, f)).size, 0));
      } finally {
        if (fs.existsSync(worktree)) git('worktree', 'remove', '--force', worktree);
        git('update-ref', '-d', `refs/remotes/origin/${pin}`);
      }
    }
    console.log(`RESULT ${laneId} ${shas.map((s, i) => `${s}=${sizes[i]}`).join(' ')}`);
    assert.ok(Math.min(...sizes) > Math.max(...sizes) * 0.9, sizes.join(' · '));
  });
}
