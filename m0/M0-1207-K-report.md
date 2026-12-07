M0-1207-K · PR #210 · 단언 4종 ✓ · 옵션 없음 회귀 0 ✓ · payment_mode 가드 ✓ · playwright --list ✓ · 테스트 12/12

## 작업 내용

**브랜치**: `feat/sim-expected-r3` → PR #210
**커밋**: `0391c27b9`

### 변경 파일

- `scripts/sim-trace-to-playwright.mjs` — R3 확장
- `scripts/__tests__/sim-trace-to-playwright.test.mjs` — 신규 (12 테스트)
- `scripts/__tests__/fixtures/sim-expected-r3/` — 테스트 픽스처 4종

### 구현 요약

| REQ | 내용 | 결과 |
|-----|------|------|
| 1 | `--expected <path>` 옵션 · `generate({ expectedPath })` | ✓ |
| 2 | step `n` 매핑 · 4종 assert_type 단언 삽입 | ✓ |
| 3 | 금액 정규화 금지 — 정답지 그대로 비교 | ✓ |
| 4 | `payment_mode: sandbox` 주석 · 그 외 거부 | ✓ |
| 5 | trace 에 없는 step 경고 출력 + 건너뜀 | ✓ |
| 6 | 테스트 12/12 (4종 스냅샷·회귀·경고·가드) | ✓ |
| 7 | playwright --list 문법 통과 | ✓ |

### 테스트 결과

```
# tests 12
# pass 12
# fail 0
```

### playwright --list

```
Listing tests:
  P-test-r3.spec.mjs:23:1 › v-lite R3 · P-test-r3 · 승인된 경로 회귀
Total: 1 test in 1 file
```
