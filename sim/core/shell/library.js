// sim/core/shell/library.js — 경로 목록: 정답지 / 오답지 (M3-1212-E 에서 옮김 · D7a · D7b 가 이어 고친다).
// 화면 정본 = sim/design/flow-20261212/Library.dc.html · 자리 이름과 쓰는 법 = plans/sim-flow2-contract.md 2절

const FAIL_STATES = { sent: '보냄', fixing: '고치는 중', check: '확인해줘', solved: '해결됨' };

// 이 화면만 쓰는 상태 — 찾는 글 · 지우기 확인창 { kind: 'path'|'bubble', row, id, count, busy, error } · 지운 뒤 한 줄
let libQuery = '', libConfirm = null, libNote = null;

async function openPathList() {
  state.pathList = { tab: state.pathList?.tab ?? 'approved', loading: true, approved: [], failed: [], detail: null };
  libQuery = ''; libConfirm = null; libNote = null;
  render();
  await loadPathList();
  render();
}
// 목록을 다시 읽는다. 보이는 것이 바뀌었으면 true · 못 읽었으면 null.
async function loadPathList() {
  const list = state.pathList;
  const r = await getJson('/sim/paths');
  if (!list || state.pathList !== list) return false;
  if (!r?.ok) {
    if (list.loading) Object.assign(list, { loading: false, broken: true });
    return null;
  }
  const next = { approved: r.approved ?? [], failed: r.failed ?? [] };
  const changed = list.loading || list.broken || JSON.stringify(next) !== JSON.stringify({ approved: list.approved, failed: list.failed });
  Object.assign(list, next, { loading: false, broken: false });
  if (list.detail) {
    const row = [...next.approved, ...next.failed].find((x) => x.kind === list.detail.row.kind && x.id === list.detail.row.id);
    if (row) list.detail.row = row; else list.detail = null; // 다른 곳에서 지웠다
  }
  return changed;
}
async function openPathDetail(row) {
  const list = state.pathList;
  const detail = list.detail = { row, loading: true };
  render();
  const r = await getJson('/sim/paths/' + row.kind + '/' + encodeURIComponent(row.id));
  if (state.pathList !== list || list.detail !== detail) return;
  Object.assign(detail, { loading: false, rec: r?.ok ? r : null });
  render();
}

async function deleteConfirmed() {
  const ask = libConfirm, list = state.pathList;
  Object.assign(ask, { busy: true, error: null });
  render();
  const r = await postJson(ask.kind === 'bubble' ? '/sim/paths/bubble/' + ask.id + '/delete' : '/sim/paths/' + ask.row.kind + '/' + encodeURIComponent(ask.row.id) + '/delete', {});
  if (!r?.ok) {
    Object.assign(ask, { busy: false, error: '못 지웠어요 — ' + (r?.error ?? '서버가 답하지 않아요') });
    render();
    return;
  }
  libConfirm = null;
  libNote = '지웠어요' + (r.pushed ? '' : ' · 저장소에는 아직 못 올렸어요 (다음 저장 때 올라가요)');
  if (state.pathList !== list) { render(); return; }
  if (ask.kind === 'path') {
    for (const tab of ['approved', 'failed']) list[tab] = list[tab].filter((x) => !(x.kind === ask.row.kind && x.id === ask.row.id));
    list.detail = null;
  }
  render();
  await loadPathList();
  if (ask.kind === 'bubble' && list.detail && state.pathList === list) await openPathDetail(list.detail.row);
  else render();
}

const jakarta = (at) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(at)).map((p) => [p.type, p.value]));
const whenWib = (at) => { if (!at) return '—'; const d = jakarta(at); return `${d.month}-${d.day} ${d.hour}:${d.minute}`; };
// 흐름 요약이 없는 옛 기록은 화면 id 를 이름으로 바꿔 보여 준다.
const rowFlow = (row) => row.flow || String(row.name ?? row.id).split(' → ').map((id) => mapScreens().find((s) => s.id === id)?.name ?? id).join(' → ');

// 찾기 = 친 낱말이 모두 들어 있는 줄. 날짜는 12-13 · 12/13 · 12.13 · 2026-12-13 · 12월 13일 모두 된다 (12월 1일이 12월 11일에 걸리지 않게 수로 견준다).
const SEARCH_DATE = /^(?:(\d{4})[-/.])?(\d{1,2})[-/.월](\d{1,2})일?$/;
function rowMatches(row, query) {
  const plain = (t) => String(t ?? '').normalize('NFC').toLowerCase();
  const d = row.at ? jakarta(row.at) : null;
  const text = plain([rowFlow(row), row.name, row.words].join('\n'));
  const when = d ? `${d.year}-${d.month}-${d.day} ${+d.month}월 ${+d.day}일 ${d.hour}:${d.minute}` : '';
  return plain(query).replace(/(\d월)\s+(?=\d)/g, '$1').split(/\s+/).filter(Boolean).every((w) => {
    if (text.includes(w)) return true;
    const m = SEARCH_DATE.exec(w);
    return m ? !!d && (!m[1] || m[1] === d.year) && +m[2] === +d.month && +m[3] === +d.day : when.includes(w);
  });
}

