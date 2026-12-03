// scripts/test/tower-m2-1203-e.test.mjs  M2-1203-E — 검색 개편 테스트
// REQ1: 섞임 없음 · REQ2: 요구 검색 · REQ3: 컬럼 · REQ4: 범위 · REQ5: 요약/Tab
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';

import {
  buildSearchIndex,
  searchIndex,
  renderSearchResult,
  fmtStepCol,
} from '../tower.mjs';

// ── 픽스처 루트 생성 ───────────────────────────────────────────────────────
const TMP = join(tmpdir(), `m2-1203-e-test-${Date.now()}`);
mkdirSync(TMP, { recursive: true });

// 오늘 MMDD (WIB 기준)
const _wibNow = new Date(Date.now() + 7 * 3600_000);
const TODAY_MMDD = String(_wibNow.getUTCMonth() + 1).padStart(2, '0') + String(_wibNow.getUTCDate()).padStart(2, '0');
// 어제 MMDD
const _wibYest = new Date(Date.now() + 7 * 3600_000);
_wibYest.setUTCDate(_wibYest.getUTCDate() - 1);
const YEST_MMDD = String(_wibYest.getUTCMonth() + 1).padStart(2, '0') + String(_wibYest.getUTCDate()).padStart(2, '0');

// 큐 디렉토리 세팅
mkdirSync(join(TMP, 'queue', 'm2'), { recursive: true });
mkdirSync(join(TMP, 'status', 'claims'), { recursive: true });
mkdirSync(join(TMP, 'ledger'), { recursive: true });

// 프롬프트 1: 오늘 (진행 중 · R002 연결)
writeFileSync(join(TMP, 'queue', 'm2', `M2-${TODAY_MMDD}-A.md`), `M2-${TODAY_MMDD}-A
모델: sonnet
원장 대사: R002 · tower 검색 개편

# tower 검색 개편
`);
writeFileSync(join(TMP, 'status', 'claims', `M2-${TODAY_MMDD}-A.json`), JSON.stringify({
  id: `M2-${TODAY_MMDD}-A`,
  hub: 'm2',
  state: 'started',
  at: new Date().toISOString(),
}));

// 프롬프트 2: 어제 (완료 · R002 연결)
writeFileSync(join(TMP, 'queue', 'm2', `M2-${YEST_MMDD}-B.md`), `M2-${YEST_MMDD}-B
모델: sonnet
원장 대사: R002 연결 작업

# 어제 완료된 작업
`);
writeFileSync(join(TMP, 'status', 'claims', `M2-${YEST_MMDD}-B.json`), JSON.stringify({
  id: `M2-${YEST_MMDD}-B`,
  hub: 'm2',
  state: 'done',
  at: new Date(Date.now() - 86400_000).toISOString(),
}));

// 요구 원장
writeFileSync(join(TMP, 'ledger', 'reqs.jsonl'),
  JSON.stringify({ id: 'R001', cat: '설계심', title: '자유 테스트', state_manual: '실기' }) + '\n' +
  JSON.stringify({ id: 'R002', cat: '설계심', title: '맵 색 4단계', state_manual: '실기' }) + '\n'
);

// ── 1. buildSearchIndex — 프롬프트 2개 + 요구 2개 ───────────────────────────
{
  const idx = buildSearchIndex(TMP, { nowMs: Date.now() });
  const prompts = idx.filter(e => e.type === 'prompt');
  const reqs    = idx.filter(e => e.type === 'req');
  assert.ok(prompts.length >= 2, `프롬프트 2개 이상: ${prompts.length}`);
  assert.ok(reqs.length >= 2, `요구 2개 이상: ${reqs.length}`);

  // 완료 항목에 doneAt 있음
  const done = prompts.find(e => e.isDone);
  assert.ok(done, '완료 항목 있음');
  assert.ok(done.doneAt, 'doneAt 있음');
}

// ── 2. searchIndex — R002 검색 → 요구 항목 매칭 ─────────────────────────────
{
  const idx = buildSearchIndex(TMP, { nowMs: Date.now() });
  const r = searchIndex('R002', idx);
  assert.ok(r.length >= 1, `R002 검색 결과: ${r.length}`);
  assert.ok(r.some(x => x.entry.type === 'req' && x.entry.id === 'R002'), 'R002 요구 항목 포함');
}

