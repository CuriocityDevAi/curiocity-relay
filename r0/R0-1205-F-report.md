# PR #188 · 수정요청 · 실클릭 ✓/✗ · 노랑 칩 3/3 · 완주 ✓

## 판정: 수정요청 (2건 필수 · 1건 권장)

---

## REQ 1 — 실제 클릭 확인

| 버튼 | PR (8197) | main (8198) | 비고 |
|------|-----------|-------------|------|
| `[data-testid-test-mode="scenario"]` | ✓ | ✓ | 정상 |
| `#btn-path-toggle` | ✗ | ✗ | 기존 문제 |

**btn-path-toggle 불가 원인**: `div.map-lane.map-lane-horizontal` (map-lanes-wrap 하위)가 버튼 중심 좌표(720, 199px)를 덮음. Playwright 오류:
```
<div data-testid-map-lane="pos" class="map-lane map-lane-horizontal">…</div>
from <div data-lanes-wrap="1" class="map-lanes-wrap">…</div> subtree intercepts pointer events
```

main 에서도 동일 현상 → **이 PR이 만든 문제 아님. 기존 레이아웃 버그**.  
JS click 우회(`page.evaluate(() => document.getElementById(...)?.click())`)는 불가피했음.

---

## REQ 2 — 실제 흐름 (가짜 주입 금지)

`injectStep()` 함수가 `window.postMessage({ type: 'sim:ui', app, kind: 'click', testid, ... }, '*')` 로 가짜 UI 이벤트 주입. POS iframe 안에서 실제 버튼을 클릭하는 방식이 아님.

P-01 현금 한 바퀴를 실제로 수행하지 않고 메시지 주입으로 대체함 → REQ "가짜 주입 금지" 위반.

---

## REQ 3 — 코드 이슈

### 🔴 필수 수정 (1): `.map-chip.expected` 선택자 버그

파일: `sim/verify/m0-1205-d-scenario-path.spec.mjs:125`

```js
// 잘못된 선택자 (DOM에 .map-chip.expected 없음)
await page.locator('.map-chip.expected, [data-testid-map-action-next]').count()
// 반환값: 1 (오류)
```

실측:
- spec 선택자 count: **1** (`.map-chip.expected` 미존재, `[data-testid-map-action-next]` 1개만)
- `.badge-expected` 실제 count: **3** (REF_STEPS 3개 모두 정상 → badge-expected 3개)
- `.map-action-expected` count: **3**
- `scenarioExpectedIds`: `['pos.sell.add_product', 'pos.cart.checkout', 'pos.checkout.qris']` (3개)

허브가 보고한 "기준 3단계인데 노랑 칩이 1개" = 선택자 오류로 인한 잘못된 측정.  
**실제 노랑 칩은 3/3 정상**.

→ 수정: `.map-chip.expected` → `.badge-expected` (또는 `.map-action-expected`)

### 🔴 필수 수정 (2): `pw-m0-1205-d.mjs` 하드코딩 절대 경로

파일: `sim/verify/pw-m0-1205-d.mjs:3`

```js
testDir: '/Users/kyu.lee/projects/curiocity-relay/sim/verify',  // ← 머신 종속
```

CI 및 다른 개발 환경에서 실행 불가.

→ 수정: `new URL('.', import.meta.url).pathname` 또는 `path.resolve(dirname, '.')` 등 상대 경로 사용.

### 🟡 개선 권장 (3): `injectStep` 실제 iframe 클릭으로 교체

현재: `window.postMessage({ type: 'sim:ui', ... })` 직접 주입  
권장: iframe 내 버튼 직접 클릭 (`page.frameLocator('iframe').locator(...)`)

---

## 기능 로직 검증

| 항목 | 결과 |
|------|------|
| 단위 테스트 (node:test) | ✅ 6/6 통과 |
| REF_STEPS testid → actionId 매핑 | ✅ 3/3 (product-list, cart-pay, checkout-pay-qris 모두 매핑) |
| badge-expected DOM 칩 수 | ✅ 3개 (REF_STEPS 수 일치) |
| scenarioOffPathBar 이탈 감지 | ✅ 정상 |
| raw hex 정의부 밖 0 | ✅ 없음 (0xAC00/0xD7A3 한국어 조사 처리 — 주석 명시) |
| 기존 playwright.config.mjs 충돌 | ✅ 없음 (testMatch 에 새 spec 미포함 — 기존 테스트 체계 무결) |
| 헌장 합계 (core shell +net lines) | +159 lines |

---

## 완주 테스트

단위 테스트 `[6] 완주 감지: 모든 expected 액션 walked 시 allWalked=true` 통과.  
Playwright spec [5] 완주 팝업 테스트는 postMessage injection 방식으로 수행됨 (실제 사용자 클릭 아님).

---

## PR 코멘트

https://github.com/CuriocityDevAi/curiocity-relay/pull/188#issuecomment-7434871686

---

_R0-1205-F · reviewer KyuuuLee · 2026-12-05_
