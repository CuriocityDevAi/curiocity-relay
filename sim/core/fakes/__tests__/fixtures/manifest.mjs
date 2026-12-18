// M3-1218-A · U10 시험용 manifest 조각(v3 모양). 번호는 전부 시험 번호. 호스트는 실제 Cloud API 호스트 + 절대 풀리지 않는 .invalid 탐침.
import { fileURLToPath } from 'node:url';

export const lanes = [{
  id: 'talk', kind: 'chat', label: '대화',
  chat: {
    participants: [
      { id: 'customer', role: 'human_sim', label: '손님', side: 'left', address: '+62 000 0000 0001 (시험 번호)' },
      { id: 'agent', role: 'app', label: '봇', side: 'right' },
      { id: 'staff', role: 'human_sim', label: '직원', side: 'center', address: '+62 000 0000 0002 (시험 번호)' },
    ],
    channel: { kind: 'fake_whatsapp', fake: 'wa', inbound: { method: 'POST', path: '/hook' }, threads: 'per_pair' },
    bubble: { shape: 'whatsapp', rich: ['text', 'button', 'list'] },
  },
}];

export const fakes = [
  { name: 'wa', kind: 'http', serves: 'whatsapp_cloud', intercepts: ['graph.facebook.com/*/messages', 'wa-probe.sim-real.invalid'], inject: 'env_base_url', env: 'TOY_WA_BASE',
    credentials: [{ env: 'TOY_WA_TOKEN', kind: 'token', value: 'sim-fake-token' }, { env: 'TOY_WA_PHONE_ID', kind: 'phone_id', value: '000000000000009' }] },
  { name: 'llm', kind: 'http', serves: 'llm_table', intercepts: ['llm-probe.sim-real.invalid'], inject: 'env_base_url', env: 'TOY_LLM_BASE',
    options: { table: [
      { id: 'hi', match: { regex: '^(hi|hello)$', flags: 'im' }, reply: { intent: 'greet' } },
      { id: 'menu', match: { contains: 'Menu' }, reply: { intent: 'menu' } },
      { id: 'tea', match: { contains: 'Tea' }, reply: { intent: 'order' } },
      { id: 'staff', match: { contains: 'Staff' }, reply: { intent: 'staff' } },
    ] } },
];

// 시험 앱은 node 프로세스 하나 · 경로는 뿌리(이 폴더) 기준
export const root = fileURLToPath(new URL('..', import.meta.url));
export const fake_runtimes = [{ runtime: 'node', process: 'fixtures/toy-app.mjs' }];

export const manifest = { lanes, fakes, fake_runtimes };
