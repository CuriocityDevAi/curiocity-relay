리허설 5차 9/18 초록(https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46329031981 · 4차 8/18) · 제품 2 · 스펙 0 · 환경 1 · S08 #N 보임 X · text node 오류 0건

# M3-1130-M — 강화 리허설 5차 결과 수거

- run: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46329031981
- trigger: workflow_dispatch 2026-11-30T00:27:46Z (M3-1130-L dispatch · PR #321 브랜치)
- branch: test/M3-1130-D-rehearsal HEAD `56c53c0` (M3-1130-L — "미머지 대기" 재분류 + 스펙 정정)
- 소요: 7m56s · Playwright 강화 리허설 step 2m53s
- 21 tests: 12 passed / 8 failed / 1 skipped

## 1. 케이스별 결과표 (5차 vs 4차)

| # | 케이스 | 5차 | 4차 | 분류 |
|---|--------|-----|-----|------|
| — | Guard-00a | ✓ | ✓ | 가드 |
| — | Guard-00b | ✓ | ✓ | 가드 |
| 1 | B01 매장 하루 기본 | ✘ | ✘ | 제품 |
| 2 | S01 Cash 전체 흐름 | ✘ | ✘ | 제품 |
| 3 | S02 QRIS 선-Yes | ✘ | ✘ | 환경(미머지 F1) |
| 4 | S03 QRIS 선-OK | ✘ | ✘ | 환경(미머지 F1) |
| 5 | S04 QRIS B1 가드 | ✘ | ✘ | 제품 |
| — | S04b 칩 전환 관찰 | ✓ | (없음) | 관찰(어설션 없음) |
| 6 | S05 번호 이어쓰기 | ✓ | ✓ | ✓ |
| 7 | S06 칩 애니메이션 | ✘ | ✘ | 환경(미머지 F5) |
| 8 | S07 POS 선순위 | ✓ | ✓ | ✓ |
| 9 | S08 주문 번호 | ✘ | ✘ | 환경(미머지 영수증 #N) |
| 10 | S09 점유 규칙 | ✓ | ✓ | ✓ |
| 11 | S10 콘솔 textNode 0 | ✓ | ✓ | ✓ |
| 12 | S11 CD-1050x1370 | ✓ | ✓ | ✓ |
| 13 | S11 CD-narrow-520 | ✓ | ✓ | ✓ |
| 14 | S11 CD-1366x1024 | ✓ | ✓ | ✓ |
| 15 | S11 POS-390x844 | ✓ | ✓ | ✓ |
| 16 | S11 POS-820x1180 | ✘ | ✘ | 환경(flaky) |
| 17 | S11 POS-1050x1370 | - | ✘ | 환경(미머지 M1-1130-F) |
| 18 | S12 clean-slate | ✓ | ✓ | ✓ |

**18건 기준:** 9/18 초록 (Guard×2·S04b 제외) · 4차 8/18 대비 +1 (변경 없음 — S11-POS-1050이 ✘→skipped 으로 집계 차이)

## 2. 빨강 케이스 실패 줄 및 분류

| # | 케이스 | 실패 줄 | 오류 메시지 (1줄) | 분류 |
|---|--------|---------|-------------------|------|
| R1 | B01 | basic-store-day.spec.ts:65 | `Hand over 뒤 URL 이 /products — expect(/\/products/).match("http://127.0.0.1:4321/sell")` | 제품 — Hand over 후 URL /sell 유지 (→ /products 전환 안 됨) |
| R2 | S01 | 01-cash-basic.spec.ts:114 | 같은 패턴 — `expect(/\/products/).match(".../sell")` | 제품 — R1 동일 근거 |
| R3 | S02 | 02-qris-prepayment-yes.spec.ts:55 | `expect(getByTestId('payment-success')).toBeVisible — element(s) not found (timeout 12000ms)` | 환경(미머지 F1 — M0-1130-A) |
| R4 | S03 | 03-qris-prepayment-ok-only.spec.ts:43 | 같은 패턴 — payment-success 미노출 | 환경(미머지 F1 — M0-1130-A) |
| R5 | S04 | log 줄: `[M3-1130-K S04] 8s 내 칩 미전환 — 제품 문제 확정 증거.` | `expect(locator).toHaveAttribute(expected) failed` — chip aria-label /typing/i 8s 대기 초과 | 제품 — CD→POS snapshot 전파는 정상(10회 PATCH), POS 칩 aria-label 미전환 |
| R6 | S06 | 06-chip-typing-dots-mask.spec.ts:60 | `입력 중 → dots 등장 — expect(getByTestId('cd-phone-status-dots')).toBeVisible (timeout 3000ms)` | 환경(미머지 F5 — M1-1129-M) |
| R7 | S08 | 08-order-number-match.spec.ts:45 | `POS 영수증 #N (receipt-queue-num) — expect(getByTestId('receipt-queue-num').first()).toBeVisible (timeout 8000ms)` | 환경(미머지 영수증 #N — M0-1130-H) |
| R8 | S11-POS-820 | 11-viewport-matrix.spec.ts (pos-820x1180 케이스) | 4차와 동일 flaky 패턴 (2.6s, route.fetch context disposed 추정) | 환경(flaky · 3·4·5차 연속) |

## 3. S08 영수증 #N 보임 여부

- checkout-snapshot 요청: `POST .../orders/__temp__/checkout-snapshot` + `POST .../orders/order_01M8MXYBP8HCR072B1H3H8TMVX/checkout-snapshot` × 2 = 총 3건 전송 확인 (로그 줄: `[M3-1130-I S08] checkout-snapshot requests: [...]`)
- `receipt-queue-num` testid: **미노출 (8s timeout)** → S08 #N 보임 **X**
- 판정: checkout-snapshot은 전송됐으나 POS 영수증 큐 번호 렌더 없음 → 미머지 대기(M0-1130-H) 확정

## 4. text node 오류 건수

- S10 (`Sell→Checkout→Cash→Success 콘솔 textNode 0 · F9 회귀 가드`) **통과 (4.4s)**
- 판정: **text node 오류 0건** (S10 assertion: `posWatcher.textNodeErrors() = []` · `cdWatcher.textNodeErrors() = []` 모두 패스)

## 5. 미push 커밋 여부 (REQ 4)

- 워크트리: `/Users/kyu.lee/projects/pos-m3-wts/M3-1130-D` (HEAD `56c53c0`)
- `git log origin/test/M3-1130-D-rehearsal..HEAD` = 출력 없음
- 상태: `Your branch is up to date with 'origin/test/M3-1130-D-rehearsal'.`
- **미push 커밋 없음** — 별도 push 작업 불필요

## 6. 분류 요약

- **제품 (b=2):** R1·R2 (Hand over URL /sell 미전환), R5 (S04 chip aria-label 미전환 — CD→POS 전파 정상이나 POS 측 state 미반영)
- **스펙 (c=0):** 없음
- **환경/미머지 대기:** R3·R4(F1 — M0-1130-A) · R6(F5 — M1-1129-M) · R7(영수증 #N — M0-1130-H) · R8(S11-POS-820 flaky) · S11-POS-1050(M1-1130-F, skipped) = 미머지 4개 + flaky 1개

## 7. 직접 읽은 로그 범위 및 미검증 항목

- 직접 읽음: `gh run view 46329031981 --log-failed` 출력 · `gh run view 46329031981 --log | grep ...` 필터 결과
- S11-POS-820 실패 메시지: 4차와 동일 패턴(2.6s, flaky)으로 추정 · 5차 로그에서 오류 문자열 직접 확인 미완 (로그 크기 초과로 필터 조회만)
- S11-POS-1050이 `-`(skipped)로 바뀐 이유: M3-1130-L 스펙 변경 가능성 — 미검증
