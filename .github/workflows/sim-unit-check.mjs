// M0-1214-F · 설계심 단위 시험을 돌리고 판정한다. CI 와 손이 같은 줄을 쓴다: cd sim && npm run test:unit
// 초록 = 모든 시험 파일이 끝까지 돌았고 · 돈 수가 바닥 값 이상이고 · 목록 밖의 빨강과 건너뜀이 없다.
// 화면 글(spec)을 읽지 않고 node 가 주는 시험 기록을 읽는다. 이 파일이 그 기록을 받아 적는 reporter 도 겸한다.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const GLOB = '**/*.test.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));

export default async function* reporter(source) {
  for await (const { type, data: d } of source) {
    if (!['test:pass', 'test:fail', 'test:summary'].includes(type)) continue;
    const { name, file, skip, todo, counts } = d;
    yield `${JSON.stringify({ type, name, file, skip, todo, counts, why: d.details?.error?.failureType })}\n`;
  }
}

const readList = (f) => fs.readFileSync(f, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));

/** 시험 기록 → 빨강 까닭(problems) · 경고(warnings) · 돈 수(ran). 하나라도 읽지 못하면 빨강 쪽으로 둔다. */
export function judge({ events, files, code, timedOut, floor, knownRed, knownSkip, rel }) {
  const problems = [];
  const warnings = [];
  const id = (e) => `${e.file ? rel(e.file) : '?'} :: ${e.name}`;
  if (timedOut) problems.push(`시간 상한 ${timedOut}초를 넘겨 끊었다`);

  // 파일이 끝까지 돌면 그 파일의 summary 가 온다. 중간에 끝남(process.exit) · 시험 0개 · 죽음이면 오지 않는다.
  const finished = new Set(events.filter((e) => e.type === 'test:summary' && e.file).map((e) => rel(e.file)));
  for (const f of files) if (!finished.has(f)) problems.push(`${f} :: 시험이 없거나 끝까지 돌지 않았다`);

  // 윗줄 시험은 안쪽이 빨강이면 따라 빨강이 된다(subtestsFailed). 안쪽에서 이미 센다.
  const off = (e) => (e.skip !== undefined && e.skip !== false) || (e.todo !== undefined && e.todo !== false);
  const reds = events.filter((e) => e.type === 'test:fail' && e.why !== 'subtestsFailed' && !off(e));
  const left = [...knownRed]; // 목록 한 줄은 빨강 하나만 봐준다
  for (const e of reds) {
    const at = e.why === 'testCodeFailure' ? left.indexOf(id(e)) : -1;
    if (at >= 0) { left.splice(at, 1); warnings.push(`알려진 빨강 · ${id(e)}`); } else problems.push(`빨강 · ${id(e)}`);
  }
  for (const e of events.filter((x) => x.type !== 'test:summary' && off(x))) {
    if (knownSkip.includes(id(e))) warnings.push(`알려진 건너뜀 · ${id(e)}`);
    else problems.push(`목록에 없는 건너뜀(skip · todo) · ${id(e)}`);
  }

  const total = events.find((e) => e.type === 'test:summary' && !e.file)?.counts;
  const ran = total ? total.passed + total.failed : 0;
  if (!total) problems.push('전체 합계가 없다(시험 돌리기가 중간에 끝났다)');
  if (ran === 0) problems.push('돈 시험이 0개');
  if (!Number.isInteger(floor) || floor < 1) problems.push('바닥 값을 읽지 못했다');
  else if (ran < floor) problems.push(`돈 시험 ${ran}개 < 바닥 값 ${floor}개`);
  else if (ran > floor) warnings.push(`돈 시험 ${ran}개 > 바닥 값 ${floor}개 · sim-unit-floor.txt 를 ${ran} 으로 올려 주세요`);
  if (code !== 0 && reds.length === 0 && !problems.length) problems.push(`빨강은 없는데 종료 코드가 ${code}`);
  return { problems, warnings, ran };
}

async function main() {
  const cwd = fs.realpathSync(process.cwd());
  const lists = process.env.SIM_UNIT_LISTS || HERE;
  const limit = Number(process.env.SIM_UNIT_LIMIT_SEC || 300);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-unit-'));
  const log = path.join(tmp, 'events.jsonl');
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT; // 시험 안에서 불려도 바깥 시험과 섞이지 않게
  // 제 무리(detached)로 띄워야 멈춘 시험 파일까지 한 번에 끊는다.
  const child = spawn(process.execPath, ['--test',
    '--test-reporter=spec', '--test-reporter-destination=stdout',
    `--test-reporter=${fileURLToPath(import.meta.url)}`, `--test-reporter-destination=${log}`, GLOB],
  { cwd, env, detached: true, stdio: ['ignore', 'inherit', 'inherit'] });
  const killAll = () => { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* 이미 끝남 */ } };
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { killAll(); process.exit(1); });
  let timedOut = 0;
  const timer = setTimeout(() => { timedOut = limit; killAll(); }, limit * 1000);
  const code = await new Promise((done) => { child.on('exit', (c) => done(c)); child.on('error', () => done(null)); });
  clearTimeout(timer);

  const text = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '';
  fs.rmSync(tmp, { recursive: true, force: true });
  // 끊긴 판은 마지막 줄이 잘려 있을 수 있다. 버려도 합계 · summary 가 없어 빨강이다.
  const events = text.split('\n').flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const files = fs.globSync(GLOB, { cwd, exclude: (f) => path.basename(String(f)) === 'node_modules' });
  const floorLines = readList(path.join(lists, 'sim-unit-floor.txt'));
  const { problems, warnings, ran } = judge({
    events, files, code, timedOut,
    floor: floorLines.length === 1 ? Number(floorLines[0]) : NaN,
    knownRed: readList(path.join(lists, 'sim-unit-known-red.txt')),
    knownSkip: readList(path.join(lists, 'sim-unit-known-skip.txt')),
    rel: (f) => path.relative(cwd, f),
  });
  const line = (kind, s) => console.log(`::${kind} title=sim-unit::${s.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A')}`);
  for (const w of warnings) line('warning', w);
  for (const p of problems) line('error', p);
  console.log(`sim-unit ${problems.length ? '빨강' : '초록'} · 파일 ${files.length}개 · 돈 시험 ${ran}개 · 바닥 값 ${floorLines[0]} · 문제 ${problems.length}건`);
  process.exitCode = problems.length ? 1 : 0;
}

if (import.meta.main) await main(); // reporter 로 불릴 때는 돌지 않는다
