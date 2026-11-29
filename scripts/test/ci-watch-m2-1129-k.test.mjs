// scripts/test/ci-watch-m2-1129-k.test.mjs  M2-1129-K — 검색·PR표시 fixture 테스트
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

import {
  normalizePrNumber,
  extractRepoPrefix,
  searchIndex,
  buildSearchIndex,
  renderSearchResult,
} from '../ci-watch.mjs';
import { readQueueTitle } from '../watch/sources-local.mjs';
import { prDisplayStr, getRepoAbbr } from '../watch/collect-view.mjs';

// ── 1. normalizePrNumber ──────────────────────────────────────────────────────
{
  assert.equal(normalizePrNumber('313'), 313, '숫자 문자열');
  assert.equal(normalizePrNumber('#313'), 313, '# 접두');
  assert.equal(normalizePrNumber('fork#313'), 313, 'fork# 접두');
  assert.equal(normalizePrNumber('storeport#497'), 497, 'storeport# 접두');
  assert.equal(normalizePrNumber('relay#89'), 89, 'relay# 접두');
  assert.equal(normalizePrNumber('pull/313'), 313, 'pull/ 패턴');
  assert.equal(normalizePrNumber('abc'), null, '숫자 아님');
  assert.equal(normalizePrNumber(null), null, 'null');
}

// ── 2. extractRepoPrefix ─────────────────────────────────────────────────────
{
  assert.equal(extractRepoPrefix('fork#313'), 'fk');
  assert.equal(extractRepoPrefix('relay#89'), 'rl');
  assert.equal(extractRepoPrefix('sp#497'), 'sp');
  assert.equal(extractRepoPrefix('313'), null);
  assert.equal(extractRepoPrefix('#313'), null);
}

// ── 3. prDisplayStr ──────────────────────────────────────────────────────────
{
  assert.equal(prDisplayStr({ number: 313, owner: 'narisolutions', repo: 'agilo-medusa-pos-fork' }), 'fork#313');
  assert.equal(prDisplayStr({ number: 497, owner: 'CuriocityDevAi', repo: 'storeport' }), 'sp#497');
  assert.equal(prDisplayStr({ number: 89, repo: 'curiocity-relay' }), 'relay#89');
  assert.equal(prDisplayStr(null), '');
  assert.equal(prDisplayStr({ number: null }), '');
}

// ── 4. readQueueTitle with # heading ─────────────────────────────────────────
{
  const tmpDir = join(tmpdir(), `m2-1129-k-test-${Date.now()}`);
  mkdirSync(tmpDir, { recursive: true });

  // # 헤딩이 있는 파일
  const f1 = join(tmpDir, 'M2-1129-K.md');
  writeFileSync(f1, `M2-1129-K
모델: sonnet
원장 대사: Kyu 11-29 20:58 원문 — "이런건 첨부 ci-watch..."

# ci-watch — 검색(키워드 → 관련 프롬프트/PR) + 진행 줄에 PR 번호 표시

## [REQ]
1. PR 번호를 화면에
`);
  const title1 = readQueueTitle(f1);
  assert.equal(title1, 'ci-watch — 검색(키워드 → 관련 프롬프트/PR) + 진행 줄에 PR 번호 표시', '# 헤딩 우선');

  // # 헤딩 없는 파일 → 원장 대사 폴백
  const f2 = join(tmpDir, 'M2-1129-X.md');
  writeFileSync(f2, `M2-1129-X
원장 대사: Kyu 11-29 20:00 원문 — "어떤 작업"

[REQ]
무언가 해라.
`);
  const title2 = readQueueTitle(f2);
  assert.ok(title2 && title2.length > 0, '원장 대사 폴백');

  rmSync(tmpDir, { recursive: true });
}

// ── 5. searchIndex ──────────────────────────────────────────────────────────
{
  // fixture index (buildSearchIndex 없이 직접 구성)
  const mockIndex = [
    {
      id: 'M3-1129-K',
      hub: 'm3',
      role: '만듦',
      prs: [{ abbr: 'fk', number: 313 }],
      title: 'fork PR 313 작업',
      reportFirstLine: 'PASS',
      claimState: 'done',
      body: 'fork#313 에 대한 작업',
    },
    {
      id: 'R0-1129-W',
      hub: 'r0',
      role: '리뷰',
      prs: [{ abbr: 'fk', number: 313 }],
      title: '리뷰 fork#313',
      reportFirstLine: 'APPROVE',
      claimState: 'done',
      body: 'fork#313 리뷰',
    },
    {
      id: 'M1-1129-I',
      hub: 'm1',
      role: '만듦',
      prs: [{ abbr: 'sp', number: 497 }],
      title: 'Checkout 버튼 투명 버그',
      reportFirstLine: 'PASS',
      claimState: 'done',
      body: 'Checkout 버튼이 있는 화면이 투명이 되어버려서',
    },
    {
      id: 'M2-1129-A',
      hub: 'm2',
      role: '만듦',
      prs: [],
      title: '어떤 다른 작업',
      reportFirstLine: null,
      claimState: 'started',
      body: '관련 없는 내용',
    },
  ];

  // ④ 검색 1: "313" → M3-1129-K + R0-1129-W (PR 번호 매칭)
  const r1 = searchIndex('313', mockIndex);
  assert.ok(r1.length >= 2, `313 검색: ${r1.length}건`);
  assert.ok(r1.some(x => x.entry.id === 'M3-1129-K'), 'M3-1129-K 포함');
  assert.ok(r1.some(x => x.entry.id === 'R0-1129-W'), 'R0-1129-W 포함');

  // ④ 검색 2: 화면에 있는 ID → 하이라이트 (정확 매칭)
  const r2 = searchIndex('M1-1129-I', mockIndex);
  assert.ok(r2.length >= 1, 'ID 검색');
  assert.equal(r2[0].entry.id, 'M1-1129-I', '정확 ID 매칭');
  assert.equal(r2[0].matchType, 'exact', 'matchType=exact');

  // ④ 검색 3: 없는 키워드 → "없음"
  const r3 = searchIndex('xyznothing123', mockIndex);
  assert.equal(r3.length, 0, '없는 키워드 → 0건');

  // ④ 검색 4: 키워드 "투명" → M1-1129-I
  const r4 = searchIndex('투명', mockIndex);
  assert.ok(r4.some(x => x.entry.id === 'M1-1129-I'), '키워드 투명 → M1-1129-I');

  // fork#313 (prefix + number)
  const r5 = searchIndex('fork#313', mockIndex);
  assert.ok(r5.length >= 2, 'fork#313 검색');
}

// ── 6. renderSearchResult ────────────────────────────────────────────────────
{
  const r = {
    entry: {
      id: 'M3-1129-K',
      hub: 'm3',
      role: '만듦',
      prs: [{ abbr: 'fk', number: 313 }],
      title: 'fork PR 313 작업',
      reportFirstLine: 'PASS',
      claimState: 'done',
    },
    matchType: 'pr',
  };
  const line = renderSearchResult(r);
  // ANSI 제거 후 확인
  const plain = line.replace(/\x1b\[[0-9;]*m/g, '');
  assert.ok(plain.includes('M3-1129-K'), 'ID 포함');
  assert.ok(plain.includes('fork#313'), 'PR 포함');
  assert.ok(plain.includes('fork PR 313 작업'), '제목 포함');
}

console.log('[ci-watch-m2-1129-k.test] 모두 통과');
