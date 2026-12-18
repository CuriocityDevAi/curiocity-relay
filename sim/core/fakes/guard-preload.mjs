// M3-1218-A · U10 · 다른 프로세스(node 앱)에 새는 길 막기를 거는 미리 읽기. `node --import <경로>/guard-preload.mjs app.mjs`
// SIM_FAKES_BLOCK = 쉼표로 이은 호스트 · SIM_FAKES_LEAK_URL = 막힌 요청을 알릴 가짜 통로 주소(POST JSON)
// SIM_FAKES_GUARD_URL = "막는 장치 붙음" 을 알릴 주소. 실행기(node) · 띄운 파일의 실제 경로 · pid 를 담는다.
// SIM_FAKES_CREDENTIALS = 가짜 값이어야 하는 환경 변수 목록. 진짜일 수 있는 값이면 앱 코드가 돌기 전에 끝낸다(종료 코드 78).
// wrangler CLI 에 붙으면 node(.../wrangler/...) 로 알린다 — hub verdict 는 이것을 workerd 앱의 장치로 세지 않는다.
// 막는 길: fetch · http.request/get · https.request/get · net.connect/createConnection · tls.connect · net.Socket.connect.
// workerd 앱에는 걸리지 않는다(guard.mjs 머리 주석 참고).
import { envProblems, unpackNeeded } from './credentials.mjs';
import { realScript } from './processes.mjs';
import { installGuard } from './guard.mjs';
import { installNodeGuard } from './guard-node.mjs';

const hosts = String(process.env.SIM_FAKES_BLOCK || '').split(',').map((s) => s.trim()).filter(Boolean);
const report = process.env.SIM_FAKES_LEAK_URL || '';
const checkIn = process.env.SIM_FAKES_GUARD_URL || '';
const original = globalThis.fetch;
const post = (url, body) => original(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) });
if (hosts.length) {
  const bad = envProblems(process.env, unpackNeeded(process.env.SIM_FAKES_CREDENTIALS));
  if (bad.length) { process.stderr.write(`[sim fakes] 띄우지 않음 — 진짜 계정 값이 섞였다\n  ${bad.join('\n  ')}\n`); process.exit(78); }
  if (!report) process.stderr.write('[sim fakes] 경고: SIM_FAKES_LEAK_URL 이 없다 — 막기는 하지만 새는 길 기록이 남지 않는다(앱이 오류를 삼키면 빨강 0)\n');
  const onLeak = (leak) => (report ? post(report, leak).catch(() => {}) : undefined);
  installGuard({ hosts, onLeak });
  installNodeGuard({ hosts, onLeak });
  // 알림이 닿은 뒤에 앱 코드를 돌린다(앱이 떴는데 아직 안 붙은 것으로 보이는 틈을 없앤다)
  if (checkIn) await post(checkIn, { runtime: 'node', process: realScript(process.argv[1]) || '', pid: process.pid, ways: ['fetch', 'http.request', 'http.get', 'https.request', 'https.get', 'net.connect', 'net.createConnection', 'tls.connect', 'net.Socket.connect'] }).catch(() => {});
}
