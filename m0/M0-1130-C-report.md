storeport#506 통합 테스트 9건 추가 · 이중 적립 (a)(b)(c) O/O/O · CI 초록

# M0-1130-C — storeport#506 리뷰 2건 반영 · 최종

날짜: 2026-11-30
PR: https://github.com/CuriocityDevAi/storeport/pull/506
브랜치: feat/M0-1130-A-cd-earn-preconfirm → main
새 커밋: acf92e00 (131dd38f 위 · PR total = 2 commits)

---

## 1. 요약

R0-1130-B 리뷰 요청 2건 반영 — 새 PR 생성 없이 #506 브랜치에 1 커밋 추가.

- [REQ 1] 통합 테스트 9건 신규 (①②③ · Cash + QRIS 각각).
- [REQ 2] 이중 적립 방지 (a)(b)(c) 통합 테스트 신규.
- 실제 버그 발견 없음 — PR 수정 로직은 R0 확인대로 정확 · 재현 재확인 통과.
- 운영 환경 변수 · DB 변경 없음 · migration 없음 · 열린 PR #508/#509 파일 미건드림.

---

## 2. 신규 파일 (1개)

`apps/commerce-core/integration-tests/loyalty/m0-1130-c-preconfirm.integration.spec.ts` (+944 줄)

- medusaIntegrationTestRunner → 로컬 Postgres + 실 Medusa 컨테이너 + 실 event bus.
- Xendit 상류만 globalThis.fetch mock (api.xendit.co).
- feature-map.yaml 글로브 `integration-tests/loyalty/**` 로 자동 커버 (loyalty-store-credit).
- processes: [commerce-core.loyalty-store-credit, customer-display.cd-sync-flow].

---

## 3. 로컬 실행 로그 (직접 실행)

명령: `TEST_TYPE=integration:pos NODE_OPTIONS=--experimental-vm-modules npx jest --runInBand --forceExit --testPathPattern="/m0-1130-c-preconfirm\.integration\.spec"`

```
PASS integration-tests/loyalty/m0-1130-c-preconfirm.integration.spec.ts (17.674 s)
    M0-1130-C · 선-확정 earn 통합 + 이중 적립 방지
      ✓ Cash ① 선-확정 → 결제 → earned>0 · snapshot.receipt · 원장 일치 (1018 ms)
      ✓ Cash ② 결제 → 선-확정 → earned>0 (orchestrator confirm 경로) (1216 ms)
      ✓ Cash ③ 확정 없이 결제 후 Skip → earned=0 (791 ms)
      ✓ QRIS ① 선-확정 → QRIS 승인 → earned>0 (1049 ms)
      ✓ QRIS ② QRIS 승인 → 선-확정 → earned>0 (931 ms)
      ✓ QRIS ③ 확정 없이 QRIS 승인 후 Skip → earned=0 (1061 ms)
      ✓ (a) 선-확정 → 결제 후 payment.captured 재발화 → 1회만 적립 (999 ms)
      ✓ (b) 선-확정 → 결제(subscriber 적립) 후 /customer 재-confirm → 추가 적립 없음 (662 ms)
      ✓ (c) 결제 후 Re-enter 로 번호 변경 → 이전 번호 전액 회수 + 새 번호 1회 적립 (M0-1126-P 규칙 보존) (824 ms)

Test Suites: 1 passed, 1 total
Tests:       9 passed, 9 total
Time:        17.752 s
```

push 전 pre-push hook: commerce-core unit 80 suites · 950 tests pass ·
customer-display 20 files · 365 tests pass.

---

## 4. CI 결과 (gh pr checks 506 · acf92e00 기준)

| 잡 | 상태 | 소요 | 필수 |
|----|------|------|------|
| route | pass | 18s | ✔ |
| markers-and-forbidden | pass | 23s | ✔ |
| changes-filter | pass | 18s | ✔ |
| check | pass | 24s | — |
| heavy-mac-pos | pass | **15m17s** | ✔ |
| heavy-mac-cd | pass | 2m24s | ✔ |
| heavy-cloud | skipping | 0 | — (M2-1126-S zero-cloud policy) |
| fork e2e-cd-pos 트리거 | pass | 16s | — |

필수 검사 5건 모두 초록. heavy-mac-pos 는 글로브 자동 discovery 로 신규
`m0-1130-c-preconfirm.integration.spec.ts` 를 포함해 15m17s 로 통과 —
기존 pos+loyalty 스펙 셋트 + 신규 9 테스트 전체 green.

