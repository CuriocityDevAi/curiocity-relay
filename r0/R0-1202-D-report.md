fork #333 REQUEST_CHANGES · 상류 동일 ✓ · 탭바 유지 ✓ · 테스트 6/6

## 리뷰 요약

| 항목 | 결과 |
|------|------|
| renderItem 1줄 (상류 동일) | ✅ `className="h-full w-full object-cover"` — agilo/medusa-pos-starter 완전 동일 |
| 탭바 `_layout.tsx` 미변경 | ✅ diff 없음 |
| 테스트 직접 실행 6/6 | ✅ V4-2 4/4 · V4-3 2/2 all passed (port 4321, worktree) |
| PR 본문 스크린샷 2장 | ❌ 텍스트 플레이스홀더만, 이미지 미임베드 |
| CI playwright | ❌ spec-guard-pos-playwright.mjs [SELL-PRODUCT-SHEET-IMG] contain → cover 미업데이트 |

## REQUEST_CHANGES 사유

1. **spec-guard 하네스 미업데이트** — `spec-guard-pos-playwright.mjs`의 `[SELL-PRODUCT-SHEET-IMG] landscape background-size contain` 케이스가 CI에서 실패 (실측값 `cover`). M3-1126-H spec 파일은 올바르게 업데이트했으나 spec-guard 하네스 누락.
2. **PR 본문 스크린샷 미삽입** — Portrait · Landscape 섹션에 `![...](...)` 이미지 없음.

## 참고

- `m3-1105-m-preorder-playwright.mjs` 2 failed — 이 PR과 무관한 사전 주문 별개 이슈.
- 로컬 테스트(worktree `/tmp/pr333-test`, port 4321)에서 6/6 통과 확인.
- 수정·머지 없음.
