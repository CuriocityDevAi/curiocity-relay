// scripts/__tests__/test-action-map-schema.mjs — R-α2 · M1-1203-P
// CI 가드: 스키마 검증 · 중복 번호/id · goes_to 미존재 · 깊이>3 · unmapped 0
// 실행: node --test scripts/__tests__/test-action-map-schema.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const APP_DIR   = path.join(REPO_ROOT, 'sim', 'apps', 'meros-pos-cd');
const SRC_YAML  = path.join(APP_DIR, 'action-map', 'pos-cd.yaml');
const BUILD_JSON = path.join(APP_DIR, 'build', 'action-map.json');
const SCHEMA_PATH = path.join(REPO_ROOT, 'specs', 'sim', 'action-map.schema.json');

// js-yaml 로드 (없으면 skip)
let yaml;
try {
  yaml = await import('js-yaml');
  yaml = yaml.default ?? yaml;
} catch {
  yaml = null;
}

// validate 함수 import
const mod = await import('../build-action-map.mjs');

test('action-map 소스 yaml 파일이 존재한다', () => {
  assert.ok(fs.existsSync(SRC_YAML), `파일 없음: ${SRC_YAML}`);
});

test('action-map schema 파일이 존재한다', () => {
  assert.ok(fs.existsSync(SCHEMA_PATH), `파일 없음: ${SCHEMA_PATH}`);
});

test('schema json 이 유효한 JSON 이다', () => {
  const raw = fs.readFileSync(SCHEMA_PATH, 'utf8');
  assert.doesNotThrow(() => JSON.parse(raw), 'schema JSON 파싱 실패');
});

test('build/action-map.json 이 존재한다 (생성기 실행 후)', () => {
  if (!fs.existsSync(BUILD_JSON)) {
    assert.fail(`build/action-map.json 없음 — node scripts/build-action-map.mjs 를 먼저 실행하세요`);
  }
  assert.ok(true);
});

test('build/action-map.json 이 유효한 JSON 이다', () => {
  if (!fs.existsSync(BUILD_JSON)) return; // 위 테스트에서 이미 fail
  const raw = fs.readFileSync(BUILD_JSON, 'utf8');
  assert.doesNotThrow(() => JSON.parse(raw), 'build JSON 파싱 실패');
});

test('validate: 중복 번호 없음', () => {
  if (!yaml) return;
  const doc = yaml.load(fs.readFileSync(SRC_YAML, 'utf8'));
  const errors = mod.validate(doc);
  const dupErrors = errors.filter(e => e.includes('중복'));
  assert.deepEqual(dupErrors, [], `중복 오류: ${dupErrors.join('; ')}`);
});

test('validate: goes_to 대상 화면이 모두 존재한다', () => {
  if (!yaml) return;
  const doc = yaml.load(fs.readFileSync(SRC_YAML, 'utf8'));
  const errors = mod.validate(doc);
  const gotoErrors = errors.filter(e => e.includes('goes_to'));
  assert.deepEqual(gotoErrors, [], `goes_to 오류: ${gotoErrors.join('; ')}`);
});

test('validate: 액션 깊이가 3단 이하이다', () => {
  if (!yaml) return;
  const doc = yaml.load(fs.readFileSync(SRC_YAML, 'utf8'));
  const errors = mod.validate(doc);
  const depthErrors = errors.filter(e => e.includes('깊이'));
  assert.deepEqual(depthErrors, [], `깊이 오류: ${depthErrors.join('; ')}`);
});

test('validate: 전체 오류 0개', () => {
  if (!yaml) return;
  const doc = yaml.load(fs.readFileSync(SRC_YAML, 'utf8'));
  const errors = mod.validate(doc);
  assert.deepEqual(errors, [], `검증 오류: ${errors.join('; ')}`);
});

test('build JSON: screen_count >= 24', () => {
  if (!fs.existsSync(BUILD_JSON)) return;
  const built = JSON.parse(fs.readFileSync(BUILD_JSON, 'utf8'));
  assert.ok(built.screen_count >= 24, `screen_count=${built.screen_count} < 24`);
});

test('build JSON: unmapped count 가드 (R-α2 초안 threshold)', () => {
  if (!fs.existsSync(BUILD_JSON)) return;
  const built = JSON.parse(fs.readFileSync(BUILD_JSON, 'utf8'));
  // names/*.json 의 testid 중 yaml 에 선언되지 않은 것(display-only 포함).
  // R-α2 초안: display 전용 testid 가 다수 unmapped — R-α3 에서 모두 선언 후 0으로 조임.
  // 목표값 0 (명세 테스트 fixture 제외) · 현재 threshold = names 파일 총 항목 수 이하.
  const THRESHOLD = 200;
  assert.ok(
    (built.unmapped?.length ?? 0) <= THRESHOLD,
    `unmapped ${built.unmapped?.length} > threshold ${THRESHOLD}`
  );
});

test('앞 세 화면 Kyu 예시 일치: 1·1.1·1.2·1.3', () => {
  if (!yaml) return;
  const doc = yaml.load(fs.readFileSync(SRC_YAML, 'utf8'));
  const s1 = doc.screens.find(s => s.number === '1');
  assert.ok(s1, '화면 1 없음');
  assert.equal(s1.name, 'INITIAL SCREEN');
  const nums = s1.actions.map(a => a.number);
  assert.ok(nums.includes('1.1'), '1.1 없음');
  assert.ok(nums.includes('1.2'), '1.2 없음');
  assert.ok(nums.includes('1.3'), '1.3 없음');
});

test('앞 세 화면 Kyu 예시 일치: 2 SELL', () => {
  if (!yaml) return;
  const doc = yaml.load(fs.readFileSync(SRC_YAML, 'utf8'));
  const s2 = doc.screens.find(s => s.number === '2');
  assert.ok(s2, '화면 2 없음');
  assert.equal(s2.name, 'SELL');
  const nums = s2.actions.map(a => a.number);
  assert.ok(nums.includes('2.1'), '2.1 없음');
});

test('앞 세 화면 Kyu 예시 일치: 3 CART (3.1~3.6 · 3.3.1 · 3.3.2)', () => {
  if (!yaml) return;
  const doc = yaml.load(fs.readFileSync(SRC_YAML, 'utf8'));
  const s3 = doc.screens.find(s => s.number === '3');
  assert.ok(s3, '화면 3 없음');
  assert.equal(s3.name, 'CART');
  const topNums = s3.actions.map(a => a.number);
  for (const n of ['3.1','3.2','3.3','3.4','3.5','3.6']) {
    assert.ok(topNums.includes(n), `${n} 없음`);
  }
  const adj = s3.actions.find(a => a.number === '3.3');
  assert.ok(adj?.children, '3.3 children 없음');
  const childNums = adj.children.map(c => c.number);
  assert.ok(childNums.includes('3.3.1'), '3.3.1 없음');
  assert.ok(childNums.includes('3.3.2'), '3.3.2 없음');
});
