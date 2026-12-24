#!/usr/bin/env node
// sim/core/walk/run.mjs — M3-1219-AH: 떠 있는 설계심을 시나리오 파일대로 걷는다. 앱을 모른다 — 무엇을 누르고 무엇이 보여야 하는지는 전부 시나리오에 있다.
//
//   node sim/core/walk/run.mjs <어댑터 폴더> --url http://127.0.0.1:<포트>/ [--only id,id] [--out 폴더]
//   … --browser webkit   Safari 엔진으로, 사람이 여는 것처럼 https 주소 하나로 걷는다 (./https-door.mjs)
//   node sim/core/walk/run.mjs <어댑터 폴더> --url … --look     누르지 않고 모든 칸이 뜨는지만 보고 사진을 남긴다 (시나리오가 없는 앱도 된다)
//
// 종료 코드: 0 전부 초록 · 1 빨강이 있음 · 2 인자나 시나리오가 틀림. 사진과 result.json 은 --out (기본 ~/.hub-runner/sim-walk/<앱>/<시각>).
//
// 시나리오 = <어댑터 폴더>/e2e/walks.json
//   timezone   ${day:N}(오늘부터 N일 뒤 · 2026-01-31 꼴)을 셀 시간대
//   lane       단계에 lane 을 안 적었을 때의 칸 (sim.config.json 의 apps[].id)
//              기록에 by_hand: true 가 있으면(사람이 켠 벌) 걷지 않고 멈춘다
//   vars       { 이름: 글자 } → ${이름}. 걷기마다 walks[].vars 로 덮는다
//   values     시작 기록 파일(sim/core/boot 의 sidecar) — fill 의 from 이 여기서 값을 읽는다. 비밀번호를 시나리오 · 기록에 적지 않으려고
//   parts      { 이름: [단계…] } — 여러 걷기가 같이 쓰는 묶음. 단계에서 { "use": 이름 }
//   walks      [{ id, title, vars?, steps }] — 걷기마다 새 브라우저(쿠키 없음)
// 단계 = 아래 하나 + lane?
//   go 주소 · click 자리 · check 자리 · fill 자리 + value 또는 from(values 의 a.b) · select 자리 + value
//   see 자리 (+ text 글 전부 · has 들어 있는 글 · value 칸의 값 · checked · disabled · count 개수) · none 자리(없어야 함)
//   shot 이름 (+ at 자리: 그 자리가 보이게 민다) — 찍을 때마다 모든 칸을 같이 본다: 보이는가 · 비었는가 · 막이 덮였는가 · 옆으로 넘치는가
// 자리 = "testid" 또는 { testid?, role?, name?, placeholder?, text?, in?, first?, last? }  (in = 감싸는 testid · role 은 name 과 같이)

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { expand, loadAdapter, pick } from '../replay/adapter-manifest.mjs';
import { openDoor } from './https-door.mjs';

const VERBS = { go: [], click: [], check: [], fill: ['value', 'from'], select: ['value'], see: ['text', 'has', 'value', 'checked', 'disabled', 'count'], none: [], shot: ['at'], use: [] };
const PLACE = ['testid', 'role', 'name', 'placeholder', 'text', 'in', 'first', 'last'];
const WAIT = 20_000;

class Wrong extends Error {}
const verbOf = (step) => Object.keys(step).filter((k) => Object.hasOwn(VERBS, k));
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

