캡처 3커밋 문제 1 · 프록시 안전 ✗ · 지연 켬495ms/끔196ms

# R0-1205-B — 사후 검증: main 직접 push 3커밋 (M1-1205-A/B/C)

날짜: 2026-12-05 · 리포: sim-try (~/projects/sim-try) · 대상 커밋: 74074df · 12ca00e · dd562cb

---

## REQ 1 — git show 3커밋 stat + vendor 출처

| 커밋 | 제목 | 변경 |
|------|------|------|
| 74074df (M1-1205-A) | feat(sim-r3): 컴포넌트 보기 — 실제 화면 캡처 + 로컬 저장 | 8 files +111/-8 |
| 12ca00e (M1-1205-B) | fix(sim-r3): R066 raw hex 13→0 · CSS 변수화 | 1 file +15/-10 |
| dd562cb (M1-1205-C) | feat(sim-r3): 상품 사진 CORS — /img-proxy + bridge fetch 우회 | 3 files +230/-6 |

**raw hex**: 12ca00e가 index.html에서 raw hex 13건을 CSS 변수(`--ink-sub` 등)로 교체. 정의부 밖 raw hex = 0건 ✓

**vendor html-to-image**:
- 버전: 1.11.11 (npm `html-to-image` 패키지)
- 라이선스: MIT
- 출처: https://github.com/bubkoo/html-to-image (npm 공식 패키지, 검증됨)
- 파일: sim/core/bridge/vendor/html-to-image.js (UMD 단일 파일, 19568 bytes)

---

## REQ 2 — /img-proxy 보안 curl 확인

테스트 환경: sim-try main 브랜치 serve.mjs, 포트 8095, 허용 호스트=images.storeport.app

| 항목 | URL | HTTP 코드 | 판정 |
|------|-----|-----------|------|
| 비허용 호스트 | https://www.google.com/image.png | 403 | ✓ |
| 내부망 127.0.0.1 | http://127.0.0.1/secret | 403 | ✓ |
| 내부망 10.x | http://10.0.0.1/image.png | 403 | ✓ |
| 링크로컬 169.254 | http://169.254.169.254/latest | 403 | ✓ |
| file:// | file:///etc/passwd | 400 | ✓ |
| ftp:// | ftp://images.storeport.app/f | 400 | ✓ |
| localhost | http://localhost/secret | 403 | ✓ |
| IPv6 loopback | http://[::1]:8095/sim-config.json | 403 | ✓ |
| decimal IP 2130706433 | http://2130706433/secret | 403 | ✓ |
| /captures path traversal | testid=../../etc/passwd | 저장명=______etc_passwd.jpg | ✓ |
| 허용 호스트 | https://images.storeport.app/test.jpg | 404 (CDN 없는 파일) | ✓ proxy 도달 |
| 5MB 상한 | (코드 확인) serve.mjs:360 `if (total > PROXY_MAX_SIZE)` → 413 | ✓ |

**❌ 문제: 리다이렉트 SSRF (serve.mjs:348)**

```js
// 현재 코드 — redirect 옵션 없음 → 기본값 follow
const upstream = await fetch(targetUrl, { signal: AbortSignal.timeout(10000) });
```

Node.js fetch 기본값은 `redirect: 'follow'`. 허용된 CDN 도메인(images.storeport.app)이 내부 IP로 301 리다이렉트 시 그대로 추종. 직접 확인:

```
node -e "fetch('http://127.0.0.1:9191/') // 9191 → 301 → 8095/sim-config.json
→ redirect followed, status=200, final_url=http://127.0.0.1:8095/sim-config.json
```

수정 방법: `fetch(targetUrl, { signal: ..., redirect: 'error' })` 추가

**실용 위험도**: 낮음(images.storeport.app CDN이 내부 리다이렉트를 반환할 가능성 낮음), 그러나 코드 차원에서 미방어 상태.

---

## REQ 3 — 지연 측정

**환경**: sim-try main 브랜치, sp-port=8097 (9295는 허용 범위 8093/8094/8096/8097 외로 거부), sim-port=8199  
**방법**: Playwright headless, 상품 카드 클릭 → `[data-testid="product-detail-add-to-cart"]` 등장 시간 5회

> 포트 9295: sim-boot-storeport.sh에서 허용 범위(8093 8094 8096 8097) 초과로 거부. 8097로 대체.

| | Run1 | Run2 | Run3 | Run4 | Run5 | 평균 | 2-5평균 |
|--|-----|------|------|------|------|------|---------|
| 캡처 켬 | 1050ms | 503ms | 508ms | 475ms | 496ms | 606ms | **495ms** |
| 캡처 끔 | 819ms | 200ms | 186ms | 190ms | 208ms | 321ms | **196ms** |
| **차이** | 231ms | 303ms | 322ms | 285ms | 288ms | **285ms** | **299ms** |

(Run1은 브라우저 캐시 미워밍으로 제외)

**캡처 코드가 추가하는 지연: 약 299ms** — 보고된 임계값 300ms에 1ms 미만 근접.

**원인 분석**:
- `lib.toJpeg()` 호출 자체는 async(Promise)이므로 click 이벤트를 직접 블록하지 않음
- 그러나 `window.fetch` 패치가 pointerdown에서 동기로 적용되어 캡처 완료(~500ms) 동안 외부 fetch 전부를 /img-proxy 경유로 변경
- 상품 상세 화면 진입 시 외부 이미지 URL fetch들이 img-proxy를 통과 → 추가 왕복 지연
- html-to-image의 DOM 복사 + canvas 렌더링에 ~300-500ms 소요

---

## REQ 4 — 판정

| 항목 | 결과 |
|------|------|
| 허용 호스트 외 403 | ✓ OK |
| http/내부망 차단 | ✓ OK (hostname allowlist로 커버) |
| 리다이렉트 차단 | ✗ **문제** — fetch에 `redirect:'error'` 없음 |
| 크기 상한 5MB | ✓ OK (코드 확인, 413 반환) |
| /captures 경로 탈출 | ✓ OK (testid 정규식 `[a-zA-Z0-9_-]` 필터) |
| 지연 300ms 이상 | ⚠ 경계 — 약 299ms (임계값 1ms 미만) |
| vendor 출처 | ✓ OK — MIT, npm 공식 1.11.11 |
| raw hex 정의부 밖 | ✓ OK — 0건 |

**종합**: 프록시 안전 ✗(리다이렉트 SSRF 미방어) · 지연 경계선(~299ms, 300ms 임계)
- 즉시 수정 권고: `fetch()` 에 `redirect: 'error'` 추가
- 지연: 사용자 체감 느림 발생 가능, 캡처 비활성화 옵션 또는 debounce 고려
