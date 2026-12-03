// sim/verify/assemble-per-port.spec.mjs
// REQ 3: 두 포트 동시 조립 — 서로의 경로가 섞이지 않음을 증명
// 포트 9195 / 9295 로 assemble.mjs 를 각각 실행 → 서로 다른 디렉토리에 조립됨.

import { test, expect } from '@playwright/test';
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const ASSEMBLE = path.resolve(REPO_ROOT, 'sim/core/build/assemble.mjs');
const HOME = process.env.HOME ?? '';
const OUT_BASE = path.join(HOME, 'curiocity-live', 'sim-out');
const DIR_9195 = path.join(OUT_BASE, 'sample-toy-p9195');
const DIR_9295 = path.join(OUT_BASE, 'sample-toy-p9295');

test.afterAll(() => {
  fs.rmSync(DIR_9195, { recursive: true, force: true });
  fs.rmSync(DIR_9295, { recursive: true, force: true });
});

test('C-per-port-assemble — 포트 9195·9295 각각 별도 디렉토리에 조립', () => {
  const r1 = spawnSync(process.execPath, [ASSEMBLE, 'apps/sample-toy'], {
    cwd: REPO_ROOT,
    env: { ...process.env, SIM_PORT: '9195' },
    encoding: 'utf8',
  });
  console.log('[9195]', r1.stdout?.trimEnd().split('\n').pop());
  expect(r1.status, `assemble p9195 실패:\n${r1.stderr}`).toBe(0);

  const r2 = spawnSync(process.execPath, [ASSEMBLE, 'apps/sample-toy'], {
    cwd: REPO_ROOT,
    env: { ...process.env, SIM_PORT: '9295' },
    encoding: 'utf8',
  });
  console.log('[9295]', r2.stdout?.trimEnd().split('\n').pop());
  expect(r2.status, `assemble p9295 실패:\n${r2.stderr}`).toBe(0);

  expect(fs.existsSync(DIR_9195), 'sample-toy-p9195 디렉토리 없음').toBe(true);
  expect(fs.existsSync(DIR_9295), 'sample-toy-p9295 디렉토리 없음').toBe(true);
  expect(DIR_9195, '두 포트가 같은 경로를 가리킴').not.toBe(DIR_9295);

  // 한쪽에 마커 파일 삽입 → 다른 쪽에 없어야 함 (경로 공유 버그 감지)
  const marker = '__marker-9195.txt';
  fs.writeFileSync(path.join(DIR_9195, marker), '9195');
  expect(
    fs.existsSync(path.join(DIR_9295, marker)),
    '9295 디렉토리에 9195 마커가 존재 — 경로 공유 버그'
  ).toBe(false);
  fs.rmSync(path.join(DIR_9195, marker));

  console.log(`[per-port] p9195 → ${DIR_9195}`);
  console.log(`[per-port] p9295 → ${DIR_9295}`);
  console.log('[per-port] 경로 분리 무간섭 확인: OK');
});
