// M2-1217-AN — 레인 경로 · 끝 슬래시 리다이렉트 · 화면 확인을 설정의 모든 레인으로 돈다 (앱 이름을 박지 않는다 · #340 리뷰 nit 3).
//   예전: timeline.e2e.spec.mjs 에 두 레인의 경로가 글자로 박혀 있었다.
//   sample-toy 설정으로도 돈다: npx playwright test -c scripts/__tests__/sim-timeline/playwright.sample-toy.config.mjs
import { test, expect } from '@playwright/test';
import { allLanes, servedHere, slashCases } from './lanes.mjs';

test('/<레인> → /<레인>/ (쿼리 유지) · 설계심이 서빙하는 레인은 화면이 제대로 뜬다', async ({ page, request }) => {
  const lanes = allLanes(await (await request.get('/sim-config.json')).json());
  expect(lanes.length, '설정 config.apps 레인').toBeGreaterThan(0);
  test.info().annotations.push({ type: 'lanes', description: lanes.map((l) => l.id).join(',') }); // 어느 설정으로 돌았는지 로그에 남긴다
  for (const [from, to] of slashCases(lanes)) {
    const r = await request.get(from, { maxRedirects: 0 });
    expect(r.status(), from).toBe(302);
    expect(r.headers().location, from).toBe(to);
  }
  // 상시 서버 헬스 체크(sim-always-on.sh)가 리다이렉트 없이 200 을 요구한다. externalUrl 레인은 다른 서버가 띄우므로 뺀다.
  for (const lane of lanes.filter(servedHere)) {
    expect((await request.get(`/${lane.id}/`, { maxRedirects: 0 })).status(), lane.id).toBe(200);
    await page.goto(`/${lane.id}`);
    // 화면 내용은 그때 상태에 따라 다르다 — 앱이 그려졌고(testid 하나 이상) 라우트 오류가 아닌지만 본다.
    await expect(page.locator('[data-testid]').first(), lane.id).toBeVisible({ timeout: 45_000 });
    // mountPath 로 빌드된 레인은 주소가 mountPath 밑으로 바뀌어야 앱 라우터가 맞는다 (없으면 앱 라우터가 알아서 옮긴다 · 경로를 보지 않는다).
    if (lane.mountPath) expect(new URL(page.url()).pathname.slice(0, lane.mountPath.length), lane.id).toBe(lane.mountPath);
    await expect(page.locator('body'), lane.id).not.toContainText('Unmatched Route');
  }
});
