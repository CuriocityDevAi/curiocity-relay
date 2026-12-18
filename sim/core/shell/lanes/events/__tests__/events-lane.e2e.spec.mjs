// M2-1218-A · U11 · 이벤트 레인 작은 e2e.
// (1) 견본 설정(docs/plans/sim-contract-v3/*.example.json) 중 events 레인이 있는 것 전부를 시험 화면에 띄워
//     모든 레인이 보이는지 · events 레인 줄이 출처마다 1줄 · 시간 순 · 가로 스크롤 0 · 사진 함수(png + JSON)를 본다.
// (2) 출처 6종 픽스처로 거르기 · 줄 펼침(원본 JSON 가림) · 회색 줄 · 빈 목록 "아직 없음".
// 라벨 · 출처 · 레인 목록은 전부 설정에서 읽는다(문자열 박지 않음). 상시 서버 대신 빈 포트에 정적 서버를 띄운다.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../../../..');
const PLANS = '/docs/plans/sim-contract-v3';
const FIXTURE = '/sim/core/shell/lanes/events/__tests__/fixtures/six-sources.json';
const HARNESS = '/sim/core/shell/lanes/events/__tests__/fixtures/harness.html';
const TYPES = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json' };
const SHOT = process.env.EVENTS_LANE_SHOT; // 주면 화면 사진을 여기에 남긴다(PR 첨부용)
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

// events 레인이 있는 견본 설정 전부(앱 수 · 레인 수 무관 · 단일 manifest 꼴만 — 구성(compose)은 U12 몫)
const EXAMPLES = fs.readdirSync(path.join(ROOT, PLANS)).filter((f) => f.endsWith('.example.json'))
  .map((f) => ({ file: `${PLANS}/${f}`, cfg: readJson(`${PLANS}/${f}`) }))
  .filter(({ cfg }) => (cfg.manifest?.lanes ?? []).some((l) => l.kind === 'events'));
const fx = readJson(FIXTURE);
const SEVEN = '/sim/core/shell/lanes/events/__tests__/fixtures/review-seven.json';
const seven = readJson(SEVEN);
const SECRETS = ['+620000000001', '가짜 주소 1', 'fake-token-abc', 'Bearer fake-xyz', '+62 0000 0000 02', '가릴 메모', '+620000000099'];

let server;
let base;
test.beforeAll(async () => {
  server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.afterAll(() => server?.close());

async function open(page, config, events = null) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const q = `config=${encodeURIComponent(config)}${events ? `&events=${encodeURIComponent(events)}` : ''}`;
  await page.goto(`${base}${HARNESS}?${q}`);
  await page.waitForFunction(() => window.__ready === true);
}

/** 가로 스크롤이 생긴 곳(페이지 · 레인 상자 · 이벤트 레인 부품). */
const wideOnes = (page) => page.evaluate(() => {
  const bad = [];
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth) bad.push('page');
  for (const n of document.querySelectorAll('[data-lane-id], .sim-events, .sim-events-list, .sim-events-row, .sim-events-raw, .sim-events-cells')) {
    if (n.scrollWidth > n.clientWidth + 1) bad.push(n.dataset.laneId || n.className);
  }
  return bad;
});

test('events 레인이 있는 견본 설정이 3개 이상', () => {
  expect(EXAMPLES.length).toBeGreaterThanOrEqual(3);
});

