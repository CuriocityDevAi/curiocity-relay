// M0-1213-X (D3) — 예시 케이스를 scripts/sim-replay.sh --case 로 걷는다: 안 고친 앱 → 빨강(1) · 고친 앱 → 초록(0) · 규칙 글 → 사람이 봐야 함(3) ·
//   전 · 후를 걸으면 고쳐짐 · 재현 안 됨 · 안 고쳐짐 · 그림을 짚은 케이스가 있어도 나머지는 돎 · 길이 끊기면 빨강 · 재료 없으면 재생 불가(1). "안 고친 앱" = 화면을 일부러 망가뜨린 앱(--break).
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-fail-case   (재생기는 한 번에 한 벌만 돈다)
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { look, shoot } from '../../../sim/core/replay/fail-case.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const EXAMPLES = path.join(ROOT, 'scripts/__tests__/sim-flow2-fail-case/examples');

async function replay(args, channel = EXAMPLES) {
  const out = test.info().outputPath('run');
  const p = spawn('bash', ['scripts/sim-replay.sh', '--channel', channel, '--out', out, ...args], { cwd: ROOT });
  let text = '';
  for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { text += d; });
  const code = await new Promise((r) => p.on('close', r));
  const file = path.join(out, 'result.json');
  return { code, text, rows: fs.existsSync(file) ? Object.fromEntries(JSON.parse(fs.readFileSync(file, 'utf8')).rows.map((r) => [r.id, r])) : {} };
}
const sizeOf = (png) => { const b = fs.readFileSync(png); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test('고친 앱: 금액이 맞으면 초록 · 규칙 글은 사람이 봐야 함(3) · 말풍선마다 사진', async () => {
  const { code, text, rows } = await replay(['--case', 'FC-example-change,FC-example-qris']);
  expect(code, text).toBe(3);
  expect(rows['FC-example-change'].color, text).toBe('green');
  expect(rows['FC-example-change'].bubbles[0]).toMatchObject({ compare: 'same', step: 8, seen: 'IDR 18,000' });
  expect(rows['FC-example-qris'].color).toBe('human');
  expect(rows['FC-example-qris'].bubbles.map((b) => b.compare)).toEqual(['same', 'human']);
  for (const b of Object.values(rows).flatMap((r) => r.bubbles)) expect(sizeOf(b.shot)[0], '앱 화면이 원래 크기로 찍혀야 한다').toBeGreaterThan(700);
});

for (const [name, id, at, seen] of [['change', 'FC-example-change', /8단계 · pos cash-change/, 'IDR 17,000'], ['amount', 'FC-example-qris', /5단계 · cd qris-amount/, 'Rp 35.000']]) {
  test(`안 고친 앱(${name}) → 빨강 · 틀린 값이 찍힌다`, async () => {
    const { code, text, rows } = await replay(['--case', id, '--break', name]);
    expect(code, text).toBe(1);
    expect(rows[id].color, text).toBe('red');
    expect(rows[id].at).toMatch(at);
    expect(rows[id].bubbles[0]).toMatchObject({ compare: 'different', seen });
    expect(fs.existsSync(rows[id].bubbles[0].shot)).toBe(true);
  });
}

// 고치기 전 코드 = 실제로 다른 POS 커밋. 거스름돈 버그는 실제로 없던 버그라 --break-before 로 흉내 낸다.
const BEFORE = process.env.BEFORE_SHA ?? 'pos=695c795';

test('[화면 전체] 에 금액을 적은 말풍선: 고친 앱에서 빨강이 아니라 사람이 봐야 함(3) · 사진은 있다', async () => {
  const dir = test.info().outputPath('channel'), file = path.join(dir, 'fails/FC-example-change/case.json');
  fs.cpSync(EXAMPLES, dir, { recursive: true });
  const meta = JSON.parse(fs.readFileSync(file, 'utf8'));
  meta.bubbles[0] = { ...meta.bubbles[0], now: '', targets: [{ app: 'pos', testid: '(screen)', kind: 'screen' }] };
  fs.writeFileSync(file, JSON.stringify(meta));
  const { code, text, rows } = await replay(['--case', 'FC-example-change'], dir);
  expect(code, text).toBe(3);
  expect(rows['FC-example-change'], text).toMatchObject({ color: 'human', bubbles: [{ compare: 'human', why: expect.stringMatching(/화면 전체/) }] });
  expect(sizeOf(rows['FC-example-change'].bubbles[0].shot)[0]).toBeGreaterThan(700);
});

test('전 빨강 · 후 초록 = 고쳐짐 · 그림(QR)을 짚은 케이스는 사람이 보고 나머지는 계속 돈다', async () => {
  const dir = test.info().outputPath('channel'), svg = path.join(dir, 'fails/FC-svg/case.json');
  fs.cpSync(EXAMPLES, dir, { recursive: true });
  fs.cpSync(path.join(dir, 'fails/FC-example-qris'), path.dirname(svg), { recursive: true });
  const meta = JSON.parse(fs.readFileSync(svg, 'utf8'));
  const b = meta.bubbles.find((x) => x.targets?.[0]?.testid === 'qris-amount');
  fs.writeFileSync(svg, JSON.stringify({ ...meta, id: 'FC-svg', bubbles: [{ ...b, targets: [{ ...b.targets[0], testid: 'qris-qr-svg' }] }] }));
  const { code, text, rows } = await replay(['--case', 'FC-svg,FC-example-change', '--before', BEFORE, '--break-before', 'change'], dir);
  expect(code, text).toBe(3);
  expect(rows['FC-svg'], text).toMatchObject({ color: 'human', outcome: 'human', bubbles: [{ compare: 'human', why: expect.stringMatching(/그림/) }] });
  const fixed = rows['FC-example-change'];
  expect(fixed, text).toMatchObject({ color: 'green', outcome: 'fixed', before_run: { color: 'red' } });
  expect(fixed.bubbles[0]).toMatchObject({ outcome: 'fixed', compare: 'same', seen: 'IDR 18,000', before_run: { compare: 'different', seen: 'IDR 17,000' } });
  expect(fixed.bubbles[0].before_run.shot).not.toBe(fixed.bubbles[0].shot);
  for (const f of [fixed.bubbles[0].before_run.shot, fixed.bubbles[0].shot]) expect(fs.existsSync(f)).toBe(true);
});

test('전 초록 · 후 초록 = 재현 안 됨(3) — 초록(0)이 아니다', async () => {
  const { code, text, rows } = await replay(['--case', 'FC-example-change', '--before', BEFORE]);
  expect(code, text).toBe(3);
  expect(rows['FC-example-change'], text).toMatchObject({ color: 'green', outcome: 'not_reproduced', before_run: { color: 'green' } });
  expect(text).toMatch(/재현 안 됨 1/);
});

test('전 빨강 · 후 빨강 = 안 고쳐짐(1)', async () => {
  const { code, text, rows } = await replay(['--case', 'FC-example-change', '--before', BEFORE, '--break-before', 'change', '--break', 'change']);
  expect(code, text).toBe(1);
  expect(rows['FC-example-change'], text).toMatchObject({ color: 'red', outcome: 'not_fixed', before_run: { color: 'red' } });
});

test('그림을 짚어도 읽기가 던지지 않는다 · 치는 중간의 번호는 사진에서 덮이고 파일에는 가려서 남는다', async ({ page }) => {
  process.env.SIM_REPLAY_PHONE = '1298765432';
  process.env.SIM_CASE_DIR = test.info().outputPath('looked');
  fs.mkdirSync(process.env.SIM_CASE_DIR);
  await page.setContent(`<iframe id="frame-cd" style="width:600px;height:300px" srcdoc='<body style="margin:0;background:#fff"><svg data-testid="qr" width="50" height="50"><rect width="9" height="9"/></svg><p data-testid="half" style="margin:0;height:40px">+62 812 9876</p>'></iframe>`);
  const want = { value: '32000', sign: '', currency: 'IDR' };
  await look(page, new Set(), { key: 'svg', app: 'cd', testid: 'qr', want });
  await look(page, new Set(), { key: 'half', app: 'cd', testid: 'half', want: null });
  const read = (k) => JSON.parse(fs.readFileSync(path.join(process.env.SIM_CASE_DIR, k + '.json'), 'utf8'));
  expect(read('svg')).toEqual({ texts: [''], picture: true, held: true, still: true, as_now: true, result: null });
  expect(read('half').texts[0]).not.toMatch(/\d{3}/);
  const at = await page.frameLocator('#frame-cd').getByTestId('half').evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x + 2, r.y + r.height / 2]; });
  const dot = await page.evaluate(async ([png, [x, y]]) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d'); c.drawImage(img, 0, 0);
    return [...c.getImageData(x + 2, y + 2, 1, 1).data].slice(0, 3).join();
  }, [fs.readFileSync(path.join(process.env.SIM_CASE_DIR, 'half.png')).toString('base64'), at]);
  expect(dot).toBe('136,136,136');
});

