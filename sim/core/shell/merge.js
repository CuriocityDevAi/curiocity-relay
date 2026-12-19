// sim/core/shell/merge.js — 합쳐서 보내기: ① 고른 시안 모으기 ② 같은 부품이면 어느 쪽인지 묻기 (D10) ③ 합본을 눌러보고 보내기 (D11).
// 화면 정본 = sim/design/flow-20261212/Merge.dc.html · 자리 이름과 쓰는 법 = plans/sim-flow2-contract.md 2절

let mgBoard = { items: [], conflicts: [], merge: null, blocked: [], sent: null };  // 모양 = store/merges.mjs 의 mergeBoard
let mgOpen = false;
let mgView = null;           // 눌러보는 중인 합본 { id, at, lanes, run }
const mgUi = { busy: null, error: null, at: null, later: false }; // at = 어느 물음에서 난 일인지 (mgKey · 보내기는 'send <합본>')

const mgKey = (c) => [c.app, c.testid, c.screen, c.overlap, ...(c.overlap === 'same' ? [] : c.sides.map((s) => s.bubble))].join(' ');
const mgPicked = () => mgBoard.items.filter((i) => i.pick);
const mgAsking = () => mgBoard.conflicts.filter((c) => !c.choice);
const mgItem = (id) => mgBoard.items.find((i) => i.bubble.id === id);
const mgPart = (app, testid) => (testid === '(screen)' ? '화면 전체' : state.names?.[app]?.[testid]?.ko ?? testid);

const mgRunning = () => Object.entries(state.appBuild?.lanes ?? {}).filter(([, l]) => l?.sha7).map(([id, l]) => id + '=' + l.sha7).join('&');
async function loadMerges() {
  const { items, conflicts, merge = null, blocked = [], sent = null } = await askInTime('/sim/merges?' + mgRunning()); // reply.js
  const next = { items, conflicts, merge, blocked, sent }, changed = JSON.stringify(next) !== JSON.stringify(mgBoard);
  mgBoard = next;
  return changed;
}

const answerMerge = (c, side) => mgSave(mgKey(c), '/sim/merges/answers', { asked: c.asked, side });
const sendMerged = () => mgSave('send ' + mgBoard.merge.id, '/sim/merges/' + mgBoard.merge.id + '/send?' + mgRunning(), {});
async function mgSave(at, url, body) {
  if (mgUi.busy) return;
  Object.assign(mgUi, { busy: true, error: null, later: false, at });
  render();
  let timer;
  const done = await Promise.race([
    postJson(url, body),
    new Promise((res) => { timer = setTimeout(() => res({ ok: false, error: '서버가 답하지 않아요 — 다시 눌러 주세요' }), PP_SAVE_MS); }), // proposal.js
  ]);
  clearTimeout(timer);
  mgUi.busy = null;
  if (done?.ok) mgUi.later = !done.pushed;
  else mgUi.error = (at.startsWith('send ') ? '보내지 못했어요 · ' : '저장하지 못했어요 · ') + (done?.error ?? '서버 응답 없음');
  await loadMerges().catch(() => {}); // 못 읽어도 다음 받기 때 온다
  render();
}

