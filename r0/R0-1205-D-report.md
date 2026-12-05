PR #187 · APPROVE · 리다이렉트 ✓ · 사진 ✓ · 지연 켬495ms/끔37ms

## R0-1205-D — PR #187 리뷰 결과

- **리포**: CuriocityDevAi/curiocity-relay
- **브랜치**: `fix/sim-capture-proxy-relay` · 커밋 `3880072`
- **판정**: APPROVE (자가승인 제한으로 COMMENT 제출)

---

## [REQ1] SSRF curl 표

| 케이스 | URL | HTTP |
|--------|-----|------|
| 비허용 호스트 | evil.com/img.jpg | **403** ✓ |
| 127.0.0.1 직접 | http://127.0.0.1/secret | **403** ✓ |
| 10.x 직접 | http://10.0.0.1/secret | **403** ✓ |
| 169.254 링크로컬 | http://169.254.169.254/meta-data | **403** ✓ |
| localhost | http://localhost/secret | **403** ✓ |
| IPv6 [::1] | http://[::1]/secret | **403** ✓ |
| 10진 IP 2130706433 | — | **403** ✓ (비허용 호스트) |
| file:// | file:///etc/passwd | **400** ✓ |
| ftp:// | ftp://images.storeport.app/f | **400** ✓ |

**허용→사설IP 301**: 단위 테스트 `④ 허용 호스트 → 사설IP 301 → 403` 포함 **4/4 통과**.
`redirect:'manual'` + `isPrivateHost()` 코드 확인.

**2단 리다이렉트 (허용→허용→내부)**: 2번째 fetch에 `redirect:'error'` 적용됨 — 내부 요청
발생 안 함. 클라이언트 응답 502 (보안 문제 없음, 에러 코드 덜 명확한 점 참고).

---

## [REQ2] window.fetch 전역 패치 제거

bridge.js diff에서 `_proxyFetch` 패턴 완전 제거 확인.
남은 `window.fetch` 참조 2건(73·194행)은 bridge 가로채기 / idle 감지용으로 캡처 무관.
캡처 실패 시 DOM wrap 제거 후 조용히 종료 — 화면 멈춤 없음 ✓

---

## [REQ3] 실 브라우저

- 상품 카드(`product-handle_chocolate-cake-whole_card`) pointerdown 발생
- `컴포넌트 보기` 팝업 출현 ✓
- 캡처 이미지: `/captures/2026-12-05/product-handle_chocolate-cake-whole_image.jpg`
  - 600×419px JPEG, 46 KB — 실제 상품 이미지 포함 ✓
- `unmapped-popup-indicator` 빨간 테두리 오버레이 DOM 확인 ✓
- 콘솔 에러 4건: `400×3`(/admin/inventory-items), `410×1`(/sim/server-state) — storeport 기존 이슈, PR 무관

---

## [REQ4] 지연 측정 (Playwright headless, 각 3회 평균)

| | 켬 (ms) | 끔 (ms) | overhead |
|-|---------|---------|---------|
| R0-1205-D | **495** | **37** | **458** |
| PR 기재 (체감) | 1215 | 850 | 365 |

headless 절대값은 체감과 다를 수 있음. 화면 전환 블록 없음(capture 완전 비동기) ✓

---

## 최종 판정

**APPROVE** — 보안 목표 달성(SSRF 리다이렉트 차단, 전역 fetch 패치 제거), 사진 정상.
2단 리다이렉트 502 반환은 차후 개선 여지로 메모.
