A 완료 · B 완료 — storeport PR #580 (https://github.com/CuriocityDevAi/storeport/pull/580) · 머지 안 함 · 무거운 CI 는 진행 중(결과 안 기다림)

**쉬운 말 결론**
1. 포인트를 "세금 빼고" 쌓는 것이 이제 코드의 기본값이다. 설정이 없는 새 환경에서도 32,000 주문은 320, 64,000 주문은 640 이 쌓인다.
2. 이미 저장된 설정과 이미 쌓인 포인트는 그대로다. 다만 **옛 코드로 한 번이라도 켰던 환경 중 Admin 에서 바꾼 적이 없는 곳은 "세금 포함"이 저장돼 있어 352 그대로**이고, Admin 에서 직접 바꿔야 한다.
3. Admin 주문 목록에서 `7` 이나 `#7` 을 치면 대기 번호 7 인 주문이 최근 것부터 나온다. 날짜도 같이 보인다.

막힌 것: 없음

## 대사표 — 적립 기준 값이 정해지는 순서

저장된 설정(`loyalty_settings` 표 · 매장별이 아니라 **브랜드 전체에 한 줄**) → 없으면 코드 기본값.
가능한 값은 둘: `paid_non_credit_pre_tax`(세금 빼고) · `paid_non_credit`(세금 포함).

| 자리 (`apps/commerce-core/src/`) | 하는 일 | 바뀐 것 |
| --- | --- | --- |
| `modules/loyalty_settings/service.ts:13` | 코드 기본값 **정본 한 곳** | 세금 포함 → **세금 빼고** |
| `modules/loyalty_settings/service.ts:109` | 설정 줄이 없으면 기본값으로 만들어 저장 | 위 값을 따라감 |
| `modules/loyalty_settings/service.ts:128-132` | 줄은 있는데 칸이 비면 기본값으로 채워 저장 | 위 값을 따라감 |
| `lib/loyalty/earn.ts:53` | 실제 적립 | 위 값을 따라감 |
| `lib/loyalty/snapshot-earn.ts:43` | 손님 화면 · POS 의 적립 예고 | 위 값을 따라감 |
| `api/admin/pos/loyalty/settings/simulate/route.ts:46-47` | Admin 시뮬레이션 | 위 값을 따라감 |
| `lib/loyalty/receipt-preview.ts` | 값을 받아 계산만 함 | 없음 |
| `lib/loyalty/recover-rule.ts:105` | 환불 회수 = 쌓인 포인트 × 환불액 ÷ 받은 돈. **적립 기준을 읽지 않는다** | 없음 (어긋날 수 없음) |
| `admin/lib/loyalty-api.ts:95` | 서버가 404 일 때 Admin 이 쓰는 예시 값 | 세금 포함 → 세금 빼고 |

Admin 화면은 서버가 채워 준 값을 보여 준다. 그래서 설정이 비어 있으면 전에는 "Paid (excl. store credit)", 이제는 "Paid pre-tax (excl. store credit)" 로 보인다.

## 설정이 비어 있을 수 있는 길

| 길 | 이 머지 뒤 |
| --- | --- |
| 새 DB (새 환경 · 시험 · CI) | 세금 빼고 (320) |
| 설정 줄은 있는데 적립 기준 칸만 빈 DB | 세금 빼고 (320) · 처음 읽을 때 그 값이 저장됨(원래 있던 동작) |
| 기존 DB 에 매장(지점)만 새로 추가 | 변화 없음 — 설정이 브랜드 공통이라 저장된 값을 쓴다 |
| 시드 스크립트 | 적립 설정을 넣는 시드는 없음 → 새 DB 와 같음 |
| ⚠️ **옛 코드로 한 번이라도 켰던 DB** 중 Admin 에서 안 바꾼 곳 | **세금 포함(352) 그대로** — 옛 기본값이 이미 저장돼 있고, 사람이 고른 값과 구별할 수 없다. 데이터는 고치지 않았다 → Admin 에서 바꿔야 한다 |

## 시험 결과 (전부 로컬 · 임시 DB · 실제 결제사 호출 없음)

| 명령 (`apps/commerce-core`) | 결과 |
| --- | --- |
| `bash scripts/it.sh m2-1213-z` (새 시험) | 5 통과 · exit 0 |
| `bash scripts/it.sh orders-list` (대기 번호 검색 포함) | 11 통과 · exit 0 |
| `bash scripts/it.sh m0-1212-i` (환불 회수) | 30 통과 · exit 0 |
| `link-earn` · `refund-recover` · `cd-pos-sync-v4-next-customer` · `customer-summary` · `loyalty-enabled-flag` | 7 · 6 · 4 · 5 · 1 통과 · exit 0 |
| 화면 시험 `npx playwright test --config playwright.smoke.config.ts -g "Screen 1"` | 3 통과 |
| `pnpm run check:pr` (lint · typecheck · 단위 1,108) | PASS 5 · FAIL 0 · exit 0 |
| `node scripts/feature-map-check.mjs --diff ...` | exit 0 |