// ── 그리기 ──────────────────────────────────────────────────────────────────
const MG_STALE = {
  gone: '고른 시안이 거둬졌어요 — 다시 골라 주세요',
  proposal: '고른 뒤 시안이 바뀌었어요 — 다시 보고 골라 주세요',
  under: '밑에 깐 시안이 바뀌었어요 — 다시 그려야 해요',
  code: '그린 뒤 화면 코드가 바뀌었어요 — 다시 그려야 해요',
};
const MG_WAIT = '고른 시안이 거둬졌어요 — 새 제안을 기다리는 중'; // 남은 제안이 없어 고를 것이 없다
const MG_UNSURE = {
  code: '어느 코드 위에 그렸는지 몰라서 낡았는지 견주지 못했어요',
  parts: '무엇을 바꾸는지 다 적혀 있지 않아서 부딪히는지 다 보지 못했어요',
  names: '앱의 부품 목록에 없는 이름이 있어서 부딪히는지 다 보지 못했어요',
};
const mgBlind = () => mgPicked().filter((i) => i.unsure.some((k) => k !== 'code')); // 부딪히는지 다 보지 못한 시안
// 다른 부품인데 묻는 까닭. 같은 부품(same)은 따로 적는다.
const MG_OVERLAP = {
  inside: { link: '한쪽이 다른 쪽 안에 있어요', why: '하나가 다른 하나 안에 있어서 서로 부딪힐 수 있어요.' },
  screen: { link: '한쪽은 화면 전체를 바꿔요', why: '한쪽이 화면 전체라서 서로 부딪힐 수 있어요.' },
  unsure: { link: '겹치는지 몰라서 물어요', why: '겹치는 자리인지 알 수 없어서 물어요.' },
};
const mgWhen = (at) => { const d = new Date(at ?? NaN), two = (n) => String(n).padStart(2, '0'); return Number.isNaN(+d) ? null : two(d.getMonth() + 1) + '-' + two(d.getDate()) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()); };
// 시안 위에 단 말풍선 (items[].remarks — 서버가 보내는 묶음에 싣는 것 그대로). 글은 원문 그대로 두고, 길면 접어 두었다가 펼친다.
const mgUnfolded = new Set();
const MG_LONG = 160;
// 서버가 막는 것과 같은 잣대 (store/merges.mjs blockersOf 'edited') — 합본을 그린 뒤에 달거나 고친 말은 그 합본에 안 실린다.
const mgSaidAt = (r) => String(r.edited_at ?? r.at ?? '');
function mgLate(item, r) {
  if (item.sent) return mgSaidAt(r) > String(item.sent.at ?? '') ? '보낸 뒤에 단 말 — 보낸 합본에 없음' : null;
  const m = mgBoard.merge;
  if (!m || !m.from.some((f) => f.bubble === item.bubble.id) || mgSaidAt(r) <= String(m.at ?? '')) return null;
  return (r.edited_at ? '합본 뒤에 고친 말' : '합본 뒤에 단 말') + ' — 이 합본에 안 실림';
}
function renderRemark(item, r) {
  const text = typeof r.text === 'string' && r.text.trim() ? r.text : null, files = Array.isArray(r.attachments) ? r.attachments : [];
  const long = !!text && (text.length > MG_LONG || text.split('\n').length > 3), open = mgUnfolded.has(r.id), late = mgLate(item, r);
  return h('div', { class: 'mg-remark' + (late ? ' late' : ''), 'data-testid-mg-remark': r.id }, [
    late ? h('span', { class: 'mg-chip stale', 'data-testid-mg-remark-late': r.id }, late) : null,
    text ? h('div', { class: 'mg-remark-text' + (long && !open ? ' folded' : ''), 'data-testid-mg-remark-text': r.id }, text) : null,
    long ? h('button', { class: 'mg-more', 'data-testid-mg-remark-more': r.id, onClick: () => { if (open) mgUnfolded.delete(r.id); else mgUnfolded.add(r.id); render(); } }, open ? '접기' : '펼치기') : null,
    typeof r.expected === 'string' && r.expected.trim() ? h('div', { class: 'mg-remark-text' }, '바라는 것 · ' + r.expected) : null,
    ...files.map((a) => h('div', { class: 'mg-remark-file', 'data-testid-mg-remark-file': r.id }, '📎 ' + (a?.name ?? a?.file ?? '이름 없음'))),
  ]);
}
const mgRemarks = (item) => (Array.isArray(item.remarks) ? item.remarks : []);

const mgTry = (id, p) => h('button', { class: 'pp-btn', disabled: !!state.failPanel, 'data-testid-mg-try': id, onClick: () => { mgOpen = false; openProposal(id, p); } }, '눌러보기');

