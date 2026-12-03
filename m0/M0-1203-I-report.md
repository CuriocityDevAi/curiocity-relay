#151 APPROVE · 범례 ✓ · 한글 5 ✓ · 거짓 경고 큐없음 17→0 / PR없음 4→2 · 느슨함 OK

## 작업 내역

- worktree: `~/projects/curiocity-relay-wts/M0-1203-I` (HEAD 88461dd7d, feat/tower-legend)
- 검증 방법: `node scripts/tower.mjs --once` COLUMNS=112/130 실기 + 단위 테스트

## [REQ-1] tower 출력

| 항목 | 결과 |
|------|------|
| 범례 줄 (`P0=최우선 P1=다음…`) | ✓ 머리줄 바로 아래 양쪽 폭 모두 |
| `[f] 분류: 전체 (1/9)` | ✓ filterCat=null 도 항상 표시 |
| 한글 경고 5종 | ✓ 실기에서 `⚠재언급 후 미발부` 확인; 나머지 4종 테스트 T-ANOMALY-KO 통과 |

## [REQ-2] 거짓 경고 전후

| 경고 | main 전 | PR 후 |
|------|---------|-------|
| `⚠큐 연결 없음` | 17 | **0** |
| `⚠PR 연결 없음` | 4 | **2** |

- R001~R034 (설계심 · 계획서 연결): `큐 연결 없음` 전부 해소
  → `scanExtendedIssuedIds` — 큐 파일 본문 R-ref + source 경로까지 발부 인정
- R049/R052 (11월 PR): `PR 연결 없음` 해소
  → events.reason 에 `storeport PR#234/PR#209` → `buildLinkedPrIdsFromEvents` 정상 감지
- 남은 R015/R016: 설계심 완료 항목, events.reason 에 PR# 없음 → **진짜 경고** (숨김 아님)
- 느슨함 판단 **OK**: `#\d+` / `PR#` 명시적 패턴 매칭, 단순 추정 없음

## [REQ-3] 테스트

- `reqs-view.test.mjs` 57/57 ✓
- `reqs-view-finallines.test.mjs` 4/4 ✓
- `reqs-check.test.mjs` 7/7 ✓
- **전체 68/68 pass**

## PR 코멘트

APPROVE 시도 → 자기 PR 불가 → COMMENT로 대체 제출 완료
