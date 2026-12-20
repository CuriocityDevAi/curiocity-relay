// sim/core/fakes/pay-page.mjs — R0-1219-AU · 가짜 결제 칸의 화면(가짜 은행). 큰 글은 한국어, 작은 글은 인니어.
// 2초마다 같은 주소를 다시 읽어 달라진 칸(data-part)만 바꾼다. 누르던 단추와 초점은 그대로 남는다.

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// 줄바꿈이 있어야 설계심 타임라인이 한국어 이름만 적는다.
const two = (ko, id) => `${ko}\n<small lang="id">${id}</small>`;
const money = (amount, currency) => esc(new Intl.NumberFormat('id-ID', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount).replace(/\s/g, ' '));
export const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

const PROBLEMS = {
  missing: ['없는 화면입니다', 'Halaman tidak ada'],
  changed: ['QR 이 바뀌어 보내지 않았습니다. 금액을 보고 다시 눌러 주세요', 'QR sudah berubah. Tidak ada yang dikirim'],
  server: ['시험 서버가 답하지 않습니다', 'Server uji tidak menjawab'],
};
const SENT = {
  paid: ['돈 냈다는 알림', 'Notifikasi sudah bayar'],
  expired: ['시간 지났다는 알림', 'Notifikasi waktu habis'],
  wrong: ['금액이 다른 알림', 'Notifikasi jumlah salah'],
};

/** 서버의 답을 쉬운 말로. good = 바라던 대로 됐는가. */
export function verdict({ kind, status, ignored }, { refused_status: refused = 400, expired_note: note } = {}) {
  const ok = status >= 200 && status < 300;
  if (status === 0) return { good: false, ko: '서버가 답하지 않음', id: 'Server tidak menjawab' };
  if (ok && ignored) return { good: false, ko: '서버가 모르는 결제라고 함', id: 'Pembayaran tidak dikenal' };
  if (kind === 'wrong') {
    if (status === refused) return { good: true, ko: '서버가 거절함 (정상)', id: 'Ditolak server (benar)' };
    if (ok) return { good: false, ko: '서버가 받아 버림 (이상)', id: 'Diterima server (salah)' };
  }
  if (ok && kind === 'expired' && note) return { good: true, ko: `서버가 받음 · ${note.ko}`, id: `Diterima server. ${note.id}` };
  return ok ? { good: true, ko: '서버가 받음', id: 'Diterima server' } : { good: false, ko: '서버가 받지 않음', id: 'Tidak diterima server' };
}

const button = (home, kind, ko, id, bill) => `<form method="post" action="${home}/${kind}"><input type="hidden" name="id" value="${esc(bill.id)}"><button class="${kind}" data-testid="bank-${kind}">${two(ko, id)}</button></form>`;

function parts({ bill, notices, problem, home, notify }) {
  const has = (kind) => Object.hasOwn(notify.bodies, kind);
  const last = notices.at(-1);
  const result = last && verdict(last, notify);
  const said = problem
    ? `<p class="bad" data-testid="bank-problem">${two(...PROBLEMS[problem])}</p>`
    : last ? `<p class="${result.good ? 'good' : 'bad'}" data-testid="bank-result">${two(
      `${SENT[last.kind][0]} ${notices.filter((n) => n.kind === last.kind).length}번 보냄 · ${result.ko} (${last.status || '-'})`,
      `${SENT[last.kind][1]} · ${result.id}`)}</p>` : '';
  if (!bill) return { bill: problem ? '' : `<p class="empty" data-testid="bank-empty">${two('열린 QR 이 없습니다. 손님 화면에서 QR 을 띄우면 여기에 금액이 나옵니다', 'Belum ada QR. Buat QR di layar pelanggan dulu')}</p>`, time: '', said, buttons: '' };
  return {
    bill: `<p class="amount" data-testid="bank-amount">${money(bill.amount, bill.currency)}</p>
<p class="items" data-testid="bank-order">${bill.items.map((i) => `${esc(i.title)} × ${i.quantity}`).join(', ')}</p>`,
    time: bill.ordered
      ? `<p data-testid="bank-ordered">${two('주문이 만들어졌습니다', 'Pesanan sudah dibuat')}</p>`
      : bill.secondsLeft === null ? '' : bill.secondsLeft ? `<p>${two('남은 시간', 'Sisa waktu')} <b data-left="${bill.secondsLeft}" data-testid="bank-time-left">${clock(bill.secondsLeft)}</b></p>`
        : `<p data-testid="bank-time-over">${two('QR 을 쓸 수 있는 시간이 끝났습니다', 'Waktu QR sudah habis')}</p>`,
    said,
    buttons: button(home, 'paid', '돈 냈어요', 'Sudah bayar', bill)
      + `<div class="row">${has('expired') ? button(home, 'expired', '시간 지남', 'Waktu habis', bill) : ''}${has('wrong') ? button(home, 'wrong', '금액이 다른 알림', `Jumlah salah (+${money(notify.wrong_by, bill.currency)})`, bill) : ''}</div>`,
  };
}

