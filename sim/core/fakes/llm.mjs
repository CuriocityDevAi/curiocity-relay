// M3-1218-A · U10 · 가짜 LLM — 정해진 답 표(입력 무늬 → 답).
// 표에 없는 입력은 조용히 넘기지 않는다: 500 "정해진 답 없음" + 입력을 오류 기록에 남긴다(빨강).
// 업체 모양을 모른다: 요청 몸통의 글을 모두 모아 무늬와 맞춘다. 답 몸통은 표에 적힌 그대로 돌려준다.

/** 몸통 안 모든 글(키 순서 그대로)을 한 줄로. */
export function textOf(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return '';
  if (Array.isArray(v)) return v.map(textOf).filter(Boolean).join('\n');
  if (typeof v === 'object') return Object.values(v).map(textOf).filter(Boolean).join('\n');
  return '';
}

/** 표 한 줄 검사 · 무늬 만들기. match = { contains } | { regex, flags? } */
export function compileTable(table) {
  if (!Array.isArray(table) || !table.length) throw new Error('가짜 LLM: 답 표(options.table)가 비었다');
  return table.map((row, i) => {
    const m = row?.match || {};
    let test;
    if (typeof m.contains === 'string' && m.contains) test = (s) => s.includes(m.contains);
    else if (typeof m.regex === 'string' && m.regex) { const re = new RegExp(m.regex, m.flags || ''); test = (s) => re.test(s); }
    else throw new Error(`가짜 LLM: 표 ${i} 번 줄 match 에 contains 나 regex 가 없다`);
    if (!('reply' in (row || {}))) throw new Error(`가짜 LLM: 표 ${i} 번 줄에 reply 가 없다`);
    return { i, id: row.id ?? `row-${i}`, test, reply: row.reply, status: row.status ?? 200 };
  });
}

export function createLlmFake(fake, ctx) {
  const rows = compileTable(fake.options.table);
  function handle(req) {
    if (req.method !== 'POST') return null;
    const input = textOf(req.json ?? req.text);
    const hit = rows.find((r) => r.test(input));
    if (!hit) {
      ctx.fail({ reason: '정해진 답 없음', path: req.path, input });
      return { status: 500, body: { error: { type: 'sim_fake_no_answer', message: '설계심 가짜 LLM: 정해진 답 없음' } } };
    }
    ctx.record({ kind: 'answer', path: req.path, row: hit.id, input });
    return { status: hit.status, body: hit.reply };
  }
  return { handle };
}