function renderMergeItem(item) {
  const b = item.bubble, p = item.picked, under = item.on_top_of && mgItem(item.on_top_of.bubble);
  const when = p && mgWhen(p.base?.at);
  return h('div', { class: 'mg-card', 'data-testid-mg-item': b.id }, [
    h('div', { class: 'pp-head' }, [
      h('span', { class: 'rp-kind ' + kindOf(b) }, REPLY_KINDS[kindOf(b)]),
      h('b', { class: 'mg-no' }, '말풍선 ' + item.no),
      mgRemarks(item).length ? h('span', { class: 'mg-chip', 'data-testid-mg-remark-count': String(mgRemarks(item).length) }, '시안 위 말 ' + mgRemarks(item).length) : null,
      item.stale.length ? h('span', { class: 'mg-chip stale', 'data-testid-mg-stale': item.stale.join(' ') }, '낡음') : null,
      h('span', { class: 'mg-chip' + (item.pick ? ' picked' : ''), 'data-testid-mg-state': item.state }, item.sent ? '보냄 ✓' : item.pick ? '고름 ✓' : '고르는 중'),
    ]),
    h('div', { class: 'pp-note' }, b.where || whereOf(b.targets ?? b.testid ?? [])),
    b.text ? h('div', { class: 'mg-text' }, b.text) : null,
    h('div', { class: 'mg-pick' }, [
      h('span', {}, !item.pick ? item.proposals.map((x) => '제안 ' + x.n).join(' · ') + ' 중 아직 안 고름' : '제안 ' + item.pick.n + (p?.title ? ' · ' + p.title : '')),
      p ? mgTry(b.id, p) : null,
    ]),
    mgRemarks(item).length ? h('div', { class: 'mg-remarks' }, [h('div', { class: 'pp-note' }, '고른 시안 위에 단 말 · 합본과 같이 가요'), ...mgRemarks(item).map((r) => renderRemark(item, r))]) : null,
    when ? h('div', { class: 'pp-note' }, when + ' 의 코드 위에 그림' + (item.on_top_of ? ' · ' + (under ? '말풍선 ' + under.no : '다른 말풍선') + ' 의 제안 ' + item.on_top_of.n + ' 을 밑에 깔았어요' : '')) : null,
    ...item.stale.map((k) => h('div', { class: 'pp-error' }, k === 'gone' && !item.proposals.length ? MG_WAIT : MG_STALE[k])),
    ...item.unsure.map((k) => h('div', { class: 'pp-note', 'data-testid-mg-unsure': k }, MG_UNSURE[k])),
  ]);
}

function renderMergeList() {
  const rows = [];
  mgBoard.items.forEach((item, i) => {
    if (item.group && mgBoard.items[i - 1]?.group === item.group) {
      const ask = mgAsking().find((c) => c.sides.some((s) => s.bubble === item.bubble.id)), asking = !!ask;
      const what = ask && (MG_OVERLAP[ask.overlap]?.link ?? (ask.screens.length > 1 ? '다른 화면 · 같은 부품을 바꿔요' : '같은 화면 · 같은 부품을 바꿔요'));
      rows.push(h('div', { class: 'mg-link' + (asking ? ' on' : ''), 'data-testid-mg-link': asking ? 'asking' : 'answered' }, h('span', {}, asking ? what : '부딪히는 곳 · 답했어요')));
    }
    rows.push(renderMergeItem(item));
  });
  return h('section', { class: 'mg-box' }, [
    h('b', {}, '① 고른 시안'),
    h('div', { class: 'pp-note' }, '기준 화면 · 시안마다 적힌 시각의 코드'),
    ...rows,
    h('div', { class: 'pp-note mg-foot' }, '나중에 받는 제안은 이미 고른 시안 위에 그려요. 그래서 대부분은 처음부터 안 부딪혀요. 동시에 받은 제안끼리만 물어요.'),
  ]);
}

