// scripts/lib/parse-expected-line.mjs  M1-1212-E — queue 프롬프트 머리 `예상: N분` 파싱 (러너·tower 공용)

/** 첫 10줄에서 `예상: 60분` → 60 · 없거나 0/이상한 값 → null. */
export function parseExpectedMin(text) {
  for (const line of String(text || '').split('\n').slice(0, 10)) {
    const m = line.match(/^\s*예상\s*[:：]\s*(\d+)\s*분?/u);
    if (m) return Number(m[1]) > 0 ? Number(m[1]) : null;
  }
  return null;
}
