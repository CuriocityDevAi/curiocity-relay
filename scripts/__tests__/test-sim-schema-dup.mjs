// scripts/__tests__/test-sim-schema-dup.mjs — P-6 · M2-1204-F
// 앱 등록 중복 차단 검사 — 빨강/초록 검증
// 실행: node --test scripts/__tests__/test-sim-schema-dup.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const SCRIPT = path.join(REPO_ROOT, 'scripts', 'sim-schema-check.sh');
const REAL_APPS = path.join(REPO_ROOT, 'sim', 'apps');
const FIXTURE = path.join(__dirname, 'fixtures', 'dup-conflict-app', 'manifest.yaml');

function runCheck(appsDir, mode = 'enforce') {
  return spawnSync('bash', [SCRIPT, '--mode', mode, '--apps-dir', appsDir], {
    encoding: 'utf8',
    cwd: REPO_ROOT,
  });
}

test('현 상태 초록 — 실제 sim/apps 에 중복 없음', () => {
  const r = runCheck(REAL_APPS);
  assert.equal(r.status, 0, `exit ${r.status}\n${r.stdout}\n${r.stderr}`);
  assert.match(r.stdout, /P-6 중복 없음/);
});

test('가짜 겹침 빨강 — id 충돌 → exit 1', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-dup-test-'));
  try {
    // 실제 meros-pos-cd 복사
    const srcApp = path.join(REAL_APPS, 'meros-pos-cd');
    const dstApp = path.join(tmpDir, 'meros-pos-cd');
    fs.mkdirSync(dstApp);
    fs.copyFileSync(path.join(srcApp, 'manifest.yaml'), path.join(dstApp, 'manifest.yaml'));
    // 충돌 앱 추가 (같은 id: meros-pos-cd)
    const conflictApp = path.join(tmpDir, 'conflict-app');
    fs.mkdirSync(conflictApp);
    fs.copyFileSync(FIXTURE, path.join(conflictApp, 'manifest.yaml'));

    const r = runCheck(tmpDir);
    assert.equal(r.status, 1, `충돌을 감지하지 못했음 — exit ${r.status}\n${r.stdout}\n${r.stderr}`);
    const out = r.stdout + r.stderr;
    assert.match(out, /겹침.*\[id\]|겹침.*\[boot\.cmd\]|겹침.*\[lanes\.label\]/,
      `예상 오류 메시지 없음:\n${out}`);
    console.log('[P-6 빨강 확인] 중복 감지 메시지:', out.split('\n').filter(l => l.includes('겹침')).join('\n'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('코어 이름 금지 — id=shell → exit 1', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-core-test-'));
  try {
    const coreApp = path.join(tmpDir, 'shell');
    fs.mkdirSync(coreApp);
    fs.writeFileSync(path.join(coreApp, 'manifest.yaml'), [
      'id: shell',
      'title: "코어 이름 테스트"',
      'version: "1"',
      'lanes:',
      '  - id: a',
      '    kind: web',
      '    label: "테스트 레인"',
      '    mount:',
      '      url: "http://127.0.0.1:${port}/"',
      'boot:',
      '  cmd: "bash scripts/unique-boot.sh --port ${port}"',
      '  ready_signal: "READY ${port}"',
      '  cold_time_sec: 5',
      'teardown:',
      '  on: ["SIGINT"]',
      'external_callbacks: []',
    ].join('\n'));

    const r = runCheck(tmpDir);
    assert.equal(r.status, 1, `코어 이름을 감지하지 못했음 — exit ${r.status}\n${r.stdout}\n${r.stderr}`);
    assert.match(r.stdout + r.stderr, /코어 모듈 이름 금지/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

// ─── U6 · M1-1219-A: 동작 지도의 레인 확인 ───────────────────────────────────
// CI 의 dup-gate 가 이 파일만 돌리므로 여기에 둔다.
const TOY = 'sample-toy';

/** 앱 하나를 임시 폴더에 놓고 검사를 돌린다. files = { 자리: 글 또는 객체 } */
function checkApp(files, { id = TOY, mode } = {}) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-lane-test-'));
  try {
    const dir = path.join(tmpDir, id);
    for (const [name, body] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
      fs.writeFileSync(path.join(dir, name), typeof body === 'string' ? body : JSON.stringify(body));
    }
    return runCheck(tmpDir, mode);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}
const toy = (name) => fs.readFileSync(path.join(REAL_APPS, TOY, name), 'utf8');
const toyApp = (...screens) => ({
  'manifest.yaml': toy('manifest.yaml'),
  'manifest.json': toy('manifest.json'),
  'sim.config.json': toy('sim.config.json'),
  'build/action-map.json': { version: '1', screens: screens.map((s, i) => ({ id: `s${i + 1}`, number: `${i + 1}`, name: '화면', ...s })) },
});
const green = (r) => assert.equal(r.status, 0, `exit ${r.status}\n${r.stdout}\n${r.stderr}`);
const red = (r, ...patterns) => {
  assert.equal(r.status, 1, `빨강이어야 하는데 exit ${r.status}\n${r.stdout}\n${r.stderr}`);
  for (const p of patterns) assert.match(r.stdout, p);
};

test('U6 견본 앱 초록 — 레인 ca · la 를 lane 으로 적은 지도', () => {
  green(checkApp(toyApp({ lane: 'ca' }, { lane: 'la' })));
});

test('U6 옛 칸 app 만 있어도 초록 · 둘 다 있고 같으면 초록', () => {
  green(checkApp(toyApp({ app: 'ca' }, { lane: 'la', app: 'la' })));
});

test('U6 모르는 레인 빨강 — 앱 · 파일 · 값 · 있는 레인을 찍는다', () => {
  red(checkApp(toyApp({ lane: 'ca' }, { lane: 'shop' })), /앱 sample-toy · build\/action-map\.json · 화면 s2 · 모르는 레인 lane "shop" · 있는 레인: ca, la/, /위반: 1 건/);
});

test('U6 옛 칸 app 의 오타도 빨강', () => {
  red(checkApp(toyApp({ app: 'caa' })), /모르는 레인 app "caa"/);
});

test('U6 글자 꼴이 틀리면 빨강', () => {
  for (const lane of ['Ca', 'c a', '1a', '', null, 7]) red(checkApp(toyApp({ lane })), /글자 꼴이 틀림/);
});

test('U6 lane 과 app 이 다르면 둘 다 있는 레인이어도 빨강', () => {
  red(checkApp(toyApp({ lane: 'ca', app: 'la' })), /lane "ca" 과 옛 칸 app "la" 이 다름/);
});

test('U6 lane 도 app 도 없으면 빨강 · 화면을 못 읽어도 빨강', () => {
  red(checkApp(toyApp({})), /lane 칸 없음/);
  red(checkApp(toyApp()), /하나도 읽지 못함/);
  red(checkApp({ ...toyApp(), 'build/action-map.json': '{' }), /JSON 을 읽지 못함/);
});

test('U6 main_flows 의 모르는 레인도 빨강', () => {
  const files = toyApp({ lane: 'ca' });
  files['build/action-map.json'].main_flows = { ca: ['s1'], zz: ['s1'] };
  red(checkApp(files), /main_flows · 모르는 레인 "zz"/);
});

test('U6 원본 yaml 도 본다 — 따옴표 · 주석 · 안쪽 app 칸에 속지 않는다', () => {
  const source = (lane) => ({
    ...toyApp({ lane: 'ca' }),
    'action-map/any-name.yaml': `version: '1'
main_flows:
  ca: [s1]
screens:
  # 설명
  - id: s1
    number: '1'
    lane: 'ca'   # 조작
    actions:
      - id: s1.a
        app: not-a-lane
  - lane: ${lane}
    id: s2
`,
  });
  green(checkApp(source('la  # 표시')));
  red(checkApp(source('lq')), /action-map\/any-name\.yaml · 화면 s2 · 모르는 레인 lane "lq"/, /위반: 1 건/);
});

test('U6 레인 3개 앱 — 설정이 manifest.yaml · sim.config.json(apps · lanes) 어디에 있어도 같다', () => {
  const ids = ['shop', 'store-admin', 'inbox'];
  const yaml = (lanes) => `id: tri
title: t
version: "1"
lanes:
${lanes.map((l) => `  - id: ${l}\n    kind: web\n    label: "${l} 화면"\n`).join('')}boot:
  cmd: "true"
flows: []
external_callbacks: []
`;
  const map = (last) => ({ version: '1', screens: ['shop', 'store-admin', last].map((lane, i) => ({ id: `s${i}`, lane })) });
  const places = [
    { 'manifest.yaml': yaml(ids) },
    { 'manifest.yaml': yaml(['old']), 'sim.config.json': { apps: ids.map((id) => ({ id })) } },
    { 'manifest.yaml': yaml(['old']), 'sim.config.json': { lanes: Object.fromEntries(ids.map((id) => [id, {}])) } },
  ];
  for (const place of places) {
    green(checkApp({ ...place, 'build/action-map.json': map('inbox') }, { id: 'tri' }));
    red(checkApp({ ...place, 'build/action-map.json': map('inbx') }, { id: 'tri' }), /모르는 레인 lane "inbx" · 있는 레인: shop, store-admin, inbox/);
  }
});

test('U6 보고 모드는 세기만 하고 멈추지 않는다', () => {
  const r = checkApp(toyApp({ lane: 'shop' }), { mode: 'report' });
  green(r);
  assert.match(r.stdout, /위반: 1 건/);
});

test('U6 스키마 — 화면 이름 목록이 없고 · 지금 지도의 화면 칸을 전부 안다', () => {
  const { screen } = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'specs/sim/action-map.schema.json'), 'utf8')).definitions;
  for (const key of ['lane', 'app']) {
    assert.equal(screen.properties[key].enum, undefined);
    assert.match('store-admin', new RegExp(screen.properties[key].pattern));
  }
  assert.deepEqual(screen.anyOf, [{ required: ['lane'] }, { required: ['app'] }]);
  let maps = 0;
  for (const app of fs.readdirSync(REAL_APPS)) {
    const file = path.join(REAL_APPS, app, 'build', 'action-map.json');
    if (!fs.existsSync(file)) continue;
    maps++;
    for (const s of JSON.parse(fs.readFileSync(file, 'utf8')).screens) {
      assert.deepEqual(Object.keys(s).filter((k) => !(k in screen.properties)), [], `${app} ${s.id}`);
    }
  }
  assert.ok(maps > 0, '지도를 하나도 못 찾음');
});
