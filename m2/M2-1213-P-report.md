**고쳤다. 포인트를 못 받던 기존 손님 12가지 경우가 모두 0 → 320 이 됐고, 화면도 적립이 있을 때만 "Points earned!" 라고 한다. storeport PR #572 (#564 머지 뒤에 머지).**

## 쉬운 말 결론
1. 캐셔가 POS 에서 만든 손님이나 번호만 연결해 둔 손님도 이제 손님 화면에서 "저예요"를 누르면 포인트를 받는다. 세 번 오면 320 → 640 → 960 이다.
2. 손님을 주문에 붙이다 실패하면 더는 "확인됨"으로 남지 않는다. 잠깐의 오류면 "Is this you?" 로 돌아가고, 다시 누르면 320 이 쌓인다.
3. 고치다가 **다른 원인 하나를 더 찾았다(이번에 안 고침)**: 주문을 만든 지 10분이 넘고 결제까지 끝난 뒤에 "저예요"를 누르면 처음 온 손님이라도 0 이다. 이제 화면이 거짓말은 하지 않지만 포인트는 못 받는다.

## Kyu 에게 물을 것
1. **"번호를 확인했는데 적립이 0 이면 손님 화면에 무엇을 보여 줄까요?"** 명세에 없는 경우다. 지금은 새 문구를 만들지 않고 이미 있는 **"Payment complete"** 를 5초 보여 준 뒤 감사합니다 → Welcome 으로 간다. 권장: 이대로 둔다.
2. **"주문을 만든 지 10분이 넘으면 손님이 직접 확인해도 매니저 PIN 없이는 적립이 안 됩니다. 손님 본인이 확인한 경우는 풀어 줄까요?"** 권장: 예. 같은 주문의 연결 가능 시간(`link_open_until`)이 이미 따로 막고 있다.
3. **"그동안 못 받은 포인트를 채워 줄까요?"** 먼저 매장 DB 에서 아래 조회문으로 몇 명인지 세고 정하면 된다. 이번에는 세지도 채우지도 않았다.

## 조합 표 — Rp 32,000 주문 (정상 = 320)
값은 적립된 포인트다. 고치기 전 코드와 고친 코드에 같은 시험을 돌렸다.

| 손님 | 현금 · 결제 전 확인 | 현금 · 결제 뒤 | QRIS · 결제 전 | QRIS · 결제 뒤 |
|---|---|---|---|---|
| 시드 손님 (번호만 있음) | 0 → **320** | 0 → **320** | 0 → **320** | 0 → **320** |
| 캐셔가 동의 없이 연결했던 손님 | 0 → **320** | 0 → **320** | 0 → **320** | 0 → **320** |
| POS "새 손님"으로 만든 손님 | 0 → **320** | 0 → **320** | 0 → **320** | 0 → **320** |

캐셔가 동의를 받아 이런 손님을 연결(API): **500 → 200 · 320**. 손님의 이름과 다른 기록은 그대로다.

## 정확히 한 번
| 경우 | 결과 |
|---|---|
| 같은 손님이 세 번 옴 | 320 → 640 → 960 |
| 확인을 동시에 두 번 + 뒤에 다시 + 같은 번호 재입력 | 320 |
| 나눠 내는 결제 (Rp 64,000 · 반반) | 640 |
| 위 주문에서 Rp 16,000 환불 | 480 |
| #564 의 표 (캐셔가 붙인 손님) | 34개 시험 그대로 통과 |
| #571 의 동시 12건 | 통과 (현금 12건 동시 · 같은 주문 12번 겹침 포함) |

