// M1-1219-IS: 텔레그램 답 = 터미널과 같은 정보 · 값 하나에 말풍선 하나 + 복사 단추.
//   실행: node --test scripts/__tests__/ds-tg-cards.test.mjs
//   진짜 텔레그램 무접촉 — 자식 node 의 fetch 를 가짜로 바꿔 끼운다(NODE_OPTIONS) · 임시 HOME · 지어낸 토큰 · 가짜 sim-up.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cardMessage, sendCards, splitReply } from '../ds-core.mjs';

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-tg-cards-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }));
const U = 'https://air.example.ts.net', REAL = 'made-up-real-key-9f8e7d';
// 켜기 글의 이름은 진짜 레시피에서 읽는다 — 줄이 늘면 이 시험도 같이 본다
const show = JSON.parse(fs.readFileSync(path.join(SCRIPTS, '../sim/apps/wing/boot.json'), 'utf8')).sidecar.data.show;
const values = show.map((s, i) => [s.label, s.path ? U + s.path : /이메일$/.test(s.label) ? `m${i}@example.com` : /비밀번호$/.test(s.label) ? `pw${i}-abcd-efgh` : '가짜']);
const HOME = U + show.find((s) => s.open).path; // 켜짐 줄의 주소 (sim-up.mjs openUrl)
const TERMINAL = `떴음 · ${HOME}\n걸린 시간 3분\n${values.map(([l, v]) => `${l}: ${v}`).join('\n')}`;
const isCard = ([l, v]) => /^https:/.test(v) || /(이메일|비밀번호)$/.test(l);

test('터미널의 모든 줄이 글이나 말풍선에 있다 · 차례 = Wing → 시험 회원 이메일 → 비밀번호 → 가짜 결제 → 나머지', () => {
  const { text, cards } = splitReply(TERMINAL);
  assert.deepEqual(cards.map((c) => c.value).sort(), values.filter(isCard).map(([, v]) => v).sort());
  for (const [l, v] of values.filter((x) => !isCard(x))) assert.ok(text.includes(`${l}: ${v}`), l);
  assert.deepEqual(cards.slice(0, 3).map((c) => c.label), ['Wing(가게 화면)', '시험 회원 이메일', '시험 회원 비밀번호']);
  assert.match(cards[3].label, /^가짜 결제 넘기기/);
  for (const [, v] of values.filter(([l]) => /비밀번호$/.test(l))) assert.ok(!text.includes(v)); // 값은 말풍선에만
});

test('가게와 설계심은 다른 이름 · 다른 주소 · 다른 말풍선 · 글에는 설계심 주소가 없다', () => {
  const { text, cards } = splitReply(TERMINAL), of = (re) => cards.filter((c) => re.test(c.label)), [wing] = of(/^Wing/), [sim] = of(/^설계심/);
  assert.equal(of(/^Wing|^설계심|^주소$/).length, 2); assert.equal(cards[0], wing); assert.equal(cards.at(-1), sim);
  assert.equal(wing.value, HOME); assert.equal(sim.value, `${U}/`); assert.notEqual(new URL(wing.value).pathname, '/');
  assert.ok(text.startsWith(`떴음 · ${HOME}\n`)); assert.ok(!text.split(/\s/).includes(`${U}/`));
  assert.deepEqual([wing, sim].map((c) => cardMessage(c, '1').reply_markup.inline_keyboard[0][0].text), ['Wing 복사', '설계심 복사']);
});

test('관리 화면(폰) 주소는 그 이메일 · 비밀번호 바로 위의 말풍선 · 복사 단추가 있다', () => {
  const { cards } = splitReply(TERMINAL), i = cards.findIndex((c) => c.label === '관리 화면(폰)');
  assert.equal(cards[i].value, `${U}/app/analytics`);
  assert.deepEqual(cards.slice(i + 1, i + 3).map((c) => c.label), ['관리 화면 이메일', '관리 화면 비밀번호']);
  assert.deepEqual(cardMessage(cards[i], '1').reply_markup.inline_keyboard[0][0], { text: '관리 화면 복사', copy_text: { text: `${U}/app/analytics` } });
});

