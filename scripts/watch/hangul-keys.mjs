// M2-1213-AB: 한글 자판 상태에서도 단축키가 먹게 — 두벌식 자모를 같은 자리의 영문 키로 읽는다.
// 글 입력 칸(검색)에는 쓰지 않는다. 표에 없는 글자 · 제어문자 · 화살표 순서열은 그대로 둔다.

/** 두벌식 26자 + Shift 조합 7자 (자모 → 영문 키) */
export const HANGUL_TO_LATIN = Object.freeze({
  ㅂ: 'q', ㅈ: 'w', ㄷ: 'e', ㄱ: 'r', ㅅ: 't', ㅛ: 'y', ㅕ: 'u', ㅑ: 'i', ㅐ: 'o', ㅔ: 'p',
  ㅁ: 'a', ㄴ: 's', ㅇ: 'd', ㄹ: 'f', ㅎ: 'g', ㅗ: 'h', ㅓ: 'j', ㅏ: 'k', ㅣ: 'l',
  ㅋ: 'z', ㅌ: 'x', ㅊ: 'c', ㅍ: 'v', ㅠ: 'b', ㅜ: 'n', ㅡ: 'm',
  ㅃ: 'Q', ㅉ: 'W', ㄸ: 'E', ㄲ: 'R', ㅆ: 'T', ㅒ: 'O', ㅖ: 'P',
});

const CHOSEONG = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
// 혼자 온 겹모음 · 겹받침은 먼저 누른 키로 읽는다
const COMPOUND_FIRST = { ㅘ: 'ㅗ', ㅙ: 'ㅗ', ㅚ: 'ㅗ', ㅝ: 'ㅜ', ㅞ: 'ㅜ', ㅟ: 'ㅜ', ㅢ: 'ㅡ',
  ㄳ: 'ㄱ', ㄵ: 'ㄴ', ㄶ: 'ㄴ', ㄺ: 'ㄹ', ㄻ: 'ㄹ', ㄼ: 'ㄹ', ㄽ: 'ㄹ', ㄾ: 'ㄹ', ㄿ: 'ㄹ', ㅀ: 'ㄹ', ㅄ: 'ㅂ' };

function toLatinChar(ch) {
  const code = ch.codePointAt(0);
  // 완성형 글자(가~힣)는 초성 하나로 푼다
  const jamo = code >= 0xac00 && code <= 0xd7a3 ? CHOSEONG[Math.floor((code - 0xac00) / 588)] : (COMPOUND_FIRST[ch] || ch);
  return HANGUL_TO_LATIN[jamo] || ch;
}

export const toLatinKeys = (chunk) => chunk.normalize('NFC').replace(/[ㄱ-ㅣ가-힣]/g, toLatinChar);
