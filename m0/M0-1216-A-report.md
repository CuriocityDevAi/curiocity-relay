M0-1216-A · storeport #584 · APPROVE · blocker 0 · nit 3 · 본 head 486ecaf · ci-summary 커밋=head · 전부 초록(heavy-cloud 건너뜀) · 요약 코멘트만 rehearsal "대기"로 멈춤

쉬운 말 결론:
1. 지난번 구멍(손님 화면이 있는 매장인데 화면 기록이 없는 주문에 PIN 없이 포인트가 쌓이거나 옮겨짐)은 막혔다. 같은 순서를 다시 돌리면 전에는 200, 지금은 모두 403 이다. 화면 짝을 끊은 뒤에도 403 이다.
2. 정상 손님(화면에 계속 떠 있는 주문 · 결제 전에 붙임 · 손님 화면이 없는 매장)은 전처럼 PIN 없이 된다. 가끔 빨강이던 시험은 12번 연달아 모두 초록이다.
3. M2 가 적은 남은 구멍(주문의 매장을 손님 화면 없는 매장으로 바꿔 적기)은 재현된다. 다만 Soopsok 매장은 PIM · PS 2곳뿐이라 nit 로 두었다. PS 에 손님 화면이 실제로 짝지어져 있는지는 운영 DB 에만 있어 미검증이다. 운영에서 한 번 확인이 필요하다.

막힘(판정 형식): GitHub 가 APPROVE 를 거절했다. 리뷰 계정과 PR 작성 계정이 같은 `CuriocityDevAi` 라서다(`Can not approve your own pull request`). 같은 판정(APPROVE)을 코멘트 리뷰로 냈다. 형식상 승인이 필요하면 다른 계정이 내야 한다. 이 리뷰를 판정으로 인정할지는 오케가 정한다.

## 링크
- PR 리뷰(판정 · 코멘트 리뷰 · commit 486ecaf): https://github.com/CuriocityDevAi/storeport/pull/584#pullrequestreview-6371322170
- 중간 결과 코멘트: https://github.com/CuriocityDevAi/storeport/pull/584#issuecomment-7770759911

## 1. blocker 닫힘 — 전(383e20d) / 후(486ecaf) · 같은 순서 시험 · 캐셔 로그인 · PIN 없음
| 순서 | 전 | 후 |
|---|---|---|
| ⓐ 계산대 번호 없이 결제 → A | 200 · A 320 | 403 manager_pin_required · 0 |
| ⓐ + 다른 손님이 화면을 쓰는 중 | 200 · 320 | 403 · 0 |
| ⓐ → A(PIN 없이) → B | 200 · B 320 | 403 · 0 |
| ⓐ → PIN 으로 A → PIN 없이 B 로 옮김 | 200 · A 0 / B 320 | 403 · A 320 그대로 |
| ⓑ 계산대를 닫은 동안 결제 → 열기 → A | 200 · 320 | 403 · 0 |
| 결제 뒤 화면 짝 끊음(revoke) → A | 200 · 320 | 403 · 0 |
| 화면 없는 매장 · 계산대 번호 없이 결제 → A | 200 | 200 (그대로) |
| 정상 · 떠난 적 없는 주문 / 결제 전에 붙임 | 200 / 200 | 200 / 200 |

판정 근거: `apps/commerce-core/src/lib/link-customer-order.ts:463-468`(recorded = 화면 기록 있음 또는 짝 있음) · `src/modules/register_session/service.ts:2177` `hasCustomerDisplay`. 짝 행이 있으면(또는 주문을 만든 뒤에 끊었으면) "있다"로 본다. 화면이 켜져 있는지는 보지 않으므로 잠깐 꺼진 화면도 "있다"이다. 짝 끊기는 soft delete 로 바뀌었다(`:2196`).

## 3. 가끔 빨강이던 시험
- `m0-1213-ah-reopened-pin.spec.ts:1644` 가 `expectPointsEventually`(`:200`)로 최대 15초 기다린 뒤 다시 `expect` 한다. 끝까지 안 쌓이면 실패하므로 "안 쌓임"을 통과로 치지 않는다.
- 그 시험만 12번 실행(매번 새 임시 DB): 12/12 exit 0
- 파일 전체: 112/112 exit 0

## 4. 남은 한계 — nit
| 순서(시험용 DB · 둘째 매장 = 화면 없음) | 전 | 후 |
|---|---|---|
| 매장 2곳 · 매장 안 적힘 · ⓐ → A | 200 | 403 |
| 캐셔가 metadata 매장을 화면 없는 매장으로 바꿈 → A | 200 | **200 · 320 (재현)** |
| 매장 2곳 둘 다 화면 · 매장을 둘째로 바꿈 → A | 200 | 403 |

