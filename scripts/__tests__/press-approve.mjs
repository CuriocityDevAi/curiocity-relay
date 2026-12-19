// M2-1219-A · 승인 창에서 저장을 누른다 — 확인할 값이 없는 짧은 길이면 [그래도 정답지에 넣기]로 까닭을 적고 넣는다.
// 값 0개가 막히는지 자체는 sim-approval-empty 와 sim-flow 가 따로 본다.
export async function pressApprove(page, reason = '시험 — 화면 순서만 본다') {
  const force = page.locator('[data-testid-ap-force]');
  await force.or(page.locator('[data-testid-ap-approve]')).first().waitFor();
  if (!(await force.isVisible())) return page.locator('[data-testid-ap-approve]').click();
  await force.click();
  await page.locator('[data-testid-ap-force-reason]').fill(reason);
  return page.locator('[data-testid-ap-force-save]').click();
}
