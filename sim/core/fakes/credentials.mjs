// M3-1219-B · E · U10 · 앱에 줄 값은 설정에 적은 가짜 값뿐이다(앱이 진짜 값을 못 보게 하는 일은 isolate.mjs).
// 막는 장치가 못 막는 길(자식 프로세스 · UDP · eval worker)로 나가도 진짜 계정으로는 아무것도 못 한다.
// 오류 글에 값은 절대 넣지 않는다(이름만).

/** kind → 가짜 값인가. 진짜 모양을 추측하지 않고 "가짜 표시가 있는 것만" 통과시킨다. */
const FAKE_VALUE = Object.freeze({
  token: (v) => /^sim-fake-[a-z0-9-]*$/.test(v),
  phone_id: (v) => /^000\d{5,17}$/.test(v),
});
export const CREDENTIAL_KINDS = Object.freeze(Object.keys(FAKE_VALUE));
export const FAKE_VALUE_HINT = Object.freeze({ token: 'sim-fake- 로 시작(소문자 · 숫자 · -)', phone_id: '000 으로 시작하는 숫자 8~20자리' });
export const isFakeValue = (kind, value) => typeof value === 'string' && Object.hasOwn(FAKE_VALUE, kind) && FAKE_VALUE[kind](value);

/** fake_env 에 적을 수 있는 값: 한눈에 비밀이 아닌 것만(가짜 표시 · 참거짓 · 짧은 수 · 짧은 소문자 낱말 · 내 컴퓨터/.invalid 주소). */
const PLAIN = /^(true|false|\d{1,6}|[a-z][a-z-]{0,15}|https?:\/\/(127\.0\.0\.1|localhost|[a-z0-9.-]+\.invalid)(:\d+)?(\/[a-z0-9./-]{0,60})?)$/;
const RESERVED = /^(PATH|HOME|LANG|LC_.*|TZ|TMPDIR|TMP|TEMP|SIM_FAKES_.*|NODE_.*|WRANGLER_.*|CLOUDFLARE_.*|CF_.*|LD_.*|DYLD_.*)$/;

/** manifest `fake_env` { 이름: 값 } → 앱에 더 줄 값. 겹치거나 비밀일 수 있는 값이면 problems(값은 글에 안 넣음). */
export function readFakeEnv(input, taken = []) {
  if (input == null) return { values: {}, problems: [] };
  if (typeof input !== 'object' || Array.isArray(input)) return { values: {}, problems: ['fake_env: { 이름: 값 } 모양이 아니다'] };
  const problems = [];
  for (const [k, v] of Object.entries(input)) {
    if (!/^[A-Z][A-Z0-9_]*$/.test(k) || RESERVED.test(k)) problems.push(`fake_env ${k}: 쓸 수 없는 이름이다`);
    else if (taken.includes(k)) problems.push(`fake_env ${k}: 가짜 칸의 이름과 겹친다`);
    else if (typeof v !== 'string' || !(PLAIN.test(v) || CREDENTIAL_KINDS.some((kind) => isFakeValue(kind, v)))) problems.push(`fake_env ${k}: 가짜인지 알 수 없는 값이다 — 띄우지 않는다`);
  }
  return { values: problems.length ? {} : { ...input }, problems };
}
