# #169 REQUEST_CHANGES · 가로 흐름 ✓ · 묶기 ✓ · 접기 ✓ · ＋펼침 ✓ · 회귀 없음 ✗

날짜: 2026-12-03  
브랜치: `feat/sim-action-map-horizontal` HEAD=`80e9d0f`  
포트: storeport=8094 · sim=8096 (Kyu 8093/8095 사용 중)

---

## 실측 결과

### REQ1 가로 흐름 ✓
- `index.html` `.map-lane-body-horizontal`: `display:flex; flex-direction:row; overflow-x:auto` ✓
- `app.js` `bfsOrder()`: goes_to BFS 순서로 왼쪽→오른쪽 나열, 박스 사이 `→` 화살표 ✓
- POS 위 줄 / CD 아래 줄: `laneOrder` = `['pos', 'cd']` 선언 순서 유지 ✓
- 맵 높이 고정: `.map-lane-body-horizontal` `max-height:260px` → 기기 프레임 밀림 없음 ✓
- 연동: `hasCrossLaneTarget` → 레인 헤더 `⇢` + 액션 줄 `→ C3` 텍스트 (실제 점선선 없음 — REQ6 참조)
- e2e `R-β3 horizontal-flow` PASS ✓

### REQ2 C3 ENTER PHONE 4줄 ✓
- `pos-cd.yaml` `action_groups` → `C3.A: Number keys ×10` (members 10개) ✓
- 렌더 후: 그룹 1줄(C3.A) + Delete(C3.11) + OK(C3.12) + Skip(C3.13) = 총 4줄 ✓
- 숫자 누르면 `colorForGroup` → `walked` → `✓N` 카운트 뱃지 ✓
- e2e `R-β3 grouping` PASS ✓

### REQ3 ＋N개 더 접기 ✓
- `LIMIT=7`, SELL(9 actions) → "+2개 더" 버튼 생성 ✓
- `recentIds`: 최근 2단계 액션 → `forceVisible = isRecent` → 접혀도 보임 ✓
- e2e `R-β3 level2-fold` PASS ✓

### REQ4 레벨 3 접힘/펼침 ✓
- 기본 접힘: `mapExpandedParents` 없으면 `expanded=false` ✓
- ＋ 토글: `state.mapExpandedParents.add(action.id)` → 들여쓰기(32px) 펼침 ✓
- 자유 모드 자동 펼침: `shouldAutoExpand` → `ctx.byActionId.has(c.id)` (자식 walked 시) ✓
- 접힘 요약: `childSummary()` → `k/n✓` ✓
- 현재 데이터: `3.3 Adjust product order` → 2 children (`3.3.1`, `3.3.2`) ✓
- e2e `R-β3 level-3-collapsed` PASS ✓

### REQ5 e2e green ✓ / 색·배지·말풍선 회귀 없음 ✓
- e2e 12건 (SIM_PORT=8096 직접 실행): **12 passed** ✓
- 색 CSS 변수(`--chip-*`) · `.badge-walked/expected/off-path/unvisited` · `.map-chip-bubble` 변경 없음 ✓

### REQ5 헌장 증가 0 ✗ **FAIL**
```
CI charter: main=33 → PR=34 (+1) — Regression gate exit 1
```
원인: `sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs:109`
```js
page.locator('[data-testid-map-lane-track="pos"]')
```
`sim/core/**` 테스트에서 앱 이름 `pos` 하드코딩 → A4 위반 +1.

---

## REQ6 어색할 점

1. **연동 점선 미구현**: POS→CD 연동(`3.3.2 Add customer → cd.keypad`)이
   - 액션 줄 텍스트 `→ C3`
   - 레인 헤더 `⇢` 뱃지
   로만 표현. 두 레인 사이 시각적 점선 연결 없음.
   현재 가로 스크롤 2줄 구조에서 점선 구현 어려움 — Kyu 허용 여부 확인 필요.

2. **POS 박스 240px × 11개**: 가로 스크롤 약 2820px. 처음 보는 사람 흐름 파악 불편.

3. **A4 수정 범위 최소**: selector를 `[data-lane-direction="horizontal"]` 첫 번째 레인으로 교체 시 CI 통과 가능.

---

## 결론

헌장 위반 +1 (CI FAIL) 한 건. 나머지 Kyu 결정 6~9 모두 충족.  
`shell.m3-1201-f.e2e.spec.mjs:109` 수정 후 재검토 필요.

PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/169
