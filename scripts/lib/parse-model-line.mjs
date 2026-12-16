// M2-1217-A (c): fable 추가. `claude --model fable` → claude-fable-5-2 실측(12-17).
//   알 수 없는 이름은 claude CLI 가 unrecognized_model 로 바로 실패하므로 넘기지 않는다.
export const KNOWN_MODELS = new Set(['opus', 'sonnet', 'haiku', 'fable']);

// 머리 10줄의 `모델: <값>` 을 읽는다. { model, unknown } — 알면 model, 모르면 unknown 에 원래 값.
export function parseModelLineDetail(text) {
  const lines = String(text || '').split('\n').slice(0, 10);
  let unknown = null;
  for (const line of lines) {
    const m = line.match(/^\s*(?:모델|model)\s*[:：]\s*(\S+)/iu);
    if (!m) continue;
    const val = m[1].toLowerCase();
    if (KNOWN_MODELS.has(val)) return { model: val, unknown: null };
    console.error(`[parseModelLine] 알 수 없는 모델 값 "${m[1]}" · 기본값 사용`);
    if (unknown === null) unknown = m[1];
  }
  return { model: null, unknown };
}

export function parseModelLine(text) {
  return parseModelLineDetail(text).model;
}
