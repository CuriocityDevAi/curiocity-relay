// M0-1218-B · 견줌 기준 — main(#357 앞 · c710c514b)의 말풍선 창이 '실제로 놓이던 자리'를 같은 화면에서 다시 계산한다 (얼려 둔 예전 규칙 · 고치지 않는다).
//   앱 화면의 상품 순서가 판마다 달라 숫자를 박으면 흔들린다 → 같은 화면 · 같은 대상에서 예전 규칙으로 낸 자리와 견준다.
//   예전 창 크기는 main 에서 잰 값: 폭 380 · 높이 [화면 전체] 418 · 앱 안 요소 424~436 (낮은 쪽 424 로 견줘 main 에 유리하게).
//   main 실측 가림(레인 넓이 중 %) — 1280: [화면 전체] pos 0.0 · cd→pos 2.3 · 앱 안 2.4~4.6 / 1024: 0.0 · 0.0 · 앱 안 0.0~0.4.
export const MAIN_W = 380, MAIN_H = { screen: 418, app: 424 };
// 브라우저 안에서 돈다 — 셸의 상자 모으기 함수(pickableBoxes · shellControlBoxes · targetBox)만 빌려 쓴다.
export const mainSpot = ([w, hgt]) => {
  const GAP = 8, vw = innerWidth, vh = innerHeight;
  const cx = (x) => Math.max(GAP, Math.min(x, vw - w - GAP)), cy = (y) => Math.max(GAP, Math.min(y, vh - hgt - GAP));
  const sel = window.__shell_state__.sel, box = targetBox(sel[sel.length - 1]);
  const area = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const size = (b) => Math.max(1, (b.right - b.left) * (b.bottom - b.top));
  const cost = (s, others, picked, shell) => {
    const r = { left: s.left, top: s.top, right: s.left + w, bottom: s.top + hgt };
    let c = 0;
    for (const o of others) {
      const holds = o.left <= box.left && o.top <= box.top && o.right >= box.right && o.bottom >= box.bottom;
      const d = Math.max(0, o.left - box.right, box.left - o.right) + Math.max(0, o.top - box.bottom, box.top - o.bottom);
      c += area(r, o) / size(o) * (holds ? 1 : 1 + 12 * Math.exp(-d / 30));
    }
    for (const p of [...picked, ...shell]) c += 10 * area(r, p) / size(p);
    return c;
  };
  const right = box.right + GAP, left = box.left - GAP - w;
  const sides = right + w <= vw - GAP ? [right, left] : [left, right];
  const rows = [box.bottom + GAP, box.top - GAP - hgt, box.top, box.bottom - hgt, vh, 0];
  const all = sides.flatMap((x) => rows.map((y) => ({ left: cx(x), top: cy(y) })));
  const beside = all.filter((s) => s.left >= box.right || s.left + w <= box.left);
  const spots = beside.length ? beside : all;
  const near = (c, min) => c <= min + Math.max(0.5, 0.15 * min);
  const others = pickableBoxes(), shell = shellControlBoxes(document.querySelector('[data-testid-bubble-popover]'));
  const pick = spots.map((s) => cost(s, others, sel.map(targetBox).filter(Boolean), [])), min = Math.min(...pick);
  const ok = spots.map((s, i) => (near(pick[i], min) ? cost(s, [], [], shell) : Infinity)), low = Math.min(...ok);
  const at = spots[ok.findIndex((c) => near(c, low))];
  return { left: Math.round(at.left), top: Math.round(at.top), width: w, height: hgt };
};
