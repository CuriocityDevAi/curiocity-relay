// sim/core/shell/library.js — 경로 목록: 정답지 / 오답지 (M3-1212-E 에서 옮김 · D7a · D7b 가 이어 고친다).
// 화면 정본 = sim/design/flow-20261212/Library.dc.html · 자리 이름과 쓰는 법 = plans/sim-flow2-contract.md 2절

const FAIL_STATES = { sent: '보냄', fixing: '고치는 중', check: '확인해줘', solved: '해결됨' };

async function openPathList() {
  state.pathList = { tab: state.pathList?.tab ?? 'approved', loading: true, approved: [], failed: [], detail: null };
  render();
  const r = await getJson('/sim/paths');
  if (!state.pathList) return;
  Object.assign(state.pathList, { loading: false, broken: !r?.ok, approved: r?.approved ?? [], failed: r?.failed ?? [] });
  render();
}
async function openPathDetail(row) {
  const list = state.pathList;
  list.detail = { row, loading: true };
  render();
  const r = await getJson('/sim/paths/' + row.kind + '/' + encodeURIComponent(row.id));
  if (state.pathList !== list || list.detail?.row !== row) return;
  list.detail = { row, loading: false, rec: r?.ok ? r : null };
  render();
}

const whenWib = (at) => (at ? new Date(at).toLocaleString('ko-KR', { timeZone: 'Asia/Jakarta', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : '—');
// 흐름 요약이 없는 옛 기록은 화면 id 를 이름으로 바꿔 보여 준다.
const rowFlow = (row) => row.flow || String(row.name ?? row.id).split(' → ').map((id) => mapScreens().find((s) => s.id === id)?.name ?? id).join(' → ');

// 저장소 말풍선(옛 모양 포함)을 화면용으로.
const fromChannel = (b) => ({
  ...b, step: Number(b.step ?? b.step_id) || null, targets: b.targets ?? b.testid ?? [],
  attachments: (b.attachments ?? []).map((a) => (a.url ? a : { id: b.id + '/' + a.file, name: a.name, type: a.type, url: '/sim/bubble-files/' + b.id + '/' + encodeURIComponent(a.file) })),
});

function renderPathDetail({ row, loading, rec }) {
  if (loading) return h('div', { class: 'ap-loading' }, '불러오는 중…');
  if (!rec) return h('div', { class: 'ap-loading' }, '이 기록을 못 읽었어요');
  const bubbles = rec.bubbles.map(fromChannel).map((b) => ({ ...b, screen_id: b.screen_id ?? targetScreenId(b.targets[0], false) }));
  const lanes = selectedApps();
  return h('div', { class: 'pl-detail', 'data-testid-path-detail': row.id }, [
    h('div', { class: 'fp-sub' }, whenWib(row.at) + ' · 단계 ' + rec.trace.length + '개 · 읽기 전용'),
    rec.meta.void_note ? h('div', { class: 'fp-empty' }, rec.meta.void_note) : null,
    h('div', { class: 'timeline-rows' }, lanes.map((app) => renderTimelineBoxLane(app, lanes, rec.trace, mapScreens(), bubbles, false, {}))),
    h('div', { class: 'bp-label' }, '말풍선 ' + bubbles.length),
    ...bubbles.map((b) => renderBubbleCase(b, b.shot)),
  ]);
}

function renderPathList() {
  const list = state.pathList;
  if (!list) return null;
  const close = () => { state.pathList = null; render(); };
  const rows = list[list.tab];
  const tab = (id, label) => h('button', {
    class: 'pl-tab ' + id + (list.tab === id ? ' on' : ''), role: 'tab', 'aria-selected': String(list.tab === id), 'data-testid-path-tab': id,
    onClick: () => { list.tab = id; list.detail = null; render(); },
  }, label + (list.loading ? '' : ' ' + list[id].length));
  return h('div', { class: 'ap-backdrop', 'data-testid-path-list': '1', onClick: (e) => { if (e.target === e.currentTarget) close(); } },
    h('div', { class: 'ap-modal pl-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': '경로 목록' }, [
      h('div', { class: 'fp-head' }, [
        list.detail ? h('button', { class: 'end-btn', 'data-testid-path-back': '1', onClick: () => { list.detail = null; render(); } }, '← 목록') : null,
        h('div', { class: 'fp-title' }, list.detail ? rowFlow(list.detail.row) : '경로 목록'),
        h('button', { class: 'ap-close', 'aria-label': '닫기', 'data-testid-path-list-close': '1', onClick: close }, '✕'),
      ]),
      list.detail ? null : h('div', { class: 'pl-tabs', role: 'tablist' }, [tab('approved', '정답지(통과 확정)'), tab('failed', '오답지(실패 케이스)')]),
      h('div', { class: 'fp-body' }, list.detail ? renderPathDetail(list.detail)
        : list.loading ? '불러오는 중…'
        : list.broken ? '저장소를 못 읽었어요 — 잠시 뒤 다시 열어 주세요'
        : rows.length === 0 ? (list.tab === 'approved' ? '아직 통과로 확정한 경로가 없어요' : '아직 실패로 저장한 경로가 없어요')
        : rows.map((row) => h('button', { class: 'pl-row', 'data-testid-path-row': row.id, onClick: () => openPathDetail(row) }, [
            h('span', { class: 'pl-flow' }, rowFlow(row)),
            h('span', { class: 'pl-meta' }, whenWib(row.at) + ' · 말풍선 ' + row.bubbles),
            h('span', { class: 'pl-state ' + (list.tab === 'failed' ? 'fail' : 'pass') }, list.tab === 'failed' ? FAIL_STATES[row.state] ?? row.state : '통과 확정'),
            row.replay_gaps?.length ? h('span', { class: 'pl-meta', 'data-testid-path-no-replay': row.id, title: row.replay_gaps.join(' · ') }, '재생 불가 · 다시 승인 필요') : null,
          ]))),
    ]));
}

registerPart({
  id: 'library',
  overlay: renderPathList,
  escape: () => {
    if (!state.pathList) return false;
    state.pathList = null;
    return true;
  },
});
