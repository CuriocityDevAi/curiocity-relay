test-portal artifact: 실패 시만 ✓ · retention 3일 ✓ · PR #145 · 성공 런 artifact 0개

## 현황표 (수정 전)

| 파일 | 잡 | 스텝 | 올리는 것 | if 조건 | retention |
|---|---|---|---|---|---|
| `.github/workflows/production-playwright.yml:46` | `run` | Upload artifacts (screenshots + log) | screenshots + playwright.log + test-results/ | `always()` | 없음 (기본 90일) |

다른 잡의 `download-artifact` 참조 없음 → `if: failure()` + `retention-days: 3` 모두 적용 가능.

## 수정 내용

**파일**: `.github/workflows/production-playwright.yml` (줄 46-54)

```diff
-        if: always()
+        if: failure()
         uses: actions/upload-artifact@v4
         with:
           name: production-playwright-artifacts
+          retention-days: 3
           path: |
```

## PR 정보

- PR #145: https://github.com/CuriocityDevAi/test-portal/pull/145
- 브랜치: `fix/m2-1206-a-artifact-retention`
- 커밋: d10d12b

## CI 결과

**run #47581298610** (production-playwright · pull_request)

| 스텝 | 결과 | 비고 |
|---|---|---|
| Run production Playwright | ✓ 성공 | 테스트 통과 |
| Upload artifacts | `-` 스킵 | if: failure() 정상 동작 |
| Post PR comment | ✗ 실패 | 403 기존 권한 오류 (내 변경 무관) |

**GitHub API 성공 런 artifact 수**: 0개
```
gh api repos/CuriocityDevAi/test-portal/actions/runs/47581298610/artifacts
→ {"total_count": 0, ...}
```

## 기존 실패 항목 (내 변경 무관)

| 워크플로 | 실패 원인 | 근거 |
|---|---|---|
| `feature-map-check` | `js-yaml` 패키지 미설치 (npm install 스텝 없음) | 전 PR 모두 동일 실패 |
| `regression al1-token-no-raw-hex` | raw hex 6건 감지 | main 스케줄 런에서도 실패 중 |
| `regression ao4-pr-body-checklist` | PR body test-checklist 블록 부재 → PR body 갱신으로 수정 | ops/gh-body-editor.mjs 사용 |
