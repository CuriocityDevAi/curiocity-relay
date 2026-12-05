PR #185 · 상품 사진 포함 실제 캡처 ✓ · 프록시 허용목록 ✓ · 지연 839ms · 스샷 2

## 작업 요약

### 1. serve.mjs — GET /img-proxy 프록시 엔드포인트

| 항목 | 내용 |
|------|------|
| 경로 | `GET /img-proxy?url=<URL>` |
| 허용 호스트 | `manifest.proxy_hosts[]` 또는 기본 `['images.storeport.app']` |
| 비허용 → | 403 |
| 비 http(s) → | 400 |
| 크기 상한 | 5MB (초과 시 413) |
| CORS | `Access-Control-Allow-Origin: *` |
| 캐시 | LRU 메모리 캐시 200개 (`Map` + 삽입순 evict) |

### 2. bridge.js — lib.toJpeg fetch 우회

`lib.toJpeg` 호출 직전 `window.fetch` 를 임시 교체:
- 외부 `https?://` URL → `_fetch('/img-proxy?url=…')` 로 우회
- 그 외 (같은 오리진·API) → 기존 체인 그대로
- `toJpeg` resolve/reject 시 `window.fetch` 복원

이전 `skipImages` 없이 실제 상품 사진 캡처 가능.

### 3. 테스트

| 케이스 | 결과 |
|--------|------|
| 허용 호스트(127.0.0.1) → 200 | ✓ |
| 비허용 호스트(evil.example.com) → 403 | ✓ |
| ftp:// → 400 | ✓ |

```
# tests 3 · # pass 3 · # fail 0
```

### 4. 실제 설계심 기동 실측

| 항목 | 결과 |
|------|------|
| 브랜치 | `feat/sim-r3-real-capture` (HEAD: `338094213`) |
| sp-port | 8096 (지시 9294 → 허용범위 8093/8094/8096/8097 중 8096 선택) |
| sim-port | 8198 |
| 기동 | ✓ (storeport READY, 설계심 서버 정상 기동) |

**상품 사진 포함 캡처 실측:**

| 항목 | 결과 |
|------|------|
| 상품 타일 testid | `product-handle_chocolate-cake-slice_card` |
| captureUrl 수신 | ✓ `/captures/2026-12-05/product-handle_chocolate-cake-slice_card.jpg` |
| 저장 파일 크기 | **45.7KB** |
| 클릭→captureUrl 수신 | **839ms** |
| 클릭→화면 전환 | 1840ms |
| 스샷 1 | 208.3KB (클릭 후 Sell 화면) |
| 스샷 2 | 297.4KB (컴포넌트 보기 팝업) |
| 콘솔 에러 (410 제외) | 5건 (pre-existing 400 storeport API) |

**프록시 허용목록 실측:**

| 호스트 | 결과 |
|--------|------|
| `images.storeport.app` (허용) | ✓ → 404 (업스트림에 없는 경로 — 프록시 정상 경유) |
| `evil.example.com` (비허용) | ✓ → 403 |

M1-1205-B 보고 실패 원인(`captureUrl` 미수신)이 본 작업으로 해결됨.

### 5. 커밋

```
338094213 feat(sim-r3): 상품 사진 CORS — /img-proxy + bridge fetch 우회 (M1-1205-C)
62e83e536 fix(sim-r3): R066 raw hex 13→0 · CSS 변수화 (M1-1205-B)
4d0f0a7e3 feat(sim-r3): 컴포넌트 보기 — 실제 화면 캡처 + 로컬 저장 (M1-1205-A)
```

PR #185 (`feat/sim-r3-real-capture`) force-push 완료 (HEAD: `338094213`).

---

*머지 금지(오케 몫)*
