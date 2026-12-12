M0-1212-F · metadata 합쳐 쓰기 10곳 · 경쟁 테스트 4/4 · 실측 유실 전 6/80 → 후 0/80 · storeport PR #553 · CI 초록

막힌 것: 손님 저장 1곳(`link-customer-order.ts:572`)이 아직 주문 정보를 통째로 저장합니다. 일감이 이 파일을 "판정 1곳"으로 한정해 고치지 않았습니다. 풀 사람 = 오케(범위 승인). 고치는 양은 몇 줄입니다.

## 쉬운 말 결론
1. 결제와 적립이 서로의 기록을 지우던 문제를 고쳤습니다. 같은 조건 80건에서 영수증 번호 유실이 6건 → 0건, 손님에게 안 간 포인트가 1건 → 0건입니다.
2. 이미 영수증 번호가 지워진 주문도 번호를 확인하면 포인트가 들어갑니다. 결제가 진행되는 도중에 확인해도 빠지지 않습니다(30건 중 누락 3 → 0).
3. 다만 결제와 확인이 정확히 겹치면 영수증 번호는 아직 지워질 수 있습니다. 실측에서는 0/30 이었지만, 저장 시간을 일부러 늘린 시험에서는 5/30 이었습니다. 포인트는 이때도 정상입니다.

## 한 일
- PR: https://github.com/CuriocityDevAi/storeport/pull/553 (`f156417` · 머지 안 함)
- 공용 함수 `apps/commerce-core/src/lib/order-metadata/patch-order-metadata.ts`: 바뀐 키만 DB 한 문장으로 합침 · 키 삭제 지원
- 결제 완료 판정: `receipt_no` 만 보던 것을 영수증 행 · 결제 상태도 보게 함. 손님 저장 뒤 한 번 더 판정
- 추가한 안전장치: 장부에 이 주문의 적립이 있는데 표시가 없거나 다른 계좌 것이면 다시 적립하지 않음. 수정 전에는 표시만 지워진 주문을 같은 번호로 다시 확인하면 두 번 적립됐습니다(테스트로 확인)
- `docs/feature-map.yaml` 에 새 폴더 등록

## 실측 (새 시험 DB 2개 · 적립 1% · Rp 32,000)
| 순서 | 건수 | 유실(영수증 번호) 전 → 후 | 적립 표시 유실 전 → 후 | 손님 미적립·미이전 전 → 후 |
|---|---|---|---|---|
| 결제 → 확인 · 현금 | 20 | 1 → 0 | 0 → 0 | 1 → 0 |
| 결제 → 확인 · QR | 20 | 0 → 0 | 0 → 0 | 0 → 0 |
| 확인 → 결제 · 현금 | 20 | 5 → 0 | 0 → 0 | 0 → 0 |
| 확인 → 결제 · QR | 20 | 0 → 0 | 0 → 0 | 0 → 0 |
| **합계** | **80** | **6 → 0** | **0 → 0** | **1 → 0** |
| (추가) 결제 진행 중 확인 · 현금 | 30 | 2 → 0 | – | 3 → 0 |

- 전 = `062e467`(main) · 후 = `b5c7235`. 그 뒤 커밋 2개는 `earn.ts` 의 import 줄만 바꿨습니다.
- 적립 표시 유실은 이번 실측에서 전에도 안 나왔습니다(진단 때는 2/40). 감소 근거는 아래 경쟁 테스트뿐입니다.
- QR 은 가짜 Xendit 으로 돌렸습니다. 실제 Xendit 타이밍은 **미검증**.

## 경쟁 테스트
`integration-tests/loyalty/m0-1212-f-metadata-race.spec.ts` · 시험 DB 트리거로 저장 시간을 늘려 실제로 겹치게 함.

| 테스트 | 수정 후 | 수정 전 코드 |
|---|---|---|
| ① 저장 ↔ 적립 동시 20회 → 둘 다 남음 | 통과 | 실패 |
| ② 확인 → 결제 40회(현금 20 · QR 20) → 유실 0 | 통과 | 실패 (현금 20/20 에서 적립 표시 유실) |
| ③ 결제 진행 중 확인 30회 → 중복·누락 없음 | 통과 | 실패 (26/30) |
| ④ QR 웹훅 중복(동시 3 + 늦은 1) 10회 → 영수증 1장 | 통과 | **통과** |
| 번호가 지워진 주문 → 확인 시 적립 | 통과 | 실패 |
| 표시만 지워진 주문 재확인 → 중복 적립 없음 | 통과 | 실패 |
| 공용 함수 동작 | 통과 | 통과 (새 함수 자체 시험) |