test('주소가 켜짐 줄에만 있으면 그것도 말풍선 · 꺼짐과 실패는 말풍선 0', () => {
  assert.deepEqual(splitReply(`이미 켜져 있음 · 3분째 · ${U}/\n지금부터`).cards, [{ label: '주소', value: `${U}/` }]);
  assert.deepEqual(splitReply(`켜짐 · 3분째 · ${U}/\nAnchor 켜짐 · ${U}/`).cards, [{ label: '주소', value: `${U}/` }]);
  for (const t of ['꺼짐 · 10:00부터\n켜려면 ds on (전부)', '✗ 못 켰음 · 까닭', '켜는 중… 다 뜨면 주소를 보낼게요']) assert.deepEqual(splitReply(t), { text: t, cards: [] });
});

test('진짜 열쇠는 글에도 말풍선에도 0', () => {
  const bad = [`상담창 AI: ${REAL}`, '관리 화면 비밀번호: sk-abcdefgh12345', 'AI 열쇠: 아무거나', '봇: 12345678:' + 'A'.repeat(35), 'DB: https://me:PW@a.ts.net/', `시험 회원 비밀번호: ${REAL}`];
  const { text, cards } = splitReply([TERMINAL, ...bad].join('\n'), [REAL]);
  const out = text + JSON.stringify(cards);
  for (const s of [REAL, 'sk-abc', '아무거나', 'AAAA', 'me:PW']) assert.ok(!out.includes(s), s);
  assert.match(text, /열쇠로 보이는 줄 6개는 뺐어요/);
});

test('말풍선 = 값만 + 복사 단추 · 주소는 눌러 열리고 나머지는 고정폭', () => {
  const pw = cardMessage({ label: '둘째 시험 회원(번호 확인 전) 비밀번호', value: 'a-b' }, '1');
  assert.equal(pw.text, 'a-b'); assert.deepEqual(pw.entities, [{ type: 'code', offset: 0, length: 3 }]);
  assert.deepEqual(pw.reply_markup.inline_keyboard, [[{ text: '둘째 시험 회원 비밀번호 복사', copy_text: { text: 'a-b' } }]]);
  const url = cardMessage({ label: 'Wing', value: U }, '1'); assert.equal(url.entities, undefined); assert.equal(url.link_preview_options.is_disabled, true);
});

test('보내기: 하나씩 간격을 두고 · 429 면 하라는 만큼 쉬고 · 단추를 못 받으면 단추 없이 · 막힌 봇이면 멈춤', async () => {
  const waits = [], wait = async (ms) => { waits.push(ms); }, cards = ['a', 'b', 'c'].map((v) => ({ label: v, value: v }));
  const got = []; let first = true;
  const n = await sendCards(cards, '1', async (_, p) => {
    if (p.text === 'b' && first) { first = false; throw { status: 429, retryAfter: 7 }; }
    if (p.text === 'c' && p.reply_markup) throw { status: 400 };
    got.push(p.text);
  }, { wait });
  assert.equal(n, 3); assert.deepEqual(got, ['a', 'b', 'c']); assert.ok(waits.includes(7000)); assert.equal(waits.filter((w) => w === 1100).length, 2);
  let calls = 0; assert.equal(await sendCards(cards, '1', async () => { calls++; throw { status: 403 }; }, { wait }), 0); assert.equal(calls, 1);
});

