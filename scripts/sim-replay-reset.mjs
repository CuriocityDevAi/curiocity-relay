// scripts/sim-replay-reset.mjs — M3-1213-G · 재생기가 길마다 앞 손님을 비운다 (sim.config.json replay.reset). M0-1219-A 부터 설계심의 [새 길 시작] · [버리기] · [실패로 종료]도 쓴다.
//   쓰던 계산대를 닫고 새로 연 뒤 손님 화면을 다시 짝짓는다 — 안 낸 QR · 번호 입력 화면은 계산대에 붙어 있어 같이 사라진다.
//   시험 손님은 지우고 다시 만든다 — 앞 길에서 쌓인 포인트가 다음 길의 정답 값을 바꾸지 않게.
// 사용: node scripts/sim-replay-reset.mjs <부트스트랩 사이드카>   (시험 DB 전용 — 관리자 메일이 @sim.local 이 아니면 멈춘다)
import fs from 'node:fs';

const file = process.argv[2];
const boot = JSON.parse(fs.readFileSync(file, 'utf8'));
// 3 = 시험용 자료가 아니라서 아무것도 쓰지 않음 (설계심은 이 번호를 보고 다르게 안내한다 — sim/core/build/routes/app-reset.mjs)
const wrongPort = process.env.SIM_RESET_PORT && Number(process.env.SIM_RESET_PORT) !== boot.port; // 설계심이 보고 있는 서버와 사이드카가 가리키는 서버가 다르다
if (wrongPort || !boot.admin?.email?.endsWith('@sim.local') || boot.data_source?.mode !== 'fallback_seed') { console.error('시험용 시드 DB 가 아님'); process.exit(3); }
const { test_customer: guest } = JSON.parse(fs.readFileSync(new URL('../sim/apps/meros-pos-cd/sim.config.json', import.meta.url), 'utf8')).replay.fixtures; // M2-1218-B (U4) · 옛 replay.test_customer

async function call(method, path, body, auth = true) {
  const r = await fetch(`http://127.0.0.1:${boot.port}${path}`, {
    method, headers: { connection: 'close', 'content-type': 'application/json', ...(auth ? { authorization: 'Bearer ' + boot.admin.token } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${path.split('?')[0]} ${r.status} ${text.slice(0, 200)}`);
  return JSON.parse(text);
}

const { stock_location_id, sales_channel_id } = boot.seed;
const { register_sessions } = await call('GET', `/admin/register-sessions?status=open&stock_location_id=${stock_location_id}`);
for (const { id } of register_sessions) await call('POST', `/admin/register-sessions/${id}/close`, { counted_cash: 0, note: 'sim-replay' });
const opened = await call('POST', '/admin/register-sessions', { stock_location_id, sales_channel_id, opening_float: 0, opener_nickname: 'sim' });
const register_session_id = (opened.register_session ?? opened).id;
const { pair_code } = await call('POST', '/admin/pos/loyalty/sessions', { register_session_id });
const { device_token } = await call('POST', '/customer-display/pair', { code: pair_code }, false);
if (!register_session_id || !device_token) throw new Error('새 계산대 · 손님 화면 짝짓기 실패');

const { customers } = await call('GET', `/admin/customers?limit=10&q=${encodeURIComponent(guest.email)}`);
for (const c of customers.filter((x) => x.email === guest.email)) await call('DELETE', `/admin/customers/${c.id}`);
const { customer } = await call('POST', '/admin/customers', { email: guest.email, first_name: guest.name, phone: guest.phone, metadata: { phone_e164: guest.phone } });

console.log('SIM_REPLAY_GUEST=' + customer.id); // 손님 찾기 화면에서 이 손님의 줄을 이름표로 누르게
fs.writeFileSync(file, JSON.stringify({ ...boot, seed: { ...boot.seed, register_session_id }, cd: { ...boot.cd, device_token } }, null, 2) + '\n');
