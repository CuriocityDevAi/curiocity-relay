// M3-1217-B — 사이드바 처음 열림 규칙 · 칸 등록 함수. 실행: node --test sim/core/shell/__tests__/sidebar.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// 셸 스크립트는 모듈이 아니라 전역 함수 — 실제 파일을 그대로 올려 검사한다 (브라우저 것은 빈 흉내).
function load({ stored = null, width = 1440, withIntake = false } = {}) {
  const parts = [];
  const ctx = vm.createContext({
    window: { innerWidth: width, localStorage: { getItem: () => stored, setItem: () => {} } },
    document: { addEventListener: () => {} },
    registerPart: (p) => parts.push(p),
    h: (tag, attrs, kids) => ({ tag, attrs: attrs ?? {}, kids }),
  });
  const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  vm.runInContext(src('sidebar.js') + (withIntake ? '\n' + src('intake.js') : '')
    + '\n;globalThis.__t = { SIDEBAR_SECTIONS, SIDEBAR_ORDER, sidebarSection, sidebarOrdered, sidebarFoldedOf, framesFit, '
    + (withIntake ? 'sbActiveRows, sbLegacyRows, renderSidebarActive, intakeTrack, intakeStore, setSent: (items, intake) => { sbSent = { loading: false, items }; sbIntake = { items: intake, acked: [], watch: null }; } ' : '') + '};', ctx);
  return { ctx, t: ctx.__t, parts };
}

describe('사이드바 처음 열림', () => {
  const { ctx } = load();
  // 지금 있는 앱 설정 전부의 레인 폭 (앱 이름을 적지 않는다).
  const APPS = new URL('../../../apps/', import.meta.url);
  const apps = fs.readdirSync(APPS).map((d) => new URL(d + '/sim.config.json', APPS)).filter((f) => fs.existsSync(f)).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')).apps.map((x) => ({ w: x.frameDefault.w, min: x.min_width })));
  it('기억이 있으면 기억대로', () => {
    assert.equal(ctx.sidebarInitialOpen('1', 900, 1280), true);
    assert.equal(ctx.sidebarInitialOpen('0', 1920, 1280), false);
  });
  it('기억이 없으면 창 폭이 필요한 폭 이상일 때만 열림', () => {
    assert.equal(ctx.sidebarInitialOpen(null, 1000, 1000), true);
    assert.equal(ctx.sidebarInitialOpen(null, 999, 1000), false);
    assert.equal(ctx.sidebarInitialOpen('이상한 값', 1440, 1280), true);
  });
  it('지금 쓰는 두 레인 앱은 예전 기준(1280)과 같은 답', () => {
    const wide = apps.filter((l) => l.length === 2 && l[0].w === 820 && l[1].w === 520);
    assert.ok(wide.length >= 1);
    for (const l of wide) assert.equal(ctx.sidebarNeedWidth(l), 1280);
  });
  it('필요한 폭 = 레인 수와 레인 폭의 합 — 레인이 늘거나 넓으면 커지고 · 좁은 앱은 작아진다', () => {
    const two = [{ w: 480 }, { w: 480 }];
    assert.ok(ctx.sidebarNeedWidth([...two, { w: 420 }]) > ctx.sidebarNeedWidth(two));
    assert.ok(ctx.sidebarNeedWidth([{ w: 900 }, { w: 480 }]) > ctx.sidebarNeedWidth(two));
    for (const l of apps.filter((x) => x.reduce((n, y) => n + y.w, 0) < 1340)) assert.ok(ctx.sidebarNeedWidth(l) < 1280);
    assert.equal(ctx.sidebarNeedWidth([{ w: 999, min: 300 }, { w: 999, min: 320 }]), 260 + 32 + 12 + 620);
  });
  it('설정을 읽은 뒤 localStorage · 창 폭 · 켜진 레인과 꺼진 레인으로 정한다', () => {
    const open = (opts, lanes, off = []) => {
      const { ctx: c } = load(opts);
      Object.assign(c, { state: { frame: Object.fromEntries(lanes.map((w, i) => ['l' + i, { w }])) }, selectedApps: () => lanes.map((_, i) => ({ id: 'l' + i })), offApps: () => off });
      vm.runInContext('sidebarFitLanes(); globalThis.__open = sbOpen;', c);
      return c.__open;
    };
    assert.equal(open({ width: 1279 }, [820, 520]), false);
    assert.equal(open({ width: 1280 }, [820, 520]), true);
    assert.equal(open({ width: 1280 }, [820, 520, 420]), false);
    assert.equal(open({ width: 1024, stored: '1' }, [820, 520]), true);
    assert.equal(open({ width: 900 }, [820], []), true);
    assert.equal(open({ width: 900 }, [820], [{ id: 'x' }]), false);
  });
});

