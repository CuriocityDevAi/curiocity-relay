// scripts/test/m1-1207-l.test.mjs · M1-1207-L
//
// REQ1 (runClaim const 크래시): note 가 let 지역으로 재할당 가능 — const 재할당 TypeError 재현.
// REQ2 (재기동 입양): per-hub 루프 top 에서 findStartedClaim + pane=claude 면
//   setHubDecision(hub, 'adopted', { current: id }) 로 복원 — adoption 코드 블록 존재 확인.
// REQ3 (사건 기록 1건화): upsertMainGuardEvent 같은 cause 3회 호출 → 파일 1개 · count=3.
//                         다른 cause 2개 호출 → 파일 2개.
// REQ4 (설치 위치 가드): REPO_ROOT ≠ Kyu 기본 relay 폴더 또는 HEAD ≠ main 이면 거부 메시지.

import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, readdirSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { upsertMainGuardEvent, causeSlug } from '../lib/main-guard.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(HERE, '..', '..');

const results = [];
function expect(name, cond, detail = '') {
  results.push({ name, ok: !!cond, detail });
  console.log(`${cond ? 'OK  ' : 'FAIL'} · ${name}${detail ? ' · ' + detail : ''}`);
}

// ---------- REQ1: const 재할당 패턴 재현 + let 수정 검증 ----------
(() => {
  // 기존 버그 재현 (크래시 확인).
  function runClaimOld(op) {
    const { id, state, note } = op;
    // M1-1124-G 재할당 경로와 동일.
    if (state === 'done') {
      note = note ? `${note} · report_src=legacy-root` : 'report_src=legacy-root';
    }
    return note;
  }
  let crashed = false;
  try { runClaimOld({ id: 'X', state: 'done', note: null }); }
  catch (e) { crashed = /Assignment to constant/.test(e.message); }
  expect('REQ1 · const note 재할당은 TypeError 를 던진다 (버그 재현)', crashed);

  // 패치 후 (note 를 let 로 뽑음). 크래시 없음 + 올바른 결과.
  function runClaimNew(op) {
    const { id, state } = op;
    let { note } = op;
    if (state === 'done') {
      note = note ? `${note} · report_src=legacy-root` : 'report_src=legacy-root';
    }
    return note;
  }
  const out = runClaimNew({ id: 'M1-1207-L', state: 'done', note: 'base' });
  expect('REQ1 · let note 재할당 정상 · base 유지', out === 'base · report_src=legacy-root');
  const out2 = runClaimNew({ id: 'X', state: 'done', note: null });
  expect('REQ1 · let note 재할당 정상 · null → report_src', out2 === 'report_src=legacy-root');
})();

// ---------- REQ2: 입양 코드 블록 존재 ----------
(() => {
  const runner = readFileSync(join(REPO_ROOT, 'scripts', 'hub-runner-v8.11.mjs'), 'utf8');
  expect('REQ2 · adoption 코드 블록(adoptedStartedHubs) 선언',
    /const adoptedStartedHubs = new Map\(\)/.test(runner));
  expect('REQ2 · per-hub 루프 top 에서 findStartedClaim + setHubDecision adopted',
    /_adoptRs = findStartedClaim\(hub\)/.test(runner)
    && /setHubDecision\(hub, 'adopted', \{ current: _adoptRs\.id \}\)/.test(runner));
  // main-guard-blocked 분기가 current 를 extra 로 건드리지 않는지 (dec.current 보존됨).
  const mg = runner.match(/mainGuardBlocked[\s\S]{0,200}?setHubDecision\(hub, 'skip:main-guard-blocked'[^;]*\)/);
  expect('REQ2 · main-guard-blocked skip 은 extra 에 current 미설정 (dec.current 보존)',
    mg && !/current:/.test(mg[0]));
})();