function renderConflict(c, i) {
  const sides = c.sides.map((s) => ({ ...s, item: mgItem(s.bubble) })), names = sides.map((s) => '말풍선 ' + s.item.no);
  const screen = c.screens.map((id) => mapScreens().find((s) => s.id === id)?.name ?? id).filter(Boolean).join(', ');
  const chose = (s) => c.choice && c.choice !== 'both' && c.choice.bubble === s.bubble, mine = mgUi.at === mgKey(c);
  const button = (on, side, text, main) => h('button', { class: 'pp-btn' + (main ? ' pick' : '') + (on ? ' mg-on' : ''), 'aria-pressed': String(!!on), disabled: !!on || c.sent || !!mgUi.busy, 'data-testid-mg-answer': String(side), onClick: () => answerMerge(c, side) }, (on ? '✓ ' : '') + text);
  return h('section', { class: 'mg-box' + (c.choice ? '' : ' ask'), 'data-testid-mg-conflict': c.testid }, [
    h('div', { class: 'pp-head' }, [
      h('b', {}, '② 부딪히는 곳 ' + (i + 1)),
      h('span', { class: 'mg-chip ' + (c.choice ? 'picked' : 'ask'), 'data-testid-mg-ask': c.choice ? 'answered' : 'asking' }, c.choice ? '답했어요' : '골라줘'),
      c.reask ? h('span', { class: 'mg-chip stale', 'data-testid-mg-reask': '1' }, '낡음') : null,
    ]),
    c.reask ? h('div', { class: 'pp-error' }, '전에 답한 뒤 시안이 바뀌어서 다시 물어요') : null,
    h('div', { class: 'mg-what', 'data-testid-mg-why': c.overlap }, [laneLabel(c.app), screen].filter(Boolean).join(' · ') + (c.overlap === 'same'
      ? ' 의 "' + mgPart(c.app, c.testid) + '" 부분을 ' + names.join(' · ') + ' 에서 서로 다르게 바꿔요.'
      : ' — ' + sides.map((s, k) => names[k] + ': ' + s.parts.map((t) => '"' + mgPart(c.app, t) + '"').join(', ')).join(' · ') + '. ' + MG_OVERLAP[c.overlap].why)),
    h('div', { class: 'pp-row' }, sides.map((s, k) => h('div', { class: 'pp-card', 'data-testid-mg-side': String(k) }, [
      h('b', { class: 'mg-side' }, names[k] + ' · 제안 ' + s.n),
      h('div', { class: 'pp-thumb' }, s.item.picked.title || '눌러볼 수 있는 시안'),
      mgTry(s.bubble, s.item.picked),
    ]))),
    h('div', { class: 'mg-acts' }, [
      ...sides.map((s, k) => button(chose(s), k, names[k] + ' 쪽으로')),
      button(c.choice === 'both', 'both', (sides.length > 2 ? '모두' : '둘 다') + ' 살려서 다시 그려줘', true),
    ]),
    c.sent ? h('div', { class: 'pp-note' }, '이미 보낸 합본에 들어간 답이에요.') : null,
    c.choice === 'both' && !c.sent ? h('div', { class: 'pp-note' }, '오케가 새 제안을 올리면 말풍선 밑에 쌓여요. 그것을 고르면 돼요.') : null,
    mine ? mgSaveNote('저장하는 중…') : null,
  ]);
}

const mgSaveNote = (busy) => (mgUi.busy ? h('div', { class: 'pp-note', role: 'status' }, busy)
  : mgUi.error ? h('div', { class: 'pp-error', role: 'alert', 'data-testid-mg-error': '1' }, mgUi.error)
  : mgUi.later ? h('div', { class: 'pp-note' }, '이 컴퓨터에 저장했어요. 오케에게는 다음 저장 때 같이 가요.') : null);

// ── ③ 합본 ──────────────────────────────────────────────────────────────────
const mgNos = (items) => '말풍선 ' + items.map((i) => i.no).join(' · ');
const mgIn = (from) => mgBoard.items.filter((i) => from.some((f) => f.bubble === i.bubble.id));
const mgTodo = () => mgBoard.items.filter((i) => i.pick && !i.sent);
const mgCarried = (inside) => inside.reduce((n, i) => n + mgRemarks(i).filter((r) => !mgLate(i, r)).length, 0);
const mgReady = () => !!mgBoard.merge && !mgBoard.blocked.length;

