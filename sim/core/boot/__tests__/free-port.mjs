// R0-1219-FX: 설계심을 진짜로 띄우는 시험들이 쓰는 빈 포트.
// 띄우는 쪽(replay/stack.mjs 의 holdPort)은 짝 포트(+20000)까지 잡는다. 리눅스는 32768 부터를 아무 연결에나 나눠 주므로,
// 짝까지 그 아래에 있어야 옆 시험의 연결과 부딪히지 않는다. 한 파일 안에서는 같은 번호를 다시 주지 않는다.
import net from 'node:net';

export const FROM = 10_000, TO = 12_767, PAIR = 20_000;
const free = (port) => new Promise((r) => { const s = net.createServer(); s.once('error', () => r(false)); s.listen(port, '127.0.0.1', () => s.close(() => r(true))); });
let next = Math.floor(Math.random() * (TO - FROM + 1));
export async function freePort() {
  for (let i = FROM; i <= TO; i++) { const p = FROM + next++ % (TO - FROM + 1); if (await free(p) && await free(p + PAIR)) return p; }
  throw new Error(`빈 포트가 없음 (${FROM} ~ ${TO})`);
}
