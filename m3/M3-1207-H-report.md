# M3-1207-H 완료 보고서

**작업**: req 자동 상태 판정 + 실기 대기 필터  
**브랜치**: `feat/tower-req-auto-state` (base: `feat/tower-detail-expand`)  
**PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/215  
**완료일**: 2026-12-07

---

## 구현 요약

### REQ 1 — computeAutoReqState

`scripts/watch/reqs-view.mjs`에 `computeAutoReqState(req, linkedPrompts)` 추가.

판정 표:
| state_manual | 프롬프트 | 결과 |
|---|---|---|
| 완료 | — | 완료 |
| 대체됨 | — | 대체됨 |
| 보류 | — | 보류 |
| 실기 | — | 실기 대기 |
| null | 없음 | 미발부 |
| null | 모두 isDone | 실기 대기 |
| null | 하나라도 미완 | 진행 |

### REQ 2 — filterWaiting 토글

- f키: `_reqsFilterWaiting = !_reqsFilterWaiting`
- Esc: `_reqsFilterWaiting = false`로 리셋
- filterWaiting=true: 실기 대기 req만, 행 제한 없음
- filterWaiting=false: 완료·대체됨 제외, 최대 REQS_DEFAULT_ROWS(8)

### REQ 3 — 머리줄 실기 대기 N

`renderHeader`에 `실기 대기 ${실기대기}` 추가.  
`[f] 실기 대기만 (N)` / `[f] 전체` 토글 표시.

### REQ 4 — 그룹 정렬

`_autoStateGroupRank`: 진행·미발부=0, 실기 대기=1, 나머지=2  
`sortReqs` 그룹 rank 우선, 그룹 내 P0>P1>redot>asked_at 순.

### REQ 5 — STEP 셀

실기 대기 req: STEP 셀에 `실기 대기` (cyan, `\x1b[36m`) 표시.

### REQ 6 — 테스트 26개

`scripts/test/reqs-view-auto-state.test.mjs` 신규:
- T-AUTO-STATE-5KIND (5): 5종 판정
- T-AUTO-REVIEW-ONLY (2): r0 허브 리뷰 프롬프트
- T-AUTO-NO-PR (2): PR 없는 진단 프롬프트
- T-FILTER-WAITING (3): filterWaiting=true/false 필터링
- T-FILTER-WAITING-LABEL (2): 헤더 토글 문자열
- T-HEAD-WAITING-COUNT (2): 머리줄 실기 대기 N
- T-SORT-GROUP (3): 그룹 정렬 순서
- T-HIDE-DONE (2): 완료·대체됨 비표시
- T-WIDTH-WAITING-LABEL (5): 폭 112/157 비overflow

## 테스트 결과

```
# pass 129  (+26 신규)
# fail 4    (모두 M3-1207-H 이전부터 존재하는 기왕 실패)
```

기왕 실패 목록:
- `T-HEAD · 머리줄 텍스트 포맷` — 이전 집계 포맷 불일치
- `T-WIDTH · 기본 8줄 (전체 10 중)` — 행 수 계산 선행 버그
- `T-LEGEND · 범례 줄이 머리줄 바로 아래에 있음` — 선행 레이아웃 버그
- `T-EXTRACT-REFS · extractReqRefsFromText 범위 R001~R005` — 선행 파싱 버그

## 커밋

- `3bc800cd3` feat(tower): req 자동 상태 판정 + 실기 대기 필터 (M3-1207-H)
- `bc25befb4` test: M3-1207-H 자동상태·필터·정렬·폭 검증 (26 new tests)
