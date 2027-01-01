// M2-1219-KI — Wing 에 새 길이 생겼는데 설계심의 문(manifest.json 의 proxy_prefixes)에 없으면 여기서 빨강이 된다.
// 길은 이 컴퓨터의 storeport 사본(manifest 의 build_sources.local_mirror · ref)에서 읽기만 한다. 사본이 없는 CI 에서는 그 시험 하나만 건너뛴다.
// 실행: node --test sim/verify/wing-routes.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { longest, resolveFront } from '../core/front/front.mjs';
import { backendAddresses, loadAdapterManifest, routeBackend } from '../core/replay/adapter-manifest.mjs';

const APPS = path.resolve(import.meta.dirname, '../apps');
const { manifest } = loadAdapterManifest(path.join(APPS, 'wing'));

/** 주소가 되지 않는 Next 파일. */
const NOT_A_ROUTE = /^(layout|template|error|global-error|loading|not-found|default)\.[jt]sx?$|\.(css|test\.\w+)$/;
/** 이름이 정해진 파일 → 주소. */
const NAMED = { robots: 'robots.txt', sitemap: 'sitemap.xml', manifest: 'manifest.webmanifest' };

/** apps/wing 밑의 파일 이름들 → 브라우저가 부르는 주소들. 모르는 모양은 버리지 않고 주소로 친다(놓치지 않게). */
function routesOf(files) {
  const out = new Set();
  for (const f of files) {
    if (f.startsWith('public/')) { if (!f.endsWith('/.gitkeep')) out.add(f.slice('public'.length)); continue; }
    if (!f.startsWith('src/app/')) continue;
    const dirs = f.slice('src/app/'.length).split('/'), file = dirs.pop();
    if (NOT_A_ROUTE.test(file) || dirs.some((d) => d.startsWith('_'))) continue;
    const at = dirs.filter((d) => !/^(\(.*\)|@.*)$/.test(d)).map((d) => (d === '[countryCode]' ? 'id' : d.startsWith('[') ? 'x' : d));
    if (!/^(page|route)\.[jt]sx?$/.test(file)) at.push(NAMED[file.replace(/\.[^.]+$/, '')] ?? file.replace(/\.[jt]sx?$/, ''));
    out.add(`/${at.join('/')}`);
  }
  return [...out].sort();
}

/** 문이 Wing 화면 서버로 넘기지 않는 주소들. 앞단이 다른 서버로 돌리는 것도 막힌 것이다. */
function blocked(routes, door = manifest) {
  const addrs = backendAddresses(door, {}), { routes: turns } = resolveFront(manifest, {});
  return routes.filter((r) => routeBackend(addrs, r)?.name.split('.').at(-1) !== manifest.front.backend || longest(turns, r, (t) => t.prefix));
}

test('파일 이름 → 주소 · 목록에 없는 새 길을 잡는다', () => {
  const now = ['src/app/layout.tsx', 'src/app/not-found.tsx', 'public/.gitkeep', 'src/app/privacy/page.tsx', 'src/app/robots.ts', 'src/app/icon.svg', 'src/app/sitemap.ts',
    'src/app/api/photos/[id]/route.ts', 'src/app/[countryCode]/(main)/account/@login/page.tsx', 'src/app/[countryCode]/(main)/chat/[token]/page.tsx'];
  assert.deepEqual(routesOf(now), ['/api/photos/x', '/icon.svg', '/id/account', '/id/chat/x', '/privacy', '/robots.txt', '/sitemap.xml']);
  assert.deepEqual(blocked(routesOf(now)), []);
  const later = ['src/app/terms/page.tsx', 'src/app/api/brand-new/route.ts', 'src/app/(help)/help/page.tsx', 'src/app/manifest.ts', 'src/app/apple-icon.png', 'public/logo.png', 'src/app/store/page.tsx'];
  assert.deepEqual(blocked(routesOf([...now, ...later])), ['/api/brand-new', '/apple-icon.png', '/help', '/logo.png', '/manifest.webmanifest', '/store', '/terms']);
});

const { local_mirror: mirror, ref } = manifest.build_sources.commerce, repo = mirror.replace('${HOME}', os.homedir());
test('storeport 의 지금 Wing 길이 모두 문을 지난다', { skip: !fs.existsSync(repo) && 'storeport 사본 없음' }, () => {
  const git = spawnSync('git', ['-C', repo, 'ls-tree', '-r', '-z', '--name-only', `${ref}:apps/wing`, 'src/app', 'public'], { encoding: 'utf8' });
  assert.equal(git.status, 0, git.stderr);
  const routes = routesOf(git.stdout.split('\0').filter(Boolean));
  assert.ok(routes.length > 20, `읽은 길 ${routes.length}개`);
  // Wing 화면을 여는 문 셋 모두
  for (const app of ['wing', 'one-shop', 'talk-to-order']) {
    assert.deepEqual(blocked(routes, loadAdapterManifest(path.join(APPS, app))), [], `${app}: 막힌 길 — sim/apps/wing/manifest.json 의 proxy_prefixes 에 더한다`);
  }
});
