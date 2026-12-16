// M1-1216-B 시안 검사 + iPad 가로/세로 스샷. 실행: NODE_PATH=<playwright 있는 node_modules> node m1/M1-1216-B-check.mjs
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(process.env.PW_FROM ?? import.meta.url); const { chromium } = require('playwright');
const dir = path.dirname(new URL(import.meta.url).pathname); let bad = 0;
const ok = (c, m) => { console.log(`${c ? 'PASS' : 'FAIL'} ${m}`); if (!c) bad++; };
const sizes = { land: { width: 1194, height: 834 }, port: { width: 834, height: 1194 } };
const browser = await chromium.launch();
for (const n of [1, 2]) {
  const f = path.join(dir, `M1-1216-B-sian${n}.html`), html = fs.readFileSync(f, 'utf8');
  const css = html.replace(/:root\{[\s\S]*?\}/, '');           // 토큰 정의 블록 밖에는 raw 색이 없어야 함
  ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(css.replace(/Order #\d+/g, '')), `sian${n} 토큰 블록 밖 raw hex/rgba 없음`);
  ok(!/<input|<textarea|contenteditable/i.test(html), `sian${n} 키보드를 부르는 입력칸 없음`);
  for (const [k, vp] of Object.entries(sizes)) {
    const p = await browser.newPage({ viewport: vp, deviceScaleFactor: 1 }); await p.goto('file://' + f);
    const chips = p.locator('[data-testid^="card-bank-option-"]');
    ok((await chips.count()) === 5, `sian${n} ${k} 은행 버튼 5개`);
    const boxes = await chips.evaluateAll((es) => es.map((e) => e.getBoundingClientRect()));
    ok(new Set(boxes.map((b) => Math.round(b.top))).size === 1 && boxes.every((b) => b.height >= 56 && b.width >= 120), `sian${n} ${k} 한 줄 · 높이≥56 · 폭≥120`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `sian${n} ${k} 가로 넘침 없음`);
    await p.click('[data-testid="card-bank-option-others"]');
    ok((await p.locator('#saved').textContent()) === 'Others', `sian${n} ${k} Others 탭 → "Others" 저장 (타이핑 없음)`);
    ok((await p.locator('[data-testid^="card-bank-option-"][aria-checked="true"]').count()) === 1, `sian${n} ${k} 하나만 선택`);
    await p.reload();
    if (n === 2) {
      ok((await p.locator('#saved').textContent()) === 'BCA', `sian2 ${k} 앞자리 455633 → BCA 자동`);
      await p.click('[data-testid="card-bin-field"]'); for (let i = 0; i < 6; i++) await p.click('.pad button:has-text("⌫")');
      for (const d of '499999') await p.click(`.pad button:text-is("${d}")`);
      ok((await p.locator('#saved').textContent()) === 'Others', `sian2 ${k} 표에 없는 앞자리 → Others`);
      await p.click('[data-testid="card-bank-option-bri"]');
      ok((await p.locator('#saved').textContent()) === 'BRI', `sian2 ${k} 자동 뒤 버튼으로 바꿈`);
      await p.reload();
    }
    await p.screenshot({ path: path.join(dir, `M1-1216-B-sian${n}-${k}.png`), fullPage: true }); await p.close();
  }
}
await browser.close(); console.log(bad ? `FAIL ${bad}` : 'ALL PASS'); process.exit(bad ? 1 : 0);
