// sim/core/replay/test-channel.mjs — 실제 앱 시험이 쓰는 빈 채널 저장소 (올릴 곳도 같은 폴더 안이라 실제 채널에 닿지 않는다).
import { execFileSync } from 'node:child_process';
import path from 'node:path';

export function makeTestChannel(dir) {
  const origin = path.join(dir, 'origin.git'), clone = path.join(dir, 'channel');
  const git = (...a) => execFileSync('git', a, { stdio: 'ignore' });
  git('init', '-q', '--bare', '-b', 'main', origin);
  git('clone', '-q', origin, clone);
  git('-C', clone, '-c', 'user.name=sim-test', '-c', 'user.email=sim-test@example.com', 'commit', '-q', '--allow-empty', '-m', 'init');
  git('-C', clone, 'push', '-q', 'origin', 'HEAD:main');
  return clone;
}
