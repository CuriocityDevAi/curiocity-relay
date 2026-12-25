// R0-1219-FX: 설계심을 진짜로 띄우는 시험들이 쓰는 빈 포트.
// 띄우는 쪽(replay/stack.mjs 의 holdPort)은 짝 포트(+20000)까지 잡는다. 리눅스는 32768 부터를 아무 연결에나 나눠 주므로,
// 짝까지 그 아래에 있어야 옆 시험의 연결과 부딪히지 않는다. 고른 뒤 한참 있다 쓰므로 한 번 준 번호는 다시 주지 않고,
// 동시에 도는 시험 파일끼리는 몫(share)을 갈라 쓴다 — 새 파일이 쓰려면 SHARES 를 늘리고 제 몫을 받는다.
// 10080 은 fetch 가 막는 번호(웹 표준의 금지 포트)라 그 위에서 시작한다. 12767 까지는 막는 번호가 없다.
import net from 'node:net';

const FROM = 10_100, TO = 12_767, PAIR = 20_000, SHARES = 2, SIZE = Math.floor((TO - FROM + 1) / SHARES);
const free = (port) => new Promise((r) => { const s = net.createServer(); s.once('error', () => r(false)); s.listen(port, '127.0.0.1', () => s.close(() => r(true))); });
/** share = 0 부터. 받은 함수는 부를 때마다 새 번호를 준다. */
export function portsOf(share) {
  if (!(share >= 0 && share < SHARES)) throw new Error(`없는 몫: ${share}`);
  const first = Math.floor(Math.random() * SIZE); let n = 0;
  return async () => {
    while (n < SIZE) { const p = FROM + share * SIZE + (first + n++) % SIZE; if (await free(p) && await free(p + PAIR)) return p; }
    throw new Error(`빈 포트를 다 썼음 (몫 ${share})`);
  };
}
