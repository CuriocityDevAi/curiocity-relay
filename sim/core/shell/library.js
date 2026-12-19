// sim/core/shell/library.js — 경로 목록: 정답지 / 오답지 (D7a 찾기 · 지우기 · D7b 고치기 · 빼기 · 바뀐 기록) · 주소로 케이스 하나 열기 (M3-1213-Y).
// 화면 정본 = sim/design/flow-20261212/Library.dc.html · 자리 이름과 쓰는 법 = plans/sim-flow2-contract.md 2절

const FAIL_STATES = { sent: '보냄', fixing: '고치는 중', check: '확인해줘', solved: '해결됨' };

// 이 화면만 쓰는 상태 — 찾는 글 · 확인창 { kind: 'path'|'bubble'|'answer', row, id, busy, error } · 하고 난 뒤 한 줄
let libQuery = '', libConfirm = null, libNote = null;
// 고치는 중인 것 하나 { key: 'answer:<줄>'|'bubble:<번호>', …적은 글, busy, error } · 바뀐 기록을 펼쳤나 · 확인창 때문에 미룬 새로 읽기
let libEdit = null, libHistory = false, libMissed = false;
// 주소(/?case=<번호>)로 연 케이스 { id, found, why: 못 연 이유 'none'|'deleted'|'broken', at: 지운 때 } · 주소 복사를 누른 뒤 { id, ok }
let libLink = null, libCopied = null, libLinkWaits = false;

async function openPathList(link = null) {
  state.pathList = { tab: state.pathList?.tab ?? 'approved', loading: true, approved: [], failed: [], detail: null };
  libQuery = ''; libConfirm = null; libNote = null; libEdit = null; libHistory = false; libMissed = false; libLink = link; libCopied = null;
  render();
  await loadPathList();
  if (link) await findLinked();
  render();
}

// ── 케이스 하나를 주소로 열기 (M3-1213-Y) — 번호는 저장소의 폴더 이름(FC-… · 정답지 번호) 그대로다.
const caseUrl = (id) => location.origin + '/?case=' + encodeURIComponent(id);
const linkedId = () => new URLSearchParams(location.search).get('case')?.trim() || null;
async function findLinked() {
  const link = libLink, list = state.pathList;
  if (!link || !list) return;
  if (list.broken) { link.why = 'broken'; return; }
  const row = [...list.failed, ...list.approved].find((x) => x.id === link.id);
  if (row) {
    list.tab = row.state === 'approved' ? 'approved' : 'failed';
    Object.assign(link, { found: true, why: null });
    await openPathDetail(row);
    return;
  }
  const r = /^[\w-]{1,80}$/.test(link.id) ? await getJson('/sim/paths/gone/' + link.id) : { ok: true };
  Object.assign(link, { why: !r?.ok ? 'broken' : r.deleted_at ? 'deleted' : 'none', at: r?.deleted_at });
}
// 폰: 셸은 폭 1440 으로 그려져 글씨가 깨알만 하다. 주소로 연 동안만 폰 폭으로 그리고, 목록을 닫으면 되돌린다.
const viewportTag = document.querySelector('meta[name=viewport]'), shellViewport = viewportTag?.content;
const phoneWidth = (on) => {
  const want = on ? 'width=device-width, initial-scale=1, minimum-scale=1' : shellViewport;
  document.documentElement.classList.toggle('pl-phone', on); // 뒤에 깔린 넓은 셸 때문에 화면이 도로 축소되지 않게
  if (viewportTag && viewportTag.content !== want) viewportTag.content = want;
};
// 그 케이스를 떠나면(목록으로 · 다른 줄 · 닫기) 주소에서도 뗀다 — 새로고침해도 다시 튀어나오지 않게.
function followLink() {
  const list = state.pathList;
  if (!list && !libLinkWaits) phoneWidth(false);
  if (!libLink || (list && (libLink.found ? list.detail?.row.id === libLink.id : !list.detail))) return;
  libLink = null;
  const url = new URL(location.href);
  url.searchParams.delete('case');
  history.replaceState(history.state, '', url);
}
const LINK_WHY = {
  none: () => '이 번호의 케이스가 없어요 — 번호가 잘못 적혔거나 아직 저장되지 않았어요',
  deleted: (at) => '지워진 케이스예요 — ' + whenWib(at) + ' 에 지웠어요',
  broken: () => '저장소를 못 읽어서 케이스를 못 열었어요 — 잠시 뒤 다시 열어 주세요',
};
const toListButton = () => h('button', { class: 'pl-btn go', 'data-testid-path-link-list': '1', onClick: () => { libLink.found = true; state.pathList.detail = null; render(); } }, '목록 보기');
const renderLinkMiss = () => (!libLink.why ? h('div', { class: 'ap-loading' }, '케이스를 여는 중…') : h('div', { class: 'pl-link-miss', role: 'status', 'data-testid-path-link-miss': libLink.why }, [
  h('div', { class: 'pl-detail-title' }, LINK_WHY[libLink.why](libLink.at)),
  h('div', { class: 'pl-meta pl-id' }, '찾은 번호 · ' + libLink.id),
  toListButton(),
]));

