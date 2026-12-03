#148 CHANGES · sim-try 전후 동일 ✓ · fallback ✓ · #149 APPROVE · 섞임 0 ✓ · 요구 검색 ✓

# R0-1203-H · 리뷰 2건 — ① #148 storeport 어댑터 · ② #149 tower 검색 개편

## ① PR #148 (M3-1203-C) · feat/sim-p4-storeport-adapter · 판정: CHANGES

### 1. sim-try.sh 전후 동일

M3 실기(보고서 `/m3/M3-1203-C-report.md`) 를 교차 검증:

| 지표 | before (main dee899f) | after (db07766) |
|---|---|---|
| READY line | `READY 8093 fe5f828` | `READY 8093 fe5f828` |
| data source mode | `devdb_copy` | `devdb_copy (rule=…)` — rule 명시만 추가 |
| Shell 8095 (`/`) | 200 | 200 |
| region_id | `reg_01KYP…WXXWNG` (idr) | 동일 |
| 복원 단언 | 상품 10/10 · 지역 2/2 | 상품 10/10 · 지역 2/2 |
| 부트스트랩 사이드카 | `p8093-bootstrap.json` 0600 | 동일 경로·포맷 |

관찰 지표 전부 동일 ✓.

### 2. fallback 경로 — 실기 확인 ✓

`dev-db.env` 없는 환경에서 case 분기 직접 실행:

```
▶ data source mode: fallback_seed  (rule=env_file_exists_then_devdb_copy_else_fallback_seed)
▶ label: 개발 DB 복사 아님 — 시험 상품
exit=0
```

`env_file_exists_then_devdb_copy_else_fallback_seed` rule 에서 파일 없음 → `fallback_seed` + 배지 정상 출력 ✓.
devdb_copy 경로(실제 dev-db.env)도 `devdb_copy` 모드 정상 ✓.

M3 "fallback ⊘(미노출)" 사유 타당성: fallback 코드 블록 자체는 이번 PR 에서 로직 변경 없고, `DATA_SOURCE_MODE` 세팅 경로만 case/rule 로 교체됨 → 실기 미노출은 사유 타당.

### 3. fail-loud ✓ / 하드코드 앱 이름 ✗ → CHANGES

- **fail-loud**: `SIM_DATA_SELECT_RULE=unknown_rule` → `✗ 알 수 없는 SIM_DATA_SELECT_RULE='unknown_rule' — 매니페스트 data_source.select.rule 확인` + exit 20 ✓
- **하드코드 앱 이름**: `scripts/sim-boot-storeport.sh` line 146 에 **신규** `meros-pos-cd` 하드코딩 발견

```bash
# line 146 (self-bootstrap — 이번 PR 추가)
_MANIFEST_TOOL=(node "${SCRIPT_DIR}/../sim/core/loop/manifest.mjs" meros-pos-cd)
```

main 의 `SEED_SRC` line 429 (`meros-pos-cd/seed/idr-seed.ts`) 는 기존 코드로 `SEED_SRC_OVERRIDE` 로 덮을 수 있어 허용 범위. 반면 line 146 은 self-bootstrap 에서 무조건 `meros-pos-cd` 로 고정. PR 의도("다음 앱(GrowNest 등)도 같은 틀로") 와 충돌하고 REQ "하드코드 앱 이름 0" 위반.

**수정 방향**: `SIM_APP_ID` 같은 env 파라미터로 치환하거나, self-bootstrap 블록을 제거하고 항상 P-3(`sim-boot.sh`) 경유를 필수화.

---

## ② PR #149 (M2-1203-E) · fix/tower-search-columns · 판정: APPROVE

### 1. 섞임 0 ✓

`_searchModeActive` 모듈 플래그 3경로 모두 차단 확인:

| 경로 | 위치 | 가드 |
|---|---|---|
| `spinnerTickRender` | tower.mjs:1559 | `_searchModeActive) return` ✓ |
| `startCountdownTimer` interval | tower.mjs:1601 | `_searchModeActive) return` ✓ |
| `tick()` renderDiff·countdown | tower.mjs:1957 | `if (!_searchModeActive)` ✓ |
| `enterSearchMode` | tower.mjs:2475 | `_searchModeActive = true` ✓ |
| `exitSearchMode` | tower.mjs:2489 | `_searchModeActive = false` ✓ |

오버레이 열린 동안 메인 화면 갱신 경로 전부 차단됨 ✓.

### 2. 요구 검색 ✓

픽스처(`R001 · 설계심`, 연결 프롬프트 `M3-${mmdd}-A`) 로 직접 검증:

- `searchIndex('설계심', idx)` → req `R001` 히트 ✓, prompt `M3-1203-A` 히트 ✓
- `R001.linkedPrompts = ['M3-1203-A']` → 하위 프롬프트 줄 연결 ✓
- `searchIndex('R001', idx)` → req 직접 매칭 ✓

### 3. 컬럼·STEP·범위·폭

- 헤더 `REQ PRMPT STEP PR# DESC` ✓
- STEP `2(작업-16m)` ✓, 완료 `10(Done-25m)` ✓ (startsWith `10(Done-`)
- 20분↑ 노란색 ✓, 45분↑ 빨간색 ✓, 20분 미만 색 없음 ✓
- 폭 112: 가시 길이 112 ≤ 112 ✓
- 폭 130: 가시 길이 116 ≤ 130 ✓, 112보다 더 긴 렌더 ✓
- 어제 00:00 WIB 이후 필터: test 8 통과 (오래된 완료 항목 제외 ✓)

### 4. Tab · Enter 동작

```javascript
// Tab: _searchTabInProgOnly 토글 → 진행 중만/전부 전환
if (key === '\t') { _searchTabInProgOnly = !_searchTabInProgOnly; ... }
// Enter: cursor -1이면 0으로 → 상세 렌더 (리포트 첫줄 + 연결 요구)
if (key === '\r' || key === '\n') { if (_searchCursor < 0 ...) _searchCursor = 0; _renderSearchScreen(); }
```

Tab 필터·Enter 상세 동작 코드 확인 ✓.

### 5. 테스트

- `tower-m2-1203-e.test.mjs` 8/8 ✓
- `ci-watch-m2-1129-k.test.mjs` 하위 호환 ✓

---

## 금지 사항 준수

- 리포트 worktree(`~/projects/curiocity-relay-wts/R0-1203-H`) 에서만 작업.
- PR 코멘트 판정·수정·머지 없음.
- 커밋 없음.
