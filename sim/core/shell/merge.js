// sim/core/shell/merge.js — 합쳐서 보내기 ①② (D10): 고른 시안 모으기 · 같은 부품이면 어느 쪽인지 묻기. ③ 합본 보내기는 D11.
// 화면 정본 = sim/design/flow-20261212/Merge.dc.html · 자리 이름과 쓰는 법 = plans/sim-flow2-contract.md 2절

let mgBoard = { items: [], conflicts: [] };  // 모양 = store/merges.mjs 의 mergeBoard
let mgOpen = false;
const mgUi = { busy: null, error: null, at: null, later: false }; // at = 어느 물음에서 난 일인지 (mgKey)

const mgKey = (c) => [c.app, c.testid, c.screen, c.overlap, ...(c.overlap === 'same' ? [] : c.sides.map((s) => s.bubble))].join(' ');
const mgPicked = () => mgBoard.items.filter((i) => i.pick);
const mgAsking = () => mgBoard.conflicts.filter((c) => !c.choice);
const mgItem = (id) => mgBoard.items.find((i) => i.bubble.id === id);
const mgPart = (app, testid) => (testid === '(screen)' ? '화면 전체' : state.names?.[app]?.[testid]?.ko ?? testid);

async function loadMerges() {
  const lanes = Object.entries(state.appBuild?.lanes ?? {}).filter(([, l]) => l?.sha7).map(([id, l]) => id + '=' + l.sha7);
  const { items, conflicts } = await askInTime('/sim/merges?' + lanes.join('&')); // reply.js
  const changed = JSON.stringify([items, conflicts]) !== JSON.stringify([mgBoard.items, mgBoard.conflicts]);
  mgBoard = { items, conflicts };
  return changed;
}

async function answerMerge(c, side) {
  if (mgUi.busy) return;
  Object.assign(mgUi, { busy: c.asked, error: null, later: false, at: mgKey(c) });
  render();
  let timer;
  const done = await Promise.race([
    postJson('/sim/merges/answers', { asked: c.asked, side }),
    new Promise((res) => { timer = setTimeout(() => res({ ok: false, error: '서버가 답하지 않아요 — 다시 눌러 주세요' }), PP_SAVE_MS); }), // proposal.js
  ]);
  clearTimeout(timer);
  mgUi.busy = null;
  if (done?.ok) mgUi.later = !done.pushed;
  else mgUi.error = '저장하지 못했어요 · ' + (done?.error ?? '서버 응답 없음');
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
const mgWhen = (at) => { const d = new Date(at), two = (n) => String(n).padStart(2, '0'); return Number.isNaN(+d) ? null : two(d.getMonth() + 1) + '-' + two(d.getDate()) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()); };
const mgTry = (id, p) => h('button', { class: 'pp-btn', disabled: !!state.failPanel, 'data-testid-mg-try': id, onClick: () => { mgOpen = false; openProposal(id, p); } }, '눌러보기');

function renderMergeItem(item) {
  const b = item.bubble, p = item.picked, under = item.on_top_of && mgItem(item.on_top_of.bubble);
  const when = p && mgWhen(p.base?.at);
  return h('div', { class: 'mg-card', 'data-testid-mg-item': b.id }, [
    h('div', { class: 'pp-head' }, [
      h('span', { class: 'rp-kind ' + kindOf(b) }, REPLY_KINDS[kindOf(b)]),
      h('b', { class: 'mg-no' }, '말풍선 ' + item.no),
      item.stale.length ? h('span', { class: 'mg-chip stale', 'data-testid-mg-stale': item.stale.join(' ') }, '낡음') : null,
      h('span', { class: 'mg-chip' + (item.pick ? ' picked' : ''), 'data-testid-mg-state': item.state }, item.pick ? '고름 ✓' : '고르는 중'),
    ]),
    h('div', { class: 'pp-note' }, b.where || whereOf(b.targets ?? b.testid ?? [])),
    b.text ? h('div', { class: 'mg-text' }, b.text) : null,
    h('div', { class: 'mg-pick' }, [
      h('span', {}, !item.pick ? item.proposals.map((x) => '제안 ' + x.n).join(' · ') + ' 중 아직 안 고름' : '제안 ' + item.pick.n + (p?.title ? ' · ' + p.title : '')),
      p ? mgTry(b.id, p) : null,
    ]),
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
  const button = (on, side, text, main) => h('button', { class: 'pp-btn' + (main ? ' pick' : '') + (on ? ' mg-on' : ''), 'aria-pressed': String(!!on), disabled: !!on || !!mgUi.busy, 'data-testid-mg-answer': String(side), onClick: () => answerMerge(c, side) }, (on ? '✓ ' : '') + text);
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
    c.choice === 'both' ? h('div', { class: 'pp-note' }, '오케가 새 제안을 올리면 말풍선 밑에 쌓여요. 그것을 고르면 돼요.') : null,
    mine && mgUi.busy ? h('div', { class: 'pp-note', role: 'status' }, '저장하는 중…')
      : mine && mgUi.error ? h('div', { class: 'pp-error', role: 'alert', 'data-testid-mg-error': '1' }, mgUi.error)
      : mine && mgUi.later ? h('div', { class: 'pp-note' }, '이 컴퓨터에 저장했어요. 오케에게는 다음 저장 때 같이 가요.') : null,
  ]);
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
        h('span', { class: 'fp-sub' }, '말풍선마다 따로 구현을 보내지 않아요. 부딪히는 곳만 골라 주면 돼요.'),
        h('button', { class: 'ap-close', 'aria-label': '닫기', 'data-testid-mg-close': '1', onClick: closeMerge }, '✕'),
      ]),
      h('div', { class: 'mg-cols' }, [
        h('div', { class: 'mg-col' }, renderMergeList()),
        h('div', { class: 'mg-col' }, [
          ...(mgBoard.conflicts.length ? mgBoard.conflicts.map(renderConflict)
            : [h('section', { class: 'mg-box', 'data-testid-mg-clear': '1' }, [h('b', {}, '② 부딪히는 곳 없음'), h('div', { class: 'pp-note' }, mgBlind().length ? MG_UNSURE[mgBlind()[0].unsure.find((k) => k !== 'code')] : '고른 시안이 서로 다른 부품을 바꿔요. 물을 것이 없어요.')])]),
          h('section', { class: 'mg-box' }, [h('b', {}, '정해 둔 규칙'), ...MG_RULES.map((t) => h('div', { class: 'mg-what' }, '· ' + t))]),
        ]),
      ]),
    ]));
}

registerPart({
  id: 'merge',
  header: () => {
    const n = mgPicked().length, ask = mgAsking().length, blind = mgBlind().length;
    if (!n) return null;
    return h('button', { class: 'pp-count' + (ask ? ' on' : ''), 'data-testid-mg-count': String(ask), onClick: () => { mgOpen = true; render(); } }, ask ? '부딪힘 ' + ask : blind ? '확인 필요 ' + blind : '고른 시안 ' + n); // 길면 머리줄이 접혀 앱 화면이 밀린다
  },
  overlay: renderMergePanel,
  escape: () => {
    if (!mgOpen) return false;
    mgOpen = false;
    return true;
  },
  refresh: loadMerges,
});
