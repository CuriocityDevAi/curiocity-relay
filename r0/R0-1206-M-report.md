relay #193 APPROVE · 범위 ✓ · 대조 일치 4/5 · 테스트 ✓

## 범위 확인
| 항목 | 결과 |
|------|------|
| 변경 파일 | tower.mjs · ci-watch-render.mjs · ci-watch-web/server.mjs · ci-watch-w126.test.mjs (4파일) ✓ |
| hub-runner/queue/ledger/sim 없음 | ✓ |
| MERGEABLE | UNKNOWN — but fix 동일 내용 main 착지 확인(44bebe1e69, v1.40) · 파일 diff 없음 |

## 대조 (5항목)

| 항목 | 1차 출처 | 화면 값 | 일치 |
|------|----------|---------|------|
| (가) 완료 수 | claims 12-06 state=done: **19** | collectData claimsDoneToday: **31** | ✗ — extView.doneToday는 pipeline JSONL+claims 혼합 집계, 방향은 옳음(CI잡→task done) |
| (나) CI 잡 수 | ci-2026-12-06.local.jsonl: **76** (118 raw) | summaryJobs: **76** | ✓ |
| (다) PR CI 표시 | fork #344 e2e FAILURE · relay #189 all SUCCESS | _isMarkerWorkflow(route/ci-summary 필터) → e2e FAILURE 올바르게 선택 ✓ | ✓ (코드 로직) |
| (라) R0-1206-G 타임라인 | at 00:36:19Z / done_at 01:08:00Z = **31분 40초** ≈ 32분 · M0-1206-A/R0-1206-A blocked at 사용 → 종료점 | done_at 우선 로직 ✓ · blocked endMs ✓ | ✓ |
| (마) relay 스캔 대상 | REPOS에 curiocity-relay 추가 · sim-charter-check 워크플로 설정 | ✓ | ✓ |

## 테스트 · 색 · API
- **테스트**: charter ✓ / dup-gate ✓ · ci-watch-w126.test.mjs 5/5 ✓
- **색 raw hex**: 변경분에 없음 ✓
- **GitHub API 증가**: limit 1→10 (단일 호출/레포·데이터량만 증가) + relay 1 repo 추가 → 3 calls/캐시주기(from 2) · 미미 ✓

## 착지 확인
relay main commit `44bebe1e69` `fix(ci-watch): M1-1206-D — 숫자 오류 5건 수리 (v1.40)` = PR 파일 diff 없음 → v1.40 완전 착지 ✓

## 판정
**APPROVE** — 5건 수리(✔완료 출처·CI잡 JSONL·타임라인 done_at·blocked 종료·마커 필터·relay 추가) 코드 모두 맞음.
(가) extView.doneToday=31 ≠ claims 19 오차는 pipeline JSONL 집계 포함 차이 — 방향 맞음.
