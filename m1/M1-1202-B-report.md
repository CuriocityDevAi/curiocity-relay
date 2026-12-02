PR #118 · 판정 위치 scripts/lib/report-final.mjs:isReportFinal() · 테스트 10/10 · 기존 러너 테스트 216/219 (3건 사전 만료)

## PR
- https://github.com/CuriocityDevAi/curiocity-relay/pull/118 (branch `fix/runner-report-marker`)

## 판정 위치
`scripts/lib/report-final.mjs` — `isReportFinal()` 함수 전체 재작성

## 변경 요약
첫 비어 있지 않은 줄이 `[중간 보고]` 또는 `[진행 중]` 으로 **시작**할 때만 중간 보고로 판정.
본문 단어 매칭 · 헤더 스캔(상단 10줄) 전부 제거.

## v8.8 → v8.9 규칙 비교
| 항목 | v8.8 | v8.9 |
|------|------|------|
| 첫 줄에 "진행 중" 단어 | false(보류) | true(수거) |
| 헤더 `## 진행 중 …` | false(보류) | true(수거) |
| 첫 줄 `[진행 중] …` | false(보류) | false(보류) |
| 첫 줄 `[중간 보고] …` | false(보류) | false(보류) |

## 테스트
- 신규: `hub-runner-report-marker.test.mjs` — 10/10
- 기존: 216/219 (실패 3건은 hub-runner-usage-limit 날짜 만료 · 사전 존재)
