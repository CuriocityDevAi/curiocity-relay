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

/** 한 출처의 칸들. no = 출처가 여럿일 때의 차례(1부터) — 칸과 시험 이름 뒤에 붙는다. 하나뿐이면 빈 글자. */
function parts({ name, bill, others = [], notices, problem, notify, byCookie }, home, no) {
  const button = (kind, ko, id) => `<form method="post" action="${home}/${kind}"><input type="hidden" name="id" value="${esc(bill.id)}">${name && `<input type="hidden" name="from" value="${esc(name)}">`}<button class="${kind}" data-testid="bank-${kind}${no}"${name && ` aria-label="${esc(name)} · ${ko}"`}>${two(ko, id)}</button></form>`;
  const has = (kind) => Object.hasOwn(notify.bodies, kind);
  const last = notices.at(-1);
  const result = last && verdict(last, notify);
  const said = problem
    ? `<p class="bad" data-testid="bank-problem${no}">${two(...PROBLEMS[problem])}</p>`
    : last ? `<p class="${result.good ? 'good' : 'bad'}" data-testid="bank-result${no}">${two(
      `${SENT[last.kind][0]} ${notices.filter((n) => n.kind === last.kind).length}번 보냄 · ${result.ko} (${last.status || '-'})`,
      `${SENT[last.kind][1]} · ${result.id}`)}</p>` : '';
  // 쿠키로 찾는 출처는 다른 폰 · 다른 브라우저에서 열면 QR 이 있어도 못 찾는다
  const where = byCookie ? `<p data-testid="bank-same-phone${no}">${two('QR 을 띄운 것과 같은 폰 · 같은 브라우저에서 열어야 보입니다', 'Buka di HP dan browser yang sama dengan layar QR')}</p>` : '';
  const list = others.length ? `<p>${two('돈을 기다리는 다른 결제', 'Pembayaran lain yang menunggu')}</p>${others.map((b) => `<a class="other" data-testid="bank-other${no}" href="${home}?pick=${encodeURIComponent(b.id)}"><b>${money(b.amount, b.currency)}</b> ${esc(b.items.map((i) => `${i.title} × ${i.quantity}`).join(', '))}${b.secondsLeft === null ? '' : ` · ${clock(b.secondsLeft)}`}</a>`).join('')}` : '';
  if (!bill) return { bill: problem ? '' : `<p class="empty" data-testid="bank-empty${no}">${two('열린 QR 이 없습니다. 손님 화면에서 QR 을 띄우면 여기에 금액이 나옵니다', 'Belum ada QR. Buat QR di layar pelanggan dulu')}</p>${where}`, time: '', said, buttons: '', list };
  return {
    bill: `<p class="amount" data-testid="bank-amount${no}">${money(bill.amount, bill.currency)}</p>
<p class="items" data-testid="bank-order${no}">${bill.items.map((i) => `${esc(i.title)} × ${i.quantity}`).join(', ')}</p>`,
    time: bill.ordered
      ? `<p data-testid="bank-ordered${no}">${two('주문이 만들어졌습니다', 'Pesanan sudah dibuat')}</p>`
      : bill.secondsLeft === null ? '' : bill.secondsLeft ? `<p>${two('남은 시간', 'Sisa waktu')} <b data-left="${bill.secondsLeft}" data-testid="bank-time-left${no}">${clock(bill.secondsLeft)}</b></p>`
        : `<p data-testid="bank-time-ended${no}">${two('QR 시간이 끝났습니다', 'Waktu QR sudah habis')}</p>`,
    said, list,
    buttons: button('paid', '돈 냈어요', 'Sudah bayar')
      + `<div class="row">${has('expired') ? button('expired', '시간 지남', 'Waktu habis') : ''}${has('wrong') ? button('wrong', '금액이 다른 알림', `Jumlah salah (+${money(notify.wrong_by, bill.currency)})`) : ''}</div>`,
  };
}

