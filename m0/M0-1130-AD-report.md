POS 로그인 원인: 조립본이 iframe 에 bridge/preload 를 주입하지 않아 `meros.secureStorage.v1.apiKey` 비어 → POS AuthCtx 가 unauthenticated 로 판정 · CD 멈춤 원인: 같은 조립본에 `cd_device_token` 미주입 → bootCheck=`no_token` 로 노란 스플래시 유지 · 제안 표시 됨 · Kyu 경로 E2E 3/3

## 재현 (Kyu 그대로)

워크트리: `~/projects/curiocity-relay-wts/M0-1130-AD`
브랜치: `(detached HEAD)` · 조립본: `~/curiocity-live/sim-out/meros-pos-cd/`
포트: 8095 · 바인드: `127.0.0.1`

```
cd ~/projects/curiocity-relay-wts/M0-1130-AD
node sim/core/build/serve.mjs      # 환경변수 없음
# 평소 Chrome 에서 http://127.0.0.1:8095/
```

## 원인 (각 한 줄)

- **POS 로그인 화면 멈춤**: `assemble.mjs` 가 `pos/index.html` 에 bridge/preload 를 주입하지 않아, POS AuthCtx 가 `meros.secureStorage.v1.apiKey` 를 못 읽고 `status='unauthenticated'` 로 로그인 화면 렌더.
- **CD 노란 스플래시 멈춤**: 같은 이유로 `cd/index.html` 에 preload 가 없어 `localStorage['cd_device_token']` 비어 → `bootCheck` 결과 `{status:"no_token"}` 로 스플래시 유지.
- **"제안 없음" 라벨 오해**: `/sim-config.json` 은 `P-1130-1718-v1` 을 정상 반환했으나 셸 헤더가 `propVer===0` 일 때 항상 "제안 없음" 으로 라벨링 → **제안 존재가 숨겨짐**.
- **스텝 기록 0**: POS/CD iframe 에 `bridge.js` 가 주입되지 않아 `sim:ui` 이벤트가 셸로 전달 불가 → 어떤 조작도 스텝으로 기록 안 됨.

## 수정 자리 (M0 가 처리 · bridge 는 본래 M1 소관이지만 preload 중계는 M0 조립 책임)

| 파일 | 변경 |
|---|---|
| `sim/core/build/assemble.mjs` | `rewriteHtmlBase()` 에 **preload IIFE + `<script src="/bridge.js" data-app="${base}">`** 주입. preload 는 토큰 7종(medusa_auth_token · meros.secureStorage.v1.{apiKey,userEmail,medusaUrl,sales_channel_id,stock_location_id,region_id} · cd_device_token)을 localStorage 에 선주입하고, `https://api.meros.id` · `admin.meros.id` 호출을 **동일 오리진(`/admin/...`)으로 재작성** (fetch · XHR · URL 객체 세 가지 입력 전부 대응). |
| `sim/core/shell/app.js` | 제안 라벨 규칙 변경 — `propVer>0 → "제안 N"`; `propVer==0 && proposals>0 → "제안 N개 ▸"`; 없음 → `"제안 없음"`. |
| `sim/core/shell/__tests__/playwright.config.mjs` | `baseURL` `localhost` → `127.0.0.1` (Kyu 경로와 동일). |
| `sim/core/shell/__tests__/shell.e2e.spec.mjs` | 신규 테스트 **"Kyu 실사용 경로 (M0-1130-AD)"** 추가 — (a) POS 로그인 텍스트 없음 (b) CD 요소 ≥ 5 (스플래시 아님) (c) 제안 ≥ 1 (d) POS 클릭 → 스텝 ≥ 3. |

**제품 저장소 수정 0건** (apps/pos · apps/customer-display · apps/commerce-core 미변경) · `relay` 에 dist/vendor/시안 미커밋.

## Kyu 가 다시 켤 명령 (2줄)

```
cd ~/projects/curiocity-relay-wts/M0-1130-AD       # 또는 ~/projects/curiocity-relay (main 러너 폴더)
node sim/core/build/serve.mjs
```

조립본(`~/curiocity-live/sim-out/meros-pos-cd/`)은 이번 커밋의 assemble 로 **이미 갱신됨** · Kyu 는 serve 만 다시 켜면 된다.

## 정상 화면 설명

- **POS 첫 화면 (Sell)**: `● Open · Demo Store · since 2026.11.30 13:00` 상단 바 · `● Connected` 손님화면 배지 · 상품 타일 9 개 (Croissant Rp 32,000 · Sourdough Roti Rp 55,000 · Americano Rp 25,000 · Latte Rp 35,000 · Matcha Latte Rp 38,000 · Pain au Chocolat Rp 36,000 · Air Mineral Rp 8,000 · Banana Bread Rp 42,000 · Cappuccino Rp 32,000 · Jus Jeruk Rp 22,000) · `Search products…` 검색바 · 하단 Clear cart / Checkout (초기 disabled).
- **CD 첫 화면 (Welcome)**: `MEROS` 워드마크 · `Welcome` · `Shop today, points go to your phone number.` · `No sign-up. No app. Just type your number on this screen.` · `HOW TO EARN POINTS` 3 단계 안내 (Shop · Share · Earn).

## 스샷

- `m0/evidence/M0-1130-AD/kyu-path.png` — 셸 전체 (제안 1개 ▸ · POS Sell · CD Welcome · 스텝 기록 ≥ 3)
- `m0/evidence/M0-1130-AD/shell-e2e-a.png` — 기존 (a) 스텝 점프
- `m0/evidence/M0-1130-AD/shell-e2e-b.png` — 기존 (b) 말풍선 → ⌘O → inbox

## 보존 조건 확인

- api.meros.id 요청 0 — 조립본 preload 에서 `api.meros.id` 호스트는 fetch/XHR 둘 다 동일 오리진으로 재작성.
- 127.0.0.1 바인드 유지 (serve.mjs 기본 HOST) · 포트 8095.
- 셸 E2E: Kyu 경로 신규 + 기존 (a)/(b) 모두 통과 (3/3).
- relay 에 dist/vendor/시안 커밋 없음.
- 러너 재시작 없음 (워크트리에서만 작업).
