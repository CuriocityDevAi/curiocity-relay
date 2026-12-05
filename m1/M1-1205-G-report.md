PR #187(curiocity-relay) · 리다이렉트 차단 ✓ · 지연 켬1215ms/끔850ms · 사진 ✓

## 초기 상태

- origin: https://github.com/CuriocityDevAi/curiocity-relay.git
- git status: M sim/core/bridge/bridge.js (미커밋 실험 변경)
- 조치: `git checkout -- sim/core/bridge/bridge.js` 로 커밋 상태(3880072) 복원
- sim-out 재조립: 실험 버전이 sim-out에 남아 있어 `SIM_PORT=8199 node sim/core/build/assemble.mjs sim/apps/meros-pos-cd` 로 재빌드

## 테스트

```
node --test sim/core/build/__tests__/serve-img-proxy.test.mjs
✔ ① 허용 호스트 → 200
✔ ② 비허용 호스트 → 403
✔ ③ 비 https URL (ftp://) → 400
✔ ④ 허용 호스트 → 사설IP 301 → 403 (SSRF 차단)
pass 4 / fail 0
```

## Charter Check

| 검사 | 조항 | 위반 | 상태 |
|------|------|------|------|
| sim-naming-check | A4 | 4 | FAIL |
| sim-adapter-check | A5 | 30 | FAIL |
| sim-fake-server-check | A1 | 0 | PASS |
| sim-schema-check | B2 | 0 | PASS |
| sim-model-check | B1 | 0 | PASS |
| **합계** | | **34** | main 동일 (OK) |

## 측정 (SIM_PORT=8199, 5회, 2~5회 평균)

| 환경 | 켬 (ms) | 끔 (ms) | 오버헤드 (ms) |
|------|---------|---------|-------------|
| R0 기준선 | 495 | 196 | 299 |
| M1-1205-F (이번 PR) | 1215 | 850 | 365 |

개별 측정:
- 켬: 1082, 1409, 982, 1112, 1356 → 2~5평균 1215ms
- 끔: 836, 853, 829, 876, 840 → 2~5평균 850ms

## 사진

스크린샷: /tmp/m1-1205-f-capture-shot.png
상품 이미지 표시 여부: ✓ (그리드 카드 + 상세 패널 모두 이미지 표시 확인)

## PR

- URL: https://github.com/CuriocityDevAi/curiocity-relay/pull/187
- 브랜치: fix/sim-capture-proxy-relay → main
- 커밋: 3880072 (fix(sim-capture): M1-1205-F — img-proxy 리다이렉트 차단 · bridge fetch 패치 제거)