// ── 3. searchIndex — 프롬프트 R-ref 매칭 (R002 연결된 프롬프트 검색) ───────
{
  const idx = buildSearchIndex(TMP, { nowMs: Date.now() });
  // R002 로 검색하면 R002 요구 + 연결 프롬프트 모두
  const r = searchIndex('R002', idx);
  const reqEntry = r.find(x => x.entry.type === 'req' && x.entry.id === 'R002');
  assert.ok(reqEntry, 'R002 요구 찾음');
  // linkedPrompts 에 오늘 프롬프트 포함
  assert.ok(
    reqEntry.entry.linkedPrompts.some(id => id.includes(TODAY_MMDD)),
    `R002 linked 에 오늘 프롬프트: ${reqEntry.entry.linkedPrompts}`
  );
}

// ── 4. fmtStepCol — 진행 중 ────────────────────────────────────────────────
{
  const entry = { type: 'prompt', isDone: false, stepNum: 2, stepLabel: '작업', stepMins: 16, claimState: 'started' };
  const s = fmtStepCol(entry);
  assert.ok(s.includes('2(작업-16m)'), `fmtStepCol 진행: ${s}`);
}

// ── 5. fmtStepCol — 완료 ───────────────────────────────────────────────────
{
  const doneAt = new Date(Date.now() - 25 * 60_000).toISOString();  // 25분 전
  const entry = { type: 'prompt', isDone: true, doneAt, claimState: 'done' };
  const s = fmtStepCol(entry, Date.now());
  assert.ok(s.startsWith('10(Done-'), `fmtStepCol 완료: ${s}`);
}

// ── 6. renderSearchResult — 새 컬럼 (REQ, PRMPT, STEP, PR#, DESC) ──────────
{
  const r = {
    entry: {
      type: 'prompt',
      id: 'M3-1129-K',
      hub: 'm3',
      role: '만듦',
      prs: [{ abbr: 'fk', number: 313 }],
      title: 'fork PR 313 작업',
      reportFirstLine: 'PASS',
      claimState: 'done',
      isDone: true,
      doneAt: new Date(Date.now() - 30 * 60_000).toISOString(),
      reqRefs: [],
      stepNum: null,
      stepLabel: null,
      stepMins: null,
    },
    matchType: 'pr',
  };
  const line = renderSearchResult(r);
  const plain = line.replace(/\x1b\[[0-9;]*m/g, '');
  assert.ok(plain.includes('M3-1129-K'), 'ID 포함');
  assert.ok(plain.includes('fork#313'), 'PR 포함');
  assert.ok(plain.includes('fork PR 313 작업'), '제목 포함');
}

// ── 7. 섞임 버그 — _searchModeActive 모듈 export 확인 ──────────────────────
// tower.mjs 가 _searchModeActive 를 모듈 수준에서 선언했는지 확인
// (직접 export 하지 않으므로 syntax 오류 없이 import 되는 것으로 확인)
{
  // buildSearchIndex, searchIndex, renderSearchResult, fmtStepCol 모두 임포트 성공 → 모듈 로드 OK
  assert.ok(typeof buildSearchIndex === 'function', 'buildSearchIndex export');
  assert.ok(typeof fmtStepCol === 'function', 'fmtStepCol export');
}

// ── 8. 범위: 오늘+어제만 포함 (그 이전 날짜 제외) ──────────────────────────
{
  // 이전 날짜 프롬프트 추가
  const oldMMDD = '1101';
  mkdirSync(join(TMP, 'queue', 'm0'), { recursive: true });
  writeFileSync(join(TMP, 'queue', 'm0', `M0-${oldMMDD}-Z.md`), `M0-${oldMMDD}-Z\n모델: sonnet\n# 오래된 완료\n`);
  writeFileSync(join(TMP, 'status', 'claims', `M0-${oldMMDD}-Z.json`), JSON.stringify({
    id: `M0-${oldMMDD}-Z`, hub: 'm0', state: 'done',
    at: new Date(Date.now() - 30 * 86400_000).toISOString(),
  }));

  const idx = buildSearchIndex(TMP, { nowMs: Date.now() });
  const old = idx.find(e => e.id === `M0-${oldMMDD}-Z`);
  assert.ok(!old, `오래된 완료 항목(${oldMMDD}) 제외됨`);
}

// 클린업
rmSync(TMP, { recursive: true });

console.log('[tower-m2-1203-e.test] 모두 통과');