아래 두 줄(#564 · #571)과 환불 회수(#557 · #560) · 분할(#562) 시험은 **#564 + 이번 수정 + main `51a5377` 을 합친 상태**에서 돌렸다.

## ② 실패를 어떻게 다루나 — 선택 3줄
- 선택지: A 상태를 되돌린다 / B "확인됨"으로 두고 실패 표시를 따로 저장한다.
- 채택: **A**. 잠깐의 오류(5xx)는 "Is this you?"(`confirming`)로, 다시 눌러도 안 되는 실패(연결 시간 지남 · PIN 필요)는 `unconfirmed` 로.
- 이유: "저예요"는 `confirming` 에서만 받으므로 B 는 다시 누를 수 없다. A 는 DB 변경이 없고 #564 가 넘기는 `customer_confirmed` 도 그대로다.

같은 주문에서 다시 누르면 복구된다: 결제 전 · 결제 뒤 모두 320 확인. 서버 로그에는 주문 번호와 이유만 남고 전화번호는 가려진다(시험으로 확인).

## ③ 화면
명세를 찾아본 결과: relay `specs/screens/customer-display.md:39` 는 "confirmed + paid → 적립 완료 패널"만, `specs/domain/loyalty-points.md:61` 은 "Point earned 의 전제조건은 결제 성공 + 손님 확인"만 적고 있다. 취소 · 전액 환불이면 적립 0 이라는 규칙은 있지만(`loyalty-points.md:165`) **그때의 화면은 없다 → 명세 공백.**

| | 전 | 후 |
|---|---|---|
| 적립 값 0 | `before-earn-zero.png` "Points earned!" | `after-earn-zero.png` "Payment complete" |
| 적립 값 없음 | `before-no-earn-field.png` "Points earned!" | `after-no-earn-field.png` "Payment complete" |

폴더: `/Users/kyu.lee/.hub-runner/sim-replay/M2-1213-P/`. 서버 응답을 흉내 낸 실제 브라우저 화면이다. 적립이 있으면 "Points earned! +Rp" 가 그대로 나온다. 적립이 꺼진 매장에서 이 화면과 번호 입력이 안 뜨는 것도 그대로다(`m1-1212-n-loyalty-off` 통과).

## 못 받은 손님을 세는 조회문 (실행하지 않음 · 문법도 돌려 보지 않음)
개발 서버에는 매장 데이터가 없어 **실제 매장 DB 에서만 의미가 있다.**

"확인했는데 적립 0" = 손님 화면이 확인됨 + 결제됨인데, 그 주문의 적립 기록(`earn:<주문>`)이 없고 취소 · 환불된 주문이 아닌 것.

```sql
WITH s AS (
  SELECT DISTINCT ON (order_id) order_id, customer_phone, grand_total, paid_at
    FROM order_snapshot
   WHERE order_id IS NOT NULL AND deleted_at IS NULL
   ORDER BY order_id, created_at DESC, id DESC
), missed AS (
  SELECT s.*, (c.metadata->>'loyalty_consent') IS DISTINCT FROM 'true' AS no_consent
    FROM s
    JOIN order_snapshot f ON f.order_id = s.order_id AND f.deleted_at IS NULL
                         AND f.customer_flow_state = 'confirmed'
    JOIN "order" o ON o.id = s.order_id AND o.canceled_at IS NULL
    LEFT JOIN customer c ON c.metadata->>'phone_e164' = s.customer_phone
                        AND c.deleted_at IS NULL
   WHERE s.paid_at >= '2026-11-15' AND s.customer_phone IS NOT NULL
     AND o.metadata->'loyalty_recover' IS NULL
     AND NOT EXISTS (SELECT 1 FROM store_credit_account_transaction t
                      WHERE t.reference_id = 'earn:' || s.order_id
                        AND t.deleted_at IS NULL)
)
SELECT no_consent,
       count(DISTINCT customer_phone) AS customers,
       count(DISTINCT order_id)       AS orders
  FROM missed GROUP BY no_consent;
```

- `no_consent = true` 가 이번 버그, `false` 는 10분 초과 등 다른 원인일 가능성이 크다.
- 더 많이 셀 수 있는 것: 적립이 꺼져 있던 기간의 주문 · 적립 대상 금액이 0 인 주문 · 회수할 적립이 없던 환불 주문. 켜고 끈 날짜로 기간을 좁혀야 한다.
- 덜 셀 수 있는 것: 나중에 다시 입력해 화면 상태가 바뀐 주문.

## 이번에 찾았지만 고치지 않은 것
1. **10분 규칙** — `link-customer-order.ts` 의 `isLate`: 결제 완료 + 주문 생성 10분 초과면 403(매니저 PIN 필요). 손님 화면은 PIN 을 낼 수 없어 항상 0 이다. 시험으로 재현했고, 시험은 지금 동작(0 · `unconfirmed`)을 적어 둔 것이라 Kyu 답이 "예"면 같이 바꿔야 한다.
2. **`unconfirmed` 화면 문구** — 기존 화면이 "Phone entry skipped · No loyalty points will be added" 라고 한다. 포인트가 없다는 말은 맞지만 손님은 건너뛴 적이 없다. 그 화면의 번호 입력 버튼도 이 상태에서는 서버가 거절한다(코드로 읽음).
3. **A 의 포인트를 B 로 옮기다 회수가 실패한 경우** — 화면에 A 의 "+Rp 320" 이 B 에게 보일 수 있다(코드로 읽음 · 드묾 · 재현 안 함).
4. **`scripts/backfill-phone-customer-name.ts:57`** — 같은 잘못된 호출. 파일 주인 범위 밖이라 두었다.

## #564 · main 과의 관계
- `M1-1213-E`(`39061c9`)와 main(`51a5377`)은 **충돌 없이 합쳐진다.** 이번 브랜치 끝(`8b902e2`)도 main 과 충돌 없음.
- #572 의 base 는 `M1-1213-E`. #564 가 squash 되면 `git rebase --onto origin/main 39061c9` → base main → 닫았다 열기. CI 가 취소돼 있으면 다시 돌린다.
- #564 브랜치에는 커밋하지 않았다. 리포트 시점에 #564 는 아직 열려 있다.
- 이 시점에 #572 에 보이는 CI 는 "fork e2e-cd-pos 트리거" 하나(대기 중)뿐이다. 전체 CI 초록은 base 를 main 으로 바꾼 뒤 확인해야 한다.

## 실행 기록
| 명령 | 결과 |
|---|---|
| `bash scripts/it.sh m2-1213-p` (고치기 전 코드) | 10개 중 **10 실패** |
| 같은 명령 (고친 뒤) | 10 통과 → 10분 초과 시험을 더해 11 통과 · exit 0 |
| `it.sh` 회귀 (main 과 합친 상태): m1-1213-e · m1-1213-b · m0-1213-d · m0-1212 · refund-recover · phone-entry-and-earn-pool · loyalty-off · preconfirm · customer-link · link-earn · customer-display-link · cd-occupancy | 전부 exit 0 · 실패 0 |
| Playwright (적립 0 화면) 고치기 전 / 뒤 | 2 실패 / 통과 |
| Playwright 손님 화면 관련 파일 | 52 통과 |
| `pnpm run check:pr` | **exit 1** — PASS 4(lint · typecheck · 단위 1072 + 677 등) · FAIL 1 = "origin/main 뒤처짐"(#564 위에 쌓아서) |

처음 빨강에서 POS "새 손님" 쪽 2개는 시험 코드 실수(201 응답을 오류로 봄)로 실패했다. 고친 뒤 빨강을 다시 돌려 버그 때문에 0 인 것을 확인했다.

## 미검증
- 실제 POS + 손님 화면 + 서버를 이어서 걷기. 서버는 API 시험, 화면은 흉내 낸 응답으로 따로 확인했다.
- 진짜 Xendit 결제(대역 사용) · 카드 결제 · iPad 실기.
- 매장에서 실제로 몇 명이 못 받았는지 (DB 접속 금지).
- 10분 초과 시험은 고치기 전 코드로는 돌리지 않았다.

## 이연 순증감
**+3** = 새로 미룬 것 4(위 "고치지 않은 것" 1~4) − 끝낸 것 1(M2-1213-O 의 "(1) 고치는 일감")
