// 길의 조건 이름표 — 한 곳에서만 정한다 (M0-1217-O · #326 리뷰 nit 2).
// promote.mjs 가 따로 올라간 정답지 이름 끝에 " · <무엇>: <값>" 으로 쓰고, library.mjs 가 그 <무엇> 으로 차이의 시작을 읽는다.
// 이 파일은 글자만 든다 — library.mjs 가 promote.mjs 의 무거운 의존(crypto · 파일 쓰기)을 끌어오지 않게 따로 뒀다.
// 🔴 글자를 바꾸면 이미 올라간 정답지 이름과 목록 표시가 어긋난다 (지문 해시는 <무엇> 이 아니라 key · 값만 본다).
export const GUEST = { none: '번호를 안 넣은 손님', first_visit: '처음 온 손님', returning: '다시 온 손님' };
export const START = { region: '지역', currency: '통화', register: '계산대', login: '로그인' };
export const WHAT = {
  guest: '손님',
  db: '데이터',
  old: '시작 조건', // 조건이 안 적힌 옛 기록과 견줄 때
  typed: (n) => `${n}단계에 친 값`,
  pick: (n) => `${n}단계에서 고른 손님`,
};
/** 차이의 시작이 되는 <무엇> 전부. 단계 번호 자리는 'N'. */
export const CONDITION_WHAT = [WHAT.guest, ...Object.values(START), WHAT.db, WHAT.old, WHAT.typed('N'), WHAT.pick('N')];
