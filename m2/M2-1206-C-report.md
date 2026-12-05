test-portal #146 · 1파일 ✓ · #145 닫음 ✓ · 9월 커밋 — main에 squash 완료(브랜치 개별 SHA는 #145에만)

## 결과 요약

| 항목 | 결과 |
|------|------|
| 새 PR | #146 `fix/m2-1206-c-artifact-retention` |
| 변경 파일 수 | **1개** (`.github/workflows/production-playwright.yml`) |
| #145 close | ✓ |
| 커밋 | `b581f48` |

## `gh pr view 146 --json files` 출력 (그대로)

```json
{"files":[{"path":".github/workflows/production-playwright.yml","additions":2,"deletions":1,"changeType":"MODIFIED"}]}
```

## 변경 내용

```diff
-        if: always()
+        if: failure()
         uses: actions/upload-artifact@v4
         with:
           name: production-playwright-artifacts
+          retention-days: 3
```

## 9월 커밋 위치

| SHA | 설명 | main 포함 여부 |
|-----|------|---------------|
| `39b0e93` | K0-0918-F · K1-G 계약 소비 (squash-merge via #142) | **main에 있음** |
| `2281162` | K0-0918-F · K1-G 자체 계산 폐기 (BT) | #145 브랜치에만 |
| `83aaa49` | K0-0918-F · merge K1-0918-G 계약 문서 + e2e | #145 브랜치에만 |
| `c929221` | K1-0918-G · 정본 계산기 계약 문서 + 실렌더 테스트 | #145 브랜치에만 |

> 내용(코드)은 squash-merge(`39b0e93`)로 main에 이미 반영. 개별 커밋 SHA는 #145 브랜치에만 존재.

## 확인 항목 (PR 본문 기재)

- 성공 런 — artifact 업로드 0개
- 실패 런 — artifact 올라감 (3일 후 자동 삭제)