async function copyCaseUrl(id) {
  let ok = true;
  try { await navigator.clipboard.writeText(caseUrl(id)); } catch { ok = false; } // 권한이 없거나 https 가 아님
  libCopied = { id, ok };
  render();
}
// 케이스 번호 · 상태 · 주소 복사
function renderCaseId(row, failed) {
  const copied = libCopied?.id === row.id ? libCopied : null;
  return h('div', { class: 'pl-acts' }, [
    failed ? h('span', { class: 'pl-state ' + row.state, 'data-testid-path-detail-state': row.state }, FAIL_STATES[row.state] ?? row.state) : null,
    h('span', { class: 'pl-meta pl-id', 'data-testid-path-id': '1' }, row.id),
    h('button', { class: 'pl-btn', 'data-testid-path-copy': '1', onClick: () => copyCaseUrl(row.id) }, copied?.ok ? '복사했어요' : '주소 복사'),
    copied && !copied.ok ? h('div', { class: 'pl-copy-self', 'data-testid-path-copy-self': '1' }, '복사가 막혀 있어요 — 길게 눌러 직접 복사해 주세요: ' + caseUrl(row.id)) : null,
  ]);
}
// 다시 걸을 재료가 없는 옛 기록 — 보는 것은 되지만 기계가 다시 걷지는 못한다.
function oldCaseWhy(row, rec) {
  const gaps = row.replay_gaps ?? (rec.meta.replay ? [] : ['시작 상태를 저장하지 않은 옛 기록']);
  if (!gaps.length) return null;
  return '기계가 이 길을 다시 걷지는 못해요 (' + gaps.join(' · ') + '). ' + (rec.trace.length ? '걸은 순서와 말풍선은 그대로 볼 수 있어요' : '걸은 순서도 남아 있지 않아요');
}
// 셸이 다 뜬 뒤에 연다 (화면 이름 · 레인 목록이 그때 생긴다).
function openLinkedCase() {
  if (!linkedId()) return;
  libLinkWaits = true;
  if (screen.width <= 820) phoneWidth(true);
  const wait = setInterval(() => {
    if (!window.__shell_ready__) return;
    clearInterval(wait);
    libLinkWaits = false;
    openPathList({ id: linkedId() });
  }, 50);
}
openLinkedCase();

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
  libEdit = null; libHistory = false;
  const detail = list.detail = { row, loading: true };
  render();
  const r = await getJson('/sim/paths/' + row.kind + '/' + encodeURIComponent(row.id));
  if (state.pathList !== list || list.detail !== detail) return;
  Object.assign(detail, { loading: false, rec: r?.ok ? r : null });
  if (r?.error === 'not_found') { libNote = LIB_GONE; await loadPathList(); }
  render();
}
const LIB_GONE = '이미 지워진 경로예요 — 목록을 새로 읽었어요';
// 열어 둔 자세히를 조용히 다시 읽는다 (고치던 글과 펼친 기록은 그대로). 바뀌었으면 true.
async function reloadDetail() {
  const detail = state.pathList?.detail;
  if (!detail || detail.loading) return false;
  const r = await getJson('/sim/paths/' + detail.row.kind + '/' + encodeURIComponent(detail.row.id));
  if (state.pathList?.detail !== detail || !r?.ok || JSON.stringify(r) === JSON.stringify(detail.rec)) return false;
  detail.rec = r;
  // 고치던 것이 그 사이 바뀌었으면 접는다 — 적은 글이 다른 줄에 붙지 않게
  const now = !libEdit ? null : libEdit.key.startsWith('answer:') ? r.answers?.version === libEdit.version : r.revisions?.[libEdit.key.slice(7)]?.[0].revision === libEdit.revision;
  if (now === false) { libEdit = null; libNote = '그 사이 내용이 바뀌었어요 — 다시 보고 고쳐 주세요'; }
  return true;
}
async function reloadAll() {
  await loadPathList();
  await reloadDetail();
  render();
}
function closeConfirm() {
  libConfirm = null;
  if (libMissed) { libMissed = false; reloadAll(); } // 확인창이 떠 있는 동안 온 소식
}
const pushedNote = (r) => (r.pushed ? '' : ' · 저장소에는 아직 못 올렸어요 (다음 저장 때 올라가요)');

