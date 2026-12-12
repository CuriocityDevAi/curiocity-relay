# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: timeline.e2e.spec.mjs >> /cd → /cd/ · /pos → /pos/ (쿼리 유지) · 화면이 제대로 뜬다
- Location: timeline.e2e.spec.mjs:207:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('main-screen')
Expected: visible
Timeout: 20000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByTestId('main-screen') with timeout 20000ms
  - waiting for getByTestId('main-screen')

```

```yaml
- text: "#2 Your order 1× Air Mineral Rp 15.000 Subtotal Rp 15.000 TOTAL Rp 15.000 + Earn loyalty points"
- button "Enter phone number →" [disabled]
- text: Earn points on every purchase
```

# Test source

```ts
  116 |   await watchApp();
  117 |   const a = await card(0).boundingBox();
  118 |   const b = await card(1).boundingBox();
  119 |   await page.keyboard.down('Shift');
  120 |   await page.mouse.move(b.x + b.width + 1, b.y - 4);
  121 |   await page.mouse.down();
  122 |   await page.mouse.move(a.x + a.width + 1, b.y + b.height + 6, { steps: 6 });
  123 |   await page.mouse.up();
  124 |   await page.keyboard.up('Shift');
  125 |   await settle(page);
  126 |   expect(await steps(page)).toHaveLength(0);
  127 |   expect(await appEvents()).toEqual([]);
  128 |   const picked = await sel(page);
  129 |   const cardId = await card(1).getAttribute('data-testid');
  130 |   expect(picked).toContain(cardId);
  131 |   expect(picked).not.toContain('product-list');
  132 | });
  133 | 
  134 | test('설계심 자체 조작(화면 전체·기기 크기·말풍선 입력/달기/보내기) → 단계 0', async ({ page }) => {
  135 |   page.on('dialog', (d) => d.accept());
  136 |   await card().click();
  137 |   await settle(page);
  138 |   expect(await steps(page)).toHaveLength(1);
  139 |   const top = await framesTop(page);
  140 |   await watchApp();
  141 | 
  142 |   await page.locator('#btn-screen-pos').click();
  143 |   await page.locator('#btn-screen-pos').click();
  144 |   await page.locator('#preset-pos').selectOption('1');
  145 |   await page.locator('#preset-pos').selectOption('0');
  146 |   // 말풍선 2개 연속 — 두 번째도 입력칸에 바로 포커스가 가야 글자가 POS 로 새지 않는다.
  147 |   for (const text of ['first note', 'second note']) {
  148 |     await pos.getByTestId('product-detail-add-to-cart').click({ modifiers: ['Shift'] });
  149 |     await expect(page.locator('#draft-popover')).toBeFocused();
  150 |     await page.keyboard.type(text);
  151 |     await page.locator('[data-testid-bubble-popover-save]').click();
  152 |     await expect.poll(() => sel(page)).toHaveLength(0);
  153 |   }
  154 |   expect(await page.evaluate(() => window.__shell_state__.bubbles.map((b) => [b.text, b.targets[0].testid])))
  155 |     .toEqual([['first note', 'product-detail-add-to-cart'], ['second note', 'product-detail-add-to-cart']]);
  156 |   await page.locator('#btn-send').click();
  157 |   await expect.poll(() => page.evaluate(() => window.__shell_state__.sendState), { timeout: 30_000 }).toBe('sent');
  158 |   await settle(page);
  159 |   expect(await steps(page)).toHaveLength(1);
  160 |   expect(await appEvents()).toEqual([]);
  161 |   expect(await framesTop(page)).toBe(top);
  162 | 
  163 |   await page.locator('[data-testid-reset-path]').click();
  164 |   await settle(page);
  165 |   expect(await steps(page)).toHaveLength(0);
  166 | });
  167 | 
  168 | test('경로 종료 → 그 단계가 그대로 승인 대기로 · 새 단계 0 · 승인 저장', async ({ page }) => {
  169 |   await card().click();
  170 |   await settle(page);
  171 |   await page.locator('[data-testid-end-path]').click();
  172 |   await expect(page.locator('[data-testid-timeline-history] .tl-box-step-btn')).toHaveCount(1);
  173 |   await settle(page);
  174 |   expect(await steps(page)).toHaveLength(0);
  175 | 
  176 |   // 승인 회귀 — 말풍선 없는 경로는 서버가 받아 준다.
  177 |   const approved = page.waitForResponse((r) => r.url().endsWith('/sim/approvals') && r.request().method() === 'POST');
  178 |   await page.locator('[data-testid-timeline-approve]').click();
  179 |   await page.getByRole('button', { name: /최종 승인/ }).click();
  180 |   const res = await approved;
  181 |   expect(res.status()).toBe(200);
  182 |   expect(res.request().postDataJSON().trace).toHaveLength(1);
  183 | });
  184 | 
  185 | test('빈 바탕 클릭 → 단계 0', async ({ page }) => {
  186 |   const box = await pos.getByTestId('product-list').boundingBox();
  187 |   await page.mouse.click(box.x + box.width / 2, box.y + box.height - 5);
  188 |   await settle(page);
  189 |   expect(await steps(page)).toHaveLength(0);
  190 | });
  191 | 
  192 | test('단계가 많아도 프레임 top 불변 · 레인 안에서 스크롤 · 최신 단계가 보인다', async ({ page }) => {
  193 |   const top = await framesTop(page);
  194 |   await card().click();
  195 |   const plus = pos.getByTestId('quantity-increment');
  196 |   for (let i = 0; i < 12; i++) await plus.click();
  197 |   await settle(page);
  198 |   expect(await steps(page)).toHaveLength(13);
  199 |   expect(await framesTop(page)).toBe(top);
  200 |   const lane = page.locator('[data-testid-timeline-chips="pos:live"]');
  201 |   const m = await lane.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight, st: el.scrollTop }));
  202 |   expect(m.sh).toBeGreaterThan(m.ch);
  203 |   expect(m.st + m.ch).toBeGreaterThanOrEqual(m.sh - 2);
  204 |   await expect(page.locator('[data-testid-tl-step="pos:13"]')).toBeInViewport();
  205 | });
  206 | 
  207 | test('/cd → /cd/ · /pos → /pos/ (쿼리 유지) · 화면이 제대로 뜬다', async ({ page, request }) => {
  208 |   for (const [from, to] of [['/cd', '/cd/'], ['/pos', '/pos/'], ['/pos?x=1', '/pos/?x=1']]) {
  209 |     const r = await request.get(from, { maxRedirects: 0 });
  210 |     expect(r.status()).toBe(302);
  211 |     expect(r.headers().location).toBe(to);
  212 |   }
  213 |   // 상시 서버 헬스 체크(sim-always-on.sh)가 리다이렉트 없이 200 을 요구한다.
  214 |   for (const p of ['/cd/', '/pos/']) expect((await request.get(p, { maxRedirects: 0 })).status()).toBe(200);
  215 |   await page.goto('/cd');
> 216 |   await expect(page.getByTestId('main-screen')).toBeVisible({ timeout: 20_000 });
      |                                                 ^ Error: expect(locator).toBeVisible() failed
  217 |   await page.goto('/pos');
  218 |   await expect(page.locator('[data-testid^="product-handle_"]').first()).toBeVisible({ timeout: 45_000 });
  219 | });
  220 | 
```