for (const { file, cfg } of EXAMPLES) {
  test(`견본 ${path.basename(file)} · 모든 레인 · events 줄 · 가로 스크롤 0 · 사진`, async ({ page }) => {
    await open(page, file);
    const lanes = cfg.manifest.lanes;
    for (const l of lanes) {
      const box = page.locator(`[data-lane-id="${l.id}"]`);
      await expect(box).toBeVisible();
      await expect(box.locator('h2')).toHaveText(l.label);
    }
    for (const l of lanes.filter((x) => x.kind === 'events')) {
      const lane = page.locator(`[data-events-lane="${l.id}"]`);
      await expect(lane).toBeVisible();
      const rows = lane.locator('[data-events-row]');
      await expect(rows).toHaveCount(l.events.sources.length);
      // 출처는 거꾸로 된 시각으로 넣었으니 화면엔 설정의 거꾸로 순서
      expect(await rows.evaluateAll((ns) => ns.map((n) => n.dataset.source))).toEqual(l.events.sources.map((s) => s.name).reverse());
      // 칸 머리 = 설정 row.columns 라벨
      expect(await lane.locator('.sim-events-head span').allTextContents()).toEqual(l.events.row.columns.map((c) => c.label));
      // 거르기 단추 = 모두 + 출처마다
      await expect(lane.locator('[data-events-filter]')).toHaveCount(l.events.sources.length + 1);

      const shot = await page.evaluate((id) => {
        const s = window.__lanes[id].snapshot(null);
        return { format: s.format, png: s.png.slice(0, 22), pngLen: s.png.length, count: s.count, json: s.json };
      }, l.id);
      expect(shot.format).toBe(l.snapshot?.format ?? 'png+json');
      expect(shot.png).toBe('data:image/png;base64,');
      expect(shot.pngLen).toBeGreaterThan(1000);
      expect(shot.count).toBe(Math.min(l.snapshot?.last_n ?? 12, l.events.sources.length));
      if (shot.format === 'png+json') expect(JSON.stringify(shot.json)).not.toContain('+620000000099');
    }
    expect(await wideOnes(page)).toEqual([]);
  });
}

test('출처 6종 · 거르기 · 펼침(가림) · 회색 줄 · 가로 스크롤 0', async ({ page }) => {
  await open(page, FIXTURE, FIXTURE);
  const l = fx.lane;
  const lane = page.locator(`[data-events-lane="${l.id}"]`);
  const rows = lane.locator('[data-events-row]');
  await expect(rows).toHaveCount(fx.events.length);

  // 시간 순(같은 시각은 들어온 순서)
  const want = fx.events.map((e, i) => ({ e, i })).sort((a, b) => Date.parse(a.e.at) - Date.parse(b.e.at) || a.i - b.i).map(({ e }) => (l.events.sources.some((x) => x.name === e.source) ? e.source : '•••'));
  expect(await rows.evaluateAll((ns) => ns.map((n) => n.dataset.source))).toEqual(want);

  // 6종 모두 보통 줄 · 모르는 종류 · 설정에 없는 출처는 회색 줄
  const kinds = await rows.evaluateAll((ns) => ns.filter((n) => !n.dataset.eventsUnknown).map((n) => n.dataset.sourceKind));
  expect(new Set(kinds).size).toBe(6);
  const grey = lane.locator('[data-events-unknown]');
  await expect(grey).toHaveCount(2);
  expect(await grey.first().evaluate((n) => getComputedStyle(n).backgroundColor)).toBe('rgb(229, 229, 229)');

  // 모든 줄을 펼쳐 원본 JSON 을 본다 — 비밀값 0 · 가로 스크롤 0
  const n = await rows.count();
  // 사진용: 비밀값이 든 줄 하나만 펼친 모습 먼저
  const withSecret = want.indexOf(fx.events.find((e) => e.body?.contact).source);
  await rows.nth(withSecret).locator('.sim-events-toggle').click();
  await expect(rows.nth(withSecret).locator('[data-events-raw]')).toContainText('•••');
  if (SHOT) await page.screenshot({ path: SHOT, fullPage: true });
  for (let i = 0; i < n; i += 1) if (i !== withSecret) await rows.nth(i).locator('.sim-events-toggle').click();
  await expect(lane.locator('[data-events-raw]')).toHaveCount(n);
  const raw = (await lane.locator('[data-events-raw]').allTextContents()).join('\n');
  for (const x of SECRETS) expect(raw).not.toContain(x);
  expect(raw).toContain('•••');
  expect(await wideOnes(page)).toEqual([]);
  // 다시 누르면 접힌다
  await rows.first().locator('.sim-events-toggle').click();
  await expect(lane.locator('[data-events-raw]')).toHaveCount(n - 1);

  // 출처별 거르기 — 단추를 누르면 그 출처만 · 모두로 돌아옴
  for (const s of l.events.sources) {
    await lane.locator(`[data-events-filter="${s.name}"]`).click();
    await expect(lane.locator(`[data-events-filter="${s.name}"]`)).toHaveAttribute('aria-pressed', 'true');
    await expect(rows).toHaveCount(fx.events.filter((e) => e.source === s.name).length);
  }
  await lane.locator('[data-events-filter=""]').click();
  await expect(rows).toHaveCount(fx.events.length);

  // 사진 — 최근 last_n 줄 · JSON 에 비밀값 0
  const shot = await page.evaluate((id) => window.__lanes[id].snapshot(null), l.id);
  expect(shot.count).toBe(l.snapshot.last_n);
  for (const x of SECRETS) expect(JSON.stringify(shot.json)).not.toContain(x);
});

