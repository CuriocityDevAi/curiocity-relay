PR #130 · 단축키 4종 ✓ · 상세 원문·이력·대기 사유 ✓ · 테스트 41/41 · 캡처 ✓

## 작업 요약

- **브랜치**: `feat/ciwatch-reqs-keys` → base: `fix/ciwatch-reqs-visible` (#127)
- **PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/130

## 구현 내용

### 단축키 (ci-watch.mjs 입력 디스패치)

| 키 | 동작 |
|---|---|
| `f` / `F` | 분류 필터 순환 (CAT_LIST 8종 → null 로 복귀) |
| `d` / `D` | 상세 패널 토글 |
| `↑` / `k` | 커서 위 |
| `↓` / `j` | 커서 아래 |
| `Esc` | 상세 패널 닫기 |

### reqs-view.mjs 추가 함수 / 변경

- `CAT_LIST` export — 분류 순환 목록 8종
- `renderDetailPanel(req, events, {W})` — text_versions 전체 · reqs-events 이력 · wait_reason · 출처. 없는 칸 "없음"
- `renderReqsSection` — `cursor` / `detailOpen` / `filterCat` 파라미터 추가
- `renderHeader` — `filterCat` 파라미터 추가 (머리줄에 "분류: X" 표시)

## 테스트

- 기존 33 + 신규 8 = **41/41 pass**
- 신규: T-FILTER-CAT · T-FILTER-CAT-HEAD · T-FILTER-CAT-LIST · T-CURSOR-MARK (×2) · T-DETAIL-RENDER · T-DETAIL-NODATA · T-NO-SECTION-DAMAGE

## 캡처

`reports/captures/M0-1202-G-detail-111x52.txt` — 실제 ledger(43건) 기반 · R001 상세 열린 상태 · 111열
