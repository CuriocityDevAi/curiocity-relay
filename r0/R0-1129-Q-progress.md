# R0-1129-Q · 진행 — PR #495 리뷰 (M0-1129-F/G · 손님 화면 점유 규칙 서버 P1)

- 대상: https://github.com/CuriocityDevAi/storeport/pull/495 · HEAD `9f974d5d` · base `origin/main` (현재 `60ef61a0`).
- 원장: `ledger/decision-cd-occupancy-20261129.md` (규칙 1~10) · `-addendum.md` (11·12) · `-k2k4.md` (13~15) · `plans/cd-occupancy-20261129.md`.
- 계약서: `docs/contracts/cd-sync-contract-v1.5.md` (PR 에 포함).

## 진행 상태

- [REQ] 1 (규칙 vs diff 대조) · 완료.
- [REQ] 2 (Kyu 14:25 시나리오 브랜치/master 비교) · 완료 — 두 트리 모두 단위 테스트 재현.
- [REQ] 3 (하위 호환) · 완료 — CD_OCCUPANCY_PAYMENT_GUARD 기본 off · migration 두 컬럼 nullable · down 복구 포함.
- [REQ] 4 (테스트 변경 감사) · 완료 — 삭제 5개 전부 원장 근거(규칙 12 PHONE_ENTRY_ABANDON_MS 삭제) · 설명 수정 1개(동작 등가).
- [REQ] 5 (리허설) · 완료 — PR 체크 "fork e2e-cd-pos 트리거" red = 러너 curl flake(코드 외). 실제 리허설 fork run 46236075873 (master + sha 9f974d5d) = SUCCESS · 8/8 passed.

## 판정(예정): APPROVE (조건 명시)

- 서버 P1 자체는 원장 15 규칙과 1:1. v1.5 계약서도 코드와 일치.
- Kyu 14:25 증상의 **완전 해소는 P3(POS UI 잠금) + P4(Sell 복귀 request-cd-release) 머지 이후** — P1 단독으로는 서버 응답(cd_occupant/payment_locked) 만 내려줄 뿐, POS 가 아직 UI 잠금을 안 함. P1 머지 자체는 안전.
- 상세 근거 · master/브랜치 거동 표 · 배포 즉시 체감 변화 · 리허설 로그 = 최종 리포트.

증거 경로:
- 브랜치 재현 unit spec: `r0/evidence/R0-1129-Q/kyu-1425-branch.unit.spec.ts` (9/9 pass).
- master 재현 unit spec: `r0/evidence/R0-1129-Q/kyu-1425-master.unit.spec.ts` (4/4 pass).
- 리허설 fork run: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46236075873 · SUCCESS 8/8.