| 경우 (새 시험 · 실제 라우트로 결제) | 포인트 |
| --- | --- |
| 세금 10% · 32,000 | 320 |
| 세금 10% · 64,000 | 640 |
| 위 주문에서 16,000 짜리 1개 반품 (17,600 돌려줌) | 480 |
| 세금 없는 매장 · 32,000 | 320 |
| store credit 10,000 을 섞은 32,000 | 220 |
| "세금 포함"이 저장된 매장 · 32,000 | 352 그대로 · 저장값도 그대로 |
| 적립 기준 칸만 빈 매장 · 32,000 | 320 |

로그: /private/tmp/claude-501/s/115458901436/scratchpad/it-*.log · check.log (이 맥의 임시 폴더라 재부팅하면 지워질 수 있음)

**고친 옛 시험**: 352 · 704 를 기대하던 시험은 리포에 없었다. 기본값에 기대던 시나리오 6개(`receipt-preview.unit.spec.ts` 스냅샷 12개)만 고쳤다.

| 시나리오 | 옛 → 새 | 이유 |
| --- | --- | --- |
| normal | 1,100 → 1,000 | 세금 10,000 이 빠짐 |
| credit_partial | 800 → 700 | 세금이 빠짐 |
| credit_full | 50 → 0 | 현금으로 낸 것이 세금 5,000 뿐 |
| credit_plus_qris | 1,150 → 1,000 | 세금이 빠짐 |
| partial_refund | 400 → 700 | 아래 이연 1 |
| preorder_dp | 1,100 → 2,000 | 아래 이연 2 |

스크린샷(검색 결과 1장): storeport `apps/commerce-core/e2e/screenshots/admin-smoke/01c-orders-queue-number.png` — PR 본문에도 있음. 시험용 화면이라 Admin 스타일이 빠져 있고, 서버 응답은 모의다.

## Kyu 가 Admin 에서 볼 것 (머지 · 배포 뒤)

1. **적립 기준**: 왼쪽 메뉴에서 POS Settings 의 Loyalty 화면을 연다 → "Current settings (read-only)" 칸의 **Earn base** 줄.
   - 정상: `Paid pre-tax (excl. store credit)`.
   - `Paid (excl. store credit)` 로 보이면 그 환경은 아직 세금 포함이다 → "Simulate" 에서 Earn base 를 pre-tax 로 바꾸고 저장한다.
2. **대기 번호 검색**: 왼쪽 메뉴 **Orders** → 오른쪽 위 검색창(흐린 글씨 "Phone, order # or queue # (#7)")에 `#7` 을 친다.
   - 정상: `#7 · PIM-...` 주문만 나오고 맨 위가 가장 최근 날짜다. 번호는 계산대를 열 때마다 1 부터라 여러 날의 #7 이 같이 나오는 것이 맞다.
   - `7` 만 치면 #7 주문이 먼저 나오고, 그 아래에 긴 번호나 전화번호에 7 이 든 주문도 나온다(원래 있던 검색).

## 기술 선택 (3줄)
- 선택지: `7` 검색 결과를 (가) 날짜순으로만 섞기 · (나) 대기 번호가 맞는 주문을 먼저.
- 채택: (나).
- 이유: 긴 번호 · 전화번호에 7 이 흔해서 섞으면 찾던 주문이 뒤 페이지로 밀린다.

파일 주인 목록에 없지만 함께 고친 것: `docs/plans/loyalty-phase1-plan.md`(기본값 설명이 옛 값이라 한 줄 정정 · 자동 서식으로 표 간격도 바뀜) · `docs/feature-map.yaml`(새 시험 등록 1줄).

## 미검증
- 개발 · 운영 DB 에 지금 어떤 값이 저장돼 있는지(접속 금지). Kyu 가 11-16 에 바꾼 환경 말고 다른 환경이 있으면 위 1번으로 확인이 필요하다.
- 실제 Admin(스타일 있는 화면)에서의 검색 모습.
- 무거운 CI 결과(리포트를 쓸 때 heavy-mac-pos · heavy-mac-cd 진행 중).
- store credit 으로 결제하는 라우트가 아직 없어, 해당 시험은 주문에 사용액을 직접 적어 계산만 확인했다.

## 이연 순증감: +1 (새로 미룸 2 − 끝낸 것 1)
끝낸 것: Admin 주문 목록에서 대기 번호로 못 찾던 것(M3-1213-P nit).
새로 미룬 것 — 둘 다 "세금 빼고"를 고른 매장에 이미 있던 동작이고, 이 PR 범위 밖이라 고치지 않았다:
1. Admin 시뮬레이션의 "Partial refund" 예시가 세금 빼고 기준일 때 환불액을 빼지 않고 보여 준다(400 이 아니라 700). 실제 환불 회수는 정상(640 → 480).
2. 선금(DP) 50% 주문은 세금 빼고 기준이면 **선금만 냈을 때 주문 전체 금액으로 적립**된다(세금 포함 기준은 낸 만큼만). 선금 주문을 받기 전에 Kyu 가 정할 일: 선금 때 전체로 쌓을지, 낸 만큼만 쌓을지.
