PR #127 · 안 보인 원인: spinnerTickRender(120ms) · exitSearchMode 가 renderLayout 만 호출, reqs splice 누락으로 즉시 덮어씀 · 52줄 화면 「요구」 ✓ · R4 ✓ · 테스트 33/33

## 원인 (파일:줄)

`scripts/ci-watch.mjs:1557-1564` `spinnerTickRender()` 가 `renderLayout()` 만 호출하고 reqs splice 를 빠뜨림.
`scripts/ci-watch.mjs:2254-2257` `exitSearchMode()` 도 동일.

`tick()` 이 올바르게 삽입한 「요구」 구역을 120ms 뒤 스피너가 덮어써 Kyu 화면에서 사라짐.
52줄 높이와 무관 — 구역 순서(header → 요구 → 허브큐)가 올바르므로 잘림 문제 아님.
데이터 로드 실패도 아님 (--once 11줄 정상 출력 확인).

## 수정

`buildFinalLines(data)` 헬퍼 신설 (`scripts/ci-watch.mjs:1923-1937`):
- `renderLayout(data)` + reqs splice 를 한 곳에서 처리
- `spinnerTickRender` · `exitSearchMode` · `tick` 세 경로 모두 적용

## R4

| 항목 | 파일:추가 위치 | 결과 |
|---|---|---|
| `computeReqAnomalies(reqs, events, ctx)` | `reqs-view.mjs:238-299` | 7종 모순 감지 순수 함수 |
| `renderHeader(opts)` | `reqs-view.mjs:302-321` | 신선도 머리줄 named export · 60s+→dim · 300s+→yellow+⚠원장지연 |
| `renderRow` anomalies | `reqs-view.mjs:487` | 줄 오른쪽 끝 ⚠코드 |

## 52줄 터미널 실측 (111×52, --once)

```
─ 요구 (43건 · 미완 41 · 미발부 32 · 보류 3 · 🔴 8) · 원장 8218e57 · 32분 전 ⚠ 원장 지연 ─
  마지막 발부 18분 전  대기: 보류 7 · 결과 25
     R001 P0 🔴🔴  설계심  자유 테스트 / 시나리오 테스트 두 …  12-01  미발부 1.4일  결과  ⚠nudged·still
  ...
  이관 범위: 2026-11-30 이후 · 이전 미이관 122
```

「요구」 머리줄: 화면 1번째 줄(ci-watch header 바로 아래) ✓

## 테스트

```
tests 33 · pass 33 · fail 0
```
기존 fail 5건(ci-watch-v2 · hub-runner-usage-limit 시간 픽스처) 이 PR 범위 외 — main 동일.

## 변경 파일

- `scripts/ci-watch.mjs` — v1.33→v1.34 · buildFinalLines · spinnerTickRender · exitSearchMode · tick 정리
- `scripts/watch/reqs-view.mjs` — computeReqAnomalies · renderHeader · renderRow anomalies
- `scripts/test/reqs-view.test.mjs` — R3 16 → R4 33 (신규 17 테스트)

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/127
