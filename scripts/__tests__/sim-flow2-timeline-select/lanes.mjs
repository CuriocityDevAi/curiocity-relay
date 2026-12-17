// M3-1217-R · 두 e2e(타임라인 고르기 · 실패 창 바로 쓰기)가 같이 쓰는 레인 도우미 — 레인 · 이름 · 지도는 모두 설정과 화면에서 읽는다.
import { expect } from '@playwright/test';

/** 그리는 레인 = 서버가 고른 레인(selected_lanes) · 없으면 config.apps 전부 (app.js loadConfig 와 같은 규칙). */
export async function readLanes(page) {
  const cfg = await (await page.request.get('/sim-config.json')).json();
  const all = (cfg.config?.apps ?? []).map((a) => a.id);
  const sel = Array.isArray(cfg.selected_lanes) && cfg.selected_lanes.length ? all.filter((id) => cfg.selected_lanes.includes(id)) : all;
  expect(sel.length, '설정 config.apps 레인').toBeGreaterThan(0);
  return sel;
}

export const frameOf = (page, id) => page.frameLocator(`#frame-${id}`);

/** 모든 레인이 뜨기를 기다린다 — 첫 레인은 project 의 ready 고르개 · 나머지는 아무 testid. 첫 안내 화면(skip-button)이 있으면 건너뛴다. */
export async function waitLanes(page, lanes, ready) {
  await frameOf(page, lanes[0]).locator(ready).first().waitFor({ timeout: 45_000 });
  for (const id of lanes.slice(1)) await frameOf(page, id).locator('[data-testid]').first().waitFor({ timeout: 45_000 });
  await page.waitForTimeout(1500);
  for (const id of lanes.slice(1)) {
    const skip = frameOf(page, id).getByTestId('skip-button');
    if (await skip.isVisible()) { await skip.click(); await page.waitForTimeout(2500); }
  }
}

/**
 * 지도(action_map)에 화면이 없는 레인이 있으면, 그 레인 프레임에 보이는 testid 로 화면 하나를 만들어 넣는다.
 *   지도가 없는 앱(견본 앱 등)도 타임라인 박스 · 칩 · 실패 창 단계 고르기를 시험할 수 있게. 지도가 있는 레인은 건드리지 않는다.
 */
export async function ensureMap(page, lanes) {
  const have = await page.evaluate(() => [...new Set((window.__shell_state__.actionMap?.screens ?? []).map((s) => s.app))]);
  const add = {};
  for (const id of lanes.filter((l) => !have.includes(l))) {
    add[id] = [...new Set(await frameOf(page, id).locator('[data-testid]').evaluateAll((els) => els.map((e) => e.dataset.testid)))];
    expect(add[id].length, `레인 ${id} 프레임 testid`).toBeGreaterThan(0);
  }
  if (!Object.keys(add).length) return false;
  await page.evaluate((add) => {
    const st = window.__shell_state__;
    st.actionMap ??= { version: '1', screens: [] };
    for (const [app, tids] of Object.entries(add)) {
      st.actionMap.screens.push({ id: app + '.main', number: '1', name: window.laneLabel(app) + ' 화면', app, actions: tids.map((t, i) => ({ id: `${app}.main.${i + 1}`, number: `1.${i + 1}`, label: t, testids: [t] })) });
    }
    window.render();
  }, add);
  return true;
}

