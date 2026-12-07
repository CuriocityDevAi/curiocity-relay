M3-1207-E · PR #543 · Thank you ✓ · 다른 한글 노출 1건(고침 1) · 테스트 388/388

## 변경 파일

| 파일 | 변경 내용 |
|------|-----------|
| `apps/customer-display/src/components/cd-sync/SkippedPanel.tsx` | `"감사합니다"` → `{skippedThanks.thanksOnly}` |
| `apps/customer-display/src/i18n/strings.ts` | `SkippedThanksStrings` 인터페이스 + `SKIPPED_THANKS_STRINGS` 상수 추가 |
| `apps/customer-display/src/i18n/context.tsx` | `skippedThanks` 필드 연결 |
| `apps/customer-display/e2e/live-cd-route.spec.ts` | `paid+skipped → 5s → "Thank you"` e2e 테스트 추가 |

## 한글 노출 검사

앱 소스 전체 스캔 (`[가-힣]`, 주석·테스트·`strings.ts` 제외):
- **수정 1건**: `SkippedPanel.tsx:39` `"감사합니다"` (이번 PR에서 수정)
- 나머지: `strings.ts` 내 `ko` 언어 키 (의도된 번역)

## 테스트 결과

- 단위(vitest): `apps/customer-display` 387/387 ✓
- e2e (신규): `paid+skipped → 5s → Thank you` ✓ (482ms)
- 브랜치: `fix/cd-thanks-english`
- PR: https://github.com/CuriocityDevAi/storeport/pull/543
