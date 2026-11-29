# storeport "초록이어야 머지" 규칙 적용 (2026-11-29 23:34 WIB)

Kyu 원문(23:20): "너가 머지할때 초록이여야지만 머지가능하도록 하는 깃헙 설정은 지금 하자. 안내해줘."
(decision-kyu-20261129-2307 의 "M2-M 머지 뒤" 시점을 Kyu 가 앞당김)

## 적용 내용 (Kyu 가 GitHub 설정 화면에서 직접 · 스크린샷 확인)
- 리포: CuriocityDevAi/storeport · Ruleset `main-ci-green` · Active · 대상 = default 브랜치(main)
- Bypass list = 비어 있음 (관리자·오케 머지 포함 예외 없음)
- Require status checks to pass: `route` · `markers-and-forbidden` · `changes-filter` · `heavy-mac-pos` · `heavy-mac-cd` (모두 GitHub Actions)
  - Require branches to be up to date = 꺼짐 · Do not require status checks on creation = 켜짐
- Restrict deletions · Block force pushes = 켜짐 · Require a pull request = 꺼짐

## 주의
- `heavy-mac-pos` · `heavy-mac-cd` 는 storeport#500(M2-1129-M)에서 생긴 잡 — #500 머지 전에 만들어진 PR 은 #500 머지 뒤 rebase 해야 머지 가능.
- `check` · 옛 `heavy-mac` 은 필수에서 제외(항상 돌지 않음 / #500 에서 삭제).
- 잡 이름을 바꾸는 PR 은 이 규칙의 필수 목록을 함께 바꿔야 함(Kyu 클릭) — 오케가 먼저 알릴 것.
- main 직접 push 는 막힘.

## 상태
문서화 O / 구현 O(설정 적용) / 실기 X — #500 머지 시 실제로 검사 게이트가 동작하는지 오케가 확인.
