// 부품과 화면의 이름 맞추기 · 두 부품이 겹치는지 (M1-1214-I). 합치기(merges.mjs)와 올리는 검사(outbox.mjs)가 같이 쓴다.
// 모르면 겹치는 쪽으로 본다 — 더 묻는 것은 괜찮고, 덜 묻으면 부딪힌 시안이 섞인 채 구현으로 간다.
import fs from 'fs';
import path from 'path';
import { loadAdapter, mergeParts } from '../replay/adapter-manifest.mjs';

export const WHOLE = '(screen)'; // [화면 전체] 로 고른 자리의 이름 (shell/app.js 의 '(screen)')
const APPS_DIR = path.resolve(import.meta.dirname, '../../apps');
const fold = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

/** 적힌 글자에서 testid 만 꺼낸다: [data-testid="pay-btn"] → pay-btn. testid 로 볼 수 없으면 null. */
export function testidOf(raw) {
  const text = String(raw ?? '').trim();
  if (fold(text) === WHOLE) return WHOLE;
  const id = /^[\w-]*\[\s*(?:data-)?testid\s*=\s*(["']?)([^"'\]]+)\1\s*\]$/i.exec(text)?.[2].trim() ?? text;
  return /^\w[\w.:-]*$/.test(id) ? id : null;
}

/**
 * 앱의 부품 목록. names = { <앱>: names/<앱>.json } · screens = build/action-map.json 의 screens · together = sim.config.json 의 screens_together. 다 없어도 된다.
 *   part(c)          변경 한 줄 → { app, testid, key, whole, vague, listed, screens, screen }. screens = 있을 수 있는 화면들(null = 어느 화면인지 모름)
 *   overlap(x, y, above)  겹치는 까닭 same · inside · screen · unsure, 안 겹치면 null. above = chainsOf 의 것
 */
export function partBook({ names = {}, screens = [], together = null } = {}) {
  // 화면 지도에는 따로 적혀 있지만 실제로는 같이 보이는 화면 묶음. 묶음 표가 있는데 거기 없는 화면은 아직 안 따져 본 것이라 어디와도 같이 보인다고 본다.
  const groups = (together?.groups ?? []).map((g) => new Set(g.screens)), reviewed = new Set([...groups.flatMap((g) => [...g]), ...Object.keys(together?.alone ?? {})]);
  const beside = (s, t) => s === t || (together && (!reviewed.has(s) || !reviewed.has(t))) || groups.some((g) => g.has(s) && g.has(t));
  // 여러 화면에 같이 나오는 부품(머리줄 · 떠 있는 창). 끝의 * 는 그 뒤가 무엇이든.
  const sharedOn = (app, id) => (together?.shared_parts ?? []).filter((p) => p.app === app && p.testids.some((t) => (t.endsWith('*') ? fold(id).startsWith(fold(t.slice(0, -1))) : fold(id) === fold(t))))
    .flatMap((p) => (p.screens === '*' ? screens.filter((s) => s.app === app).map((s) => s.id) : p.screens));
  const books = new Map();
  const bookOf = (app) => {
    if (books.has(app)) return books.get(app);
    const book = { ids: new Map(), words: new Map(), screens: new Map(), on: new Map() };
    const add = (id, word) => {
      book.ids.set(fold(id), id);
      if (word) book.words.set(fold(word), [...new Set([...(book.words.get(fold(word)) ?? []), id])]);
    };
    const list = names[app] ?? {};
    for (const [id, v] of Object.entries(list.testids ?? list)) if (!/^_[a-z]/.test(id) && testidOf(id)) add(id, typeof v === 'string' ? v : v?.ko);
    for (const s of screens.filter((x) => x.app === app)) {
      for (const word of [s.id, s.id.replace(/^[^.]+\./, ''), s.name, ...(s.paths ?? [])]) if (word) book.screens.set(fold(word), s.id);
      const walk = (a) => [...(a.testids ?? []), ...(a.children ?? []).flatMap(walk)];
      for (const id of [...(s.non_action_testids ?? []), ...(s.actions ?? []).flatMap(walk)]) {
        if (!book.ids.has(fold(id))) add(id);
        book.on.set(fold(id), new Set([...(book.on.get(fold(id)) ?? []), s.id]));
      }
    }
    books.set(app, book);
    return book;
  };
  const screenOf = (app, raw) => {
    const book = bookOf(app);
    return fold(raw) ? book.screens.get(fold(raw)) ?? (book.screens.size ? null : fold(raw)) : null;
  };

  const part = ({ app, testid: raw, screen: said }) => {
    const book = bookOf(app), read = testidOf(raw), word = book.words.get(fold(raw));
    const id = fold(raw) === '화면 전체' ? WHOLE : word?.length === 1 && !book.ids.has(fold(read)) ? word[0] : read; // 이름표의 한글 이름으로 적은 것도 알아본다
    const testid = id === null ? String(raw).trim() : book.ids.get(fold(id)) ?? id, whole = testid === WHOLE, screen = screenOf(app, said);
    return {
      app, testid, whole, screen: screen ?? said ?? null,
      vague: id === null,                                                          // 무슨 부품인지 알 수 없는 글
      listed: whole || !book.ids.size || (id !== null && book.ids.has(fold(id))), // 앱의 부품 목록에 있다 (목록이 없는 앱은 따지지 않는다)
      screens: screen === null ? null : new Set([screen, ...(whole ? [] : [...(book.on.get(fold(testid)) ?? []), ...sharedOn(app, testid)])]),
      key: JSON.stringify([app, fold(testid), ...(whole ? [screen ?? fold(said)] : [])]), // 화면 전체는 화면마다 다른 자리다
    };
  };

  const overlap = (x, y, above = new Map()) => {
    if (x.app !== y.app) return null;
    if (x.key === y.key) return 'same';
    const meet = !x.screens || !y.screens || [...x.screens].some((s) => [...y.screens].some((t) => beside(s, t)));
    if (x.whole || y.whole) return meet || x.vague || y.vague ? 'screen' : null;
    const [up, down] = [above.get(x.key), above.get(y.key)];
    if (up?.has(y.key) || down?.has(x.key)) return 'inside';
    if (x.vague || y.vague) return 'unsure';
    if (!meet) return null;
    // 둘 다 화면에서 본 적이 있고 서로 밖에 있으면 안 겹친다. 둘 다 목록에 없는 이름이면(목록의 줄마다 다른 이름 등) 그래도 묻는다.
    return up && down && (x.listed || y.listed) ? null : 'unsure';
  };

  /** 말풍선이 적어 온 부품의 바깥 칸들(bridge.js describePick 의 within) → Map(부품 key → 바깥 부품 key 들). 여기 없는 부품은 안팎을 모른다. */
  const chainsOf = (bubbles) => {
    const above = new Map();
    for (const t of bubbles.flatMap((b) => (Array.isArray(b.targets) ? b.targets : []))) {
      if (!t?.app || !testidOf(t.testid) || !Array.isArray(t.within)) continue;
      const line = [t.testid, ...t.within].filter((id) => testidOf(id) && testidOf(id) !== WHOLE).map((testid) => part({ app: t.app, testid }).key);
      line.forEach((key, i) => above.set(key, new Set([...(above.get(key) ?? []), ...line.slice(i + 1)])));
    }
    return above;
  };
  return { part, overlap, chainsOf };
}

/** 앱 폴더에서 읽은 부품 목록. 매번 새로 읽는다 — 앱 묶음을 다시 만들면 바뀐다. */
export function readPartBook(appId) {
  const dir = process.env.SIM_APP_DIR ? path.resolve(process.env.SIM_APP_DIR) : /^[\w-]+$/.test(appId ?? '') ? path.join(APPS_DIR, appId) : null;
  if (!dir) return partBook();
  let dirs = [dir], config = null; // 구성이면 묶인 어댑터들의 폴더 전부
  try { ({ dirs, config } = loadAdapter(dir)); } catch { /* 설정이 없거나 못 읽는 앱 */ }
  const names = {};
  for (const d of [...dirs].reverse()) { // 자기 폴더의 이름표가 이긴다
    try { for (const f of fs.readdirSync(path.join(d, 'names'))) if (f.endsWith('.json')) names[f.slice(0, -5)] = readJson(path.join(d, 'names', f)) ?? {}; } catch { /* 이름표가 없는 앱 */ }
  }
  const { screens } = mergeParts(dirs.map((d) => readJson(path.join(d, 'build/action-map.json')))) ?? {};
  return partBook({ names, screens: Array.isArray(screens) ? screens : [], together: config?.screens_together ?? null });
}
