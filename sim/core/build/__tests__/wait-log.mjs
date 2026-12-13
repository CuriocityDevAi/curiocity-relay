import assert from 'node:assert/strict';

// 서버 로그는 다른 길(stdout · stderr 파이프)로 와서 응답보다 늦을 수 있다. 올 때까지 기다리고, 끝내 안 오면 빨강.
export async function waitLog(read, re, ms = 5000) {
  for (const until = Date.now() + ms; !re.test(read()) && Date.now() < until;) await new Promise((r) => setTimeout(r, 10));
  assert.match(read(), re);
}