test('읽기: 멈춘 틀린 값만 "멈춤"으로 적는다 — 요청이 안 끝났거나 값이 계속 바뀌면 아니다', async ({ page }) => {
  process.env.SIM_CASE_DIR = test.info().outputPath('looked');
  fs.mkdirSync(process.env.SIM_CASE_DIR);
  await page.setContent(`<iframe id="frame-pos" srcdoc='<p data-testid="wrong">IDR 17,000</p><p data-testid="right">IDR 18,000</p><p data-testid="moving">IDR 17,000</p><script>let n = 0; setInterval(() => { document.querySelector("[data-testid=moving]").textContent = ++n % 2 ? "IDR 0" : "IDR 17,000"; }, 1000)</script>'></iframe>`);
  const see = async (testid, sending = new Set()) => {
    await look(page, sending, { key: testid, app: 'pos', testid, want: { value: '18000', sign: '', currency: 'IDR' }, now: 'IDR 17,000' });
    const { held, still, as_now, result } = JSON.parse(fs.readFileSync(path.join(process.env.SIM_CASE_DIR, testid + '.json'), 'utf8'));
    return [result.verdict, held, still, as_now];
  };
  expect(await see('wrong')).toEqual(['different', false, true, true]);
  const asking = new Set(); // 앱이 서버에 계속 묻는다 — 한 번 멈춘 것을 봤으면 끝 순간에 묻는 중이어도 멈춘 값이다
  setTimeout(() => asking.add('묻는 중'), 6_000);
  expect(await see('wrong', asking)).toEqual(['different', false, true, true]);
  expect(await see('right')).toEqual(['same', true, true, false]);
  expect(await see('right', new Set(['안 끝난 요청']))).toEqual(['same', false, false, false]);
  expect((await see('moving')).slice(0, 3)).toEqual(['different', false, false]);
});

