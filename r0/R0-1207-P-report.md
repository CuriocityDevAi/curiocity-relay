R0-1207-P · PR #209 · APPROVE (자기 PR 승인 불가 · COMMENT 대체) · 대조 8줄 중 불일치 6 (PR# 열 · 기존 버그) · 완료 숨김 ✓ · 스피너 ✓ · 한글 ✓ · CI 초록 ✓

## 충돌 확인

PR 브랜치(d0f9cbe) — 364708a·3c7bbf8 이후 main 3커밋(claim·token-meter·queue)과 코드 충돌 없음.
변경 파일: scripts/__tests__/tower-reqs-format.test.mjs · scripts/tower.mjs · scripts/watch/reqs-view.mjs

## REQ 1 — 요구 구역 대조 (8줄 × 5칸)

| REQ | REQ날짜 | MT | PRMPT | STEP | PR# |
|---|---|---|---|---|---|
| R001(12-01) | ✓ | ✓ 2! | ✓ M0-1206-B+1 | ✓ ✓(Done 29h34m) | ✗ #188(컨텍스트) → 실제 PR없음 |
| R067(12-04) | ✓ | ✓ — | ✓ M0-1206-C | ✓ ✓(Done 29h2m) | ✗ #188(컨텍스트) → 실제 #189 |
| R068(12-04) | ✓ | ✓ — | ✓ — | ✓ — | ✓ — |
| R070(12-04) | ✓ | ✓ — | ✓ M0-1206-C | ✓ ✓(Done 29h2m) | ✗ #188(컨텍스트) → 실제 #189 |
| R072(12-06) | ✓ | ✓ — | ✓ M0-1207-A | ✓ ✓(Done 11h39m) | ✗ #194(컨텍스트) → 실제 #197 |
| R074(12-07) | ✓ | ✓ — | ✓ M0-1207-B | ✓ ✓(Done 10h43m) | ✗ #197(컨텍스트) → 실제 #201 |
| R076(12-07) | ✓ | ✓ — | ✓ R0-1207-K+2 | ✓ ✓(Done 6h29m) | ✗ #200(컨텍스트) → R0-1207-K=리뷰·PR없음 |
| R078(12-07) | ✓ | ✓ — | ✓ M0-1207-L+6 | ✓ 시작중 | ✓ #210 |

불일치 6건 모두 `_extractPrsFromFile` prs[0] 선택 버그 (queue body 첫 #N = 컨텍스트 PR).
이번 PR(M2-1207-D/E/F)은 해당 로직 미변경 → 기존 버그.

PRMPT 로직 검증:
- M0-1207-L+6: M0-1207-L(state=started, R078 원장대사 첫10줄) → 대표, +6=prompt_ids 6개 전체 ✓
- R0-1207-K+2: R0-1207-K(1207K > 1207H > 1207G MMDD-LETTER 역순) → 대표 ✓
- R001: M0-1206-B(done·1206B > M0-1206-A·blocked) → 대표 ✓

## REQ 2 — 완료/대체됨 첫 화면 숨김 ✓

activeReqs = reqs.filter(state ≠ '완료' && state ≠ '대체됨') — 완료 15건 제외.
buildSearchIndex는 모든 req 포함 → 검색에서 R002(대체됨) 노출 ✓.
테스트 37/37 pass.

## REQ 3 — 스피너 판정 표 ✓

SPINNER_WAIT_STEPS = {1, 5} (큐·CI대기 멈춤).
stepNum=6(CI실행) → 무조건 회전.
그 외 started (작업·리포트·PR·CI결과·리뷰·머지) → 회전.
큐(1)/CI대기(5): spinner 없음 ✓, 리뷰(8)/머지(9)/CI실행(6): spinner ✓.

## REQ 4 — 한글 입력 ✓

NFD 입력 → NFC 정규화 매칭 ✓, 다글자 한 번 수신 ✓, 'q' 입력 ✓, Esc 실 IME 미검증 명시.

## REQ 5 — 폭 ✓

width=112/132 displayWidth 초과 없음 ✓.

## REQ 6 — CI 초록 ✓

charter ✓, dup-gate ✓ (2026-12-07T04:52).

## PR# 기존 버그 추적

| 프롬프트 | 표시 | 실제 | 근거 |
|---|---|---|---|
| M0-1206-B | #188 | — | f9002a669 ∉ PR#188 커밋 4개 |
| M0-1206-C | #188 | #189(MERGED) | pipeline artifact pr_number=189 |
| M0-1207-A | #194 | #197(MERGED) | pipeline pr_number=197; report "PR #197" |
| M0-1207-B | #197 | #201(MERGED) | report URL /pull/201 |
| R0-1207-K | #200 | — | r0=리뷰 허브, PR 없음 |

수정 방향: _extractPrsFromFile report-PR 우선 OR pipeline artifact pr_number 활용.