describe('칸 등록 sidebarSection', () => {
  it('기본 칸 = 제안 · 진행 중 · 경로 목록 (+ 맨 아래 접수 상태 줄 · 칸 아님) — M1-1217-AD', () => {
    const { t } = load();
    assert.deepEqual([...t.SIDEBAR_SECTIONS.map((s) => s.id)], ['proposals', 'active', 'paths', 'intake']);
    assert.deepEqual([...t.sidebarOrdered().map((s) => s.id)], ['proposals', 'active', 'paths']);
    assert.equal(t.SIDEBAR_SECTIONS.find((s) => s.id === 'intake').render, null);
  });
  it('순서는 SIDEBAR_ORDER 한 곳 — 늦게 등록해도 그 자리 · 모르는 id 는 등록 차례로 뒤에', () => {
    const { t } = load();
    const fn = () => null;
    t.sidebarSection('extra', fn, '더 있음');
    t.sidebarSection('proposals', fn, '제안');
    assert.deepEqual([...t.sidebarOrdered().map((s) => s.id)], ['proposals', 'active', 'paths', 'extra']);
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

describe('칸 접기 기억 (M1-1217-AD)', () => {
  const { t } = load();
  it('기억이 있으면 기억대로 · 없으면 경로 목록만 접힘', () => {
    assert.equal(t.sidebarFoldedOf('paths', null), true);
    assert.equal(t.sidebarFoldedOf('proposals', null), false);
    assert.equal(t.sidebarFoldedOf('active', null), false);
    assert.equal(t.sidebarFoldedOf('paths', '0'), false);
    assert.equal(t.sidebarFoldedOf('proposals', '1'), true);
  });
  it('이전 기록 줄(active.legacy)도 기본 접힘 · 기억이 먼저 (M2-1218-E)', () => {
    assert.equal(t.sidebarFoldedOf('active.legacy', null), true);
    assert.equal(t.sidebarFoldedOf('active.legacy', '0'), false);
    assert.equal(t.sidebarFoldedOf('active.legacy', '1'), true);
  });
});

describe('진행 중 칸 줄 (M1-1217-AD)', () => {
  const NOW = Date.parse('2026-12-17T10:00:00Z');
  it('답이 온(answered) 것은 빠지고 · 나머지는 사다리 문구 그대로 · 최신순', () => {
    const { t } = load({ withIntake: true });
    t.setSent([
      { id: 'BB-a', at: '2026-12-17T09:58:00Z', text: '가', step_id: 2 },
      { id: 'BB-b', at: '2026-12-17T09:50:00Z', text: '나' },
      { id: 'BB-c', at: '2026-12-17T09:40:00Z', text: '다' },
    ], { 'BB-b': { state: 'answered' }, 'BB-c': { state: 'blocked', task: 'M1-X' } });
    const rows = t.sbActiveRows(NOW);
    assert.deepEqual(JSON.parse(JSON.stringify(rows.map((r) => [r.id, r.lab.state]))), [['BB-a', 'waiting'], ['BB-c', 'blocked']]);
    assert.equal(rows[1].lab.text, '막힘 · M1-X — 리포트 보기');
    assert.equal(rows[0].step, 2);
  });
  it('answered 만 있으면 줄 0개 (칸 숨김)', () => {
    const { t } = load({ withIntake: true });
    t.setSent([{ id: 'BB-b', at: '2026-12-17T09:50:00Z', text: '나' }], { 'BB-b': { state: 'answered' } });
    assert.equal(t.sbActiveRows(NOW).length, 0);
  });
  it('이 화면에서 보낸 것은 저장소 목록 전에도 · intakeLabelOf 로 · 같은 번호는 한 줄', () => {
    const { t } = load({ withIntake: true });
    t.intakeTrack(['s1'], { s1: 'BB-a' }, '2026-12-17T09:59:00Z', { s1: '보냄' });
    t.setSent([{ id: 'BB-a', at: '2026-12-17T09:59:00Z', text: '보냄' }], {});
    const rows = t.sbActiveRows(NOW);
    assert.deepEqual(JSON.parse(JSON.stringify(rows.map((r) => [r.id, r.lab.state, r.text]))), [['BB-a', 'waiting', '보냄']]);
  });
});

describe('진행 중 칸 — 이전 기록(legacy) 접기 (M2-1218-E)', () => {
  const NOW = Date.parse('2026-12-17T10:00:00Z');
  const OLD = [{ id: 'BB-o1', at: '2026-12-15T09:00:00Z', text: '옛 1' }, { id: 'BB-o2', at: '2026-12-16T09:00:00Z', text: '옛 2' }];
  const NEW = { id: 'BB-n', at: '2026-12-17T09:58:00Z', text: '새' };
  const ids = (rows) => [...rows.map((r) => r.id)];
  const count = (t) => t.SIDEBAR_SECTIONS.find((s) => s.id === 'active').count();
  // 흉내 h() 가 만든 나무에서 속성이 있는 마디를 모은다.
  const find = (n, attr) => (Array.isArray(n) ? n.flatMap((x) => find(x, attr)) : n && typeof n === 'object' ? [...(n.attrs[attr] != null ? [n] : []), ...find(n.kids, attr)] : []);
  it('섞임 — 개수와 줄에는 새 것만 · 옛 것은 따로 최신순', () => {
    const { t } = load({ withIntake: true });
    t.setSent([...OLD, NEW], {});
    assert.deepEqual(ids(t.sbActiveRows(NOW)), ['BB-n']);
    assert.deepEqual(ids(t.sbLegacyRows(NOW)), ['BB-o2', 'BB-o1']);
    assert.equal(count(t), 1);
  });
  it('옛 시각이어도 접수 기록이 있으면 진행 중', () => {
    const { t } = load({ withIntake: true });
    t.setSent(OLD, { 'BB-o1': { state: 'working' } });
    assert.deepEqual(ids(t.sbActiveRows(NOW)), ['BB-o1']);
    assert.deepEqual(ids(t.sbLegacyRows(NOW)), ['BB-o2']);
  });
  it('옛 것만 — 개수 0 · "지금 진행 중인 것 없음" + 접힌 한 줄 · 줄은 안 그림', () => {
    const { t } = load({ withIntake: true });
    t.setSent(OLD, {});
    assert.equal(count(t), 0);
    const out = t.renderSidebarActive();
    assert.equal(find(out, 'data-testid-sb-active-none')[0].kids, '지금 진행 중인 것 없음');
    const [toggle] = find(out, 'data-testid-sb-legacy');
    assert.deepEqual([toggle.kids, toggle.attrs['aria-expanded']], ['▸ 이전 기록 2개', 'false']);
    assert.equal(find(out, 'data-testid-sb-active-row').length, 0);
  });
  it('둘 다 없으면 칸을 숨긴다(null)', () => {
    const { t } = load({ withIntake: true });
    t.setSent([NEW], { 'BB-n': { state: 'answered' } });
    assert.equal(t.renderSidebarActive(), null);
  });
});

// M3-1217-G (#322 리뷰 B1): 배율 셈이 프레임 최소 폭 · 테두리 · gap 까지 넣는다.
describe('두 화면 배율 framesFit', () => {
  const { t } = load();
  const used = (fr, f, gap = 12) => fr.reduce((a, x) => a + Math.max(x.min, Math.round(x.w * f)) + x.edge, 0) + (fr.length - 1) * gap;
  const two = [{ w: 1180, min: 300, edge: 2 }, { w: 390, min: 300, edge: 2 }];
  it('넉넉하면 1', () => assert.equal(t.framesFit(two, 2000), 1));
  it('1024 · 사이드바 열림(칸 732)에서 최소 폭 300 을 넣어도 칸 안에 든다 — 예전 셈은 12px 넘쳤다', () => {
    const old = 732 / (1180 + 390 + 12);
    assert.ok(used(two, old) > 732, '예전 셈은 넘친다');
    const f = t.framesFit(two, 732);
    assert.ok(used(two, f) <= 732);
    assert.ok(used(two, f + 0.01) > 732, '가장 큰 배율');
  });
  it('아무리 줄여도 안 들어가면 0.3 에서 멈춘다', () => assert.equal(t.framesFit(two, 400), 0.3));
});