- ① 은 영수증 저장 자리에 공용 함수를 직접 불러 적립과 겹칩니다. 결제 라우트 전체로 겹치는 것은 ②③④ 입니다.
- ③ 은 포인트만 단언합니다. 영수증 번호는 위 "막힌 것" 때문에 단언하지 않았습니다.
- ④ 는 기존 중복 방지가 이미 막던 경우라 수정 전에도 통과합니다. 그 방지 코드를 일부러 끄니 영수증 3장으로 실패해, 테스트가 진짜임은 확인했습니다.

## 저장 지점 전수 표 (`updateOrders(` + metadata · `apps/commerce-core/src`)
**바꾼 곳 10**

| 파일 | 줄 | 쓰는 키 |
|---|---|---|
| `lib/loyalty/earn.ts` | 281 · 365 부근 | loyalty_earn |
| `api/admin/pos/orders/[id]/tenders/route.ts` | 1173 · 1372 | pos_order_num |
| 같은 파일 | 1489 | tenders |
| 같은 파일 | 1760 | receipt_id · receipt_no |
| `api/hooks/payment/xendit/route.ts` | 607 · 804 · 973 · 1134 | tenders · receipt_id/no · late_paid_alerts · returns/dup_refund_alerts |

**안 바꾼 곳 (일감 범위 밖 · 아직 통째로 저장)**

| 파일:줄 | 언제 | 결제·적립과 겹칠 가능성 |
|---|---|---|
| `lib/link-customer-order.ts:572` | 번호 확인 | **있음 · 시험으로 재현(5/30 · 2회 반복)** |
| `tenders/route.ts:699` · `880` · `1088` | 결제 시작 · 세금 줄 실패 · QR 대기 등록 | 분할 결제에서 앞 결제의 적립과 겹칠 수 있음(추정) |
| `orders/[id]/tender-status-utils.ts:56` · `qris-cancel/route.ts:343` · `workflows/pos-void/steps.ts:277` | QR 취소·만료 | QR 취소와 결제 완료가 겹칠 때(추정) |
| `workflows/pos-fulfill/steps/update-metadata.ts:125,145,182` · `record-handover-at.ts:64,84` | 인도 | 결제 직후 인도할 때(추정) |
| `register-sessions/[id]/pos-complete/route.ts:301` · `fulfill/route.ts:115` | 예전 결제·인도 경로 | 확인 안 함 |
| `subscribers/register-session-order-attribution.ts:46` | 주문 생성·변경 이벤트 | 레지스터 번호가 이미 있으면 저장 안 함 |
| `lib/loyalty/recover.ts:288` · `orders/[id]/void/route.ts:676` · `return/route.ts:417` · `refund-retry/route.ts:848` · `pos-refund/steps/persist-refund-metadata.ts:99` · `pos-return/steps/execute-refunds.ts:201` · `persist-returns.ts:107` | 취소·환불·반품·회수 | 결제와는 낮음 · 서로는 가능(추정) |
| `maintenance/repair-stuck-fulfillments/route.ts:249` | 수동 정비 | 낮음 |

## 이 방식으로 안 풀리는 곳 (고치지 않음)
배열·묶음을 읽어서 고친 뒤 통째로 다시 쓰는 값은 동시 수정 때 한쪽 항목이 빠질 수 있습니다.
- `tenders[]` (결제 라우트 · 웹훅 · QR 취소) · `late_paid_alerts[]` · `qris_cancellations[]`
- `returns[]` · `dup_refund_alerts[]` (한 서버 안에서만 줄 세움)
- `loyalty_recover.entries[]` · `loyalty_transfer.entries[]` · `fulfillment` · `preorder` · `delivery`

## #552 와의 관계
- 충돌 없이 합쳐지고, 합친 코드로 typecheck · #552 테스트 13/13 · 이 PR 7/7 · link-earn 7/7 통과(로컬 합본 · push 안 함).
- 처음에는 제가 지운 import 한 줄 때문에 충돌 표시 없이 합쳐진 뒤 적립이 멈췄습니다. 그 줄을 되살려 해결했습니다.