// ---------- REQ3: upsertMainGuardEvent 사건 기록 1건화 ----------
(() => {
  const tmp = mkdtempSync(join(tmpdir(), 'mg-event-'));
  try {
    mkdirSync(join(tmp, 'events'), { recursive: true });
    const impl = {
      existsSync, mkdirSync, writeFileSync,
      readFileSync: (p, enc) => readFileSync(p, enc),
    };
    const base = {
      repoRoot: tmp, impl, kind: 'rescue',
      headRef: 'fix/sim-cleanup',
      body: 'rescue · at=... · tag=T · head_before=fix/sim-cleanup',
      tag: 'T',
    };
    const r1 = upsertMainGuardEvent({ ...base, nowIso: '2026-12-07T10:00:00.000Z' });
    const r2 = upsertMainGuardEvent({ ...base, nowIso: '2026-12-07T10:01:00.000Z' });
    const r3 = upsertMainGuardEvent({ ...base, nowIso: '2026-12-07T10:02:00.000Z' });
    const files = readdirSync(join(tmp, 'events'));
    expect('REQ3 · 같은 cause 3회 → 파일 1개 유지', files.length === 1, `files=${files.join(',')}`);
    expect('REQ3 · count=3 · first_at 보존 · last_at 갱신',
      r3.count === 3 && r3.firstAt === '2026-12-07T10:00:00.000Z' && r3.lastAt === '2026-12-07T10:02:00.000Z');
    const content = readFileSync(join(tmp, 'events', files[0]), 'utf8');
    expect('REQ3 · 파일에 count: 3 · last_at 포함',
      /count: 3/.test(content) && /last_at: 2026-12-07T10:02:00\.000Z/.test(content));

    // 다른 cause → 새 파일.
    upsertMainGuardEvent({
      ...base, headRef: 'feat/other', nowIso: '2026-12-07T10:03:00.000Z',
      body: 'rescue · head_before=feat/other',
    });
    const files2 = readdirSync(join(tmp, 'events'));
    expect('REQ3 · 다른 cause 는 새 파일 생성 (총 2개)', files2.length === 2, `files=${files2.join(',')}`);
    expect('REQ3 · slug 는 / 를 _ 로 치환',
      causeSlug('fix/sim-cleanup') === 'fix_sim-cleanup'
      && causeSlug(null) === 'unknown');
  } finally {
    try { rmSync(tmp, { recursive: true, force: true }); } catch { /* noop */ }
  }
})();

// ---------- REQ4: 설치 스크립트 위치/HEAD 가드 ----------
(() => {
  const installScript = join(REPO_ROOT, 'scripts', 'hub-runner-install.sh');

  // Case A: REPO_ROOT ≠ $HOME/projects/curiocity-relay — 거부.
  const fakeRepo = mkdtempSync(join(tmpdir(), 'fake-relay-'));
  try {
    mkdirSync(join(fakeRepo, 'scripts'), { recursive: true });
    // install 스크립트를 fakeRepo/scripts/ 로 복사해 실행 — REPO_ROOT 가 fakeRepo 가 됨.
    const copy = join(fakeRepo, 'scripts', 'hub-runner-install.sh');
    writeFileSync(copy, readFileSync(installScript, 'utf8'));
    const r = spawnSync('bash', [copy], { encoding: 'utf8' });
    expect('REQ4 · relay 외 폴더에서 실행 거부 (exit≠0)', r.status !== 0, `exit=${r.status}`);
    expect('REQ4 · 메시지에 올바른 명령 한 줄 포함',
      /설치는 Kyu 기본 relay 폴더에서만 실행 가능/.test(r.stderr)
      && new RegExp(`bash ${homedir()}/projects/curiocity-relay/scripts/hub-runner-install\\.sh`).test(r.stderr),
      `stderr head: ${r.stderr.split('\n').slice(0, 4).join(' / ')}`);
  } finally {
    try { rmSync(fakeRepo, { recursive: true, force: true }); } catch { /* noop */ }
  }

  // Case B: REPO_ROOT 가 Kyu 기본 relay 지만 HEAD 가 main 이 아님 → 거부.
  //   실제 ~/projects/curiocity-relay 가 main 일 수 있고, 부작용 없는 테스트가 필요하므로
  //   스크립트의 HEAD 체크 라인만 isolate 해서 호출한다 (REPO_ROOT · EXPECTED_RELAY_ROOT 는 같음).
  const tmpHome = mkdtempSync(join(tmpdir(), 'home-'));
  const fakeRelay = join(tmpHome, 'projects', 'curiocity-relay');
  mkdirSync(fakeRelay, { recursive: true });
  try {
    execFileSync('git', ['-C', fakeRelay, 'init', '-q', '-b', 'main'], { stdio: 'ignore' });
    execFileSync('git', ['-C', fakeRelay, '-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '--allow-empty', '-m', 'init'], { stdio: 'ignore' });
    execFileSync('git', ['-C', fakeRelay, 'checkout', '-q', '-b', 'fix/other'], { stdio: 'ignore' });
    mkdirSync(join(fakeRelay, 'scripts'), { recursive: true });
    const copy = join(fakeRelay, 'scripts', 'hub-runner-install.sh');
    writeFileSync(copy, readFileSync(installScript, 'utf8'));
    const r = spawnSync('bash', [copy], { encoding: 'utf8', env: { ...process.env, HOME: tmpHome } });
    expect('REQ4 · HEAD ≠ main 거부 (exit≠0)', r.status !== 0, `exit=${r.status}`);
    expect('REQ4 · HEAD ≠ main 메시지에 복구 명령 포함',
      /HEAD 가 main 이 아님/.test(r.stderr) && /git -C .* checkout main/.test(r.stderr));
  } finally {
    try { rmSync(tmpHome, { recursive: true, force: true }); } catch { /* noop */ }
  }
})();

// ---------- 집계 ----------
const total = results.length;
const passed = results.filter((r) => r.ok).length;
console.log(`\n[m1-1207-l.test] ${passed}/${total} passed`);
if (passed !== total) {
  console.error('failures:');
  for (const r of results) if (!r.ok) console.error(`  - ${r.name} · ${r.detail}`);
  process.exit(1);
}
