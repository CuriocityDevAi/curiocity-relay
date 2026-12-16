// M3-1217-B — 사이드바 처음 열림 규칙 · 칸 등록 함수. 실행: node --test sim/core/shell/__tests__/sidebar.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// 셸 스크립트는 모듈이 아니라 전역 함수 — 실제 파일을 그대로 올려 검사한다 (브라우저 것은 빈 흉내).
function load({ stored = null, width = 1440 } = {}) {
  const parts = [];
  const ctx = vm.createContext({
    window: { innerWidth: width, localStorage: { getItem: () => stored, setItem: () => {} } },
    document: { addEventListener: () => {} },
    registerPart: (p) => parts.push(p),
  });
  vm.runInContext(fs.readFileSync(new URL('../sidebar.js', import.meta.url), 'utf8') + '\n;globalThis.__t = { sbOpen, SIDEBAR_SECTIONS, sidebarSection };', ctx);
  return { ctx, t: ctx.__t, parts };
}

describe('사이드바 처음 열림', () => {
  const { ctx } = load();
  it('기억이 있으면 기억대로', () => {
    assert.equal(ctx.sidebarInitialOpen('1', 900), true);
    assert.equal(ctx.sidebarInitialOpen('0', 1920), false);
  });
  it('기억이 없으면 창 폭 1280 이상일 때만 열림', () => {
    assert.equal(ctx.sidebarInitialOpen(null, 1280), true);
    assert.equal(ctx.sidebarInitialOpen(null, 1279), false);
    assert.equal(ctx.sidebarInitialOpen('이상한 값', 1440), true);
  });
  it('파일을 올릴 때 localStorage · 창 폭을 읽는다', () => {
    assert.equal(load({ stored: null, width: 1024 }).t.sbOpen, false);
    assert.equal(load({ stored: '1', width: 1024 }).t.sbOpen, true);
    assert.equal(load({ stored: null, width: 1440 }).t.sbOpen, true);
  });
});

describe('칸 등록 sidebarSection', () => {
  it('기본 칸 4개 = 경로 목록 · 보낸 말풍선 · 제안 · 접수 상태 (뒤 둘은 빈 자리)', () => {
    const { t } = load();
    assert.deepEqual([...t.SIDEBAR_SECTIONS.map((s) => s.id)], ['paths', 'sent', 'proposals', 'intake']);
    assert.equal(t.SIDEBAR_SECTIONS.find((s) => s.id === 'intake').render, null);
  });
  it('같은 id 면 그 칸을 채우고 · 새 id 면 맨 아래에 더한다', () => {
    const { t } = load();
    const fn = () => null;
    t.sidebarSection('intake', fn);
    assert.equal(t.SIDEBAR_SECTIONS.find((s) => s.id === 'intake').render, fn);
    assert.equal(t.SIDEBAR_SECTIONS.length, 4);
    t.sidebarSection('extra', fn, '더 있음');
    const last = t.SIDEBAR_SECTIONS.at(-1);
    assert.deepEqual([last.id, last.title, last.render], ['extra', '더 있음', fn]);
  });
  it('채널이 바뀌면 다시 읽도록 refresh 를 단다', () => {
    const { parts } = load();
    assert.equal(parts.length, 1);
    assert.equal(typeof parts[0].refresh, 'function');
  });
});
