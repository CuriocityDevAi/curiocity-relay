R0-1207-Y · PR #215 · REQUEST_CHANGES · 판정 대조 불일치 0 · 완료 숨김 ✓ · f 필터 ✓ · CI ✗

## PR 개요

- **PR #215** `feat(tower): req 자동 상태 판정 + 실기 대기 필터 (M3-1207-H)`
- base: `feat/tower-detail-expand` (#214 브랜치, 아직 OPEN — 미머지)
- head: `feat/tower-req-auto-state`
- mergeable: true · CI: no checks reported

---

## REQ1 판정 대조 (불일치 0건)

`computeAutoReqState` 로직을 원장 + claims 실데이터로 대조.

| req  | state_manual | 연결 prompts          | claim 상태       | 판정        | 올바름 |
|------|--------------|----------------------|------------------|-------------|--------|
| R078 | null         | M0-1207-F/I/J/K, R0-1207-L/N | 전부 done  | 실기 대기   | ✓      |
| R082 | null         | M1-1207-G, M2-1207-H | 전부 done        | 실기 대기   | ✓      |
| R087 | null         | M3-1207-E             | done             | 실기 대기   | ✓      |
| R088 | null         | M2-1207-I             | done             | 실기 대기   | ✓      |
| R089 | null         | M3-1207-G             | started (미완)   | 진행        | ✓      |
| R083 | null         | M0-1207-N             | 클레임 없음      | 진행        | ✓      |
| R006 | null         | (없음)               | —                | 미발부      | ✓      |
| R001 | 실기         | —                    | —                | 실기 대기   | ✓      |

**불일치 0건.** state_manual='실기' → 항상 '실기 대기', null + 전부완료 → '실기 대기', null + 미완 있음 → '진행', null + 연결 없음 → '미발부' 모두 정합.

---

## REQ2 완료 숨김 · 실기 대기 색

- 완료/대체됨 첫 화면 숨김: `activeReqs` 필터가 `state_manual !== '완료' && !== '대체됨'` 적용 ✓
- 실기 대기 STEP 셀: `COLOR_WAITING = '\x1b[36m'` (cyan) — 스피너 초록 `\x1b[32m` 과 겹치지 않음 ✓

---

## REQ3 f 필터

- `f` → `_reqsFilterWaiting` 토글 on/off ✓
- `Esc` → `_reqsFilterWaiting = false` 리셋 ✓
- 머리줄: filterWaiting=true → `[f] 실기 대기만 (N)`, false → `[f] 전체` ✓
- 실기 대기 N 집계 = 목록 수: `computeHeadCounts`의 `실기대기` 카운트와 `filterWaiting` 목록 수 일치 ✓

---

## REQ4 테스트 · 폭 · CI

### 신규 테스트 (26개 전부 통과)
`scripts/test/reqs-view-auto-state.test.mjs` — T-AUTO-STATE-5KIND, T-FILTER-WAITING, T-HEAD-WAITING-COUNT, T-SORT-GROUP, T-HIDE-DONE, T-WIDTH-WAITING-LABEL 모두 ✓

### ❌ 기존 테스트 회귀 2건 (신규 실패)

PR이 `computeShownReqsCount`와 `renderReqsSection` API를 `filterCat(string)` → `filterWaiting(bool)`로 교체했으나 **`scripts/test/tower-m2-1203-f.test.mjs` 를 미수정**.

| 테스트 | 파일:줄 | 원인 | 결과 |
|--------|---------|------|------|
| `REQ1 · computeShownReqsCount — filterCat POS → 1 반환` | tower-m2-1203-f.test.mjs:102 | `'POS'` truthy → filterWaiting=true로 처리 → 0 반환 | 0 ≠ 1 |
| `REQ3 · filterCat 설정 시 머리줄에 "[f] 분류: X (N/total)" 표시` | tower-m2-1203-f.test.mjs:193 | `filterCat:'설계심'` 전달 → filterWaiting에 무시됨 → '[f] 전체' 출력 | assertion 실패 |

PR 본문에 "fail 4 ← 모두 기왕 실패" 라고 기술했으나 실제로는 위 2건이 **이 PR에서 새로 발생한 회귀**.

기왕 실패(14건): G-SECT/G-SECT-5, T-W6, T-K1, W10-no-duplicate, M0/M2/M3 fixture, ci-watch-m2-1129-k, T-HEAD, T-WIDTH, T-LEGEND(2건), T-EXTRACT-REFS, runner-alerts, tower-m2-1203-e

### CI
브랜치에 CI 없음 ("no checks reported")

---

## #214 머지 시 base 변경 여부

#214가 머지되면 #215의 base가 `feat/tower-detail-expand` → `main`으로 자동 업데이트됨. 현재 mergeable=true이므로 충돌 없이 진행 가능하지만, CI 미설정 상태는 동일.

---

## 판정: REQUEST_CHANGES

수정 필요 사항:

```
scripts/test/tower-m2-1203-f.test.mjs
  line 102: computeShownReqsCount(data, 'POS')
    → computeShownReqsCount(data, false)  // filterWaiting 기본, POS 분류 개념 삭제
    → 또는 테스트 삭제 후 reqs-view-auto-state.test.mjs에 동등 커버 추가

  line 193–197: filterCat: '설계심' 전달
    → filterWaiting: true 로 교체하고 assertion도 '[f] 실기 대기만' 으로 갱신
```

로직 자체는 정합. 위 2건만 수정하면 APPROVE 가능.