const CSS = `
:root { --bank-ground:#eef2f7; --bank-surface:#fff; --bank-ink:#16202e; --bank-ink-sub:#526071; --bank-line:#b9c4d1; --bank-main:#0b5cad; --bank-on-main:#fff; --bank-good:#17663a; --bank-bad:#a3261b; --bank-focus:#d97706; }
* { box-sizing:border-box; margin:0; }
body { background:var(--bank-ground); color:var(--bank-ink); font:15px/1.35 system-ui,sans-serif; padding:12px; word-break:keep-all; overflow-wrap:anywhere; }
main { display:flex; flex-direction:column; gap:8px; max-width:420px; margin:0 auto; }
h1, h2 { font-size:15px; }
main.many { max-width:860px; }
.sources { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr)); gap:16px 12px; align-items:start; }
article { display:flex; flex-direction:column; gap:8px; min-width:0; }
small { display:block; font-size:12px; font-weight:400; color:var(--bank-ink-sub); }
h1 small, b, [data-part^=time] small { display:inline; margin-left:6px; }
b { font-variant-numeric:tabular-nums; }
section { background:var(--bank-surface); border:1px solid var(--bank-line); border-radius:10px; padding:10px 12px; display:flex; flex-direction:column; gap:4px; }
.amount { font-size:28px; font-weight:700; line-height:1.15; }
.items { color:var(--bank-ink-sub); }
.good { color:var(--bank-good); } .bad { color:var(--bank-bad); font-weight:600; }
[data-part^=buttons] { display:flex; flex-direction:column; gap:8px; }
.row { display:grid; grid-template-columns:repeat(auto-fit,minmax(130px,1fr)); gap:8px; }
form { display:grid; }
[data-part^=others] { display:flex; flex-direction:column; gap:8px; }
.other { display:block; min-height:48px; padding:12px; border:1px solid var(--bank-line); border-radius:10px; background:var(--bank-surface); color:inherit; }
.other b { margin:0; }
.other:focus-visible { outline:3px solid var(--bank-focus); outline-offset:2px; }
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
  let turn = 0, sending = 0, asking = false, quietUntil = 0;
  /** 새 화면에서 달라진 칸만 바꾼다. 은행 화면이 아닌 답이면 false. */
  const show = async (answer) => {
    const mine = ++turn;
    const html = await answer.then((r) => r.text()).catch(() => '');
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
    if (!shown) document.querySelector(`[data-part="${form.closest('[data-part]').dataset.part.replace('buttons', 'said')}"]`).textContent = '보내지 못했습니다 · Gagal terkirim';
    sending -= 1;
    quietUntil = Date.now() + 6000; // 누른 결과를 읽을 틈
    if (!sending) for (const b of document.querySelectorAll('[aria-busy]')) b.removeAttribute('aria-busy');
  });
  setInterval(async () => {
    if (asking || sending || Date.now() <= quietUntil || document.visibilityState !== 'visible') return;
    asking = true; // 답이 늦을 때 또 물으면 앞의 답을 버리게 되어 화면이 영영 안 바뀐다
    await show(fetch(document.body.dataset.home));
    asking = false;
  }, 2000);
  setInterval(() => {
    for (const el of document.querySelectorAll('[data-left]')) {
      const s = Math.max(0, el.dataset.left - 1);
      el.dataset.left = s;
      el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }
  }, 1000);
}

export function renderPage({ home, wanted = '', sources }) {
  const many = Boolean(sources[0].name);
  const blocks = sources.map((source, i) => {
    const no = many ? `-${i + 1}` : '', p = parts(source, home, no);
    const body = `<section><div data-part="bill${no}">${p.bill}</div><div data-part="time${no}">${p.time}</div></section>
<div data-part="said${no}" role="status">${p.said}</div>
<div data-part="buttons${no}">${p.buttons}</div>
<div data-part="others${no}">${p.list}</div>`;
    return many ? `<article aria-labelledby="source${no}"><h2 id="source${no}" data-testid="bank-source${no}">${esc(source.name)}</h2>\n${body}</article>` : body;
  }).join('\n');
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>가짜 은행</title><style>${CSS}</style></head><body data-home="${home}${wanted && `?pick=${encodeURIComponent(wanted)}`}"><main${many ? ' class="many"' : ''}>
<header><h1>${two('가짜 은행 · 시험용', 'Bank palsu · hanya uji coba')}</h1></header>
${many ? `<div class="sources">${blocks}</div>` : blocks}
</main><script>(${live})()</script></body></html>`;
}