test('가림 고침 1차 — 리뷰 7꼴 × 줄 글 · 펼친 원본 · 사진 JSON · 사진 png 글', async ({ page }) => {
  await open(page, FIXTURE, SEVEN);
  const l = fx.lane;
  const lane = page.locator(`[data-events-lane="${l.id}"]`);
  const rows = lane.locator('[data-events-row]');
  await expect(rows).toHaveCount(seven.events.length);
  for (let i = 0; i < seven.events.length; i += 1) await rows.nth(i).locator('.sim-events-toggle').click();
  await expect(lane.locator('[data-events-raw]')).toHaveCount(seven.events.length);
  const lineText = (await rows.evaluateAll((ns) => ns.map((n) => {
    const c = n.cloneNode(true); c.querySelectorAll('[data-events-raw]').forEach((x) => x.remove()); return c.textContent;
  }))).join('\n');
  const rawText = (await lane.locator('[data-events-raw]').allTextContents()).join('\n');
  // 사진 — 진짜 캔버스에 그리되 fillText 글을 받아 적는다(png 안의 글)
  const shot = await page.evaluate(async ({ laneCfg, events }) => {
    const { eventsSnapshot } = await import('/sim/core/shell/lanes/events/snapshot.mjs');
    const drawn = [];
    const makeCanvas = (w, h) => {
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
      const g = c.getContext('2d'); const ft = g.fillText.bind(g);
      g.fillText = (t, ...a) => { drawn.push(t); return ft(t, ...a); };
      return c;
    };
    const s = eventsSnapshot({ ...laneCfg, snapshot: { format: 'png+json', last_n: events.length } }, events, { makeCanvas });
    return { json: JSON.stringify(s.json), drawn: drawn.join('\n'), pngLen: s.png.length, count: s.count };
  }, { laneCfg: l, events: seven.events });
  expect(shot.count).toBe(seven.events.length);
  expect(shot.pngLen).toBeGreaterThan(1000);
  const places = { '줄 글': lineText, '펼친 원본': rawText, '사진 JSON': shot.json, '사진 png 글': shot.drawn };
  for (const [where, text] of Object.entries(places)) {
    for (const x of seven.secrets) expect(text, `${where}: ${x}`).not.toContain(x);
    expect(text, where).toContain('•••');
  }
  // 금액 · 시각 · 주문 번호는 남는다(펼친 원본)
  for (const x of seven.keep.filter((k) => k !== '10.493.000')) expect(rawText).toContain(x);
  expect(lineText).toContain('10.493.000');
  expect(await wideOnes(page)).toEqual([]);
});

