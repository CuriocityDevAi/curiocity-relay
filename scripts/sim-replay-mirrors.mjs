#!/usr/bin/env node
// scripts/sim-replay-mirrors.mjs — M1-1219-W (U7) · 빈 기계(GitHub 러너)에서 재생하기 전에 레인마다 앱 저장소의 그 커밋을 받아 둔다.
//   자리 · 저장소 · 기본 가지 = sim/apps/<어댑터>/sim.config.json build_sources. 받은 커밋을 모든 레인에 고정해 찍는다 —
//   뒤에 도는 재생기는 다시 받지 않으므로 비공개 저장소의 토큰이 앱 빌드 단계까지 가지 않는다.
// 사용: node scripts/sim-replay-mirrors.mjs <어댑터> [<레인>=<40자 sha> ...]   → 표준 출력에 한 줄에 하나씩 <레인>=<40자 sha>
//   한 인자에 여러 개를 빈칸 · 쉼표 · 줄바꿈으로 이어 적어도 다 읽는다. 못 읽는 조각은 건너뛰지 않고 멈춘다.
//   종료 코드: 0 다 받음 · 1 입력이나 설정이 틀림 · 2 커밋을 못 받음(네트워크 · 권한 · 없는 커밋)
//   SIM_REPO_TOKEN 이 있으면 https://github.com/ 에만 붙인다(값은 찍지 않는다).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { loadConfig } from './sim-build-fork.mjs';
import { needReplay, parseArgs } from '../sim/core/replay/run.mjs';

/** 레인마다 무엇을 어디에 받을지 — 순수 함수. 모르는 레인 · SHA 가 아닌 값 · 같은 레인 두 번은 던진다. */
export function mirrorPlan(config, given, home = os.homedir()) {
  needReplay(config);
  const pins = given.flatMap((g) => g.split(/[\s,]+/)).filter(Boolean);
  const { shas } = parseArgs(['--app', config.id, ...pins.flatMap((p) => ['--sha', p])]);
  const short = Object.entries(shas).filter(([, sha]) => sha.length !== 40);
  if (short.length) throw new Error(`줄인 SHA 는 원격에서 받을 수 없음 — 40자로 적을 것: ${short.map((p) => p.join('=')).join(' · ')}`);
  const lanes = Object.keys(config.build_sources), strange = Object.keys(shas).filter((l) => !lanes.includes(l));
  if (strange.length) throw new Error(`레인을 모름: ${strange.join(' · ')} (이 어댑터의 레인: ${lanes.join(' · ')})`);
  return lanes.map((lane) => {
    const s = config.build_sources[lane];
    return { lane, repo: s.repo, dir: s.local_mirror.replace(/^~/, home), want: shas[lane] ?? s.ref.replace(/^origin\//, '') };
  });
}

/** 토큰을 명령 인자나 저장소 설정에 남기지 않고 github.com 에만 붙이는 환경 변수. */
export const authEnv = (token) => (token ? {
  GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader',
  GIT_CONFIG_VALUE_0: 'AUTHORIZATION: basic ' + Buffer.from('x-access-token:' + token).toString('base64'),
} : {});

export function fetchMirrors(plan, env = process.env) {
  const { SIM_REPO_TOKEN: token, ...rest } = env;
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...rest, ...authEnv(token), GIT_TERMINAL_PROMPT: '0' } }).trim();
  return plan.map(({ lane, repo, dir, want }) => {
    try {
      if (!fs.existsSync(path.join(dir, '.git'))) { fs.mkdirSync(dir, { recursive: true }); git('init', '-q', dir); git('-C', dir, 'remote', 'add', 'origin', repo); }
      git('-C', dir, 'fetch', '-q', '--depth', '1', 'origin', want);
      return `${lane}=${git('-C', dir, 'rev-parse', '--verify', 'FETCH_HEAD^{commit}')}`;
    } catch (e) {
      throw Object.assign(new Error(`${lane} 레인의 ${want} 를 ${repo} 에서 못 받음 — ${String(e.stderr || e.message).trim().split('\n')[0]}`), { exit: 2 });
    }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    const [app, ...given] = process.argv.slice(2);
    if (!app) throw new Error('사용: sim-replay-mirrors.mjs <어댑터> [<레인>=<sha> ...]');
    console.log(fetchMirrors(mirrorPlan(loadConfig(app), given)).join('\n'));
  } catch (e) { console.error('✗ ' + e.message); process.exit(e.exit ?? 1); }
}
