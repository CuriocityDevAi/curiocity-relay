// scripts/__tests__/sim-trace-to-playwright.test.mjs — M0-1207-K
// sim-trace-to-playwright.mjs R3 단위 테스트.
// 실행: node --test scripts/__tests__/sim-trace-to-playwright.test.mjs

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES = path.join(__dirname, 'fixtures', 'sim-expected-r3');

const { generate, loadExpected } = await import('../sim-trace-to-playwright.mjs');

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'sim-r3-'));
}

// ── payment_mode 가드 ─────────────────────────────────────────────────────────

describe('payment_mode 가드', () => {
  test('sandbox 는 허용됨', () => {
    const result = loadExpected(path.join(FIXTURES, 'expected-sandbox.json'));
    assert.equal(result.paymentMode, 'sandbox');
  });

  test('live 는 오류를 던진다', () => {
    assert.throws(
      () => loadExpected(path.join(FIXTURES, 'expected-live.json')),
      /payment_mode="live"/
    );
  });

  test('expectedPath 없으면 null 반환 (회귀 없음)', () => {
    assert.equal(loadExpected(undefined), null);
    assert.equal(loadExpected(null), null);
  });
});

// ── --expected 없음 → 기존 출력과 동일 (회귀 없음) ──────────────────────────

describe('옵션 없음 회귀', () => {
  test('--expected 없이 생성한 대본에 toHaveText·toHaveCount 없음 · step 블록 존재', async () => {
    const outDir = tmpDir();
    const { specPath } = await generate({
      pathId: 'regression-test',
      tracePath: path.join(FIXTURES, 'trace.jsonl'),
      outDir,
    });
    const content = fs.readFileSync(specPath, 'utf8');
    assert.ok(!content.includes('toHaveText'), 'toHaveText 없어야 함');
    assert.ok(!content.includes('toHaveCount'), 'toHaveCount 없어야 함');
    // waitShellReady 가 toBeVisible 을 쓰므로 단계별 단언용 expect(locator) 패턴만 확인
    assert.ok(!content.includes("expect(page.frameLocator"), 'step 단언 없어야 함');
    assert.ok(content.includes('#1 ·'), 'step 블록 존재해야 함');
    fs.rmSync(outDir, { recursive: true, force: true });
  });

  test('--expected 없이 생성한 대본이 main 스냅샷과 바이트 단위 동일', async () => {
    const outDir = tmpDir();
    const { specPath } = await generate({
      pathId: 'fixture',
      tracePath: path.join(FIXTURES, 'trace.jsonl'),
      outDir,
    });
    const raw = fs.readFileSync(specPath, 'utf8');
    // trace_source 줄은 절대경로 포함 → 비교 전 정규화
    const normalize = s => s.replace(/^\/\/ trace_source:.+$/m, '// trace_source: <TRACE>');
    const actual = normalize(raw);
    const snap = fs.readFileSync(path.join(FIXTURES, 'no-expected.snap'), 'utf8');
    assert.equal(actual, snap, 'main 스냅샷과 바이트 불일치 — sandboxLine 빈 줄 버그 등 회귀 가능성');
    fs.rmSync(outDir, { recursive: true, force: true });
  });
});

// ── 4종 assert_type 스냅샷 ────────────────────────────────────────────────────

describe('4종 assert_type 생성', () => {
  let content;

  test('setup: --expected 로 대본 생성', async () => {
    const outDir = tmpDir();
    const { specPath } = await generate({
      pathId: 'assert-types-test',
      tracePath: path.join(FIXTURES, 'trace.jsonl'),
      outDir,
      expectedPath: path.join(FIXTURES, 'expected-sandbox.json'),
    });
    content = fs.readFileSync(specPath, 'utf8');
    fs.rmSync(outDir, { recursive: true, force: true });
  });

  test('exact → toHaveText(string literal)', () => {
    assert.ok(content.includes("toHaveText('Rp 25.000')"), `expected toHaveText('Rp 25.000') in:\n${content}`);
  });

  test('regex → toHaveText(new RegExp(...))', () => {
    assert.ok(content.includes('toHaveText(new RegExp('), `expected toHaveText(new RegExp() in:\n${content}`);
  });

  test('truthy → toBeVisible()', () => {
    assert.ok(content.includes('.toBeVisible()'), `expected .toBeVisible() in:\n${content}`);
  });

  test('absent → toHaveCount(0)', () => {
    assert.ok(content.includes('.toHaveCount(0)'), `expected .toHaveCount(0) in:\n${content}`);
  });
});

// ── sandbox 주석 ─────────────────────────────────────────────────────────────

test('payment_mode sandbox 면 대본 머리에 Xendit 주석 삽입', async () => {
  const outDir = tmpDir();
  const { specPath } = await generate({
    pathId: 'sandbox-comment-test',
    tracePath: path.join(FIXTURES, 'trace.jsonl'),
    outDir,
    expectedPath: path.join(FIXTURES, 'expected-sandbox.json'),
  });
  const content = fs.readFileSync(specPath, 'utf8');
  assert.ok(content.includes('Xendit 테스트 모드'), `sandbox 주석 없음:\n${content.slice(0, 400)}`);
  fs.rmSync(outDir, { recursive: true, force: true });
});

// ── trace 에 없는 step 경고 ────────────────────────────────────────────────

test('expected step 이 trace 에 없으면 경고 출력 · 단언 건너뜀', async () => {
  const outDir = tmpDir();
  const warnings = [];
  const origWarn = console.warn;
  console.warn = (...args) => warnings.push(args.join(' '));
  try {
    const { specPath } = await generate({
      pathId: 'missing-step-test',
      tracePath: path.join(FIXTURES, 'trace.jsonl'),
      outDir,
      expectedPath: path.join(FIXTURES, 'expected-missing-step.json'),
    });
    const content = fs.readFileSync(specPath, 'utf8');
    assert.ok(
      warnings.some(w => w.includes('step #99') && w.includes('trace 에 없음')),
      `경고 메시지 없음. warnings: ${JSON.stringify(warnings)}`
    );
    assert.ok(!content.includes('ghost-element'), 'ghost 단언이 대본에 들어가면 안 됨');
  } finally {
    console.warn = origWarn;
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});

// ── app 값 → frameLocator 반영 ────────────────────────────────────────────

test('expected step 의 app 값이 frameLocator 에 반영됨', async () => {
  const outDir = tmpDir();
  const { specPath } = await generate({
    pathId: 'app-frame-test',
    tracePath: path.join(FIXTURES, 'trace.jsonl'),
    outDir,
    expectedPath: path.join(FIXTURES, 'expected-sandbox.json'),
  });
  const content = fs.readFileSync(specPath, 'utf8');
  assert.ok(content.includes("iframe#frame-cd"), `cd 프레임 로케이터 없음:\n${content}`);
  assert.ok(content.includes("iframe#frame-pos"), `pos 프레임 로케이터 없음:\n${content}`);
  fs.rmSync(outDir, { recursive: true, force: true });
});