const CSS = `
:root { --bank-ground:#eef2f7; --bank-surface:#fff; --bank-ink:#16202e; --bank-ink-sub:#526071; --bank-line:#b9c4d1; --bank-main:#0b5cad; --bank-on-main:#fff; --bank-good:#17663a; --bank-bad:#a3261b; --bank-focus:#d97706; }
* { box-sizing:border-box; margin:0; }
body { background:var(--bank-ground); color:var(--bank-ink); font:15px/1.35 system-ui,sans-serif; padding:12px; word-break:keep-all; overflow-wrap:anywhere; }
main { display:flex; flex-direction:column; gap:8px; max-width:420px; margin:0 auto; }
h1 { font-size:15px; }
small { display:block; font-size:12px; font-weight:400; color:var(--bank-ink-sub); }
h1 small, b, [data-part=time] small { display:inline; margin-left:6px; }
b { font-variant-numeric:tabular-nums; }
section { background:var(--bank-surface); border:1px solid var(--bank-line); border-radius:10px; padding:10px 12px; display:flex; flex-direction:column; gap:4px; }
.amount { font-size:28px; font-weight:700; line-height:1.15; }
.items { color:var(--bank-ink-sub); }
.good { color:var(--bank-good); } .bad { color:var(--bank-bad); font-weight:600; }
[data-part=buttons] { display:flex; flex-direction:column; gap:8px; }
.row { display:grid; grid-template-columns:repeat(auto-fit,minmax(130px,1fr)); gap:8px; }
form { display:grid; }
button { min-height:48px; padding:6px 8px; border:1px solid var(--bank-line); border-radius:10px; background:var(--bank-surface); color:inherit; font:inherit; font-weight:600; cursor:pointer; }
button.paid { background:var(--bank-main); border-color:var(--bank-main); color:var(--bank-on-main); font-size:18px; }
button.paid small { color:inherit; }
button:focus-visible { outline:3px solid var(--bank-focus); outline-offset:2px; }
button[aria-busy=true] { opacity:.7; }
`;

// 브라우저에서 도는 부분. 글자로 바꿔 화면에 싣는다.
function live() {
  const spots = [...document.querySelectorAll('[data-part]')];
  for (const spot of spots) spot.dataset.was = spot.innerHTML;
  let turn = 0, sending = 0, quietUntil = 0;
  /** 새 화면에서 달라진 칸만 바꾼다. 은행 화면이 아닌 답이면 false. */
  const show = async (asking) => {
    const mine = ++turn;
    const html = await asking.then((r) => r.text()).catch(() => '');
    if (mine !== turn) return true; // 더 늦게 부른 것이 있으면 옛 답은 버린다
    const next = new DOMParser().parseFromString(html, 'text/html');
    for (const spot of spots) {
      const fresh = next.querySelector(`[data-part="${spot.dataset.part}"]`);
      if (!fresh) return false;
      if (fresh.innerHTML !== spot.dataset.was) { spot.innerHTML = fresh.innerHTML; spot.dataset.was = fresh.innerHTML; }
    }
    return true;
  };
  document.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const form = ev.target;
    sending += 1;
    form.querySelector('button').setAttribute('aria-busy', 'true');
    const shown = await show(fetch(form.getAttribute('action'), { method: 'POST', body: new URLSearchParams(new FormData(form)) }));
    if (!shown) document.querySelector('[data-part=said]').textContent = '보내지 못했습니다 · Gagal terkirim';
    sending -= 1;
    quietUntil = Date.now() + 6000; // 누른 결과를 읽을 틈
    if (!sending) for (const b of document.querySelectorAll('[aria-busy]')) b.removeAttribute('aria-busy');
  });
  setInterval(() => { if (!sending && Date.now() > quietUntil && document.visibilityState === 'visible') show(fetch(document.body.dataset.home)); }, 2000);
  setInterval(() => {
    const el = document.querySelector('[data-left]');
    if (!el) return;
    const s = Math.max(0, el.dataset.left - 1);
    el.dataset.left = s;
    el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }, 1000);
}

export function renderPage(view) {
  const p = parts(view);
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>가짜 은행</title><style>${CSS}</style></head><body data-home="${view.home}"><main>
<header><h1>${two('가짜 은행 · 시험용', 'Bank palsu · hanya uji coba')}</h1></header>
<section><div data-part="bill">${p.bill}</div><div data-part="time">${p.time}</div></section>
<div data-part="said" role="status">${p.said}</div>
<div data-part="buttons">${p.buttons}</div>
</main><script>(${live})()</script></body></html>`;
}