test('빈 목록은 "아직 없음"', async ({ page }) => {
  await open(page, FIXTURE, FIXTURE);
  const out = await page.evaluate(async (laneCfg) => {
    const { laneMaker } = await import('/sim/core/shell/lanes/index.mjs');
    const host = document.createElement('div'); document.body.append(host);
    const l = laneMaker('events')(laneCfg, { document, events: [] });
    host.append(l.mount());
    const empty = host.querySelector('[data-events-empty]')?.textContent;
    l.update([{ at: 1, source: laneCfg.events.sources[0].name, name: 'x' }]);
    return { empty, after: host.querySelectorAll('[data-events-row]').length };
  }, fx.lane);
  expect(out.empty).toBe('아직 없음');
  expect(out.after).toBe(1);
});

test('무작위 이벤트 200개 — 선언 안 한 값이 진짜 화면 · 사진 네 곳에 0번 · 리뷰 2차 꼴은 선언 없이 전부 가림', async ({ page }) => {
  await open(page, FIXTURE, FIXTURE);
  const forms = readJson('/sim/core/shell/lanes/events/__tests__/fixtures/review-forms.json').forms;
  const secrets = [];
  let a = 7;
  const rnd = (n) => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a >> 8) % n; };
  const val = () => {
    const u = String(100000 + secrets.length); secrets.push(u);
    return [`+62800${u}77`, Number(`62800${u}77`), `가짜 사람 ${u}`, `eyJ${u}.eyJx.zz`, `080${u}99 / ${u}`, [`h${u}`], { name: `k${u}` }][rnd(7)];
  };
  const events = Array.from({ length: 200 }, (_, i) => ({
    at: 1765000200000 + i, source: ['s1', 's2', 'ghost'][rnd(3)], name: val(), summary: val(),
    body: { order_id: '123456789012', who: val(), deep: { list: [val(), { x: val() }] }, form: forms[i % forms.length].value },
  }));
  const lane = { id: 'rnd', kind: 'events', label: 'rnd', snapshot: { format: 'png+json', last_n: 200 }, events: {
    sources: [{ name: 's1', kind: 'queue', show: [{ path: 'body.order_id', kind: 'id' }] }, { name: 's2', kind: 'http_log' }],
    row: { columns: [{ key: 'at', label: 't' }, { key: 'made', label: 'm', parts: ['body.order_id', 'body.who'] }] },
  } };
  const out = await page.evaluate(async ({ laneCfg, evs }) => {
    const { laneMaker } = await import('/sim/core/shell/lanes/index.mjs');
    const host = document.createElement('div'); document.body.append(host);
    const l = laneMaker('events')(laneCfg, { document, events: evs });
    host.append(l.mount());
    const line = host.innerHTML;
    for (let i = 0; i < evs.length; i += 1) host.querySelectorAll('.sim-events-toggle')[i].click();
    const raw = [...host.querySelectorAll('[data-events-raw]')].map((n) => n.textContent);
    const drawn = []; const proto = CanvasRenderingContext2D.prototype; const ft = proto.fillText;
    proto.fillText = function f(t, ...r) { drawn.push(t); return ft.call(this, t, ...r); };
    const shot = l.snapshot(null); proto.fillText = ft;
    return { rows: raw.length, line, raw: raw.join('\n'), json: JSON.stringify(shot.json), drawn: drawn.join('\n'), count: shot.count };
  }, { laneCfg: lane, evs: events });
  expect(out.rows).toBe(200); expect(out.count).toBe(200);
  for (const where of ['line', 'raw', 'json', 'drawn']) {
    const text = out[where];
    expect(secrets.filter((x) => text.includes(x)), where).toEqual([]);
    for (const f of forms.filter((x) => x.kind !== 'id')) for (const x of f.hide.filter((y) => y.length > 4)) expect(text.includes(x), `${where} ${f.id} ${x}`).toBe(false);
    expect(text, where).toContain('123456789012');
  }
});
