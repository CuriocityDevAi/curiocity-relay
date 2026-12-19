// M1-1219-W (U7) · 전구 서버를 재생기가 띄울 때 쓰는 입구: 부트스트랩 사이드카를 적고 server.mjs 를 그대로 띄운다.
import fs from 'node:fs';
import path from 'node:path';

const { PORT, SIDECAR } = process.env;
fs.mkdirSync(path.dirname(SIDECAR), { recursive: true });
fs.writeFileSync(SIDECAR, JSON.stringify({ port: Number(PORT), data_source: { mode: 'fallback_seed' } }) + '\n');
await import('./server.mjs');
