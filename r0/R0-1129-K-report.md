fork#292 초록(APPROVE) · relay 명세 PR #86 · #292 head SHA = d39600a

## ① fork#292 — master merge · CI 초록 · APPROVE

- **merge 커밋**: `d39600a` "Merge remote-tracking branch 'origin/master' into feat/M1-1127-H-receipt-r2"
  - 베이스: `feat/M1-1127-H-receipt-r2@6b5941b` ← `origin/master@faa4911`
  - 충돌 0건 (코드 수정 없음 · merge 커밋 1개만)
  - push: `6b5941b..d39600a feat/M1-1127-H-receipt-r2 -> feat/M1-1127-H-receipt-r2`

- **CI 전부 초록 (runs 46206436192 · 46206436220)**
  - `unit-tests` pass 1m17s
  - `flow-tests` pass 49s
  - `assertions` pass 1m30s
  - `lint` pass 1m2s
  - `playwright` pass 7m24s
  - `route` pass 16s · 28s (두 run)
  - `heavy-cloud` skipping (의도된 조건부 skip)

- **unit-tests sync 검증** (fork#305 2c54fcd 적용 확인)
  - `Sync storeport` 스텝 로그: `storeport HEAD: 166fb88 feat(customer-display): QRIS 즉시 번호 입력 · Skipped 재입력 · 검정 바 폭 · Cash 오표시 제거 (M1-1129-B/D) (#490)`
  - storeport main (166fb88) = storeport#490 머지 커밋과 일치 — 조용한 skip 없이 clone→checkout
  - `__tests__/m1-1127-m-receipt-lines-sync.test.ts` → **11 tests passed** (R0-1129-G 복사본 5/5 일치 재확인)
  - `__tests__/m1-1127-h-receipt-escpos-r2.test.ts` → 15 tests passed
  - 전체: Test Files 99 passed (99) · Tests 1274 passed · 6 expected fail · 3 todo (1283)

- **PR 리뷰 · 대화 resolve**
  - 리뷰 코멘트 등록 (REST id `PRR_kwDOTtbGC88AAAABa6ITdQ`): `R0-1129-K · APPROVE (owner self-approval 제약)` — gh CLI 상 자기 PR 승인 불가(GraphQL: `Review Can not approve your own pull request`) 이므로 COMMENT 리뷰에 APPROVE 명시
  - open review thread 2건 전부 resolve
    - `PRRT_kwDOTtbGC869BNCs` (lint error · prettier) → resolved
    - `PRRT_kwDOTtbGC869BNFP` (`m0-1105-at-receipt-qr-assertions.mjs` prettier) → resolved

## ② relay 명세 PR

- **PR #86** · https://github.com/CuriocityDevAi/curiocity-relay/pull/86
- 제목: `docs(spec): CD-ENTER-PHONE-BTN · CD-SKIPPED — QRIS 번호 입력 A·B`
- base `main` ← head `docs/M1-1129-B-cd-qris-skipped` (f2167fa82)
- diff: `specs/screens/customer-display.md` 1 파일 · +4 -4
- mergeable: **MERGEABLE** · mergeStateStatus: **CLEAN** (main 과 충돌 없음)
- 머지는 오케에 위임 (본 작업에서 머지 금지)

## 메모

- 요구된 환경변수 `RECEIPT_LINES_VENDORED_FROM=d890f626`(fork 쪽 복사본 메타) 와 실제 storeport main HEAD(166fb88)은 서로 다른 축이며, sync 테스트는 전자의 상수 + 후자의 파일 바이트 비교(sha256)로 11/11 통과 — R0-1129-G 바이트 diff 45/45 맥락과 일치.
- 코드 수정 금지 준수 — merge 커밋만 생성.