/** 그 시간대의 오늘부터 days 일 뒤 → 2026-01-31 */
export function dayAfter(days, timezone, now = new Date()) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  return new Date(Date.parse(`${today}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/** 값 안의 ${이름} · ${day:N} 을 채운다. 모르는 이름이면 멈춘다 — 빈 글로 견주면 무엇이든 맞아 버린다. */
export function fillIn(value, vars, day) {
  if (Array.isArray(value)) return value.map((v) => fillIn(v, vars, day));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fillIn(v, vars, day)]));
  if (typeof value !== 'string') return value;
  return value.replace(/\$\{([^}]*)\}/g, (_, name) => {
    const d = /^day:(\d+)$/.exec(name);
    if (d) return day(Number(d[1]));
    if (!Object.hasOwn(vars, name)) throw new Wrong(`모르는 값 이름 \${${name}}`);
    return vars[name];
  });
}

/** 시나리오 + 설정 → 값까지 채운 걷기들. 틀린 곳이 있으면 한꺼번에 말하고 멈춘다. */
export function plan(scenario, config, now = new Date()) {
  const lanes = config.apps.map((a) => a.id), bad = [];
  const day = (n) => { if (!scenario.timezone) throw new Wrong('${day:N} 을 쓰려면 timezone 이 있어야 함'); return dayAfter(n, scenario.timezone, now); };
  const placeOk = (p) => (typeof p === 'string' && p) || (p && typeof p === 'object' && (p.testid || p.role || p.placeholder || p.text) && (!p.name || p.role) && Object.keys(p).every((k) => PLACE.includes(k)));
  const flat = (steps, at, inside = []) => (steps ?? []).flatMap((step, i) => {
    const here = `${at} ${i + 1}번째`, [verb, ...more] = verbOf(step);
    if (!verb || more.length) { bad.push(`${here}: 할 일이 하나여야 함 (${Object.keys(step).join(' · ')})`); return []; }
    const odd = Object.keys(step).filter((k) => ![verb, 'lane', ...VERBS[verb]].includes(k));
    if (odd.length) bad.push(`${here}: ${verb} 에 모르는 칸 ${odd.join(' · ')}`);
    if (verb === 'use') {
      if (!scenario.parts?.[step.use]) { bad.push(`${here}: 묶음 '${step.use}' 이 없음`); return []; }
      if (inside.includes(step.use)) { bad.push(`${here}: 묶음 '${step.use}' 이 자기를 다시 부름`); return []; }
      return flat(scenario.parts[step.use], `${at} > ${step.use}`, [...inside, step.use]);
    }
    const lane = step.lane ?? scenario.lane;
    if (!lanes.includes(lane)) bad.push(`${here}: 칸 '${lane}' 이 설정에 없음 (${lanes.join(' · ')})`);
    if (['go', 'shot'].includes(verb) ? typeof step[verb] !== 'string' || !step[verb] : !placeOk(step[verb])) bad.push(`${here}: ${verb} 의 자리가 틀림`);
    if (step.at !== undefined && !placeOk(step.at)) bad.push(`${here}: at 의 자리가 틀림`);
    if (step.from !== undefined) {
      if (step.value !== undefined) bad.push(`${here}: value 와 from 은 하나만`);
      if (!scenario.values) bad.push(`${here}: from 을 쓰려면 values 가 있어야 함`);
    } else if (['fill', 'select'].includes(verb) && step.value === undefined) bad.push(`${here}: ${verb} 에 value 가 없음`);
    return [{ ...step, lane }];
  });
  const ids = (scenario.walks ?? []).map((w) => w.id);
  if (!ids.length) bad.push('walks 가 비었음');
  if (new Set(ids).size !== ids.length) bad.push('걷기 id 가 겹침');
  const walks = (scenario.walks ?? []).map((w) => {
    const raw = flat(w.steps, w.id);
    if (!raw.some((s) => verbOf(s)[0] === 'see')) bad.push(`${w.id}: 보는 단계(see)가 하나도 없음`);
    try { return { id: w.id, title: w.title ?? w.id, steps: fillIn(raw, { ...scenario.vars, ...w.vars }, day) }; } catch (e) { if (!(e instanceof Wrong)) throw e; bad.push(`${w.id}: ${e.message}`); return null; }
  });
  if (bad.length) throw new Wrong(`시나리오가 틀림\n  ${bad.join('\n  ')}`);
  return walks;
}

/** 단계 하나를 사람 말로. */
export function say(step) {
  const [verb] = verbOf(step), p = step[verb];
  const place = typeof p === 'string' ? p : [p.in, p.testid, p.role, p.name, p.placeholder, p.text].filter(Boolean).join(' ');
  const rest = VERBS[verb].filter((k) => k !== 'at' && step[k] !== undefined).map((k) => `${k}=${step[k]}`).join(' ');
  return `${step.lane} · ${verb} ${place}${rest ? ` ${rest}` : ''}`;
}

const laneFrame = (page, id) => page.frameLocator(`[id="frame-${id}"]`);
function locate(root, p) {
  if (typeof p === 'string') return root.getByTestId(p);
  const base = p.in ? root.getByTestId(p.in) : root;
  let at = p.testid ? base.getByTestId(p.testid) : p.role ? base.getByRole(p.role, p.name ? { name: p.name } : {}) : p.placeholder ? base.getByPlaceholder(p.placeholder) : base.getByText(p.text);
  if (p.testid && p.text) at = at.filter({ hasText: p.text });
  return p.first ? at.first() : p.last ? at.last() : at;
}

/** 설정의 모든 칸 → 이상한 점들(없으면 빈 배열). 칸 수와 이름을 짐작하지 않는다. */
export async function lanesTrouble(page, config) {
  const bad = [];
  for (const { id, label = id, externalUrl } of config.apps) {
    if (!await page.locator(`section.frame[data-app="${id}"]`).isVisible()) { bad.push(`'${label}' 칸이 안 보임`); continue; }
    if (await page.locator(`.frame-status-overlay[data-overlay="${id}"]`).count()) bad.push(`'${label}' 칸에 막이 덮임`);
    if (!externalUrl) continue;
    const { extra, blank } = await laneFrame(page, id).locator('html').evaluate((el) => ({ extra: el.scrollWidth - el.clientWidth, blank: !el.querySelector('body')?.innerText.trim() }));
    if (blank) bad.push(`'${label}' 칸이 비어 있음(글이 하나도 없음)`);
    if (extra > 0) bad.push(`'${label}' 칸이 옆으로 ${extra}px 넘침`);
  }
  return bad;
}

/** 그 칸에서 앱 화면이 실제로 보이는 네모 — 칸의 빈 바탕과 잘린 아래쪽은 뺀다. */
async function seen(page, id) {
  const view = await page.locator(`section.frame[data-app="${id}"] .frame-body`).boundingBox(), app = await page.locator(`[id="frame-${id}"]`).or(page.locator(`[data-stage="${id}"]`)).last().boundingBox();
  const x = Math.max(view.x, app.x), y = Math.max(view.y, app.y);
  return { x, y, width: Math.min(view.x + view.width, app.x + app.width) - x, height: Math.min(view.y + view.height, app.y + app.height) - y };
}

/** 앱이 뜨는 중에 나오는 로고가 글을 가릴 수 있다. 화면 사진이 2초 간격으로 같아질 때까지 본다(길어도 WAIT 만큼). */
async function still(page) {
  let was = await page.screenshot();
  for (const t0 = Date.now(); Date.now() - t0 < WAIT;) { await page.waitForTimeout(2000); const now = await page.screenshot(); if (now.equals(was)) return; was = now; }
}

async function act(step, { page, expect, shoot, secret }) {
  const root = laneFrame(page, step.lane), [verb] = verbOf(step);
  if (verb === 'go') {
    const frame = await (await page.locator(`[id="frame-${step.lane}"]`).elementHandle()).contentFrame();
    await frame.goto(new URL(step.go, page.url()).href);
    return;
  }
  if (verb === 'shot') { if (step.at) await locate(root, step.at).evaluate((el) => { const r = el.getBoundingClientRect(); window.scrollBy({ top: r.top + r.height / 2 - window.innerHeight / 2, behavior: 'instant' }); }); await shoot(step); return; }
  const at = locate(root, step[verb]);
  if (verb === 'click') await at.click({ timeout: WAIT });
  else if (verb === 'check') await at.check({ timeout: WAIT });
  else if (verb === 'fill') await at.fill(step.from ? secret(step.from) : step.value, { timeout: WAIT });
  else if (verb === 'select') await at.selectOption(step.value, { timeout: WAIT });
  else if (verb === 'none') await expect(at).toHaveCount(0, { timeout: WAIT });
  else {
    const o = { timeout: WAIT };
    if (step.count !== undefined) { await expect(at).toHaveCount(step.count, o); return; }
    await expect(at).toBeVisible(o);
    if (step.text !== undefined) await expect(at).toHaveText(step.text, o);
    if (step.has !== undefined) await expect(at).toContainText(step.has, o);
    if (step.value !== undefined) await expect(at).toHaveValue(step.value, o);
    if (step.checked !== undefined) await expect(at).toBeChecked({ checked: step.checked, ...o });
    if (step.disabled !== undefined) await expect(at).toBeEnabled({ enabled: !step.disabled, ...o });
  }
}

/** 새 브라우저 자리와 빈 화면. WebKit 은 첫 빈 화면에 가끔 영영 답하지 않는다(주소를 열기 전) — 그때만 새로 연다. */
async function openPage(browser, options) {
  for (let left = 3; left > 0; left--) {
    const context = await browser.newContext(options);
    let timer;
    const page = await Promise.race([context.newPage(), new Promise((r) => { timer = setTimeout(r, 10_000, null); })]).finally(() => clearTimeout(timer));
    if (page) return { context, page };
    context.close().catch(() => {});
  }
  throw new Error('브라우저가 빈 화면을 세 번 다 열지 못함');
}

async function walkOne(walk, { browser, expect, config, url, out, values }) {
  // 모든 칸이 줄어들지 않고 한 화면에 들어갈 만큼 넓게
  const width = config.apps.reduce((w, a) => w + (a.frameDefault?.w ?? a.size.w) + 60, 700), height = Math.max(...config.apps.map((a) => a.frameDefault?.h ?? a.size.h)) + 400;
  const { context, page } = await openPage(browser, { viewport: { width, height }, deviceScaleFactor: 4, ignoreHTTPSErrors: url.startsWith('https:'), extraHTTPHeaders: { 'x-forwarded-proto': 'https' } }); // 칸은 줄여서 보이므로 촘촘하게 찍는다 · 사람은 늘 https 문으로 여니 그 문이 붙이는 표시를 같이 보낸다(로그인 쿠키가 이것을 본다)
  // 칸 안의 화면은 설계심 주소와 설정에 적힌 자기 주소에만 말한다. 다른 컴퓨터에서 열면 이 컴퓨터의 다른 포트도 닿지 않는다.
  const home = new Set([url, ...config.apps.map((a) => a.externalUrl ?? '')].map((u) => new URL(u, url).host)), outside = new Set(), shots = [], t0 = Date.now();
  page.on('request', (r) => {
    const u = new URL(r.url());
    let shell = false; try { shell = r.frame() === page.mainFrame(); } catch { /* 첫 화면이 뜨기 전 · 서비스 워커 */ }
    if (!shell && u.protocol.startsWith('http') && !home.has(u.host)) outside.add(u.host);
  });
  const save = async (name, clip) => { const file = `${walk.id}-${String(shots.length + 1).padStart(2, '0')}-${name}.png`; await page.screenshot({ path: path.join(out, file), ...(clip ? { clip } : { scale: 'css' }) }); shots.push(file); };
  const settled = () => expect.poll(() => lanesTrouble(page, config), { timeout: WAIT, message: '모든 칸' }).toEqual([]);
  const shoot = async (step) => { await settled(); await save(step.shot, await seen(page, step.lane)); };
  const used = [], secret = (at) => { const v = pick(values ?? {}, at); if (typeof v !== 'string' || !v) throw new Error(`시작 기록에 ${at} 이 없음`); used.push(v); return v; };
  let done = 0, why = null;
  try {
    await page.goto(url);
    await settled();
    if (walk.look) { await still(page); await settled(); await save('all'); }
    for (const step of walk.steps) { await act(step, { page, expect, shoot, secret }); done += 1; }
    if (used.length && await page.evaluate((vs) => { const kept = JSON.stringify(window.__shell_state__) + JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + document.documentElement.outerHTML; return vs.some((v) => kept.includes(v)); }, used)) throw new Error('시작 기록의 값(비밀번호)이 설계심 기록에 남음');
    if (outside.size) throw new Error(`칸에서 바깥으로 나간 요청: ${[...outside].join(' · ')}`);
  } catch (e) {
    const plain = used.reduce((m, v) => m.replaceAll(v, '•••'), e.message).replace(/\u001b\[[0-9;]*m/g, '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 6).join(' / ');
    why = `${walk.steps[done] ? `${done + 1}번째 (${say(walk.steps[done])})` : '끝'} — ${plain}`;
    await save('RED').catch(() => {});
  }
  await context.close();
  return { id: walk.id, title: walk.title, color: why ? 'red' : 'green', steps: walk.steps.length, done, why, shots, outside: [...outside], ms: Date.now() - t0 };
}

const BROWSERS = ['chromium', 'webkit'];
export function parseArgs(argv) {
  const [dir, ...rest] = argv, o = { dir };
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '--look') { o.look = true; continue; }
    const key = { '--url': 'url', '--only': 'only', '--out': 'out', '--browser': 'browser' }[rest[i]], value = rest[++i];
    if (!key || !value) throw new Wrong(`모르는 인자: ${rest[i - 1]}`);
    o[key] = value;
  }
  if (!dir || dir.startsWith('--') || !o.url) throw new Wrong('사용법: run.mjs <어댑터 폴더> --url <설계심 주소> [--only id,id] [--out 폴더] [--browser webkit] [--look]');
  if (!['127.0.0.1', 'localhost'].includes(new URL(o.url).hostname)) throw new Wrong('이 컴퓨터에 띄운 설계심만 걷는다 (127.0.0.1 · localhost)');
  if (!BROWSERS.includes(o.browser ??= BROWSERS[0])) throw new Wrong(`모르는 브라우저: ${o.browser} (${BROWSERS.join(' · ')})`);
  return o;
}

async function main(argv) {
  const o = parseArgs(argv), dir = path.resolve(o.dir), { config, dirs } = opened(dir);
  const scenario = o.look ? {} : readJson(path.join(dir, 'e2e/walks.json'));
  let walks = o.look ? [{ id: 'look', title: '모든 칸이 뜨는가', look: true, steps: [] }] : plan(scenario, config);
  if (o.only) {
    const want = o.only.split(','), none = want.filter((id) => !walks.some((w) => w.id === id));
    if (none.length) throw new Wrong(`그런 걷기가 없음: ${none.join(' · ')} (${walks.map((w) => w.id).join(' · ')})`);
    walks = walks.filter((w) => want.includes(w.id));
  }
  let values; // 시작 기록은 떠 있을 때만 있다
  if (scenario.values) { const f = expand(scenario.values, { HOME: os.homedir() }); try { values = readJson(f); } catch { throw new Wrong(`시작 기록을 못 읽음 — 앱이 켜져 있나요? (${f})`); } }
  if (values?.by_hand === true) throw new Wrong('사람이 켠 설계심이라 걷지 않는다 — 돈이 드는 것이 붙어 있을 수 있다. 끄고 SIM_UP_PORT=<빈 포트> 로 켠 뒤 걷는다');
  const out = path.resolve(o.out ?? path.join(os.homedir(), '.hub-runner/sim-walk', config.id, new Date().toISOString().replace(/[:.]/g, '-')));
  fs.mkdirSync(out, { recursive: true });
  const { findModules } = await import('../replay/stack.mjs');
  const { [o.browser]: engine, expect } = createRequire(path.join(findModules({ build_sources: {}, ...config, ...sourcesOf(dirs) }), 'x.js'))('@playwright/test');
  const browser = await engine.launch(), rows = [], door = o.browser === 'webkit' ? await openDoor(o.url) : null;
  try {
    for (const w of walks) {
      const r = await walkOne(w, { browser, expect, config, url: door?.url ?? o.url, out, values });
      rows.push(r);
      console.log(`${r.color === 'green' ? '초록' : '빨강'} · ${r.id} · ${r.title} · 단계 ${r.done}/${r.steps} · 사진 ${r.shots.length}장 · ${(r.ms / 1000).toFixed(0)}초${r.why ? `\n  ${r.why}` : ''}`);
    }
  } finally { await browser.close(); door?.close(); }
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({ app: config.id, browser: o.browser, at: new Date().toISOString(), rows }, null, 2));
  const green = rows.filter((r) => r.color === 'green').length;
  console.log(`걷기 ${green}/${rows.length} · 사진 ${rows.reduce((n, r) => n + r.shots.length, 0)}장 · ${out}`);
  return green === rows.length ? 0 : 1;
}
/** 어댑터 폴더의 설정. 묶음(구성)이면 묶인 칸 전부가 들어 있다. */
function opened(dir) {
  try { return loadAdapter(dir); } catch (e) { throw new Wrong(`설정을 못 읽음: ${e.message}`); }
}
/** 시험 도구(Playwright)를 찾을 저장소들은 v3 설정(manifest.json)에 적혀 있을 수도 있다. */
function sourcesOf(dirs) {
  const found = dirs.map((d) => path.join(d, 'manifest.json')).filter((f) => fs.existsSync(f)).map((f) => readJson(f).build_sources).filter(Boolean);
  return found.length ? { build_sources: Object.assign({}, ...found) } : {};
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (e) => { console.error(`✗ ${e instanceof Wrong ? e.message : e.stack}`); process.exitCode = 2; });
}
