# R0-1129-F · #491 APPROVE · #492 APPROVE

머지 방식: **#491 squash OK** (fork sync 테스트는 sha256 내용 비교 · GitHub raw 는 PR head ref 로 reachable).
`authorized` 위험 결론: **수용 가능 · 블로커 아님** — EOB 창 + refund 가드 선처리 + null/awaiting/pending not_paid 유지로 폭 제한.

---

## #491 — feat(receipt-lines): M1-1129-C partial_refund 전용 배너 라벨 분리 (@`d890f626`)

### 검증
- `pnpm --filter @storeport/receipt-lines test` → **47 passed (3 files)**: currency / parity / resolve-receipt-lines. parity 5종(sample · card · qris · refund · void) byte-equal 유지.
- partial_refund 전용 라벨 `*** PARTIAL REFUND ***` ⇄ fork 프린터 정본 `lib/printer/receipt-escpos.ts:131-132` (`receipt.kind === 'partial_refund' ? 'PARTIAL REFUND' : ...`) 와 **문구·위치 동일** — bold 가운데 정렬 + rule, `voidRefundHeader` 경로. 프린터 정본과 패리티 성립.
- parity baseline(docs/testing/receipt-escpos-printer-*.txt) 에 partial_refund 샘플은 아직 없음 — 새 코드패스 추가일 뿐 기존 5종 byte 변동 없음(=회귀 없음).
- CI (`d890f626`): ci / feature-map-check 모두 ✅.

### 머지 방식 (fork#292 VENDORED_FROM = `d890f626`)
**squash 머지 가능.** fork sync 테스트(`pos-m1/__tests__/m1-1127-m-receipt-lines-sync.test.ts`) 는 **파일 내용 sha256** 을 비교하며 SHA 가 main 에 존재해야 한다는 조건은 없다. 비교 소스 우선순위는:
1. 로컬 `../storeport/packages/receipt-lines/src/` (CI 가 unit-tests 전에 sync · SHA 와 무관).
2. GitHub raw `raw.githubusercontent.com/CuriocityDevAi/storeport/<SHA>/packages/receipt-lines/src/<file>` — GitHub 은 PR head ref(`refs/pull/491/head`) 로 reachable 한 SHA 는 squash 머지 후에도 유지되므로 raw fetch 성공.

따라서 머지 커밋이어야 할 이유 없음 — **squash OK**.

---

## #492 — fix(commerce-core): M0-1129-B QRIS Simulate 뒤 Ask again "Order not paid yet" (@`477a27d`)

### 검증
- `bash scripts/it.sh cd-pos-sync-v4` (apps/commerce-core) → **20 passed / 20**. 추가된 `M0-1129-B · subscriber race` describe 5개 + 기존 15개(기본 11 + M0-1127-P 4) 모두 녹색. pos-integration 전체 3/3.
- **revert red**: `service.ts` + `route.ts` 만 main 으로 되돌리고 테스트는 PR 로 두면 **4 fail / 16 pass**. 새 M0-1129-B 테스트 4개가 빨강(1개는 "pending null 분기 → not_paid 유지" 라서 main fallback 과 일치해 통과), **기존 M0-1127-L · M0-1127-P refund 가드 15개는 전부 녹색 유지** = 기존 테스트 완화·삭제 없음.
- CI(`477a27d`): feature-map-check ✅ · ci heavy-mac ⏳ 진행 중.

### `authorized` 위험 검토
라우트는 `payment_collection.status ∈ {completed, captured, partially_captured, authorized, partially_authorized}` **OR** `payments.captured_at` 가 있으면 `orderPaymentStatus = "captured"` 로 승격, 서비스는 `orderIsPaidByStatus = orderPsLower ∈ {captured, paid, authorized}` 로 `forceFromOrderStatus = true` 를 세운다. 즉 `authorized`-only 도 "결제 완료" 로 간주.

- 실무 전제: Kyu 11-29 04:56 스펙은 "POS 화면에 영수증이 이미 나와 있는데 '미결제' 토스트는 명백한 오류" — 영수증 mint 는 capture 후에만 돌므로 **일반 플로우에서 authorized-only 로 영수증이 나올 수 없음**.
- 가장자리: tenders 가 authorize 후 `capturePaymentWorkflow` 가 실패했는데 "non-fatal, session already authorized" 로그만 남기고 진행(route.ts:1234) — 이 경우 authorized 만 남은 주문에 phone-entry 재개 + 적립 창이 열릴 가능성은 있다.
- 폭 제한:
  1. `link_open_until` 이 EOB(기본 22:00 WIB · `computeLinkOpenUntil(now, null)`)로 묶임 — 다음 영업 전 소멸.
  2. refund 가드가 race 복구 **앞**으로 재배치됨 → `refunded / canceled / voided` 는 `paid_at` 유무와 무관하게 선거절 (테스트 `refund 가드가 race 복구보다 먼저` 로 보강).
  3. `null / "" / awaiting / pending` 은 기존 그대로 `not_paid` (테스트로 커버).

**결론: 수용 가능 · 블로커 아님.** 실기 케이스가 거의 100% capture 완료 상태라 노출면이 좁고, 가드 체인·EOB 창으로 2차 손해(미결제 적립)가 제한된다. 추가 안전장치가 필요하면 후속으로 `authorized` 조건을 빼거나 `payments.captured_at` 필수로 좁히면 됨.

### 리허설
PR head `477a27d` 의 `rehearsal-dispatch` run **46199228075** 는 **curl `--fail-with-body` 미지원 플래그로 사전 실패** → fork e2e-cd-pos 자체가 트리거되지 않음(코드 문제 아님 · dispatch 워크플로 측 curl 플래그 버그). 큐가 지시한 ID **`46199235509` 는 storeport · fork 양쪽 어디에도 없음(404)** — 오탈자로 보임.

### 기존 테스트 완화·삭제
없음 — `createTestOrder` import 추가와 새 describe 블록 삽입만 있고 기존 테스트 바디·expect 는 무변경.

---

## 코멘트
- #491: APPROVE 코멘트 작성 (self-review 제한으로 approve 상태 전환은 Kyu 측에서).
- #492: APPROVE 코멘트 작성.
- 라인 코멘트 없음 — 리뷰 dialog(prior reviews/line comments) 자체가 비어 있어 resolve 대상 없음.
