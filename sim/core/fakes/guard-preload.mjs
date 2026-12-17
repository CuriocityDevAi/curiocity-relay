// M3-1218-A · U10 · 다른 프로세스(node 앱)에 새는 길 막기를 거는 미리 읽기. `node --import <경로>/guard-preload.mjs app.mjs`
// SIM_FAKES_BLOCK = 쉼표로 이은 호스트 · SIM_FAKES_LEAK_URL = 막힌 요청을 알릴 가짜 통로 주소(POST JSON)
// SIM_FAKES_GUARD_URL = "막는 장치 붙음" 을 알릴 주소(hub verdict 가 장치 0 이면 빨강).
// 막는 길: fetch · http.request/get · https.request/get · net.connect/createConnection · tls.connect · net.Socket.connect.
// workerd 앱에는 걸리지 않는다(guard.mjs 머리 주석 참고).
import { installGuard } from './guard.mjs';
import { installNodeGuard } from './guard-node.mjs';

const hosts = String(process.env.SIM_FAKES_BLOCK || '').split(',').map((s) => s.trim()).filter(Boolean);
const report = process.env.SIM_FAKES_LEAK_URL || '';
const checkIn = process.env.SIM_FAKES_GUARD_URL || '';
const original = globalThis.fetch;
const post = (url, body) => original(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
if (hosts.length) {
  if (!report) process.stderr.write('[sim fakes] 경고: SIM_FAKES_LEAK_URL 이 없다 — 막기는 하지만 새는 길 기록이 남지 않는다(앱이 오류를 삼키면 빨강 0)\n');
  const onLeak = (leak) => (report ? post(report, leak).catch(() => {}) : undefined);
  installGuard({ hosts, onLeak });
  installNodeGuard({ hosts, onLeak });
  if (checkIn) post(checkIn, { runtime: 'node', pid: process.pid, ways: ['fetch', 'http.request', 'http.get', 'https.request', 'https.get', 'net.connect', 'net.createConnection', 'tls.connect', 'net.Socket.connect'] }).catch(() => {});
}