// 정답 값 · 말풍선 고치기. 실패하면 적은 글을 남긴 채 이유를 보인다.
async function saveEdit(url, body, said) {
  const edit = libEdit;
  if (!edit || edit.busy) return;
  Object.assign(edit, { busy: true, error: null });
  render();
  const r = await postJson(url, body);
  if (r?.ok) {
    if (libEdit === edit) libEdit = null;
    libNote = said + pushedNote(r);
  } else Object.assign(edit, { busy: false, error: '못 고쳤어요 — ' + (r?.error ?? '서버가 답하지 않아요') });
  await reloadAll();
}

async function deleteConfirmed() {
  const ask = libConfirm, list = state.pathList;
  if (ask.busy) return;
  Object.assign(ask, { busy: true, error: null });
  render();
  const here = '/sim/paths/' + ask.row.kind + '/' + encodeURIComponent(ask.row.id);
  const r = ask.kind === 'answer' ? await postJson(here + '/answers/remove', ask.body)
    : await postJson(ask.kind === 'bubble' ? '/sim/paths/bubble/' + ask.id + '/delete' : here + '/delete', {});
  if (r?.gone) { // 다른 탭에서 먼저 지웠다 — 남은 줄을 바로 치운다
    libConfirm = null; libMissed = false;
    libNote = r.error + ' — 목록을 새로 읽었어요';
    await reloadAll();
    return;
  }
  if (!r?.ok) {
    libMissed = true; // 닫을 때 새로 읽는다
    Object.assign(ask, { busy: false, error: (ask.kind === 'answer' ? '못 뺐어요 — ' : '못 지웠어요 — ') + (r?.error ?? '서버가 답하지 않아요') });
    render();
    return;
  }
  libConfirm = null; libMissed = false; libEdit = null;
  libNote = (ask.kind === 'answer' ? '뺐어요' : '지웠어요') + pushedNote(r);
  if (ask.kind === 'path') getJson('/sim-config.json').then((cfg) => { if (cfg?.approved_traces) state.approvedTraces = cfg.approved_traces; }); // 지운 길은 비교 기준에서도 빠진다
  if (state.pathList !== list) { render(); return; }
  if (ask.kind === 'path') {
    for (const tab of ['approved', 'failed']) list[tab] = list[tab].filter((x) => !(x.kind === ask.row.kind && x.id === ask.row.id));
    list.detail = null;
  }
  render();
  await loadPathList();
  if (state.pathList === list) await reloadDetail();
  render();
}

const jakarta = (at) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(at)).map((p) => [p.type, p.value]));
const whenWib = (at) => { if (!at) return '—'; const d = jakarta(at); return `${d.month}-${d.day} ${d.hour}:${d.minute}`; };
// 흐름 요약이 없는 옛 기록은 화면 id 를 이름으로 바꿔 보여 준다.
const rowFlow = (row) => row.flow || String((row.apart ? String(row.name).split(' · ')[0] : row.name) ?? row.id).split(' → ').map((id) => mapScreens().find((s) => s.id === id)?.name ?? id).join(' → ');

// 순서는 같고 조건이 달라 따로 올라간 정답지 · 그런 정답지가 딸린 원래 정답지를 한눈에 구분하는 한 줄 (없으면 null).
const apartLine = (row) => (row.apart ? '따로 올라감 · ' + row.apart.diffs.join(' · ') : row.same_order ? '같은 순서 정답지 ' + row.same_order + '개 더 · 조건이 달라 따로 올라감' : null);