test('말풍선 값은 맞아도 길이 끊기면 빨강 · 못 간 말풍선은 "거기까지 못 감"', async () => {
  const dir = test.info().outputPath('channel'), at = (f) => path.join(dir, 'fails/FC-example-change', f);
  fs.cpSync(EXAMPLES, dir, { recursive: true });
  const steps = fs.readFileSync(at('trace.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  steps[8] = { ...steps[8], testid: 'no-such-button', selector: '[data-testid="no-such-button"]' };
  fs.writeFileSync(at('trace.jsonl'), steps.map((s) => JSON.stringify(s) + '\n').join(''));
  const meta = JSON.parse(fs.readFileSync(at('case.json'), 'utf8'));
  fs.writeFileSync(at('case.json'), JSON.stringify({ ...meta, bubbles: [meta.bubbles[0], { ...meta.bubbles[0], id: 'BB-late', step: 9 }] }));
  const { code, text, rows } = await replay(['--case', 'FC-example-change'], dir);
  expect(code, text).toBe(1);
  expect(rows['FC-example-change']).toMatchObject({ color: 'red', at: expect.stringMatching(/9단계/), got: expect.stringMatching(/길이 끊김/) });
  expect(rows['FC-example-change'].bubbles.map((b) => b.compare)).toEqual(['same', 'lost']);
});

test('재료 없는 케이스는 앱을 띄우지 않고 재생 불가와 이유(1)', async () => {
  const { code, text } = await replay(['--case', 'FC-example-old']);
  expect(code, text).toBe(1);
  expect(text).toMatch(/재생 불가 \|.*시작 상태를 저장하지 않은 옛 기록/);
});

test('사진: 손님 번호는 글자든 입력칸이든 덮이고 금액은 그대로 · 화면 글은 안 바뀐다', async ({ page }) => {
  const rows = { plain: '0812-0000-1234', plus: '+62 812 0000 1234', head: '812 0000 1234', split: '<b>0812</b> <b>0000</b> <b>1234</b>', dots: '0812.9876.5432', amount: 'Rp 85.000.000', comma: 'IDR 812,000,000', hidden: '0812-****-1234' };
  process.env.SIM_REPLAY_PHONE = '081298765432';
  const html = Object.entries(rows).map(([id, t]) => `<p id="${id}">${t}</p>`).join('') + '<p><input id="field" value="00001234"></p><p><input id="typed" value="98765432"></p><p><input id="cash" value="85.000.000"></p>';
  await page.setContent(`<style>body{background:#fff;margin:0}p{margin:0;height:40px;width:400px}input{width:300px}</style>${html}`);
  const file = test.info().outputPath('shot.png');
  await shoot(page, file);
  const spots = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[id]')].map((e) => { const r = e.getBoundingClientRect(); return [e.id, [r.x + 2, r.y + r.height / 2]]; })));
  expect(await page.locator('#plain').innerText()).toBe(rows.plain);
  const covered = await page.evaluate(async ([png, at]) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d'); c.drawImage(img, 0, 0);
    return Object.entries(at).filter(([, [x, y]]) => [...c.getImageData(x, y, 1, 1).data].slice(0, 3).join() === '136,136,136').map(([id]) => id);
  }, [fs.readFileSync(file).toString('base64'), spots]);
  expect(covered.sort()).toEqual(['dots', 'head', 'plain', 'plus', 'split', 'typed'].sort());
});
