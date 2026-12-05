test-portal #146 APPROVE · 1파일 ✓ · CI ✗(PR 무관) | fork #344 e2e: master 동일 실패 ✓ · 재실행 ✗ · PR 무관

## test-portal #146

| 항목 | 결과 |
|------|------|
| 변경 파일 | ✅ 1개만 (.github/workflows/production-playwright.yml) |
| `upload-artifact if: failure()` | ✅ always() → failure() |
| `retention-days: 3` | ✅ 추가됨 |
| 경로 보존 | ✅ |
| download-artifact 사용 워크플로 | ✅ 없음 |

### CI 실패 (3개 모두 PR 무관)

- **production-playwright**: 5개 E2E 테스트 실패 (K1-0918-G·h·K0-0918-C·E) — 프로덕션 실서버 테스트, artifact 업로드 조건 변경과 무관
- **regression / matrix-run (test-portal)**: `POST /api/runs HTTP 302` — main 에서도 동일 발생
- **feature-map-check**: 리포트 파싱 실패 + GITHUB_TOKEN 권한 없음(403) — PR 내용과 무관

**판정: APPROVE** — 1파일 · 내용 정확. CI 실패 전부 pre-existing (PR 범위 외).  
코멘트 제출 완료 (자기 PR 제한으로 APPROVE → comment 대체).

## fork #344 e2e · case 1 실패

| 확인 항목 | 결과 |
|-----------|------|
| master 최근 e2e 런 | 5개 전부 FAILURE (12/02~12/04) |
| master 동일 실패 | ✅ 47147183689 동일 `npm ci` 에러 확인 |
| 재실행 (run 47582311135) | ✗ 동일 실패 (Start test env · npm ci 에러 반복) |

### 실패 원인

`npm ci` 실패: `package.json`과 `package-lock.json` 불일치  
- Missing: `@react-native/metro-config@0.88.1` 등  
- Invalid: `@babel/` 패키지 버전 다수 (7.29.7 vs 7.29.17)

PR #344 변경(ci.yml artifact 조건 · e2e-cd-pos.yml artifact 조건 · playwright.config.ts)은 `npm ci` 단계나 lock file 에 영향 없음.

**판정: PR 무관** — master 도 동일 실패 · 재실행도 동일 실패 · PR 범위 외 lock file 이슈.  
코멘트 제출 완료.