Actions URL:
- https://github.com/CuriocityDevAi/storeport/actions/runs/46297077453

---

## 5. [REQ 1] 커버 매핑

| 시나리오 | 설명 | 결제 수단 | earn 결과 (1%) | 검증 |
|---------|------|----------|---------|------|
| ① | link_phone → confirm → tender → subscriber | Cash | 500 | 원장 잔액 · snapshot.receipt.earned/new_balance 일치 |
| ② | tender → link_phone → confirm (orchestrator linkCustomerToOrder) | Cash | 400 | earn_triggered=true · 원장 잔액 |
| ③ | tender → start_entry → skip | Cash | 0 | snapshot.receipt.earned=0 · metadata.loyalty_earn.applied≠true |
| ① | link_phone → confirm → QRIS tender → `/hooks/payment/xendit` SUCCEEDED | QRIS | 550 | 원장 · receipt |
| ② | QRIS webhook → link_phone → confirm | QRIS | 450 | orchestrator earn_triggered=true |
| ③ | QRIS webhook → start_entry → skip | QRIS | 0 | receipt.earned=0 · applied≠true |

전제: `applyCustomerFlow` 는 실제 orchestrator 호출 (라이브러리 레벨) ·
tender · webhook · customer-flow 는 전부 HTTP 라우트 왕복.

---

## 6. [REQ 2] 이중 적립 방지 매핑

- (a) 선-확정 → 결제 → `loyaltyEarnOnPaidHandler` 수동 재호출 (같은 payment id):
  `pg_advisory_xact_lock('loyalty-earn:...') + metadata.loyalty_earn.applied`
  신선 재확인으로 idempotent no-op. credit tx `reference="order_earn"` 이
  1건만. 잔액 600 유지. **O**
- (b) 선-확정 → 결제(subscriber 적립 700) → `POST /admin/pos/orders/:id/customer`
  (같은 번호): `linkCustomerToOrder → earnForOrder` → `earn.idempotent=true ·
  earned=700` 반환. credit tx 1건만. **O**
- (c) 결제 후 (A 적립 800) → `POST /admin/pos/orders/:id/customer` 번호 B:
  M0-1126-P transfer 규칙 — A 잔액 0 으로 전액 회수 + B 로 1회 이전(800).
  B 의 credit tx `order_earn` 1건. **O**

---

## 7. 기술 선택지 · 채택 · 이유 (PR 본문 3줄 요약)

- 선택: 새 스펙 파일 분리 (`m0-1130-c-preconfirm.integration.spec.ts`).
- 기각 A — 기존 `link-earn.spec.ts` 확장: 범위가 subscriber 양쪽 가드 +
  Xendit webhook 경로까지 포함해 독립 파일이 리뷰 범위 명확.
- 기각 B — unit 보강만: R0 지적대로 `medusaIntegrationTestRunner` 실 event
  bus 재현 필요. PR 에 이미 있는 2 unit 스펙은 subscriber 함수 단독 호출만.

---

## 8. 범위 밖 · 보존 확인

- 포인트 정책(1%) · Re-enter 규칙(이전 번호 취소 + 새 번호 1회) · #499
  receipt 머지 — 보존.
- 운영 DB · 환경 변수 · fork 리포 수정 없음.
- migration 없음 — `gh pr diff 506 --name-only | grep -i migration` 결과 0.
- 과거 주문 포인트 보정 없음 (Kyu 결정 유지).
- Kyu 실기 폴더 `~/projects/agilo-fork-test` 미접근.
- 열린 PR #508 (`apps/customer-display/*`) · #509 (`apps/customer-display/*`)
  파일 범위와 이번 diff (`apps/commerce-core/integration-tests/loyalty/*`) 는
  겹치지 않음.
- R0 가 남긴 임시 `r0-1130b-preconfirm.temp.spec.ts` (주석 "임시 · 커밋 금지")
  는 커밋하지 않음 — untracked 유지.

---

## 9. 마감 사실

- 커밋: acf92e00 · 2026-11-30 01:44:59 +07:00
- 푸시: 2026-11-30 01:45 +07:00 → origin/feat/M0-1130-A-cd-earn-preconfirm
- CI 전체 완료: 2026-11-30 02:00 +07:00 전후 (heavy-mac-pos 15m17s)
- 머지 금지 (명시 규약 준수). PR 검토 상태는 R0 의 재검토 후 결정.