function mgSentBox(last) {
  const items = mgIn(last.bubbles);
  return h('section', { class: 'mg-box', 'data-testid-mg-sent': last.id }, [
    h('div', { class: 'pp-head' }, [h('b', { class: 'mg-no' }, '③ 합본 시안'), h('span', { class: 'mg-chip picked' }, '보냄')]),
    h('div', { class: 'mg-what' }, (mgWhen(last.at) ?? '') + ' 에 말풍선 ' + last.bubbles.length + '개를 합본 하나로 보냈어요.'),
    items.length ? h('div', { class: 'pp-note' }, '구현이 끝나면 ' + mgNos(items) + ' 에 같은 응답이 달리고, 전후 화면으로 확인해요.') : null,
    mgUi.at === 'send ' + last.id ? mgSaveNote('보내는 중…') : null,
  ]);
}

function renderMerged() {
  const { merge, blocked, sent, conflicts } = mgBoard, out = [];
  if (sent && !merge) out.push(mgSentBox(sent)); // 새 합본이 왔으면 그것이 먼저다
  if (!merge && !mgTodo().length) return out;
  const inside = merge ? mgIn(merge.from) : [], choosing = mgBoard.items.filter((i) => !i.pick);
  const answered = conflicts.filter((c) => c.choice && c.sides.some((s) => inside.some((i) => i.bubble.id === s.bubble)));
  const line = (on, text) => h('div', { class: 'mg-line' + (on ? ' on' : '') }, [h('b', {}, on ? '✓' : '–'), h('span', {}, text)]);
  out.push(h('section', { class: 'mg-box' + (mgReady() ? ' ready' : ''), 'data-testid-mg-merged': merge?.id ?? '' }, [
    h('div', { class: 'pp-head' }, [h('b', { class: 'mg-no' }, '③ 합본 시안'), merge ? h('span', { class: 'mg-chip picked' }, '말풍선 ' + inside.length + '개 반영') : h('span', { class: 'mg-chip' }, '기다리는 중')]),
    h('div', { class: 'pp-thumb mg-thumb' }, merge ? '고른 시안을 모두 넣은 화면 · 처음부터 끝까지 눌러볼 수 있어요' : '오케가 고른 시안을 한 화면에 그려서 올리면 여기서 눌러봐요'),
    merge ? h('button', { class: 'pp-btn', disabled: !!state.failPanel || blocked.some((b) => b.why === 'page'), 'data-testid-mg-merged-try': '1', onClick: openMerged }, '합본 눌러보기') : null,
    h('div', { class: 'mg-lines' }, [
      ...inside.map((i) => line(true, '말풍선 ' + i.no + ' · 제안 ' + merge.from.find((f) => f.bubble === i.bubble.id).n + ' 반영' + (answered.some((c) => c.sides.some((s) => s.bubble === i.bubble.id)) ? ' (부딪힌 곳은 고른 쪽으로)' : ''))),
      ...mgTodo().filter((i) => !inside.includes(i)).map((i) => line(false, '말풍선 ' + i.no + ' · 합본에 아직 없음')),
      ...choosing.map((i) => line(false, '말풍선 ' + i.no + ' · 아직 고르는 중')),
    ]),
    merge ? h('div', { class: 'mg-goes' }, [h('b', {}, '클로드 코드에 가는 것'), h('span', {}, '합본 시안 파일 1개 · 말풍선 원문 ' + inside.length + '개 · ' + (mgCarried(inside) ? '시안 위에 단 말 ' + mgCarried(inside) + '개 · ' : '') + (answered.length ? '부딪힌 곳에서 고른 답 ' + answered.length + '개' : conflicts.some((c) => !c.choice) ? '부딪힌 곳의 답은 아직' : '부딪힌 곳 없음') + ' · 기준 화면 시각 ' + (mgWhen(merge.base?.at) ?? '없음'))]) : null,
    blocked.length ? h('div', { class: 'mg-blocked', 'data-testid-mg-blocked': blocked.map((b) => b.why).join(' ') }, [h('b', {}, '아직 보낼 수 없어요'), ...blocked.map((b) => h('div', { class: 'pp-error' }, b.text))]) : null,
    h('div', { class: 'mg-acts' }, [
      h('button', { class: 'pp-btn pick', disabled: !mgReady() || !!mgUi.busy, 'data-testid-mg-send': '1', onClick: sendMerged }, '이 합본으로 구현 보내기'),
      mgReady() && choosing.length ? h('button', { class: 'pp-btn', 'data-testid-mg-wait': '1', onClick: closeMerge }, mgNos(choosing) + ' 기다리기') : null,
    ]),
    merge && mgUi.at === 'send ' + merge.id ? mgSaveNote('보내는 중…') : null,
    inside.length ? h('div', { class: 'pp-note' }, '구현이 끝나면 ' + mgNos(inside) + ' 에 같은 응답이 달리고, 전후 화면으로 확인해요.') : null,
  ]));
  return out;
}

