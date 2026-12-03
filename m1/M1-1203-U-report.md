# M1-1203-U — 액션 지도 R-β3 (가로 흐름 · 묶기 · 접기 · 레벨 3 펼침)

PR #169 · 가로 흐름 ✓ · 묶기 ✓ · 접기 ✓ · ＋펼침·자동 ✓ · 색 회귀 없음 ✓ · 헌장 ✓

## PR
- https://github.com/CuriocityDevAi/curiocity-relay/pull/169
- 브랜치 `feat/sim-action-map-horizontal` · 커밋 `80e9d0fd3` · 7 files · +507/-26.

## 어설션 (shell e2e 12 / 12 green)
파일: `sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs`
- `R-β1 map-title` · `R-β1 lanes(2개)` · `R-β1 screen-box` · `R-β1 action-line 16px`
- `R-β1 goes_to → N` · `R-β1 toggle-removed` · `R-β2 initial ○` · `R-β2 scenario-notice`
- `R-β3 horizontal-flow` — `[data-lane-direction="horizontal"]` · 트랙 `flex-direction:row` · `[data-testid-map-flow-arrow]` ≥ 1
- `R-β3 grouping` — `[data-testid-map-group="cd.keypad.number_keys"]` "Number keys ×10" · 개별 C3.1 DOM 부재
- `R-β3 level-3-collapsed` — `[data-testid-map-action-toggle="3.3"]` 노출 · 접힘 시 3.3.1 부재 · 클릭 후 padding 32px
- `R-β3 level2-fold` — `[data-testid-map-fold-toggle]` 숨김 count 양수

실행 로그 tail:
```
Running 12 tests using 1 worker
  ✓ 1 R-β1 map-title (987ms)  ✓ 2 R-β1 lanes (1.1s)  ✓ 3 R-β1 screen-box (727ms)
  ✓ 4 R-β1 action-line 16px (840ms)  ✓ 5 R-β3 level-3-collapsed (729ms)
  ✓ 6 R-β1 goes_to (631ms)  ✓ 7 toggle-removed (596ms)  ✓ 8 R-β2 initial ○ (678ms)
  ✓ 9 R-β2 scenario-notice (809ms)  ✓ 10 R-β3 horizontal-flow (616ms)
  ✓ 11 R-β3 grouping (680ms)  ✓ 12 R-β3 level2-fold (555ms)
  12 passed (10.0s)
```
포트 18095 (Kyu 포트 8093/8095 미사용) · 출력 `/tmp/m1-1203-u/sim-out` (Kyu 설계심 sim-out 미공유).

## 생성기 (build-action-map.mjs)
- `node scripts/build-action-map.mjs` → `화면: 24 · 액션: 80 · unmapped: 0 · 재실행 diff: 0`
- 검증 추가: 그룹 id 중복 · 멤버 < 2 · 멤버 액션 미존재.

## 스샷 (오케 보기용 · `~/.hub-runner/reports/m1/M1-1203-U/shots/`)
- `01-horizontal-overview.png` — POS 위 / CD 아래 두 줄 가로 배치 · 박스 사이 → 화살표 · SELL(2) 에 "+2 개 더" · CART(3.3) 에 ＋ 토글 · C3/CART 초기 모두 ○.
- `02-C3-numkeys-4lines.png` — ENTER PHONE 4줄 정확 (Number keys ×10 묶음 · Delete · OK · Skip).
- `03-CART-collapsed.png` — 3.3 Adjust product order 옆 ＋ 토글 + "0/2" 요약 (레벨 3 접힘).
- `04-CART-expanded-3.3.png` — ＋ 누르면 − 로 바뀌며 3.3.1 Adjust product count · 3.3.2 Add additional product 가 32px 들여쓰기로 노출.

## 구현 요약
1. `specs/sim/action-map.schema.json`: screen 에 `action_groups[{id,name,number,members[]}]` 추가.
2. `sim/apps/meros-pos-cd/action-map/pos-cd.yaml`: C3 에 `cd.keypad.number_keys` (10개 digit_* 흡수).
3. `sim/core/shell/app.js`
   - state: `mapExpandedParents:Set` · `mapExpandedMore:Set`
   - `renderMap`: 레인당 `bfsOrder()` · 레인 간 cross 점선 배지 · 박스 사이 flow-arrow · `.map-lanes-flow` 세로 2줄.
   - `renderScreenBox`: 그룹 멤버 흡수(buildGroupedMembers) · `l2items` 생성 후 LIMIT=7 적용 · path/walked/recent forceVisible 유지 · "+N 개 더" 토글.
   - `renderActionLine`: 레벨 2 자식 있으면 ＋/− 토글 · 접힘 시 `k/n✓` 요약 · 자유(walked) · 시나리오(expected) 자동 펼침.
   - `renderGroupLine` · `colorForGroup` 신설 (멤버 steps 합산).
4. `sim/core/shell/index.html`: `.map-lanes-flow`(column) · `.map-lane-horizontal` · `.map-lane-body-horizontal`(row · overflow-x) · `.map-screen-box`(width 240, overflow-y) · `.map-flow-arrow` · 묶음 / 토글 / fold CSS.
5. `scripts/build-action-map.mjs`: `collectGroupIds` · `validate` 에 그룹 검증 추가 — 멱등 유지.
6. `sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs`: 신규 어설션 4건 + depth-2 테스트는 토글 클릭 후 검증으로 수정.

## PR 본문 3줄 (선택지 권장안)
- 결정 6: BFS goes_to 로 왼쪽→오른쪽 가로 배치 + 박스 사이 → 화살표 (두 줄 고정).
- 결정 7: C3 숫자 10개 → "Number keys ×10" 한 묶음 (4줄 compact).
- 결정 9: 레벨 3 기본 접힘 · ＋ 토글 · 자유(walked) 시나리오(expected) 자동 펼침.

## 회귀 체크
- #168 색 4단계 (walked 초록 · expected 노랑 · off-path 빨강 · unvisited ○): 기존 badge 로직 유지 · 그룹/개별 양쪽에 적용.
- 미매핑 섹션 (빨강): `classifySteps.unmapped` 흐름 변경 없음 · `renderUnmappedSection` 그대로.
- 안 가본 ○ (`[data-testid-map-screen-unvisited]`): R-β2 어설션 PASS.
- 헌장 위반 증가 0 (스키마 추가는 enum `kind`에 `group`이 이미 있고 액션에 손 안 댐 · 레인 ID 는 매니페스트에서 받음 A4).

## 미검증 / 다음 라운드
- 시나리오 fixture → action id 변환기 (R-δ) 미도입 상태 유지 — scenario 모드 expected 는 여전히 null.
- cross-lane 화살표는 레인 머리 ⇢ 배지로만 암시 (원 계획의 점선 선 자체는 미구현 — 레인 간 선은 상자 좌표 계산 필요 · 다음 라운드).
- scenarioNotice 는 그대로 유지 (변환기 미도입).
