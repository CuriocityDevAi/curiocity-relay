// M3-1218-A · U10 · 다른 프로세스(node 앱)에 새는 길 막기를 거는 미리 읽기. `node --import <경로>/guard-preload.mjs app.mjs`
// SIM_FAKES_BLOCK = 쉼표로 이은 호스트 · SIM_FAKES_LEAK_URL = 막힌 요청을 알릴 가짜 통로 주소(POST JSON).
import { installGuard } from './guard.mjs';

const hosts = String(process.env.SIM_FAKES_BLOCK || '').split(',').map((s) => s.trim()).filter(Boolean);
const report = process.env.SIM_FAKES_LEAK_URL || '';
const original = globalThis.fetch;
if (hosts.length) {
  installGuard({
    hosts,
    onLeak: (leak) => {
      if (!report) return undefined;
      return original(report, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(leak) }).catch(() => {});
    },
  });
}