// 진짜 ds.sh · cmds.sh 를 끝까지 돌린다. 나가는 요청은 전부 가짜 fetch 가 파일에 적는다.
function rig({ chat = '111', status = 200 } = {}) {
  const dir = fs.mkdtempSync(path.join(tmp, 'r-')), at = (...p) => path.join(dir, ...p);
  fs.mkdirSync(at('.peer-watch')); fs.writeFileSync(at('.peer-watch/telegram.env'), `TELEGRAM_BOT_TOKEN=made-up-token\nTELEGRAM_CHAT_ID=${chat}\n`);
  fs.mkdirSync(at('.config/curiocity/app-keys'), { recursive: true }); fs.writeFileSync(at('.config/curiocity/app-keys/wing'), `${REAL}\n`, { mode: 0o600 });
  fs.writeFileSync(at('access.json'), JSON.stringify({ allowFrom: ['111'] }));
  fs.writeFileSync(at('up.mjs'), `console.log(${JSON.stringify(TERMINAL.replace('떴음 ·', 'Wing 켜짐 ·') + `\n새는 줄: ${REAL}`)});`);
  fs.writeFileSync(at('fake.mjs'), `import fs from 'node:fs'; globalThis.fetch = async (u, o) => { fs.appendFileSync(${JSON.stringify(at('net'))}, JSON.stringify({ u: String(u), b: JSON.parse(o.body) }) + '\\n'); return new Response('{}', { status: ${status} }); };`);
  const env = { ...process.env, HOME: dir, NODE_OPTIONS: `--import=${at('fake.mjs')}`, SIM_AO_STATE: at('ao'), SIM_AO_HOME: at('home'), SIM_DS_ACCESS: at('access.json'), CMDS_ACCESS: at('access.json'), SIM_DS_UP: at('up.mjs'), SIM_UP_HOME: at('up') };
  for (const k of ['SIM_DS_NOTIFY', 'SIM_DS_TG', 'SIM_DS_FROM', 'CMDS_PLACE', 'HUB_RUNNER_HUB', 'SIM_UP_HUB', 'CI']) delete env[k];
  const run = (f, ...a) => spawnSync('bash', [path.join(SCRIPTS, f), ...a], { env, encoding: 'utf8', timeout: 60_000 });
  const read = (f) => { try { return fs.readFileSync(at(f), 'utf8'); } catch { return ''; } };
  return { env, run, net: () => read('net').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)), log: () => read('ao/ao.log') };
}
const want = splitReply(TERMINAL).cards.map((c) => c.value);

test('끝까지: 값이 모두 물어본 사람에게 가고 · 글과 기록에는 비밀번호와 열쇠가 없다 (ds.sh · cmds.sh)', () => {
  for (const f of ['ds.sh', 'cmds/cmds.sh']) {
    const r = rig(), o = r.run(f, 'tg', '--from', '111', 'ds app status'), net = r.net();
    assert.equal(o.status, 0, o.stderr); assert.deepEqual(net.map((n) => n.b.text), want);
    assert.ok(net.every((n) => n.b.chat_id === '111' && n.u.endsWith('/sendMessage')));
    assert.match(o.stdout, /^Wing 켜짐 · /);
    const all = o.stdout + o.stderr + r.log() + JSON.stringify(net.map((n) => n.b));
    assert.ok(!all.includes(REAL)); assert.ok(!all.includes('made-up-token'));
    for (const v of want.filter((x) => x.startsWith('pw'))) assert.ok(!(o.stdout + o.stderr + r.log()).includes(v));
  }
});

test('허용되지 않은 사람: 답 0 · 말풍선 0 (대화방 설정이 남의 것이어도)', () => {
  for (const f of ['ds.sh', 'cmds/cmds.sh']) { const r = rig(), o = r.run(f, 'tg', '--from', '222', 'ds app status'); assert.equal(o.status, 5); assert.equal(o.stdout, ''); assert.deepEqual(r.net(), []); }
  const r = rig({ chat: '222' }), o = r.run('ds.sh', 'on-behalf'); assert.equal(o.status, 2);
  r.env.SIM_DS_TG = '1'; const s = r.run('ds.sh', 'app', 'status'); // 물어본 사람을 모르고 대화방도 허용 밖
  assert.match(s.stdout, new RegExp(`말풍선 0/${want.length}`)); assert.deepEqual(r.net(), []);
});

test('못 보내면 그렇다고 답하고 값은 글로 새지 않는다', () => {
  const r = rig({ status: 403 }), o = r.run('ds.sh', 'tg', '--from', '111', 'ds app status');
  assert.match(o.stdout, new RegExp(`⚠ 값 말풍선을 다 못 보냈어요 \\(말풍선 0/${want.length}\\)`)); assert.equal(r.net().length, 1);
  assert.ok(!o.stdout.includes('pw')); assert.ok(!(o.stdout + o.stderr + r.log()).includes('made-up-token'));
});
