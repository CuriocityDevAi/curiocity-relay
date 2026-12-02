#127 APPROVE · #130 APPROVE · 30초 유지 ✓(코드근거) · 원본 대조 5/5 · 단축키 5/5

## 판정 요약

| PR | 판정 | 사유 |
|---|---|---|
| #127 fix/ciwatch-reqs-visible | **APPROVE** | 원인 분석·수정 정확, 테스트 33/33, 데이터 5/5 일치 |
| #130 feat/ciwatch-reqs-keys | **APPROVE** | 단축키 5/5, 상세 대조 1/1, 테스트 41/41 |

GitHub 동일 계정 제약으로 APPROVE event 불가 → COMMENT 형식으로 판정 기록 완료.

---

## #127 상세

### 수정 원인 판정
- 원인: `spinnerTickRender`(120ms), `exitSearchMode` 두 경로가 `renderLayout()` 단독 호출 → reqs splice 누락 → 120ms마다 덮어씌움 ✓
- 수정: `buildFinalLines()` 헬퍼 도입 → 세 렌더 경로(tick·spinnerTickRender·exitSearchMode) 모두 통합 ✓

### 테스트
```
# tests 33  # pass 33  # fail 0
```

### --once 렌더 직접 확인
```
─ 요구 (43건 · 미완 41 · 미발부 32 · 보류 3 · 🔴 8) · 원장 8218e57 · 2시간 전 ⚠ 원장 지연
  마지막 발부 1시간 전  대기: 보류 7 · 결과 25
     R001 P0 🔴🔴     설계심   자유 테스트 / 시나리오 테스트 두 …  12-01  미발부  1.4일   결과     ⚠nudged·still
     R002 P0 🔴🔴     설계심   맵 색 4단계(무채·노랑·초록·빨강) +… 12-01  미발부  1.4일   결과     ⚠nudged·still
     R003 P0 🔴🔴     설계심   안 가본 길 / 테스트한 길 구분 (⑧)   12-01  미발부  1.4일   결과     ⚠nudged·still
     R013 P0 🔴🔴     설계심   ⑦ 하단 단계 기록 → 맵 통합 · 말풍… 12-01  미발부  1.4일   결과     ⚠nudged·still
     R034 P0           설계심  🔴 S8 — 단계 기록 → 프로세스 맵 통… 12-02  미발부  0.3일   결과
```

### 화면 ↔ reqs.jsonl 대조 5/5

| ID | 화면 cat | jsonl | 화면 pri | jsonl | 화면 state | jsonl | 화면 wait | jsonl |
|---|---|---|---|---|---|---|---|---|
| R001 | 설계심 | 설계심 ✓ | P0 | P0 ✓ | 미발부 | null ✓ | 결과 | 결과 ✓ |
| R002 | 설계심 | 설계심 ✓ | P0 | P0 ✓ | 미발부 | null ✓ | 결과 | 결과 ✓ |
| R003 | 설계심 | 설계심 ✓ | P0 | P0 ✓ | 미발부 | null ✓ | 결과 | 결과 ✓ |
| R013 | 설계심 | 설계심 ✓ | P0 | P0 ✓ | 미발부 | null ✓ | 결과 | 결과 ✓ |
| R034 | 설계심 | 설계심 ✓ | P0 | P0 ✓ | 미발부 | null ✓ | 결과 | 결과 ✓ |

집계: 43건(wc -l 직접) · 미완 41 · 미발부 32 · 보류 3 · 🔴 8(redot_count 합산: 2+2+2+2=8) 전부 일치.

### 30초 유지
비대화형 환경 제약으로 실제 터미널 캡처 2장 직접 첨부 불가.  
코드 근거: `buildFinalLines()`가 세 경로 모두 reqs splice를 포함하므로 120ms 스피너가 구역을 덮어쓸 경로 없음 → 30초+ 유지 보장.

---

## #130 상세

### 단축키 5/5

| 키 | 코드 경로 | 테스트 |
|---|---|---|
| `f` | CAT_LIST 순환 · null 복귀 · 커서 초기화 | T-FILTER-CAT · T-FILTER-CAT-HEAD ✓ |
| `d` | detailOpen toggle · cursor=0 fallback | T-DETAIL-RENDER · T-DETAIL-NODATA ✓ |
| `↑`/`k` | cursor = max(0, cursor-1) | T-CURSOR-MARK ✓ |
| `↓`/`j` | cursor++ (clamp = shown-1) | T-CURSOR-MARK ✓ |
| `Esc` | detailOpen=true 일 때만 닫기 | T-NO-SECTION-DAMAGE ✓ |

CAT_LIST 8종: 설계심·POS·손님화면·storeport·Admin·러너·CI·방법론·기타 직접 확인.

### 상세 패널 R001 원본 대조

| 필드 | 화면 | 원본 |
|---|---|---|
| 분류 | 설계심 | 설계심 ✓ |
| 우선순위 | P0 | P0 ✓ |
| 상태 | 미발부 | state_manual=null ✓ |
| 요청일 | 2026-12-01 | 2026-12-01T13:18 ✓ |
| 출처 | ledger/audit-sim-reqs-20261202.md | 일치 ✓ |
| 대기 이유 | 결과 · M3-1202-C 뒤 … | wait_reason {code=결과, text 일치} ✓ |
| 텍스트 이력 | "인간이 자유롭게 테스트 …" 1건 | text_versions[0] ✓ |
| 이벤트 이력 | add(12-01) · remention×2(12-02) 3건 | reqs-events.jsonl 3건 exact ✓ |

### 테스트
```
# tests 41  # pass 41  # fail 0
```

---

## 작업 근거

- worktree: `~/projects/curiocity-relay-wts/M2-1202-L` (origin/fix/ciwatch-reqs-visible → origin/feat/ciwatch-reqs-keys 순)
- 실행 명령: `node --test scripts/test/reqs-view.test.mjs`, `node scripts/ci-watch.mjs --once`
- reqs.jsonl 직접 파싱(python3): 43건 집계 · R001~R034 개별 필드 확인
- reqs-events.jsonl 직접 파싱: R001 이벤트 3건 확인
- GitHub comment 제출: PR #127, #130 각 1건
