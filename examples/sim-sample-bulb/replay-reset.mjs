// M1-1219-W (U7) · 길마다 전구를 처음(꺼짐 · 시계 0)으로. 사용: node replay-reset.mjs <부트스트랩 사이드카>
import fs from 'node:fs';

const { port } = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const r = await fetch(`http://127.0.0.1:${port}/__sim/clock`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"action":"reset"}' });
if (!r.ok) { console.error(`전구를 처음으로 못 돌림 (${r.status})`); process.exit(1); }
