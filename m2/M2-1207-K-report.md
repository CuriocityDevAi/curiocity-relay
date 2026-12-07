M2-1207-K · fork #350 · 토스트 영어 ✓ · 한글 0 ✓ · CI 초록 ✓(assertions/lint/unit/e2e) · playwright 진행중

## 작업 요약

**변경 파일**: `app/checkout/tender-qris/[draftOrderId].tsx` (1줄)

**변경 내용**:
```diff
- showToast.error('QRIS 취소 실패 · 다시 시도');
+ showToast.error("Couldn't cancel QRIS", { text2: 'Please try again' });
```

**원인**: `c5c7d5f` (M2-1207-J) 커밋에서 QRIS 취소 실패 catch 블록에 한글 토스트 삽입 → `m3-1105-c-english-assertions.mjs` (영어 전용 UI 가드) 에 걸림.

## 커밋

`3d86395` fix(qris): M2-1207-K — QRIS 취소 실패 토스트 영어화 (CI 한글 가드 수정)

## CI 결과 (commit 3d86395 · run 47801046201)

| job | 결과 |
|-----|------|
| assertions | ✅ pass (1m33s) — 이전 fail → 수정으로 통과 |
| lint | ✅ pass (1m6s) |
| unit-tests | ✅ pass (1m17s) |
| flow-tests | ✅ pass (41s) |
| e2e · case 1 | ✅ pass (4m6s) |
| playwright | ⏳ 진행중 (harnesses 실행 중 · 완료 후 clean 예상) |
| heavy-cloud | skipping |

**mergeable_state**: unstable (playwright 완료 대기) → 완료 시 clean 예상.

## 검증

- `node scripts/m3-1105-c-english-assertions.mjs` → 10/10 passed
- `node scripts/run-all.mjs assertions` → 48 PASS · 0 FAIL
- 테스트 파일에 한글 토스트 기대값 없음 (변경 불필요)
