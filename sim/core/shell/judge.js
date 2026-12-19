// sim/core/shell/judge.js — M3-1212-C: 경로 기록 자동 판정 (순수 함수 · DOM 없음 · 상태 없음).
// 단계마다 읽은 화면 값을 기계가 먼저 판정하고, 사람에게 물을 것(예외)만 골라낸다.
// 무엇을 읽고 무엇끼리 같아야 하는지는 앱의 후보 목록(expected-candidates.json)이 정한다 (A4).

// 두 화면이 이만큼 같이 떠 있는데도 다르면 불일치. 그보다 짧으면 한쪽이 아직 따라오는 중이다.
const JUDGE_SETTLE_MS = 3000;
// 새 화면이 그려지기 전에 읽힌 이전 화면 값은 이만큼도 못 버틴다.
const JUDGE_FLICKER_MS = 400;

// "Rp 32,000.00" = "IDR 32.000" = 32000. 금액이 없으면 null.
function parseAmount(text) {
  // "#10 · IDR 32,000" 의 10 은 주문 번호지 금액이 아니다.
  const m = String(text ?? '').replace(/#\s*\d+/g, ' ').match(/[-−]?\s*\d[\d.,  ]*/);
  if (!m) return null;
  const raw = m[0].replace(/[\s ]/g, '').replace('−', '-').replace(/[.,]+$/, '');
  // 마지막 구분자 뒤가 1~2자리면 소수점, 아니면 전부 천 단위 구분자.
  const dec = raw.match(/[.,](\d{1,2})$/);
  const whole = (dec ? raw.slice(0, -dec[0].length) : raw).replace(/[.,]/g, '');
  const n = Number(whole + (dec ? '.' + dec[1] : ''));
  return Number.isFinite(n) ? n : null;
}

function normalizeValue(cand, text) {
  if (cand.value_type === 'amount') return parseAmount(text);
  const t = String(text ?? '').replace(/\s+/g, ' ').trim();
  return t || null;
}

const candKey = (c) => (c.app || '') + ':' + c.testid;

// 한 번 읽은 값을 그 단계 기록에 합친다. 화면이 저절로 넘어가 사라진 값은 gone 으로 남긴다.
function mergeSample(prev, sample, t) {
  const text = String(sample?.text ?? '').trim();
  if (sample?.visible) {
    if (prev?.visible && !prev.gone && prev.text === text) return { ...prev, last: t };
    // 같은 단계 안에서 바뀌기 전 값도 잊지 않는다 — 잠깐 달랐던 흔적을 남기기 위해.
    const past = prev?.past ?? [];
    const held = prev?.visible && prev.text !== text && prev.last - prev.since >= JUDGE_FLICKER_MS;
    const all = held ? [...past, { text: prev.text, since: prev.since, last: prev.last }] : past;
    return { text, visible: true, since: t, last: t, ...(all.length ? { past: all } : {}) };
  }
  if (prev?.visible && (prev.gone || prev.last - prev.since >= JUDGE_FLICKER_MS)) return { ...prev, gone: true };
  return { text: '', visible: false, since: t, last: t };
}

// 같은 경로를 걸었는지 비교하는 지문 — 정답지는 같은 경로끼리만 비교한다.
//   숫자판에서 무슨 숫자를 눌렀는지는 지문에 넣지 않는다 (번호가 정답지에 남는다). material.mjs 와 같은 규칙.
const maskKeyDigits = (t) => String(t ?? '').replace(/(key-)\d+/g, '$1•');
function walkKeyOf(steps) {
  return (steps || []).map((s) => (s.app || '') + ':' + maskKeyDigits(s.testid || s.label || s.kind)).join('>');
}

/**
 * @param steps      [{n, app, screen, …}]
 * @param values     { n: { "<app>:<testid>": {text, visible, since?, last?, gone?} } }
 * @param alerts     { n: [{app, text}] }
 * @param spec       { candidates, match_groups }
 * @param prior      이전 정답지 (없으면 null)
 * @returns { auto:[{label,text,from,to,eye}], notes:[{id,label,text,from,to}], exceptions:[{id,kind,stepN,to,apps,title,detail,covers,…}], rows }
 *   auto.eye = 짝도 비교 기준도 없어 기계가 맞는지 모르는 값 · notes = 잠깐 달랐다가 맞은 것 (묻지 않고 남기기만)
 */
function judgeWalk({ steps = [], values = {}, alerts = {}, spec = null, prior = null }) {
  const cands = (spec?.candidates ?? []).filter((c) => c && c.testid && c.app);
  const byKey = Object.fromEntries(cands.map((c) => [c.key, c]));
  const groups = (spec?.match_groups ?? [])
    .map((g) => ({ ...g, members: g.keys.map((k) => byKey[k]).filter(Boolean) }))
    .filter((g) => g.members.length > 1);
  const exceptions = new Map();
  const auto = [];
  const rows = [];
  const skipped = new Set(); // "<n>#<key>" — 아직 따라오는 중이던 값. 정답지에 넣지 않는다.

  // 같은 예외가 이어지면 한 줄로 묶는다.
  const raise = (id, stepN, ex, coveredKeys = [], from = stepN) => {
    const cur = exceptions.get(id) ?? { id, stepN: from, to: stepN, covers: [], ...ex };
    cur.stepN = Math.min(cur.stepN, from);
    cur.to = Math.max(cur.to, stepN);
    cur.covers.push(...coveredKeys.map((k) => stepN + '#' + k));
    exceptions.set(id, cur);
  };
  const shown = (n, c) => {
    const v = values[n]?.[candKey(c)];
    return v?.visible ? v : null;
  };

  // 1. 화면에 뜬 오류 문구
  for (const s of steps) {
    for (const a of alerts[s.n] ?? []) {
      raise('error:' + a.app + ':' + a.text, s.n, { kind: 'error', apps: [a.app], title: '화면에 오류가 떴어요', detail: a.text });
    }
  }

  // 2. 값 읽기 + 보여야 할 것이 보였는지
  for (const s of steps) {
    for (const c of cands) {
      const v = shown(s.n, c);
      if (!v) {
        const partner = c.visible_with ? byKey[c.visible_with] : null;
        const p = partner && shown(s.n, partner);
        if (p && !p.gone && p.last - p.since >= JUDGE_SETTLE_MS) {
          raise('missing:' + c.key, s.n, {
            kind: 'missing', apps: [c.app], cand: c, title: c.label_ko + '이(가) 안 보여요',
            detail: partner.label_ko + '은(는) 보이는데 ' + c.label_ko + '은(는) 화면에 없었어요',
          });
        }
        continue;
      }
      const unread = c.assert_type === 'visible' ? false
        : c.assert_type === 'numeric_fuzzy' ? !/\d/.test(v.text) : normalizeValue(c, v.text) === null;
      if (unread) {
        raise('unread:' + c.key, s.n, {
          kind: 'unread', apps: [c.app], cand: c, title: c.label_ko + ' 값을 못 읽었어요',
          detail: v.text ? '화면 글자: ' + v.text : '칸은 보이는데 비어 있어요',
        }, [c.key]);
      }
      rows.push({ stepN: s.n, screenName: s.screen || '(화면 미지정)', app: c.app, candidate: c, value: v });
    }
  }

  // 3. 짝지은 화면끼리 같은 값인지
  const grouped = new Set(); // 짝이 맞은 "<n>#<key>" — 낱개 줄로 또 쓰지 않는다
  const notes = new Map();
  const note = (g, id, n, text, from = n) => {
    const cur = notes.get(id) ?? { id, label: g.label, text, from, to: n };
    cur.from = Math.min(cur.from, from);
    cur.to = Math.max(cur.to, n);
    notes.set(id, cur);
  };
  const overlapOf = (vs) => Math.min(...vs.map((v) => v.last)) - Math.max(...vs.map((v) => v.since));
  for (const g of groups) {
    const idOf = (xs) => g.label + ':' + xs.map((x) => x.norm).join('|');
    const exOf = (xs) => ({
      kind: 'mismatch', apps: xs.map((x) => x.c.app), cand: xs[xs.length - 1].c,
      title: g.label + '이(가) 서로 달라요', detail: xs.map((x) => x.c.label_ko + ' ' + x.v.text).join(' ↔ '),
    });
    const apart = (xs, at) => ({
      ...exOf(xs), kind: 'uncompared', at, title: g.label + ' — 비교 못 함',
      detail: exOf(xs).detail + ' · 두 값이 동시에 떠 있던 적이 없어요',
    });
    let pending = []; // 뒤에서 맞는 걸 보면 참고로 남기고, 끝까지 못 보면 묻는다
    const uncompared = [];
    const lastSeen = {}; // key → 가장 최근에 보인 단계의 값
    for (const s of steps) {
      const got = g.members.map((c) => ({ c, v: shown(s.n, c), n: s.n }))
        .map((x) => ({ ...x, norm: x.v && normalizeValue(x.c, x.v.text) })).filter((x) => x.norm !== null && x.v);

      // 이 단계 안에서 바뀌기 전 값이 상대 화면과 달랐는지
      const spans = got.map((x) => [...(x.v.past ?? []).map((v) => ({ ...x, v, norm: normalizeValue(x.c, v.text), old: true })), x]);
      spans.forEach((xs, i) => spans.slice(i + 1).forEach((ys) => xs.forEach((x) => ys.forEach((y) => {
        if (!(x.old || y.old) || x.norm === null || y.norm === null || x.norm === y.norm) return;
        const together = overlapOf([x.v, y.v]);
        if (together >= JUDGE_SETTLE_MS) raise('mismatch:' + idOf([x, y]), s.n, exOf([x, y]));
        else if (together >= 0) note(g, idOf([x, y]), s.n, exOf([x, y]).detail);
      }))));

      if (got.length === 1) {
        // 짝이 이미 다른 화면으로 넘어간 뒤 — 짝이 마지막으로 보여 준 값과 견준다.
        const x = got[0];
        const partner = g.members.filter((c) => c !== x.c && lastSeen[c.key]).map((c) => lastSeen[c.key]).sort((p, q) => q.n - p.n)[0];
        if (partner && partner.norm !== x.norm) {
          const xs = g.members.filter((c) => c === x.c || c === partner.c).map((c) => (c === x.c ? x : partner));
          pending.push({ id: idOf(xs), kind: 'uncompared', n: s.n, from: partner.n, ex: apart(xs, { [partner.c.app]: partner.n, [x.c.app]: s.n }), keys: [x.c.key] });
        }
      }
      got.forEach((x) => { lastSeen[x.c.key] = x; });
      if (got.length < 2) continue;

      if (got.every((x) => x.norm === got[0].norm)) {
        got.forEach((x) => grouped.add(s.n + '#' + x.c.key));
        pending.forEach((p) => note(g, p.id, p.n, p.ex.detail, p.from));
        pending = [];
        continue;
      }
      const id = idOf(got), keys = got.map((x) => x.c.key);
      const overlap = got.every((x) => x.v.since != null) ? overlapOf(got.map((x) => x.v)) : Infinity;
      // 둘 다 아직 떠 있으면 조금 어긋난 건 읽은 순서 차이일 뿐이다.
      if (overlap < -JUDGE_FLICKER_MS || (overlap < 0 && got.some((x) => x.v.gone))) {
        uncompared.push({ id, n: s.n, ex: apart(got, Object.fromEntries(got.map((x) => [x.c.app, s.n]))), keys });
      } else if (overlap < JUDGE_SETTLE_MS) {
        pending.push({ id, kind: 'mismatch', n: s.n, from: s.n, ex: exOf(got), keys });
        keys.forEach((k) => skipped.add(s.n + '#' + k));
      } else {
        raise('mismatch:' + id, s.n, exOf(got), keys);
      }
    }
    // 끝까지 맞는 걸 못 봤으면 "따라오는 중" 이라고 넘길 수 없다.
    for (const p of pending.filter((x) => x.kind === 'mismatch')) raise('mismatch:' + p.id, p.n, p.ex, p.keys);
    // 같은 두 값이 이미 "서로 달라요" 로 올라갔으면 거기에 합친다 — 같은 일을 두 번 묻지 않는다.
    for (const p of [...uncompared, ...pending.filter((x) => x.kind === 'uncompared')]) {
      const known = exceptions.has('mismatch:' + p.id) ? 'mismatch:' : 'uncompared:';
      raise(known + p.id, p.n, p.ex, p.keys, known === 'mismatch:' ? p.n : p.from);
    }
  }

  // 4. 같은 경로의 이전 정답지와 비교
  const priorComparable = !!prior && !!prior.walk && prior.walk === walkKeyOf(steps);
  if (priorComparable) {
    const before = {};
    for (const st of prior.steps ?? []) {
      for (const v of st.values ?? []) (before[v.key] ??= []).push(v);
    }
    // 빨리 지나가면 값 몇 개는 안 읽힌다. 같은 금액이 저번 기록 어디에든 있으면 처음 보는 금액이 아니다.
    const knownAmounts = Object.entries(before).filter(([key]) => byKey[key]?.value_type === 'amount')
      .flatMap(([, vs]) => vs.map((v) => parseAmount(v.expected)));
    const flagged = new Set([...exceptions.values()].flatMap((e) => e.covers));
    for (const r of rows) {
      const c = r.candidate, id = r.stepN + '#' + c.key;
      if (c.assert_type !== 'exact' || flagged.has(id) || skipped.has(id)) continue;
      const known = before[c.key]?.map((v) => normalizeValue(c, v.expected)) ?? (c.value_type === 'amount' ? knownAmounts : []);
      const now = normalizeValue(c, r.value.text);
      if (known.includes(now)) continue;
      raise('new:' + c.key + ':' + now, r.stepN, {
        kind: 'new', apps: [c.app], cand: c, title: c.label_ko + ' — 처음 보는 값이에요',
        detail: before[c.key] ? '저번 승인 ' + before[c.key][0].expected + ' → 이번 ' + r.value.text : '저번엔 없던 값 · 이번 ' + r.value.text,
      }, [c.key]);
    }
    const seenKeys = new Set(rows.map((r) => r.candidate.key));
    const lastN = steps[steps.length - 1]?.n ?? 0;
    for (const key of Object.keys(before)) {
      const c = byKey[key];
      if (c?.assert_type !== 'visible' || seenKeys.has(key) || exceptions.has('missing:' + key)) continue;
      raise('missing:' + key, lastN, {
        kind: 'missing', apps: [c.app], cand: c, title: c.label_ko + '이(가) 안 보여요', detail: '저번 승인 때는 보였어요',
      });
    }
  }

  // 5. 자동 통과 줄 — 같은 값이 이어지면 한 줄
  const covered = new Set([...[...exceptions.values()].flatMap((e) => e.covers), ...skipped]);
  const addRun = (runs, label, norm, text, n, eye = false) => {
    const last = runs[runs.length - 1];
    if (last && last.norm === norm) { last.to = n; last.count += 1; } else runs.push({ label, norm, text, from: n, to: n, count: 1, eye });
  };
  for (const g of groups) {
    const runs = [];
    for (const s of steps) {
      const c = g.members.find((m) => grouped.has(s.n + '#' + m.key) && !covered.has(s.n + '#' + m.key));
      if (!c) continue;
      const v = shown(s.n, c);
      addRun(runs, g.label + ' · ' + g.members.length + '개 화면 일치', normalizeValue(c, v.text), v.text, s.n);
    }
    auto.push(...runs);
  }
  for (const c of cands) {
    const runs = [];
    for (const r of rows) {
      const id = r.stepN + '#' + c.key;
      if (r.candidate !== c || grouped.has(id) || covered.has(id)) continue;
      if (c.assert_type === 'visible') addRun(runs, c.label_ko, 'seen', '보임', r.stepN);
      else addRun(runs, c.label_ko, normalizeValue(c, r.value.text), r.value.text, r.stepN, c.assert_type === 'exact' && !priorComparable);
    }
    auto.push(...runs);
  }
  auto.sort((a, b) => a.from - b.from);

  return {
    auto, priorComparable,
    notes: [...notes.values()].filter((x) => !exceptions.has('mismatch:' + x.id) && !exceptions.has('uncompared:' + x.id)).sort((a, b) => a.from - b.from),
    exceptions: [...exceptions.values()].sort((a, b) => a.stepN - b.stepN),
    rows: rows.filter((r) => !skipped.has(r.stepN + '#' + r.candidate.key)),
  };
}

// 정답지에 남을 값 = 읽은 줄에서 사람이 "틀렸어요" 한 예외의 값을 뺀 것. 0 개면 자동 시험이 견줄 것이 없다 (M2-1219-A).
function keptRows(verdict, rowChecks = {}) {
  const dropped = new Set(verdict.exceptions.filter((ex) => rowChecks[ex.id] === '✕').flatMap((ex) => ex.covers));
  return verdict.rows.filter((r) => !dropped.has(r.stepN + '#' + r.candidate.key));
}

// 길이 앱 설정에 적은 끝 화면(ends = 지도 화면 id)에 한 번이라도 닿았나. 선언이 없으면 null (묻지 않는다).
//   누른 화면 · 단계 뒤 떠 있던 화면 · 그 화면의 표식으로 읽힌 값 — 끝 화면이 스스로 넘어가 버려도 읽힌 값은 남는다.
function reachedEnd({ steps = [], evidence = {}, screens = [], ends = [], screenOf = () => null }) {
  if (!ends?.length) return null;
  const isEnd = (id) => ends.includes(id);
  const marks = screens.filter((s) => isEnd(s.id)).flatMap((s) => (s.non_action_testids ?? []).map((t) => s.app + ':' + t));
  return steps.some((s) => isEnd(s.screen) || isEnd(screenOf(s))
    || Object.values(evidence.lanes?.[s.n] ?? {}).some(isEnd)
    || Object.entries(evidence.screens?.[s.n] ?? {}).some(([app, at]) => isEnd(at) || isEnd(screenOf({ app, screen: at })))
    || marks.some((k) => evidence.values?.[s.n]?.[k]?.visible));
}

// 단계마다 직전과 달라진 값. 처음 나타난 값은 from = null.
function valueChanges({ steps = [], values = {}, spec = null }) {
  const out = {};
  const before = {};
  for (const s of steps) {
    for (const c of spec?.candidates ?? []) {
      if (c.no_chip) continue; // 검사만 하고 타임라인 칸에는 안 적는다 (긴 글)
      const v = values[s.n]?.[candKey(c)];
      if (!v?.visible || (c.assert_type !== 'visible' && !v.text)) continue;
      const norm = c.assert_type === 'visible' ? 'seen' : normalizeValue(c, v.text);
      const prev = before[c.key];
      if (!prev || prev.norm !== norm) {
        (out[s.n] ??= []).push({ app: c.app, label: c.label_ko, from: prev?.text ?? null, to: c.assert_type === 'visible' ? '' : v.text });
      }
      before[c.key] = { norm, text: v.text };
    }
  }
  return out;
}

// 흐름 글 요약: "판매 → 장바구니 → 완료 · 합계 Rp 32,000"
function flowSummary({ screens = [], values = {}, steps = [], spec = null }) {
  const path = screens.filter(Boolean).filter((name, i, all) => name !== all[i - 1]);
  let total = null;
  for (const s of steps) {
    for (const c of spec?.candidates ?? []) {
      const v = values[s.n]?.[candKey(c)];
      if (c.headline && v?.visible && normalizeValue(c, v.text) !== null) total = v.text;
    }
  }
  return path.join(' → ') + (total ? ' · 합계 ' + total : '');
}
