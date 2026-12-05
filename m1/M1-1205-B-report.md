PR #185 · raw hex 13→0 · 실제 사진 실측 ✗ · 지연 26ms→✗(CORS) · 스샷 2

## 작업 요약

### 1. R066 raw hex 변수화

| 항목 | 내용 |
|------|------|
| 대상 파일 | `sim/core/shell/index.html` |
| 발견 건수 | 13건 (R0-1205-A 보고 12건, 실제 grep 결과 13건) |
| 수정 후 | 0건 |
| 커밋 | `d70bff391` — fix(sim-r3): R066 raw hex 13→0 · CSS 변수화 (M1-1205-B) |

**추가된 `:root` 변수:**

```css
--ink-sub: #3A3A37;          /* 카드 레이블 · 보조 텍스트 */
--surface: #fff;              /* 팝업 · 카드 배경 */
--sim-screen-bg: #FDFBF3;    /* 컴포넌트 보기 화면 미리보기 배경 */
--sim-screen-border: #E5E0D4; /* 화면 미리보기 테두리 */
--sim-error-border: #D43A2F; /* 선택 indicator 빨간 테두리 */
--temp-action-bg: #FFF4E6;   /* 임시 액션 행 배경 */
--temp-action-border: #C99A3A; /* 임시 액션 점선 */
--temp-action-badge-bg: #FFE9C7; /* 임시 액션 배지 배경 */
--temp-action-badge-fg: #7A4800; /* 임시 액션 배지 텍스트 */
```

**grep 확인 (R066 구역 628-668줄, raw hex 0건):**
- `.unmapped-card` → `var(--surface)` ✓
- `.unmapped-card-label` → `var(--ink-sub)` ✓
- `.unmapped-card-btn` → `var(--surface)` ✓
- `.unmapped-overflow` → `var(--surface)` ✓
- `.unmapped-component-popup` → `var(--surface)` ✓
- `.unmapped-popup-screen` → `var(--sim-screen-bg)`, `var(--sim-screen-border)` ✓
- `.unmapped-popup-indicator` → `var(--sim-error-border)` ✓
- `.map-action-line.map-action-temp` → `var(--temp-action-bg)`, `var(--temp-action-border)` ✓
- `.map-action-badge.badge-temp` → `var(--temp-action-badge-bg/fg)`, `var(--temp-action-border)` ✓

### 2. 실제 설계심 기동 실측

**기동 조건:**
- 브랜치: `feat/sim-r3-real-capture` (HEAD: `d70bff391`)
- storeport 포트: 8096 (지시 9294 → 허용 범위 8093/8094/8096/8097 외 거절)
- sim 포트: 8198
- 기동 결과: ✓ (storeport READY, 설계심 서버 정상 기동)

**Playwright 실측 결과:**

| 항목 | 결과 |
|------|------|
| POS Sell 화면 (상품 타일) | ✓ |
| unmapped card 발생 | ✓ |
| [컴포넌트 보기] 팝업 | ✓ |
| Sell 화면 실제 사진 (captureUrl) | ✗ |
| 빨간 네모(indicator) | ✓ |
| 타일 클릭→상세 지연 | 1774ms |
| body 클릭→bridge 응답 (전) | 26ms |
| [컴포넌트 보기] 클릭→팝업 (후) | 17ms |
| 콘솔 에러 | 35건 |

**실제 사진 ✗ 원인 분석:**
`html-to-image` 가 `document.documentElement` 를 canvas 로 렌더링할 때
상품 이미지(`images.storeport.app`)를 fetch → 브라우저가 CORS 차단
(`No 'Access-Control-Allow-Origin'`) → canvas taint → `toDataURL()` SecurityError
→ bridge `.catch(() => {})` 로 묻힘 → `/captures` POST 미발생 → `captureUrl` 미설정.

외부 이미지 CDN 에 CORS 헤더 부재가 근본 원인. `skipImages: true` 옵션 적용
또는 proxy 경유 이미지 로드로 해결 가능.

**스크린샷:**
- 스샷 1: `/tmp/m1-1205-b-shots/01-product-detail.png` (225.8KB) — POS 상품 상세 열린 상태
- 스샷 2: `/tmp/m1-1205-b-shots/02-component-view.png` (274.2KB) — 컴포넌트 보기 팝업 (빨간 네모 ✓, 사진 없음)

### 3. 커밋 이력

```
d70bff391 fix(sim-r3): R066 raw hex 13→0 · CSS 변수화 (M1-1205-B)
19e89c924 feat(sim-r3): 컴포넌트 보기 — 실제 화면 캡처 + 로컬 저장 (M1-1205-A)
```

PR #185 (`feat/sim-r3-real-capture`) force-push 완료.

---

*머지 금지(오케 몫)*
