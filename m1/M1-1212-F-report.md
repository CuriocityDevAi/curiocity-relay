M1-1212-F · 폐기·동결 닫힘 ✓ · rebase ✓ · R023 중복 제거 · 테스트 36/36 · PR #250

- 브랜치 M1-1212-E 를 origin/main 으로 rebase 후 force-with-lease push (같은 PR #250 갱신, 새 PR 없음). 커밋: fix(tower): M1-1212-F.
- 닫힘 목록 한 곳: `scripts/watch/closed-states.mjs` 신설 — #249 체커(`scripts/ledger/reqs-check.mjs`)의 CLOSED_STATES(완료·대체됨·폐기·동결)를 그대로 import. `isClosed`, `isArchiveExcluded`(= 닫힘 + 실기) 제공.
- `archive.mjs` 는 isArchiveExcluded, `reqs-view.mjs` 는 isClosed 사용 (97·684 행 포함 필터 2곳).
- R023: `archive.mjs` 가 Kyu 할 일 중 kind=결정 의 req_ids 를 ★ 후보에서 제외(규칙). `ledger/plan.json` next ★2 에서 R023 삭제, 대기 문구 정리. R023 은 Kyu 할 일 ◆결정에만 남음.
- 테스트 추가 3건 (tower-v4.test.mjs): 감사 없이 폐기·동결이 있어도 보관함 미표시 / 닫힘 상수 공용 / 결정 대기 요구는 ★ 아님.
- 검증: tower-v4 36/36 통과 · reqs-check 10/10 통과 · 러너 preflight selftest 7종 전부 exit 0.
- 러너 링크·러너 파일 수정 없음. 참고: reqs-view 에는 별도 테스트 파일이 없어 필터는 공용 상수 테스트로만 확인.