// 저장소 말풍선(옛 모양 포함)을 화면용으로.
const fromChannel = (b) => ({
  ...b, step: Number(b.step ?? b.step_id) || null, targets: b.targets ?? b.testid ?? [],
  attachments: (b.attachments ?? []).map((a) => (a.url ? a : { id: b.id + '/' + a.file, name: a.name, type: a.type, url: '/sim/bubble-files/' + b.id + '/' + encodeURIComponent(a.file) })),
});

function renderPathDetail({ row, loading, rec }) {
  if (loading) return h('div', { class: 'ap-loading' }, '불러오는 중…');
  const failed = row.state !== 'approved';
  const head = h('div', { class: 'pl-detail-head' }, [
    h('button', { class: 'end-btn pl-back', 'data-testid-path-back': '1', onClick: () => { state.pathList.detail = null; render(); } }, '← 목록'),
    h('div', { class: 'pl-detail-title' }, rowFlow(row)),
    h('span', { class: 'pl-state ' + (failed ? 'wrong' : 'pass') }, failed ? '오답지' : '정답지'),
    h('button', { class: 'pl-del', 'data-testid-path-delete': row.id, onClick: () => { libNote = null; libConfirm = { kind: 'path', row, count: row.bubbles }; render(); } }, '지우기'),
  ]);
  if (!rec) return h('div', { class: 'pl-detail' }, [head, h('div', { class: 'ap-loading' }, '이 기록을 못 읽었어요')]);
  const bubbles = rec.bubbles.map(fromChannel).map((b) => ({ ...b, screen_id: b.screen_id ?? targetScreenId(b.targets[0], false) }));
  const lanes = selectedApps();
  return h('div', { class: 'pl-detail', 'data-testid-path-detail': row.id }, [
    head,
    h('div', { class: 'fp-sub' }, whenWib(row.at) + ' · 단계 ' + rec.trace.length + '개'),
    rec.meta.void_note ? h('div', { class: 'fp-empty' }, rec.meta.void_note) : null,
    h('div', { class: 'timeline-rows' }, lanes.map((app) => renderTimelineBoxLane(app, lanes, rec.trace, mapScreens(), bubbles, false, {}))),
    h('div', { class: 'bp-label' }, '말풍선 ' + bubbles.length),
    ...bubbles.map((b) => h('div', { class: 'pl-bubble' }, [
      renderBubbleCase(b, b.shot),
      String(b.id).startsWith('BB-') ? h('button', { class: 'pl-del thin', 'data-testid-path-bubble-delete': b.id, onClick: () => { libNote = null; libConfirm = { kind: 'bubble', row, id: b.id, text: b.text }; render(); } }, '이 말풍선만 지우기') : null,
    ])),
  ]);
}

function renderPathRow(row, list) {
  const failed = row.state !== 'approved';
  const on = list.detail?.row.kind === row.kind && list.detail.row.id === row.id;
  return h('button', { class: 'pl-row' + (on ? ' on' : ''), 'data-testid-path-row': row.id, onClick: () => openPathDetail(row) }, [
    h('span', { class: 'pl-flow' }, rowFlow(row)),
    h('span', { class: 'pl-meta' }, whenWib(row.at) + ' · 말풍선 ' + row.bubbles),
    h('span', { class: 'pl-pills' }, [
      failed && row.wrong ? h('span', { class: 'pl-state wrong' }, '틀림 ' + row.wrong) : null,
      h('span', { class: 'pl-state ' + (failed ? row.state : 'pass'), 'data-testid-path-state': failed ? row.state : 'approved' }, failed ? FAIL_STATES[row.state] ?? row.state : '통과 확정'),
      row.replay_gaps?.length ? h('span', { class: 'pl-meta', 'data-testid-path-no-replay': row.id, title: row.replay_gaps.join(' · ') }, failed ? '재생 불가' : '재생 불가 · 다시 승인 필요') : null,
    ]),
  ]);
}

function pathRowNodes(list) {
  const all = list[list.tab];
  if (list.loading) return ['불러오는 중…'];
  if (list.broken) return ['저장소를 못 읽었어요 — 잠시 뒤 다시 열어 주세요'];
  if (all.length === 0) return [list.tab === 'approved' ? '아직 통과로 확정한 경로가 없어요' : '아직 실패로 저장한 경로가 없어요'];
  const rows = all.filter((row) => rowMatches(row, libQuery));
  return rows.length ? rows.map((row) => renderPathRow(row, list)) : [h('div', { 'data-testid-path-none': '1' }, '찾는 경로가 없어요 — 다른 탭에도 있는지 봐 주세요')];
}

