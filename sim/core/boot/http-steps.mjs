// sim/core/boot/http-steps.mjs — M2-1219-AH: 레시피의 http 단계. 떠 있는 시험 서버에 자료를 넣고, 들어갔는지 읽어 확인한다.
//
// 요청 한 개의 칸
//   method(기본 GET) · url · headers · body
//   save    { 이름: "a.b" }                       답에서 글자나 숫자 하나를 값으로 (뒤 요청이 ${이름} 으로 쓴다)
//                                                 목록에서는 0 = 첫째 · [칸=값] = 그 값인 첫 줄 · [칸] = 그 칸이 참인 첫 줄
//   text    "이름"                                답이 JSON 이 아니라 글자일 때 답 전체를 그 값으로(앞자리 0 도 그대로) · 비었으면 멈춘다
//   list    { name, at: "products", on: "handle" }  답의 목록을 이름 붙여 둔다
//   each    { file, join? }                       자료 파일(줄 목록)의 줄마다 한 번씩 · 줄의 칸은 ${row.칸}
//                                                 join = list 이름. on 칸이 같은 것끼리 합친다 · 한쪽에만 있으면 멈춘다
//   expect  { file, at, on, same: { 답의 칸: 줄의 칸 } }  답의 목록이 자료 파일과 줄 수 · 값까지 같아야 한다
import fs from 'node:fs';
import path from 'node:path';

const KEYS = ['$comment', 'method', 'url', 'headers', 'body', 'save', 'text', 'list', 'each', 'expect'];
const pick = (o, dotted) => dotted.split('.').reduce((v, k) => {
  const m = /^\[([^=\]]+)(?:=(.*))?\]$/.exec(k);
  return m ? (Array.isArray(v) ? v.find((x) => (m[2] === undefined ? x?.[m[1]] : String(x?.[m[1]]) === m[2])) : undefined) : v?.[k];
}, o);

export async function runRequests(requests, { vars, dir, fill }) {
  const lists = {}, lines = [];
  const rowsOf = (file) => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')).rows;
  const send = async (q, v) => {
    const url = fill(q.url, v), method = q.method ?? 'GET';
    // 자료를 넣는 명령이 바깥 서버에 닿는 일이 없게 한다.
    if (!['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) throw new Error(`이 컴퓨터의 서버에만 보낸다: ${url}`);
    const res = await fetch(url, { method, redirect: 'error', signal: AbortSignal.timeout(30_000), headers: { 'content-type': 'application/json', ...fill(q.headers ?? {}, v) }, body: q.body && JSON.stringify(fill(q.body, v)) });
    const text = await res.text();
    if (!res.ok) throw new Error(`${method} ${new URL(url).pathname} → ${res.status} ${text.slice(0, 300)}`);
    if (q.text) return text.trim();
    return text ? JSON.parse(text) : null;
  };
  for (const q of requests) {
    const strange = Object.keys(q).filter((k) => !KEYS.includes(k));
    if (strange.length) throw new Error(`http 요청의 모르는 칸: ${strange.join(' · ')}`);
    if (q.each) {
      let rows = rowsOf(q.each.file);
      if (q.each.join) {
        const { on, items } = lists[q.each.join], has = (all, r) => all.some((x) => x[on] === r[on]);
        const lonely = [...rows.filter((r) => !has(items, r)), ...items.filter((r) => !has(rows, r))].map((r) => r[on]);
        if (lonely.length) throw new Error(`${q.each.file} 과 서버가 어긋남: ${lonely.join(' · ')}`);
        rows = rows.map((r) => ({ ...items.find((x) => x[on] === r[on]), ...r }));
      }
      for (const row of rows) await send(q, { ...vars, ...Object.fromEntries(Object.entries(row).map(([k, v]) => [`row.${k}`, v])) });
      lines.push(`${q.method ?? 'GET'} ${q.each.file} ${rows.length}줄`);
      continue;
    }
    const got = await send(q, vars);
    if (q.text) { if (!got) throw new Error(`답이 비었음: ${fill(q.url, vars)}`); vars[q.text] = got; }
    for (const [k, at] of Object.entries(q.save ?? {})) { const v = pick(got, at); if (!Number.isFinite(v) && (typeof v !== 'string' || !v)) throw new Error(`답에 ${at} 가 없음: ${fill(q.url, vars)}`); vars[k] = v; }
    if (q.list) { const items = pick(got, q.list.at); if (!Array.isArray(items)) throw new Error(`답에 목록 ${q.list.at} 이 없음`); lists[q.list.name] = { on: q.list.on, items }; }
    if (q.expect) {
      const { file, at, on, same } = q.expect, rows = rowsOf(file), items = pick(got, at) ?? [];
      const off = rows.filter((r) => { const x = items.find((i) => i[on] === r[on]); return !x || Object.entries(same).some(([a, b]) => r[b] === undefined || x[a] !== r[b]); }).map((r) => r[on]);
      if (off.length || items.length !== rows.length) throw new Error(`${file} 과 답이 다름 (답 ${items.length}개 · 자료 ${rows.length}개): ${off.join(' · ')}`);
      lines.push(`확인 ${at} ${items.length}개: ${items.map((i) => i[Object.keys(same)[0]]).join(' · ')}`);
    }
  }
  return lines;
}