// 찾기 = 친 낱말이 모두 들어 있는 줄. 날짜는 12-13 · 12/13 · 12.13 · 2026-12-13 · 12월 13일 모두 된다 (12월 1일이 12월 11일에 걸리지 않게 수로 견준다).
const SEARCH_DATE = /^(?:(\d{4})[-/.])?(\d{1,2})[-/.월](\d{1,2})일?$/;
function rowMatches(row, query) {
  const plain = (t) => String(t ?? '').normalize('NFC').toLowerCase();
  const d = row.at ? jakarta(row.at) : null;
  if (plain(query).trim() === plain(row.id)) return true; // 번호는 통째로 쳤을 때만 — 번호 속 날짜가 날짜 찾기에 걸리지 않게
  const text = plain([rowFlow(row), row.name, apartLine(row), row.words].join('\n'));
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

const bySteps = (v) => (v.from == null ? '끝' : v.from === v.to ? String(v.from) : v.from + '~' + v.to);
const CHECK_WORDS = { visible: '보이면 통과', truthy: '보이면 통과', absent: '안 보여야 통과' };
const focusSoon = (id) => setTimeout(() => document.getElementById(id)?.focus(), 0);
const libError = (text) => (text ? h('div', { class: 'unsent-confirm-error', role: 'alert', 'data-testid-path-edit-error': '1' }, text) : null);

// 고치는 칸은 늘 여러 줄 칸이다 — 한 줄 칸(<input>)은 여러 줄인 값의 줄바꿈을 말없이 지운다 (M3-1213-Z).
// Enter = 한 줄 값(oneLine)이면 저장, 줄바꿈이 있는 값이면 줄바꿈. ⌘/Ctrl+Enter = 늘 저장.
function editField(edit, name, { cls = '', oneLine = false, save, ...attrs }) {
  const many = () => edit[name].includes('\n');
  return h('textarea', {
    ...attrs, class: 'pl-input ' + cls, rows: String(edit[name].split('\n').length), value: edit[name], disabled: edit.busy, autocomplete: 'off',
    onInput: (e) => { edit[name] = e.target.value; e.target.rows = edit[name].split('\n').length; },
    onKeydown: (e) => {
      if (e.key !== 'Enter' || e.isComposing || !(e.metaKey || e.ctrlKey || (oneLine && !e.shiftKey && !many()))) return;
      e.preventDefault();
      save();
    },
  });
}

// 정답지 — 단계별 정답 값 (고치기 · 빼기)
function renderAnswers(row, answers) {
  const url = '/sim/paths/path/' + encodeURIComponent(row.id) + '/answers/edit';
  const line = (v, i) => {
    const key = 'answer:' + i, edit = libEdit?.key === key ? libEdit : null;
    const body = { version: answers.version, row: i, was: v.value };
    const save = () => saveEdit(url, { version: edit.version, row: i, was: edit.was, value: edit.value }, '고쳤어요 · 정답 v' + edit.version + ' → v' + (edit.version + 1));
    return h('div', { class: 'pl-answer', 'data-testid-path-answer': String(i) }, [
      h('div', { class: 'pl-a-step' }, bySteps(v)),
      h('div', { class: 'pl-a-item' }, v.label + ' · ' + laneLabel(v.app)),
      edit ? editField(edit, 'value', {
        id: 'pl-answer-input', cls: 'want', oneLine: true, save, 'aria-label': v.label + ' 정답 값', 'data-testid-path-answer-input': '1',
      }) : h('div', { class: 'pl-a-value', 'data-testid-path-answer-value': '1' }, CHECK_WORDS[v.check] ?? v.value),
      answers.void ? null : h('div', { class: 'pl-a-acts' }, edit ? [
        h('button', { class: 'pl-btn go', disabled: edit.busy, 'data-testid-path-answer-save': '1', onClick: save }, edit.busy ? '저장 중…' : '저장'),
        h('button', { class: 'pl-btn', disabled: edit.busy, 'data-testid-path-answer-cancel': '1', onClick: () => { libEdit = null; render(); } }, '취소'),
      ] : [
        v.editable ? h('button', { class: 'pl-btn', 'data-testid-path-answer-edit': '1', onClick: () => { libNote = null; libEdit = { ...body, key, value: v.value }; render(); focusSoon('pl-answer-input'); } }, '고치기') : null,
        h('button', { class: 'pl-btn', 'data-testid-path-answer-remove': '1', onClick: () => { libNote = null; libEdit = null; libConfirm = { kind: 'answer', row, body, text: bySteps(v) + (v.from == null ? '' : '단계') + ' · ' + v.label + ' · ' + (CHECK_WORDS[v.check] ?? v.value) }; render(); } }, '빼기'),
      ]),
      edit ? libError(edit.error) : null,
    ]);
  };
  return [
    h('div', { class: 'bp-label', 'data-testid-path-version': String(answers.version) }, '단계별 정답 값 · v' + answers.version),
    answers.void ? h('div', { class: 'fp-empty' }, '무효로 표시된 정답지예요 — 다시 걷고 승인하면 새 정답이 생겨요') : null,
    answers.values.length ? h('div', { class: 'pl-answers' }, [
      h('div', { class: 'pl-answer head' }, [h('div', { class: 'pl-a-step' }, '단계'), h('div', { class: 'pl-a-item' }, '항목'), h('div', { class: 'pl-a-value' }, '정답 값'), h('div', { class: 'pl-a-acts' })]),
      ...answers.values.map(line),
    ]) : h('div', { class: 'fp-empty' }, '저장된 정답 값이 없어요 — 자동 시험이 견줄 것이 없는 길이에요. 필요 없으면 [지우기]를 눌러 주세요'),
  ];
}

// 오답지 — 말풍선 글 · 나와야 하는 값 · 종류
function renderBubbleForm(b, edit) {
  const field = (id, label, node) => h('div', { class: 'pl-field' }, [h('label', { for: id, class: id === 'pl-b-expected' ? 'want' : '' }, label), node]);
  const save = () => saveEdit('/sim/paths/bubble/' + b.id + '/edit', { text: edit.text, expected: edit.expected, kind: edit.kind, revision: edit.revision }, '고쳤어요 · 오케에게 새 판으로 보냈어요');
  const input = (id, name, cls) => editField(edit, name, { id, cls, save, ['data-testid-path-bubble-' + name]: '1' });
  return h('div', { class: 'pl-form', 'data-testid-path-bubble-form': b.id }, [
    h('div', { class: 'pl-form-head' }, [b.step ? '단계 ' + b.step : null, b.where || whereOf(b.targets)].filter(Boolean).join(' · ')),
    field('pl-b-text', '무엇이 이상해', input('pl-b-text', 'text', '')),
    field('pl-b-expected', '나와야 하는 값', input('pl-b-expected', 'expected', 'want')),
    field('pl-b-kind', '종류', h('select', { id: 'pl-b-kind', class: 'pl-input', disabled: edit.busy, 'data-testid-path-bubble-kind': '1', onChange: (e) => { edit.kind = e.target.value; } },
      ['wrong', 'change'].map((k) => h('option', { value: k, selected: edit.kind === k }, BUBBLE_KINDS[k])))),
    libError(edit.error),
    h('div', { class: 'pl-form-acts' }, [
      h('button', { class: 'pl-btn', disabled: edit.busy, 'data-testid-path-bubble-cancel': '1', onClick: () => { libEdit = null; render(); } }, '취소'),
      h('button', { class: 'pl-btn go', disabled: edit.busy, 'data-testid-path-bubble-save': '1', onClick: save }, edit.busy ? '저장 중…' : '고친 내용 저장'),
    ]),
  ]);
}

function renderHistory(rec) {
  const lines = rec.answers ? rec.answers.history.map((e) => {
    if (e.type === 'approved') return [whenWib(e.at), '승인', null];
    if (e.type === 'bump') return [whenWib(e.at), 'v' + e.from + ' → v' + e.to, '정답을 새로 저장함'];
    const was = CHECK_WORDS[e.check] ?? e.was;
    return [whenWib(e.at), 'v' + e.from + ' → v' + e.to, (e.steps ? bySteps({ from: e.steps[0], to: e.steps[1] }) + '단계 · ' : '') + e.label + ' · ' + laneLabel(e.app) + ' · ' + was + ' → ' + (e.what === 'remove' ? '뺌' : e.now)];
  }) : Object.values(rec.revisions ?? {}).flatMap((all) => all.slice(0, -1).map((now, i) => {
    const old = all[i + 1], diff = (label, a, b) => (a === b ? null : label + ' · ' + (a || '(없음)') + ' → ' + (b || '(없음)'));
    return { at: now.at, line: [whenWib(now.at), 'v' + old.revision + ' → v' + now.revision, [diff('무엇이 이상해', old.text, now.text), diff('나와야 하는 값', old.expected, now.expected), diff('종류', BUBBLE_KINDS[old.kind], BUBBLE_KINDS[now.kind])].filter(Boolean).join('\n') || '첨부만 바뀜'] };
  })).sort((a, b) => String(b.at).localeCompare(String(a.at))).map((x) => x.line);
  return h('div', { class: 'pl-history', 'data-testid-path-history': '1' }, [
    h('div', { class: 'bp-label' }, '바뀐 기록'),
    ...(lines.length ? lines.map(([when, what, text]) => h('div', { class: 'pl-h-row' }, [h('span', { class: 'pl-meta' }, when), h('b', {}, what), text ? h('span', { class: 'pl-h-text' }, text) : null])) : [h('div', { class: 'pl-meta' }, '아직 바뀐 것이 없어요')]),
  ]);
}

function renderPathDetail({ row, loading, rec }) {
  if (loading) return h('div', { class: 'ap-loading' }, '불러오는 중…');
  const failed = row.state !== 'approved';
  const head = h('div', { class: 'pl-detail-head' }, [
    h('button', { class: 'end-btn pl-back', 'data-testid-path-back': '1', onClick: () => { state.pathList.detail = null; libEdit = null; render(); } }, '← 목록'),
    h('div', { class: 'pl-detail-title' }, rowFlow(row)),
    h('span', { class: 'pl-state ' + (failed ? 'wrong' : 'pass') }, failed ? '오답지' : '정답지'),
    noValues(row),
  ]);
  const acts = h('div', { class: 'pl-acts' }, [
    failed ? h('button', { class: 'pl-btn', disabled: true, 'aria-describedby': 'pl-promote-why', 'data-testid-path-promote': '1' }, '정답지로 옮기기') : null,
    rec ? h('button', { class: 'pl-btn', 'aria-expanded': String(libHistory), 'data-testid-path-history-open': '1', onClick: () => { libHistory = !libHistory; render(); } }, libHistory ? '바뀐 기록 접기' : '바뀐 기록 보기') : null,
    h('button', { class: 'pl-del', 'data-testid-path-delete': row.id, onClick: () => { libNote = null; libConfirm = { kind: 'path', row }; render(); } }, '지우기'),
  ]);
  const why = failed ? h('div', { id: 'pl-promote-why', class: 'pl-meta', 'data-testid-path-promote-why': '1' }, '[정답지로 옮기기]는 아직 못 눌러요 — 오케의 답에 ✓ 를 누르면 정답지로 올라가는 기능이 들어온 뒤에 켜져요') : null;
  const caseId = renderCaseId(row, failed);
  if (!rec) return h('div', { class: 'pl-detail' }, [head, caseId, acts, h('div', { class: 'ap-loading' }, '이 기록을 못 읽었어요 — 잠시 뒤 다시 열어 주세요')]);
  const old = oldCaseWhy(row, rec);
  const bubbles = rec.bubbles.map(fromChannel).map((b) => ({ ...b, screen_id: b.screen_id ?? targetScreenId(b.targets[0], false) }));
  const lanes = selectedApps();
  const run = row.last_run;
  return h('div', { class: 'pl-detail', 'data-testid-path-detail': row.id }, [
    head, caseId,
    old ? h('div', { class: 'pl-old', 'data-testid-path-old': '1' }, [h('span', {}, old), libLink ? toListButton() : null]) : null,
    acts, why,
    libHistory ? renderHistory(rec) : null,
    h('div', { class: 'fp-sub' }, whenWib(row.at) + ' · 단계 ' + rec.trace.length + '개'),
    !failed && run?.result === 'fail' ? h('div', { class: 'pl-run-why', 'data-testid-path-run-why': '1' }, '마지막 실행 실패 · ' + (run.why || '이유를 못 읽음') + (run.before_change ? ' (정답을 고치기 전 실행)' : '')) : null,
    rec.meta.void_note ? h('div', { class: 'fp-empty' }, rec.meta.void_note) : null,
    h('div', { class: 'timeline-rows' }, lanes.map((app) => renderTimelineBoxLane(app, lanes, rec.trace, mapScreens(), bubbles, false, { lanes: rec.meta.lane_screens }))),
    ...(rec.answers ? renderAnswers(row, rec.answers) : []),
    h('div', { class: 'bp-label' }, '말풍선 ' + bubbles.length),
    ...bubbles.map((b) => {
      const now = rec.revisions?.[b.id]?.[0], edit = libEdit?.key === 'bubble:' + b.id ? libEdit : null;
      const start = () => { libNote = null; libEdit = { key: 'bubble:' + b.id, text: now.text, expected: now.expected ?? '', kind: now.kind === 'change' ? 'change' : 'wrong', revision: now.revision }; render(); focusSoon('pl-b-expected'); };
      return h('div', { class: 'pl-bubble' }, [
        edit ? renderBubbleForm(b, edit) : renderBubbleCase(b, b.shot),
        String(b.id).startsWith('BB-') ? h('div', { class: 'pl-form-acts' }, [
          h('button', { class: 'pl-del thin', 'data-testid-path-bubble-delete': b.id, onClick: () => { libNote = null; libConfirm = { kind: 'bubble', row, id: b.id, text: b.text }; render(); } }, '이 말풍선만 지우기'),
          failed && now && !edit ? h('button', { class: 'pl-btn', 'data-testid-path-bubble-edit': b.id, onClick: start }, '고치기') : null,
        ]) : null,
      ]);
    }),
  ]);
}

// 정답지 줄: 자동 테스트에 쓰는 중 · 마지막 실행
function runLine(row) {
  const run = row.last_run;
  const last = !run ? '이 컴퓨터에서는 아직 안 돌려 봄' : '마지막 실행 ' + (run.result === 'pass' ? '통과' : '실패') + ' · ' + whenWib(run.at) + (run.before_change ? ' (정답을 고치기 전)' : '');
  return (row.tested ? '자동 테스트에 쓰는 중 · ' : '') + last;
}

// 정답 값이 하나도 없는 정답지 (M2-1219-A) — 표시만 하고 지우지는 않는다.
const noValues = (row) => (row.state === 'approved' && row.values === 0 ? h('span', { class: 'pl-state check', 'data-testid-path-no-values': row.id }, '확인할 값 없음') : null);

function renderPathRow(row, list) {
  const failed = row.state !== 'approved';
  const on = list.detail?.row.kind === row.kind && list.detail.row.id === row.id;
  return h('button', { class: 'pl-row' + (on ? ' on' : ''), 'data-testid-path-row': row.id, onClick: () => openPathDetail(row) }, [
    h('span', { class: 'pl-flow' }, rowFlow(row)),
    apartLine(row) ? h('span', { class: 'pl-meta pl-apart', style: { overflowWrap: 'anywhere', color: 'var(--color-fg)' }, 'data-testid-path-apart': row.apart ? 'own' : 'base' }, apartLine(row)) : null,
    h('span', { class: 'pl-meta' }, whenWib(row.at) + ' · 말풍선 ' + row.bubbles),
    h('span', { class: 'pl-meta pl-id' }, row.id),
    failed || !(row.tested || row.last_run) ? null : h('span', { class: 'pl-meta' + (row.last_run?.result === 'fail' ? ' bad' : ''), 'data-testid-path-run': row.last_run?.result ?? 'none' }, runLine(row)),
    h('span', { class: 'pl-pills' }, [
      failed && row.wrong ? h('span', { class: 'pl-state wrong' }, '틀림 ' + row.wrong) : null,
      h('span', { class: 'pl-state ' + (failed ? row.state : 'pass'), 'data-testid-path-state': failed ? row.state : 'approved' }, failed ? FAIL_STATES[row.state] ?? row.state : '통과 확정'),
      noValues(row),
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

// 상태별 개수 — [{ state, label, n }] (통과 확정 · 보냄 · 고치는 중 · 확인해줘 · 해결됨 순, 0 은 뺀다)
function pathStateCounts(list) {
  const n = (st) => list.failed.filter((r) => r.state === st).length;
  return [{ state: 'approved', label: '통과 확정', n: list.approved.length }, ...Object.keys(FAIL_STATES).map((st) => ({ state: st, label: FAIL_STATES[st], n: n(st) }))].filter((c) => c.n > 0);
}

// 사이드바에서 길 하나 열기 = 모달 목록을 열고 그 길의 자세히를 연다 (머리줄 [경로 목록] → 줄 누르기와 같은 결과).
async function openPathFromSidebar(row) {
  await openPathList();
  const list = state.pathList;
  if (!list) return;
  list.tab = row.state === 'approved' ? 'approved' : 'failed';
  const fresh = list[list.tab].find((x) => x.kind === row.kind && x.id === row.id);
  if (fresh) await openPathDetail(fresh);
  else { libNote = LIB_GONE; render(); }
}

function renderDeleteConfirm() {
  const ask = libConfirm;
  if (!ask) return null;
  const cancel = () => { if (!ask.busy) { closeConfirm(); render(); } };
  const shared = ask.row.shared ?? {}, nShared = Object.keys(shared).length;
  const own = Math.max(0, (ask.row.bubbles ?? 0) - nShared);
  const what = ask.kind === 'answer' ? ask.text : ask.kind === 'bubble' ? '말풍선: ' + (ask.text || '글 없음') : rowFlow(ask.row);
  const also = ask.kind === 'answer' ? ['그 순간부터 자동 테스트에서 이 값을 안 봐요. 옛 값은 [바뀐 기록]에 남아요.']
    : ask.kind === 'bubble' ? [shared[ask.id] ? '다른 경로 ' + shared[ask.id] + '개도 이 말풍선을 같이 써요 — 거기서도 지워져요.' : null]
    : ask.row.state === 'approved' ? ['자동 테스트에서도 빠져요.', ask.row.bubbles ? '이 경로에 단 말풍선 ' + ask.row.bubbles + '개는 [보낸 말풍선]에 남아요.' : null]
    : [own ? '이 경로에 단 말풍선 ' + own + '개도 같이 지워져요.' : null, nShared ? '말풍선 ' + nShared + '개는 다른 경로도 같이 써서 남아요.' : null];
  const verb = ask.kind === 'answer' ? '빼기' : '지우기';
  return h('div', { class: 'unsent-confirm-backdrop', 'data-testid-path-confirm': ask.kind, onClick: (e) => { e.stopPropagation(); if (e.target === e.currentTarget) cancel(); } },
    h('div', { class: 'unsent-confirm-modal', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': verb + ' 확인' }, [
      h('div', { class: 'unsent-confirm-head' }, ask.kind === 'answer' ? '이 값을 정답에서 뺄까요?' : '정말 지울까요? 되돌릴 수 없어요'),
      h('div', { class: 'pl-confirm-what' }, what),
      ...also.filter(Boolean).map((t) => h('div', { class: 'fp-sub' }, t)),
      ask.error ? h('div', { class: 'unsent-confirm-error', role: 'alert', 'data-testid-path-confirm-error': '1' }, ask.error) : null,
      h('div', { class: 'unsent-confirm-actions' }, [
        h('button', { class: 'end-btn', disabled: !!ask.busy, 'data-testid-path-confirm-cancel': '1', onClick: cancel }, '취소'),
        h('button', { class: 'end-btn fail', disabled: !!ask.busy, 'data-testid-path-confirm-ok': '1', onClick: deleteConfirmed }, ask.busy ? (ask.kind === 'answer' ? '빼는 중…' : '지우는 중…') : verb),
      ]),
    ]));
}

function renderPathList() {
  followLink();
  const list = state.pathList;
  if (!list) return null;
  const missing = !!libLink && !list.detail;
  const close = () => { state.pathList = null; libConfirm = null; libEdit = null; render(); };
  const tab = (id, label) => h('button', {
    class: 'pl-tab ' + id + (list.tab === id ? ' on' : ''), role: 'tab', 'aria-selected': String(list.tab === id), 'data-testid-path-tab': id,
    onClick: () => { list.tab = id; list.detail = null; libEdit = null; if (libLink) libLink.found = true; render(); },
  }, label + (list.loading ? '' : ' ' + list[id].length));
  const rows = h('div', { class: 'pl-rows' }, pathRowNodes(list));
  // 치는 동안 render() 를 부르면 한글 조합이 끊긴다 — 줄만 갈아 끼운다.
  const search = h('input', {
    id: 'pl-search', class: 'pl-search', type: 'text', value: libQuery, placeholder: '화면 이름 · 버튼 · 말풍선 글자 · 날짜', autocomplete: 'off', 'data-testid-path-search': '1',
    onInput: (e) => { libQuery = e.target.value; rows.replaceChildren(...pathRowNodes(list)); },
  });
  return h('div', { class: 'ap-backdrop', 'data-testid-path-list': '1', onClick: (e) => { if (e.target === e.currentTarget) close(); } }, [
    h('div', { class: 'ap-modal pl-modal' + (list.detail || missing ? ' has-detail' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': '경로 목록' }, [
      h('div', { class: 'pl-head' }, [
        h('div', { class: 'pl-title' }, '경로 목록'),
        libNote ? h('div', { class: 'pl-note', role: 'status', 'data-testid-path-note': '1' }, libNote) : null,
        h('label', { class: 'pl-search-label', for: 'pl-search' }, '찾기'),
        search,
        h('button', { class: 'end-btn', 'data-testid-path-list-close': '1', onClick: close }, '닫기'),
      ]),
      h('div', { class: 'pl-cols' }, [
        h('div', { class: 'pl-left' }, [h('div', { class: 'pl-tabs', role: 'tablist' }, [tab('approved', '정답지'), tab('failed', '오답지')]), rows]),
        h('div', { class: 'pl-right' }, list.detail ? renderPathDetail(list.detail) : missing ? renderLinkMiss() : h('div', { class: 'pl-pick' }, '왼쪽에서 경로를 누르면 걸은 순서와 말풍선이 보여요')),
      ]),
    ]),
    renderDeleteConfirm(),
  ]);
}

registerPart({
  id: 'library',
  overlay: renderPathList,
  escape: () => {
    if (libConfirm) { if (!libConfirm.busy) closeConfirm(); return true; }
    if (!state.pathList) return false;
    if (libEdit) { if (!libEdit.busy) libEdit = null; return true; } // 고치던 글만 접는다 — 목록은 그대로
    state.pathList = null;
    return true;
  },
  // 오케가 답하거나 확인하면 열어 둔 목록의 상태도 바뀐다.
  refresh: async () => {
    if (libConfirm) libMissed = true;
    if (!state.pathList || state.pathList.loading || libConfirm) return false;
    const changed = await loadPathList();
    if (changed === null) throw new Error('경로 목록을 못 읽음');
    if (libLink?.why) { const was = libLink.why; await findLinked(); if (libLink?.why !== was) return true; } // 방금 받아 온 것에 그 케이스가 있을 수 있다
    return (await reloadDetail()) || changed;
  },
});
