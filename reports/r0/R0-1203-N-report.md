# R0-1203-N — relay PR #172 리뷰 보고서

**#172 REQUEST_CHANGES · 주 흐름 한 줄 ✓ · 갈래 ✓ · 점선 ✓ · 회귀 없음 ✗**

## 판정

| 항목 | 결과 |
|------|------|
| REQ 1 주 흐름 1→2→3→4→5→8 한 줄 | ✓ |
| REQ 2 갈래 같은 열 위아래 | ✓ |
| REQ 3 연동 점선 (SVG cross-lane) | ✓ |
| REQ 4 회귀 없음 (헌장 증가 0) | ✗ |

## REQ 1 — 주 흐름 한 줄

`pos-cd.yaml` `main_flows.pos` 선언:
```
pos.initial(1) → pos.sell(2) → pos.cart(3) → pos.checkout(4) → pos.tender.cash(5) → pos.success(8)
```
`action-map.json` goes_to 체인 1→2→3→4→5→8 실제 연결 전부 OK.  
스크린샷(`reports/r0/R0-1203-N-map.png`) POS 위 줄 왼→오 순서 정상.

## REQ 2 — 갈래 같은 열

`assignColumns` 로직: 비주흐름 col = 부모 col + 1.

- POS col 1 (pos:1): 2 SELL(주) + 9 ORDERS + 11 SETTINGS ✓
- POS col 2 (pos:2): 3 CART(주) + 10 ORDER DETAIL ✓
- POS col 4 (pos:4): 5 CASH(주) + 6 QRIS + 7 SPLIT ✓
- CD col 2 (cd:2): C3 ENTER PHONE(주) + C4 FIRST VISIT + C9 SKIPPED ✓

## REQ 3 — 연동 점선

cross-lane goes_to: `3 CART(pos) → C3 ENTER PHONE(cd)` 1건 확인.  
`drawCrossLaneSVG` 함수 · `data-cross-lane-line` SVG · `data-testid-map-flow-arrow` 모두 유지.

## REQ 4 — 헌장 회귀 (FAIL)

CI charter FAIL: main=33 → PR=35 (+2)

```
[sim-naming-check] A4 위반: 4 (main) → 6 (PR)  = +2
```

신규 위반 2건 — 신규 e2e 테스트 추가 선택자:
```
shell.m3-1201-f.e2e.spec.mjs:161  page.locator('[data-testid-map-col^="pos:"]')
shell.m3-1201-f.e2e.spec.mjs:176  page.locator('[data-testid-map-col="pos:1"]')
```

`pos:` 접두어가 sim-naming-check A4 패턴에 매칭됨.  
수정 방향: 선택자를 `data-col-index` 속성 기반으로 교체하거나, sim-naming-check 허용 목록에 `pos:` 추가.

## 기타

- 액션 0개 화면(C7·C8·C10·C11·C13) `data-screen-head-only="1"` ✓
- 헌장 파일(specs/sim-platform-charter.md) 미변경 ✓
- e2e: CI 잡 없음, M3 주장 17/17 green — 로컬 미실행(시뮬레이터 미기동)

PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/172#issuecomment-7383752636