- 입구: Medusa 코어 `POST /admin/orders/:id` · `POST /admin/draft-orders/:id` 의 metadata. 미들웨어(`src/api/middlewares.ts:185-193`)는 `pos_order_num` 만 지운다. 판정이 읽는 곳은 `src/lib/link-customer-order.ts:419` 이다.
- POS 평소 단추: POS 앱은 태블릿에 설정된 매장만 적는다(`agilo-medusa-pos-fork` `api/hooks/draft-orders.tsx:173-189` · `:1355`). 매장 목록 안에서만 고르므로, 모든 매장에 화면이 있으면 평소 단추로는 닿지 않는다.
- Soopsok 근거:
  - 코드 · 시드에는 "이 매장에 화면이 있다"는 설정이 없다. 짝은 운영 DB 의 `customer_display_device` 행으로만 정해진다.
  - 운영 dry-run(relay `queue/m0/M0-1125-J.md:12-13`)의 매장 목록은 1곳(`Soopsok Store (Jakarta)` → PIM)이었다. `src/scripts/setup-multi-store.ts` 가 PS 를 더해 2곳이 된다. 초기 시드의 `European Warehouse`(`src/migration-scripts/initial-data-seed.ts:130`)는 운영에 없었다.
  - 짝 여부의 근거는 원장 `ledger/decision-multi-store-20261124.md:12`("손님 화면 페어링 매장별 완료")뿐이다. 이 문장도 기능이 매장별로 된다는 뜻에 가까워 **미검증**이다.
- 후속 제안: 주문의 매장을 결제 때 고정하거나, 결제된 주문의 `metadata.stock_location_id` 변경을 막는다. 운영 확인: Admin 손님 화면 설정에서 PIM · PS 둘 다 짝지어져 있는지 본다.

## 5. CI (486ecaf · 12-16 확인)
| 체크 | 결과 |
|---|---|
| heavy-mac-pos | ✅ 39m10s |
| heavy-mac-cd | ✅ 1m35s |
| feature-map-check | ✅ |
| heavy-cloud | ⏭ 건너뜀 |
| changes-filter · route · markers-and-forbidden | ✅ |
| rehearsal-dispatch | ✅ · fork e2e-cd-pos 런 49201198078 ✅ |

ci-summary 코멘트의 커밋은 486ecaf 로 head 와 같다. 다만 02:49 UTC 에 멈춰 rehearsal 을 아직 "⏳ pending" 으로 보인다. 빨강은 없다.

## 6. PR 본문
판정표는 코드와 같다. relay #293 에 넣을 6번째 줄(기록 없는 주문 규칙)도 본문에 있다.

## nit
1. 남은 한계(위 4) · 후속 일감과 운영 확인 한 줄
2. 기록 없는 주문은 PIN 으로 붙여도 `no_display` 로 답하고 손님 화면 알림이 안 뜬다(main 의 동작 · 지난번 nit 2 그대로)
3. ci-summary 코멘트가 갱신되지 않고 멈춰 있다

## 돌린 것 (시험용 임시 DB · 가짜 Xendit · 운영/개발 DB 접근 없음)
| 명령 | 종료 | 합계 |
|---|---|---|
| jest `zz-m0-1216-a-probe.spec.ts -t OO` @486ecaf | 0 | 16 passed |
| 같은 재현 @383e20d | 0 | 16 passed |
| jest `m0-1213-ah-reopened-pin.spec.ts -t "③ 정상 · 나눠 내는 중 화면에서 내려갔어도…"` × 12 | 0 × 12 | 1 passed × 12 |
| jest `m0-1213-ah-reopened-pin.spec.ts` 전체 @486ecaf | 0 | 112 passed |
| 전체 실행 첫 시도 | 1 | 내 래퍼 스크립트 오류(bash 3.2 의 빈 배열)로 jest 가 시작도 안 됨 → 위 줄로 다시 돌림 |

로그 · 내 시험 파일 · 리뷰 본문: `/Users/kyu.lee/curiocity-live/review-evidence/M0-1216-A/`
미검증: 운영 DB 의 매장별 짝 상태 · 실제 아이패드/POS 앱 화면 · 실제 QRIS.
정리: 내 워크트리 2개와 임시 DB 를 지웠다. 코드 · 브랜치 변경은 없다.
이연 순증감: 새로 1(남은 한계 후속 일감 제안) − 끝낸 0 = +1
