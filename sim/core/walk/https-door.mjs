// sim/core/walk/https-door.mjs — M2-1219-AW: 사람이 여는 문(https 주소 하나)과 같은 모양을 걷는 동안만 이 컴퓨터 안에 세운다.
//   Safari 는 https 가 아니면 로그인 쿠키(Secure)를 받지 않는다 — http://127.0.0.1 로 걸으면 사람이 겪는 것과 다르다. 증명서는 걸을 때마다 새로 만들고 버린다.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';

function certificate() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-door-')), key = path.join(dir, 'key.pem'), cert = path.join(dir, 'cert.pem');
  try {
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '2', '-subj', '/CN=localhost'], { stdio: 'ignore' });
    return { key: fs.readFileSync(key), cert: fs.readFileSync(cert) };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

/** @returns {Promise<{ url: string, close: () => void }>} to(http 주소)로 넘기는 https 문. */
export async function openDoor(to) {
  const { hostname, port } = new URL(to);
  const server = https.createServer(certificate(), (req, res) => {
    const headers = { ...req.headers, 'x-forwarded-proto': 'https', 'x-forwarded-host': req.headers.host };
    const ask = http.request({ hostname, port, method: req.method, path: req.url, headers }, (got) => { res.writeHead(got.statusCode, got.headers); got.pipe(res); });
    ask.on('error', () => res.destroy());
    res.on('close', () => ask.destroy());
    req.pipe(ask);
  });
  await new Promise((ok, no) => { server.once('error', no); server.listen(0, '127.0.0.1', ok); });
  return { url: `https://localhost:${server.address().port}/`, close: () => { server.close(); server.closeAllConnections(); } };
}
