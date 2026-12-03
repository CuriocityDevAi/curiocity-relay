#166 APPROVE · Kyu 예시 일치 ✓ · 자식 박스 △(데이터 미비) · 토글 삭제 ✓ · 회귀 없음 ✓

## 환경

- 브랜치: `feat/sim-action-map-render` (HEAD 6eaba89)
- 포트: storeport=8094 · sim=8095
- 스크린샷: `~/.hub-runner/reports/m3/M3-1203-S/screenshots/`

## REQ 1 — Kyu 예시 일치

POS 레인 앞 세 화면:
```
1 INITIAL SCREEN
  1.1  Choose Sell          → 2   (pad 16px)
  1.2  Choose Orders        → 9   (pad 16px)
  1.3  Settings             → 11  (pad 16px)
2 SELL  (2.1~2.9 정상)
3 CART
  3.1  New order
  3.2  Add customer (Ask phone)     → C3
  3.3  Adjust product order
  3.3.1  Adjust product count              (pad 32px ✓ 자식)
  3.3.2  Add additional product     → 2   (pad 32px ✓ 자식)
  3.4  Add promotion
  3.5  Checkout             → 4
  3.6  Clear
```

박스 머리 `<번호> <이름>` ✓ · 들여쓰기 16px/32px ✓ · `→ N` ✓  
`label_actual` 괄호: 코드 구현, 데이터 미입력(다음 라운드 범위).

## REQ 2 — 자식 박스 · 레인 구분

- POS / 손님 화면 레인 구분 ✓ (`data-testid-map-lane="pos"` · `"cd"` 각 1개)
- `renderScreenBox()` 에 `data-testid-map-screen-back` 로직 구현 ✓
- 현재 action_map 데이터에 자식 화면 없음 → 시각 확인 불가 (screen-back count: 0)

## REQ 3 — 토글 삭제 · grep

- UI `[data-testid-map-mode]` 0개 ✓
- grep 주의: `grep -rE "mapMode|map-mode" sim/core/` → 2줄 (모두 테스트 파일에서 count=0 단언용)
  - `sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs` 2줄
  - PR 본문 "0줄" 주장 ≠ 실제 2줄. 기능 문제 아님, 설명 오류.

## REQ 4 — 배지 · 말풍선 · ＋ · e2e

- 구성 배지 ✓ · 개발DB 복사 배지 ✓
- 말풍선/＋: 단계 뷰 제거로 없음 (다음 라운드 범위)
- e2e 6/6 green ✓
  ```
  R-β1 map-title          ✓
  R-β1 lanes              ✓
  R-β1 screen-box         ✓
  R-β1 action-line        ✓
  R-β1 goes_to            ✓
  R-β1 toggle-removed     ✓
  ```

## REQ 5 — 레이아웃 불편점

1. 맵 세로 길이: POS 11개 + 손님 13개 나열 → 스크롤 꽤 길어짐, 디바이스 프레임 뷰포트 아래 밀림
2. 가로 스크롤 없음 ✓ (2-열 고정)
3. 자식 화면 데이터 채워지면 더 길어질 수 있음
4. 말풍선/＋ 없어 현재 대본 편집 불가 — 다음 라운드 연결 필요

## PR 코멘트

https://github.com/CuriocityDevAi/curiocity-relay/pull/166#pullrequestreview-6170061232

## 환경 메모

hub-runner(PID 7376)가 19:20에 구버전으로 sim-out 재조립. 수동으로 `node sim-try/sim/core/build/assemble.mjs apps/meros-pos-cd` 재실행 후 결과 확인. PR 코드 자체 문제 아님.
