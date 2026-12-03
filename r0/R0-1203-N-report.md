#172 REQUEST_CHANGES · 주 흐름 한 줄 ✓ · 갈래 ✓ · 점선 ✓ · 회귀 없음 ✗

## 판정 요약

| 항목 | 결과 |
|------|------|
| REQ 1 주 흐름 1→2→3→4→5→8 한 줄 | ✓ |
| REQ 2 갈래 같은 열 위아래 | ✓ |
| REQ 3 연동 점선 (SVG cross-lane) | ✓ |
| REQ 4 회귀 없음 (헌장 증가 0) | ✗ |

## 세부 내용

### REQ 1 — 주 흐름 한 줄 ✓

`pos-cd.yaml` `main_flows.pos` 선언 및 `action-map.json` goes_to 체인
`1(INITIAL)→2(SELL)→3(CART)→4(CHECKOUT)→5(CASH)→8(SUCCESS)` 전부 실제 연결 확인.
스크린샷 POS 위 줄 왼→오 순서 정상.

### REQ 2 — 갈래 같은 열 ✓

`assignColumns(col = 부모 col + 1)`:
- POS col 1: 2 SELL(주) + 9 ORDERS + 11 SETTINGS ✓
- POS col 2: 3 CART(주) + 10 ORDER DETAIL ✓
- POS col 4: 5 CASH(주) + 6 QRIS + 7 SPLIT ✓
- CD col 2: C3 ENTER PHONE(주) + C4 FIRST VISIT + C9 SKIPPED ✓

### REQ 3 — 연동 점선 ✓

cross-lane: `3 CART(pos) → C3 ENTER PHONE(cd)`.
`drawCrossLaneSVG` 함수 · `data-cross-lane-line` SVG 렌더 모두 유지.

### REQ 4 — 헌장 A4 +2 (FAIL)

CI charter: main=33 → PR=35 (+2).  
원인: 신규 e2e 선택자 2행이 A4 sim-naming-check 에 걸림.

```
shell.m3-1201-f.e2e.spec.mjs:161  page.locator('[data-testid-map-col^="pos:"]')
shell.m3-1201-f.e2e.spec.mjs:176  page.locator('[data-testid-map-col="pos:1"]')
```

수정 방향: `data-col-index` 속성으로 선택자 교체 또는 `pos:` 허용 목록 추가.

## 결과물

- PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/172#issuecomment-7383752636
- relay 맵 스샷: reports/r0/R0-1203-N-map.png (push 완료)
- relay 리포트: reports/r0/R0-1203-N-report.md (push 완료)