// 눌러보기 — 시안처럼 진짜 앱 위에 덮는다. 여기서 누른 것은 셸로 안 들어간다 (proposal.js 가 모르는 창의 말을 모두 막는다).
function openMerged() {
  const named = [...new Set(mgIn(mgBoard.merge.from).flatMap((i) => i.picked?.changes ?? []).map((c) => c.app))].filter((a) => frameRefs[a]);
  closeProposal();
  state.sel = [];
  for (const a of state.appIds) _sendClearSel(a);
  mgView = { id: mgBoard.merge.id, at: mgBoard.merge.at, lanes: named.length ? named : state.appIds.slice(0, 1), run: state.runId };
  mgOpen = false;
  Object.assign(state, { sentBubbles: null, pathList: null });
  render();
  document.querySelector('.pp-band')?.scrollIntoView({ block: 'nearest' });
}
const closeMerged = (back) => { mgView = null; mgOpen = back; render(); };

function renderMergedBand() {
  if (mgView && (ppView || mgView.run !== state.runId)) mgView = null; // 다른 시안을 열었거나 새로 시작했다
  if (!mgView) return null;
  return h('div', { class: 'pp-band', 'data-testid-mg-band': mgView.id }, [
    h('b', { class: 'pp-band-text', role: 'status' }, '합본을 보는 중 · 진짜 코드가 아니에요'),
    mgBoard.merge?.id !== mgView.id ? h('span', { class: 'pp-error', role: 'alert' }, '이 합본은 이제 보낼 것이 아니에요') : null,
    h('span', { class: 'pp-note' }, '말풍선은 돌아간 뒤에 달 수 있어요'),
    h('span', { class: 'pp-gap' }),
    h('button', { class: 'pp-btn', 'data-testid-mg-to-panel': '1', onClick: () => closeMerged(true) }, '합치기로 돌아가기'),
    h('button', { class: 'pp-btn back', 'data-testid-mg-back': '1', onClick: () => closeMerged(false) }, '지금 코드로 돌아가기'),
  ]);
}

// proposal.js 의 것이 먼저 그려진다 — 거기서 앱의 잠금을 시안에 맞춰 놓으므로 합본을 볼 때만 다시 잠근다.
function paintMerged(app, body) {
  const ref = frameRefs[app], shown = !!mgView?.lanes.includes(app), old = ref.stage.querySelector('.mg-mock');
  const src = shown ? `/sim/merges/${mgView.id}/?app=${app}&at=${encodeURIComponent(mgView.at ?? '')}` : null;
  if (mgView) laneView(ref).inert = true;
  if (old && old.getAttribute('src') !== src) old.remove();
  if (src && !ref.stage.querySelector('.mg-mock')) ref.stage.append(h('iframe', { class: 'mg-mock', src, sandbox: 'allow-scripts allow-forms allow-modals', title: '합본 시안', 'data-testid-mg-mock': app }));
  body.querySelector('.mg-veil')?.remove();
  if (mgView && !shown) body.append(h('div', { class: 'pp-veil mg-veil' }, h('span', {}, '이 합본에서는 안 바뀌는 화면이에요 · 보는 동안은 눌리지 않아요')));
}

