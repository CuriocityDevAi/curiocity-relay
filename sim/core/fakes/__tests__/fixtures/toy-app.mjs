// M3-1218-A · U10 시험용 작은 가짜 앱(별도 프로세스). 실제 앱 대신 "웹훅을 받고 → LLM 에 묻고 → WhatsApp 으로 답한다".
// 바깥 주소는 환경 변수로만 받는다(TOY_WA_BASE · TOY_LLM_BASE). 설계심 코어가 아니라 시험 받침이다.
import http from 'node:http';

const WA = process.env.TOY_WA_BASE;
const LLM = process.env.TOY_LLM_BASE;
const LEAK_PROBE = process.env.TOY_LEAK_PROBE_URL;
const ME = '6200000000009';

const post = (url, body) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const send = async (to, msg) => (await post(`${WA}/v21.0/${ME}/messages`, { messaging_product: 'whatsapp', to, ...msg })).json();

async function onHook(body) {
  const m = body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  if (!m) return { ok: false };
  const said = m.type === 'text' ? m.text.body : (m.interactive?.button_reply || m.interactive?.list_reply)?.title;
  const r = await post(`${LLM}/v1/intent`, { messages: [{ role: 'user', content: said }] });
  if (!r.ok) {
    await send(m.from, { type: 'text', text: { body: 'sorry, again please' } });
    return { ok: true, llm: r.status };
  }
  const { intent } = await r.json();
  if (intent === 'greet') await send(m.from, { type: 'interactive', interactive: { type: 'button', body: { text: 'hello! pick one' }, action: { buttons: [{ type: 'reply', reply: { id: 'b-menu', title: 'Menu' } }, { type: 'reply', reply: { id: 'b-staff', title: 'Staff' } }] } } });
  else if (intent === 'menu') await send(m.from, { type: 'interactive', interactive: { type: 'list', body: { text: 'our menu' }, action: { button: 'See', sections: [{ title: 'Drinks', rows: [{ id: 'r-1', title: 'Tea', description: 'hot' }, { id: 'r-2', title: 'Coffee' }] }] } } });
  else await send(m.from, { type: 'text', text: { body: `ok: ${intent}` } });
  if (intent === 'staff') await send('6200000000002', { type: 'text', text: { body: 'customer wants staff' } });
  return { ok: true, intent };
}

const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  let out = { ok: false };
  try {
    if (req.url === '/hook') out = await onHook(JSON.parse(Buffer.concat(chunks).toString('utf8')));
    else if (req.url === '/leak-try') {
      try { await fetch(LEAK_PROBE, { method: 'POST', body: '{}' }); out = { blocked: false }; } catch (e) { out = { blocked: e?.name === 'LeakBlocked' || /막음/.test(String(e?.message)), error: String(e?.name) }; }
    }
  } catch (e) { out = { ok: false, error: String(e?.message || e) }; }
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify(out));
});
server.listen(0, '127.0.0.1', () => process.stdout.write(`READY ${server.address().port}\n`));
process.on('SIGTERM', () => { server.close(() => process.exit(0)); server.closeAllConnections(); });
