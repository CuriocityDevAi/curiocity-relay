// M1-1217-B 시안 검사 + iPad 가로/세로 스샷. 실행: PW_FROM=<playwright 있는 package.json> node m1/M1-1217-B-check.mjs
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(process.env.PW_FROM ?? import.meta.url); const { chromium } = require('playwright');
const dir = path.dirname(new URL(import.meta.url).pathname); let bad = 0;
const ok = (c, m) => { console.log(`${c ? 'PASS' : 'FAIL'} ${m}`); if (!c) bad++; };
const sizes = { land: { width: 1194, height: 834 }, port: { width: 834, height: 1194 } };
const browser = await chromium.launch();
for (const n of [1, 2]) {
  const f = path.join(dir, `M1-1217-B-sian${n}.html`), html = fs.readFileSync(f, 'utf8');
  const css = html.replace(/:root\{[\s\S]*?\}/, '').replace(/Order #\d+/g, '');
  ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(css), `sian${n} 토큰 블록 밖 raw hex/rgba 없음`);
  ok(!/<input|<textarea|contenteditable/i.test(html), `sian${n} 키보드를 부르는 입력칸 없음`);
  ok(!/\b\d{13,19}\b/.test(html.replace(/var BIN=.*;/, '')), `sian${n} 카드번호 전체(13~19자리) 없음`);
  ok(/PCI DSS/.test(html), `sian${n} 상단에 전체 번호를 안 받는 이유(PCI DSS)`);
  for (const [k, vp] of Object.entries(sizes)) {
    const p = await browser.newPage({ viewport: vp, deviceScaleFactor: 1 }); await p.goto('file://' + f);
    const L = (s) => p.locator(`#live ${s}`), saved = () => L('.saved-bank').textContent();
    const tap = async (digits) => { for (const d of digits) await L(`.pad button:text-is("${d}")`).click(); };
    const clear = async () => { await L('[data-testid="card-number-field"]').click(); for (let i = 0; i < 12; i++) await L('.pad button:has-text("⌫")').click(); };
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `sian${n} ${k} 가로 넘침 없음`);
    ok((await p.locator('#live [data-testid="card-last4-field"]').count()) === 0 && (await L('[data-testid="card-number-field"]').count()) === 1, `sian${n} ${k} Card last 4 칸 따로 없음 · 한 칸`);
    ok((await L('[data-testid="card-number-input"]').textContent()).replace(/\s/g, '') === '455633••••••1234', `sian${n} ${k} 첫 모습 455633 •••••• 1234`);
    ok(await L('[data-testid="card-bank-detected"]').isVisible() && (await saved()) === 'BCA' && !(await L('[data-testid="card-bank-options"]').isVisible()), `sian${n} ${k} 앞자리로 BCA 자동 · 큰 표시 · 버튼 숨김`);
    const fs1 = await L('[data-testid="card-bank-detected"] .name').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    ok(fs1 >= 24, `sian${n} ${k} 자동 은행 글자 크게(${fs1}px)`);
    await clear(); await tap('4214055678');
    ok(await L('[data-testid="card-bank-options"]').isVisible() && (await saved()) === '—', `sian${n} ${k} 목록에 없는 앞자리 → 버튼 바로 뜸 · 아직 안 고름`);
    const boxes = await L('[data-testid^="card-bank-option-"]').evaluateAll((es) => es.map((e) => e.getBoundingClientRect()));
    ok(boxes.length === 5 && new Set(boxes.map((b) => Math.round(b.top))).size === 1 && boxes.every((b) => b.height >= 56 && b.width >= 120), `sian${n} ${k} 버튼 5개 한 줄 · 높이≥56 · 폭≥120`);
    await L('[data-testid="card-bank-option-others"]').click();
    ok((await saved()) === 'Others' && (await L('.saved-last4').textContent()) === '5678', `sian${n} ${k} Others 탭 → bank "Others" · last4 5678`);
    await clear(); await tap('4105054321');
    ok((await saved()) === 'BNI', `sian${n} ${k} 410505 → BNI 자동`);
    await L('[data-testid="card-bank-detected"]').click(); await L('[data-testid="card-bank-option-mandiri"]').click();
    ok((await saved()) === 'Mandiri' && /Changed by cashier/.test(await L('.found .why').textContent()), `sian${n} ${k} 자동 BNI → 탭으로 Mandiri 로 바꿈`);
    await clear(); await tap('455633121234');
    ok((await saved()) === 'BCA' && (await L('[data-testid="card-number-input"]').textContent()).replace(/\s/g, '') === '45563312••••••1234', `sian${n} ${k} 앞 8 + 뒤 4 도 받음`);
    await clear(); await tap('4556331');
    await L('[data-testid="card-approval-field"]').click();
    ok(await L('.err-t').isVisible(), `sian${n} ${k} 자리 수 틀리면 빨간 안내`);
    const st = async (id) => p.locator(`#${id} .saved-bank`).textContent();
    ok((await st('st-auto')) === 'BCA' && (await st('st-unknown')) === '—' && await p.locator('#st-unknown .banks').isVisible() && (await st('st-changed')) === 'Mandiri', `sian${n} ${k} 상태 예시 3개(자동 · 버튼 · 바꿈)`);
    ok((await p.locator('#live .found .logo').isVisible()) === (n === 2), `sian${n} ${k} 글자 배지 ${n === 2 ? '보임' : '없음'}`);
    await p.reload();
    await p.screenshot({ path: path.join(dir, `M1-1217-B-sian${n}-${k}.png`), fullPage: true }); await p.close();
  }
}
await browser.close(); console.log(bad ? `FAIL ${bad}` : 'ALL PASS'); process.exit(bad ? 1 : 0);