const MG_RULES = [
  '다른 화면을 바꾸는 시안끼리는 묻지 않고 합쳐요.',
  '같은 부품을 바꾸거나 한쪽이 다른 쪽 안에 있으면 반드시 물어요. 조용히 한쪽을 고르지 않아요.',
  '같은 화면인데 겹치는지 모르면 그것도 물어요.',
  '기준 화면이 그 사이 바뀌었으면 시안에 "낡음"을 붙이고 다시 그려요.',
  '시안은 눌러보는 그림이에요. 진짜 코드를 합치는 일은 클로드 코드가 합본을 보고 한 번에 해요.',
];
const closeMerge = () => { mgOpen = false; render(); };
function renderMergePanel() {
  if (!mgOpen) return null;
  const tops = [...document.querySelectorAll('.mg-cols, .mg-col')].map((el) => el.scrollTop);
  if (tops.some(Boolean)) queueMicrotask(() => document.querySelectorAll('.mg-cols, .mg-col').forEach((el, i) => { el.scrollTop = tops[i] ?? 0; }));
  return h('div', { class: 'ap-backdrop', 'data-testid-mg-panel': '1', onClick: (e) => { if (e.target === e.currentTarget) closeMerge(); } },
    h('div', { class: 'ap-modal mg-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': '고른 시안 합치기' }, [
      h('div', { class: 'fp-head' }, [
        h('div', { class: 'fp-title' }, '고른 시안 합치기'),
        h('span', { class: 'fp-sub' }, '말풍선마다 따로 구현을 보내지 않아요. 합본 하나를 눌러보고 보내요.'),
        h('button', { class: 'ap-close', 'aria-label': '닫기', 'data-testid-mg-close': '1', onClick: closeMerge }, '✕'),
      ]),
      h('div', { class: 'mg-cols' }, [
        h('div', { class: 'mg-col' }, renderMergeList()),
        h('div', { class: 'mg-col' }, [
          ...(mgBoard.conflicts.length ? mgBoard.conflicts.map(renderConflict)
            : [h('section', { class: 'mg-box', 'data-testid-mg-clear': '1' }, [h('b', {}, '② 부딪히는 곳 없음'), h('div', { class: 'pp-note' }, mgBlind().length ? MG_UNSURE[mgBlind()[0].unsure.find((k) => k !== 'code')]
              : ['남은 시안이 없어서 물을 것이 없어요.', '남은 시안이 하나라 물을 것이 없어요.'][mgPicked().filter((i) => i.picked).length] ?? '고른 시안이 서로 다른 부품을 바꿔요. 물을 것이 없어요.')])]),
          h('section', { class: 'mg-box' }, [h('b', {}, '정해 둔 규칙'), ...MG_RULES.map((t) => h('div', { class: 'mg-what' }, '· ' + t))]),
        ]),
        h('div', { class: 'mg-col' }, renderMerged()),
      ]),
    ]));
}

registerPart({
  id: 'merge',
  header: () => {
    const n = mgPicked().length, ask = mgAsking().length, blind = mgBlind().length, ready = mgReady();
    if (!n) return null;
    return h('button', { class: 'pp-count' + (ask || ready ? ' on' : ''), 'data-testid-mg-count': String(ask), onClick: () => { mgOpen = true; render(); } }, ask ? '부딪힘 ' + ask : ready ? '합본 왔어요' : blind ? '확인 필요 ' + blind : mgTodo().length ? '고른 시안 ' + n : '합본 보냄'); // 길면 머리줄이 접혀 앱 화면이 밀린다
  },
  banner: renderMergedBand,
  overlay: renderMergePanel,
  escape: () => {
    if (!mgOpen) return false;
    mgOpen = false;
    return true;
  },
  paintFrame: paintMerged,
  pausesWalk: () => !!mgView,
  refresh: loadMerges,
});
