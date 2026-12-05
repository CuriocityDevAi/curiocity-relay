fork #344 APPROVE · 3파일 ✓ · 충돌 없음 ✓ · CI ✗(e2e env 실패, PR 무관) · 성공 런 artifact 0개

## 체크 결과

| 항목 | 결과 |
|------|------|
| 변경 파일 3개 | ✅ ci.yml · e2e-cd-pos.yml · playwright.config.ts |
| MERGEABLE | ✅ |
| e2e-cd-pos.yml if: failure() | ✅ always() → failure() |
| e2e-cd-pos.yml retention 3 | ✅ 7 → 3 |
| ci.yml retention 3 | ✅ 7 → 3 (이미 if: failure() 있었음) |
| playwright trace: retain-on-failure | ✅ |
| playwright screenshot: only-on-failure | ✅ |
| 실패 디버그 경로 누락 | ✅ 없음 (playwright-report · screenshots · logs 유지) |
| 성공 런 artifact 수 | ✅ 0개 (run #46909459269) |
| download-artifact 사용 워크플로 | ✅ 없음 |

## CI

- e2e · case 1 (실서버): FAILURE — "Start test env" step 환경 시작 실패. PR 변경(artifact 조건·playwright config)과 무관.
- 나머지 체크 전부 SUCCESS (route·lint·assertions·flow-tests·unit-tests·playwright·actionlint).

## 판정

APPROVE — 범위 3파일 정확, 내용 올바름. e2e CI 실패는 인프라 이슈(PR 범위 외).  
PR 코멘트 제출 완료 (자기 PR 제한으로 APPROVE → comment 대체).