## 이미 유실된 주문 복구 (초안 · 실행 안 함 · Kyu 확인 필요)
문법과 결과는 가짜 표 4건으로만 확인했습니다. 운영 대상 건수는 **미검증**(DB 접속 금지).
```sql
-- 1) 대상 세기 (SELECT 만)
SELECT count(DISTINCT o.id) AS lost_orders
  FROM "order" o
  JOIN receipt r ON r.order_id = o.id AND r.kind IN ('sale','balance') AND r.deleted_at IS NULL
 WHERE o.deleted_at IS NULL
   AND (o.metadata->>'receipt_no' IS NULL OR o.metadata->>'receipt_id' IS NULL);

-- 2) 복구: UPDATE 건수가 1) 과 같으면 COMMIT, 아니면 ROLLBACK
BEGIN;
UPDATE "order" o
   SET metadata = COALESCE(o.metadata, '{}'::jsonb)
                  || jsonb_build_object('receipt_id', r.id, 'receipt_no', r.receipt_no),
       updated_at = now()
  FROM (SELECT DISTINCT ON (order_id) order_id, id, receipt_no
          FROM receipt
         WHERE kind IN ('sale','balance') AND deleted_at IS NULL
         ORDER BY order_id, issued_at DESC) r
 WHERE r.order_id = o.id AND o.deleted_at IS NULL
   AND (o.metadata->>'receipt_no' IS NULL OR o.metadata->>'receipt_id' IS NULL);

-- 3) 적립 표시만 지워진 주문 세기 (SELECT 만)
SELECT count(DISTINCT o.id) AS lost_earn_flag
  FROM "order" o
  JOIN store_credit_account_transaction t
    ON t.reference_id = 'earn:' || o.id AND t.deleted_at IS NULL
 WHERE o.deleted_at IS NULL AND COALESCE(o.metadata->'loyalty_earn'->>'applied','') <> 'true';
```
- 이 복구는 영수증 연결만 되살립니다. 게스트에 남은 포인트는 옮기지 않습니다.

## 실행 기록
| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `bash scripts/it.sh m0-1212-f` (수정 후) | 0 | 7/7 |
| 같은 명령 (소스 4개만 main 으로) | 1 | 5 실패 / 2 통과 |
| 같은 명령 (웹훅 중복 방지 끔) | 1 | ②④ 실패 |
| `bash scripts/it.sh` 기존 관련 묶음 14개(적립·환불·QR·결제·손님 화면) | 모두 0 | 실패 0 |
| `pnpm run check:pr` | 0 | PASS 5 · FAIL 0 · 단위 991 통과 · 1 건너뜀 |
| 실측 `repro.py` (8096 전 · 8093 후) | 기록 안 함 | 각 110건 · 오류 0 |
| PR CI | – | 필수 검사 모두 통과 (heavy-mac-pos 18분 44초) |

- 로그: `~/.hub-runner/logs/m0-1212-f/` (실측 `run-old.log` · `run-new.log`)
- 시험 서버 2개와 시험 DB 정리 확인. 다른 허브 서버는 건드리지 않음. worktree `~/curiocity-live/storeport-wts/M0-1212-F` 는 후속용으로 남김.
- 첫 커밋(`b5c7235`)의 processes 값이 `commerce-core.loyalty` 로 잘못 적혔습니다. 이후 커밋과 PR 본문은 `commerce-core.loyalty-store-credit` 입니다.

## 미검증
- 실제 Xendit 결제 · POS/손님 화면 실제 UI · 운영 DB 유실 건수
- Kyu 배포 뒤 확인: 같은 번호로 연속 결제 5번 → 매번 +320, 주문 상세에 영수증이 항상 보임

## 선택 기록
- 선택지: (A) DB 에서 합쳐 쓰기 (B) 주문 단위 잠금 (C) 별도 컬럼
- 채택: A + 판정 보강
- 이유: 잠금은 한 곳만 빠져도 재발하고, 컬럼은 마이그레이션이 필요합니다.

## 이연 순증감
새로 미룸 1 (나머지 저장 지점 전환 · `link-customer-order.ts:572` 먼저) − 끝낸 미룬 것 2 (K 의 A+C 구현 · R0 nit 2 경쟁 테스트) = **−1**
