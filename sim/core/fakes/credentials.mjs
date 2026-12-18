// M3-1219-B · U10 · 두 번째 안전줄: 앱은 바깥 서비스의 토큰 · 번호 id 를 가짜 값으로만 받는다.
// 막는 장치가 못 막는 길(자식 프로세스 · UDP · eval worker)로 나가도 진짜 계정으로는 아무것도 못 한다.
// 오류 글에 값은 절대 넣지 않는다(이름만).
import fs from 'node:fs';
import path from 'node:path';

/** kind → 가짜 값인가. 진짜 모양을 추측하지 않고 "가짜 표시가 있는 것만" 통과시킨다. */
const FAKE_VALUE = Object.freeze({
  token: (v) => /^sim-fake-[a-z0-9-]*$/.test(v),
  phone_id: (v) => /^000\d{5,17}$/.test(v),
});
export const CREDENTIAL_KINDS = Object.freeze(Object.keys(FAKE_VALUE));
export const FAKE_VALUE_HINT = Object.freeze({ token: 'sim-fake- 로 시작(소문자 · 숫자 · -)', phone_id: '000 으로 시작하는 숫자 8~20자리' });
export const isFakeValue = (kind, value) => typeof value === 'string' && Object.hasOwn(FAKE_VALUE, kind) && FAKE_VALUE[kind](value);

/** 이름과 상관없이 진짜 접근 토큰처럼 보이는 값(Graph API 토큰은 EAA 로 시작). */
const REAL_TOKEN = /\bEAA[A-Za-z0-9]{16,}/;

/** 앱이 받을 환경 변수 → 문제 목록. needed = [{ env, kind }] */
export function envProblems(env, needed) {
  const out = [];
  for (const { env: name, kind } of needed) {
    if (env[name] == null || env[name] === '') out.push(`${name}: 가짜 값이 들어 있지 않다`);
    else if (!isFakeValue(kind, env[name])) out.push(`${name}: 진짜일 수 있는 값이다(가짜 = ${FAKE_VALUE_HINT[kind]})`);
  }
  const names = new Set(needed.map((c) => c.env));
  for (const [k, v] of Object.entries(env)) if (!names.has(k) && REAL_TOKEN.test(String(v))) out.push(`${k}: 진짜 접근 토큰처럼 보인다`);
  return out;
}

/** "A=token,B=phone_id" ↔ needed (guard-preload 로 넘기는 글) */
export const packNeeded = (needed) => needed.map((c) => `${c.env}=${c.kind}`).join(',');
export const unpackNeeded = (text) => String(text || '').split(',').filter(Boolean).map((s) => { const [env, kind] = s.split('='); return { env, kind }; });

const ENV_FILE = /^\.(env|dev\.vars)(\.|$)/;
const SAMPLE = /\.(example|sample|template)$/;

/**
 * 앱이 스스로 읽는 값 파일(.env* · .dev.vars*)도 본다 — wrangler 는 환경 변수가 아니라 .dev.vars 를 워커에 준다.
 * 선언한 프로그램 폴더에서 리포 뿌리까지 올라가며 찾는다. 읽지 못하면 문제로 둔다.
 */
export function envFileProblems(files, root, needed) {
  const dirs = new Set();
  for (const f of files) for (let d = path.dirname(f); ; d = path.dirname(d)) { dirs.add(d); if (d === root || d === path.dirname(d) || !d.startsWith(root + path.sep)) break; }
  dirs.add(root);
  const out = [];
  for (const dir of dirs) {
    for (const name of fs.readdirSync(dir)) {
      if (!ENV_FILE.test(name) || SAMPLE.test(name)) continue;
      const file = path.join(dir, name);
      const shown = path.relative(root, file);
      let text;
      try { if (!fs.statSync(file).isFile()) continue; text = fs.readFileSync(file, 'utf8'); } catch { out.push(`${shown}: 읽지 못했다(진짜 값이 있는지 모름)`); continue; }
      const env = {};
      for (const line of text.split('\n')) {
        const m = /^\s*(?:export\s+)?([A-Za-z_][\w.]*)\s*[=:]\s*(.*?)\s*$/.exec(line);
        if (m) env[m[1]] = /^(['"`])(.*?)\1/.exec(m[2])?.[2] ?? m[2].replace(/\s+#.*$/, '');
      }
      // 파일에 없는 이름 · 빈칸은 괜찮다(그 값은 hub.env 가 준다)
      out.push(...envProblems(env, needed.filter((c) => env[c.env])).map((p) => `${shown} · ${p}`));
    }
  }
  return out;
}