function renderDeleteConfirm() {
  const ask = libConfirm;
  if (!ask) return null;
  const cancel = () => { if (!ask.busy) { libConfirm = null; render(); } };
  const what = ask.kind === 'bubble' ? '말풍선: ' + (ask.text || '글 없음') : rowFlow(ask.row);
  const also = ask.kind === 'bubble' || !ask.count ? null
    : ask.row.state === 'approved' ? '이 경로에 단 말풍선 ' + ask.count + '개는 [보낸 말풍선]에 남아요.'
    : '이 경로에 단 말풍선 ' + ask.count + '개도 같이 지워져요.';
  return h('div', { class: 'unsent-confirm-backdrop', 'data-testid-path-confirm': ask.kind, onClick: (e) => { e.stopPropagation(); if (e.target === e.currentTarget) cancel(); } },
    h('div', { class: 'unsent-confirm-modal', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': '지우기 확인' }, [
      h('div', { class: 'unsent-confirm-head' }, '정말 지울까요? 되돌릴 수 없어요'),
      h('div', { class: 'pl-confirm-what' }, what),
      also ? h('div', { class: 'fp-sub' }, also) : null,
      ask.error ? h('div', { class: 'unsent-confirm-error', role: 'alert', 'data-testid-path-confirm-error': '1' }, ask.error) : null,
      h('div', { class: 'unsent-confirm-actions' }, [
        h('button', { class: 'end-btn', disabled: !!ask.busy, 'data-testid-path-confirm-cancel': '1', onClick: cancel }, '취소'),
        h('button', { class: 'end-btn fail', disabled: !!ask.busy, 'data-testid-path-confirm-ok': '1', onClick: deleteConfirmed }, ask.busy ? '지우는 중…' : '지우기'),
      ]),
    ]));
}

function renderPathList() {
  const list = state.pathList;
  if (!list) return null;
  const close = () => { state.pathList = null; libConfirm = null; render(); };
  const tab = (id, label) => h('button', {
    class: 'pl-tab ' + id + (list.tab === id ? ' on' : ''), role: 'tab', 'aria-selected': String(list.tab === id), 'data-testid-path-tab': id,
    onClick: () => { list.tab = id; list.detail = null; render(); },
  }, label + (list.loading ? '' : ' ' + list[id].length));
  const rows = h('div', { class: 'pl-rows' }, pathRowNodes(list));
  // 치는 동안 render() 를 부르면 한글 조합이 끊긴다 — 줄만 갈아 끼운다.
  const search = h('input', {
    id: 'pl-search', class: 'pl-search', type: 'text', value: libQuery, placeholder: '화면 이름 · 버튼 · 말풍선 글자 · 날짜', autocomplete: 'off', 'data-testid-path-search': '1',
    onInput: (e) => { libQuery = e.target.value; rows.replaceChildren(...pathRowNodes(list)); },
  });
  return h('div', { class: 'ap-backdrop', 'data-testid-path-list': '1', onClick: (e) => { if (e.target === e.currentTarget) close(); } }, [
    h('div', { class: 'ap-modal pl-modal' + (list.detail ? ' has-detail' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': '경로 목록' }, [
      h('div', { class: 'pl-head' }, [
        h('div', { class: 'pl-title' }, '경로 목록'),
        libNote ? h('div', { class: 'pl-note', role: 'status', 'data-testid-path-note': '1' }, libNote) : null,
        h('label', { class: 'pl-search-label', for: 'pl-search' }, '찾기'),
        search,
        h('button', { class: 'end-btn', 'data-testid-path-list-close': '1', onClick: close }, '닫기'),
      ]),
      h('div', { class: 'pl-cols' }, [
        h('div', { class: 'pl-left' }, [h('div', { class: 'pl-tabs', role: 'tablist' }, [tab('approved', '정답지'), tab('failed', '오답지')]), rows]),
        h('div', { class: 'pl-right' }, list.detail ? renderPathDetail(list.detail) : h('div', { class: 'pl-pick' }, '왼쪽에서 경로를 누르면 걸은 순서와 말풍선이 보여요')),
      ]),
    ]),
    renderDeleteConfirm(),
  ]);
}

registerPart({
  id: 'library',
  overlay: renderPathList,
  escape: () => {
    if (libConfirm) { if (!libConfirm.busy) libConfirm = null; return true; }
    if (!state.pathList) return false;
    state.pathList = null;
    return true;
  },
  // 오케가 답하거나 확인하면 열어 둔 목록의 상태도 바뀐다.
  refresh: async () => {
    if (!state.pathList || state.pathList.loading || libConfirm) return false;
    const changed = await loadPathList();
    if (changed === null) throw new Error('경로 목록을 못 읽음');
    return changed;
  },
});
