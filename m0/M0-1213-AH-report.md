M0-1213-AH · 착지 · storeport PR #584 · head 50682ebfa724253c7a23c8fdffab99575e0dc02c

**쉬운 말 결론**
1. 손님 화면을 한 번 떠난 주문은 `Ask again` 이나 `Phone entry` 로 다시 띄워도 매니저 PIN 없이는 포인트가 안 쌓인다. 다시 띄우는 것 자체는 그대로 된다.
2. 예약 주문은 선금 뒤 다시 열어 손님 화면에 떠 있으면 PIN 없이 붙는다. 단, 주문을 만든 지 10분 안이고 **Hand over 를 누르지 않은 주문**만 해당한다(아래 "Kyu 결정 거리").
3. PIN 을 넣어 쌓으면 손님 화면에 누구 앞으로 몇 포인트가 쌓였는지 보인다. POS 앱의 안내 문구 등 3곳은 다음 일감에서 고쳐야 한다.

- 명세서는 relay 저장소에 있어 별도 PR 이다: curiocity-relay #293(문서만 · #584 뒤에 머지).
- 무거운 CI 는 기다리지 않았다. 22:44 에 가벼운 검사도 대기 중이었다.
- PR 은 시작 약 20분 뒤에 열었다(15분 목표를 넘김).

## 대사표 (줄 번호는 고치기 전 main `20ad755` · `apps/commerce-core/src/`)

| 무엇 | 어디 | 내용 |
|---|---|---|
| "떠남"이 남는 곳 | `modules/register_session/lifecycle.ts:195` | 화면 기록의 `cd_released_at` 또는 `expired` |
| A 의 까닭 | `modules/register_session/service.ts:1638` · `:1642` | `phone-entry` 가 다시 띄우면서 두 표시를 모두 지운다 |
| A 의 까닭(다른 길) | `service.ts:1326` | `ask-phone-on-display` 도 `expired` 를 지운다 |
| B 의 까닭 | `lib/link-customer-order.ts:401` · `lifecycle.ts:207` | 선금 시각을 마지막 결제로 본다. 그래서 다시 연 기록을 버리고 선금 때의 떠난 기록으로 판단한다 |

고침: 떠난 주문을 다시 띄우면 `order_snapshot.left_display_at` 에 시각을 남긴다. **DB 열 1개가 추가된다**(빈 값 허용 · 배포 때 마이그레이션 필요). 배포 전에 이미 다시 띄워 둔 주문에는 적용되지 않는다.

## 시험

R0-1213-AW 의 네 줄을 통합 시험으로 재현했다.

| 순서 | 전 | 후 |
|---|---|---|
| 초기화 → `Ask again` → 손님 입력 → POS `That's me` | 200 · 320 | `manager_pin_required` · 0 |
| Hand over → `Phone entry` → 손님 입력 · 확인 | 200 · 320 | 거절(`link_failed`) · 0 |
| 10분을 넘긴 주문을 다시 띄움 | 거절 · 0 | 그대로 |
| 새 장바구니가 시작됨 → 다시 띄우기 | `new_cart_started` · 0 | 그대로 |

| 명령 (`apps/commerce-core` 에서) | 결과 |
|---|---|
| `bash scripts/it.sh m0-1213-ah` — 고치기 전(그때 19개) | 9 실패 · 10 통과 · exit 1 |
| 같은 명령 — 고친 뒤 | 25/25 · exit 0 |
| `m3-1213-q`(#579 · 정상 손님 8가지 포함) | 46/46 · exit 0 |
| `m1-1213-q` · `m1-1213-e` · `m2-1213-p` · `phone-entry-and-earn-pool` | 28 · 34 · 11 · 14 · 모두 exit 0 |
| `cd-pos-sync-v4` 로 시작하는 파일들 · `cd-occupancy-server` · `link-earn` · `post-pay-link-balance` · `m1-1213-b` | 27 · 15 · 7 · 2 · 4 · 모두 exit 0 |
| `npm run check:pr` | PASS=5 FAIL=0 · exit 0 |

- 새 시험 파일: `integration-tests/loyalty/m0-1213-ah-reopened-pin.spec.ts`
- 로그: 맥북프로 `/tmp/ah-before.log` · `/tmp/ah-<시험 이름>.log` · `/tmp/ah-check.log`
- #582 · #583 과는 `git merge-tree` 로 합쳐 봤고 충돌이 없다.

## A 와 B 가 부딪힌 곳 — 선택지 · 채택 · 이유
1. 예약 주문은 늘 PIN 없이 — `Phone entry` 로 다시 띄우는 길이 열려 A 를 어긴다.
2. 떠난 적 있는 예약 주문은 늘 PIN — B 를 어긴다.
3. **(채택)** 잔금을 받으려고 다시 열어 새로 뜬 것만 PIN 없이. `Phone entry` 로만 다시 띄웠거나, 화면에서 내려갔거나, 다른 손님이 화면을 쓰는 중이면 PIN.

## 화면에 오른 적이 없는 주문 — 선택지 · 채택 · 이유
앞 손님이 번호를 넣는 동안 결제된 주문은 손님 화면에 오르지 못한다.
1. 이것도 "떠남"으로 셈 — 정상 손님 8가지 중 하나가 깨진다(#579 시험이 실제로 실패했다).
2. **(채택)** 처음 한 번 띄울 때는 PIN 없이. Hand over · 다음 손님을 눌렀거나, 띄웠다 내린 뒤면 PIN.
3. POS 가 "처음 띄움"을 알려 줌 — POS 요청을 믿어야 하고 fork 수정이 필요하다.

## Kyu 결정 거리
**예약 주문에서 PIN 이 없어지는 경우가 좁다.** 막는 것이 두 가지 있다.
- 선금 뒤 Hand over 를 누른 예약 주문은 다시 열어도 손님 화면에 안 올라온다(전부터 그랬다). 떠 있지 않으므로 PIN 을 묻는다.
- 만든 지 10분이 넘은 주문은 PIN 을 묻고, 다른 날 주문은 번호를 붙일 수 없다. 이번 일감이 10분 규칙을 그대로 두라고 해서 손대지 않았다.

선택지:
- 가. 잔금을 받을 때 예약 주문이 손님 화면에 다시 뜨게 하고, 떠 있는 동안은 10분 · 다른 날과 상관없이 PIN 없이 (권장 — "떠 있으면 PIN 없이"라는 답에 가장 가깝다)
- 나. 손님 화면에 다시 뜨게만 하고 10분 규칙은 유지
- 다. 지금 그대로

**알아 둘 것**: 건너뛴 손님이 10초 뒤 마음을 바꿔도 이제 PIN 이 필요하다. 10초가 지나면 화면이 처음으로 돌아가 "떠난" 주문이 되기 때문이다.

## fork(POS)에서 고칠 것 (`origin/master` 코드로 읽음 · 실행은 안 함)

지금 캐셔가 보는 것: 캐셔가 `That's me` 를 누르면 "Over 10 minutes. Manager PIN needed." 가 뜬다. 손님이 직접 확인하면 손님 화면은 처음 화면으로 돌아가고, POS 에는 이유가 안 뜬다.

| 줄 | 문제 | 고칠 것 |
|---|---|---|
| `lib/confirm-for-customer.ts:40` | 떠난 주문에도 늘 "Over 10 minutes" | 예: "Manager PIN needed. Use Link customer." (시험 `__tests__/m1-1213-t-confirm-for-customer.test.ts:84` 도) |
| `components/orders/LateLinkCustomerSheet.tsx:142-147` | PIN 을 넣고 `Phone entry` 를 고르면 PIN 을 서버에 안 보낸다. 손님이 입력해도 거절된다 | PIN 을 함께 보내기(서버 `phone-entry` 도 PIN 을 받게 고쳐야 함). 그 전에는 같은 창에서 **번호를 직접 입력**하면 된다 |
| `components/customer-display/PhoneEntryButton.tsx` 의 `handlePress` | 다시 띄울 때 PIN 이 필요하다는 안내가 없다 | 응답의 `snapshot.left_display_at`(이번에 추가)에 값이 있으면 안내 |

## Kyu 가 실기로 볼 순서 (#584 머지 · 배포 뒤)
준비: POS 아이패드와 손님 화면을 켠다. 오늘의 매니저 PIN 을 알아 둔다. 적립을 켠 매장이어야 한다.

**가. 떠난 주문 (PIN 필요)**
1. POS 에서 아무 상품 1개를 담아 현금으로 결제한다. 번호는 넣지 않는다.
2. 손님 화면 초기화 아이콘을 누른다. 손님 화면이 처음 화면으로 돌아간다.
3. 새 장바구니를 만들지 말고, 결제 완료 화면에서 `Ask again`(또는 `Ask phone`)을 누른다. 손님 화면에 숫자판이 뜨면 맞다.
4. 손님 화면에서 번호를 넣고, POS 에서 `That's me` 를 누른다.
5. **기대: 적립되지 않는다.** POS 에 "Over 10 minutes. Manager PIN needed." 가 뜬다(문구는 아직 틀린 상태).
6. Orders 에서 그 주문을 열고 `Link customer` → PIN 4자리 → **번호 직접 입력**을 고른다(`Phone entry` 는 고르지 않는다).
7. **기대: 적립되고, 손님 화면에 가린 번호 · 포인트 · 잔액이 약 10초 보인다.**

**나. 안 떠난 주문 (PIN 없음 · 전과 같아야 함)**
1. 새로 1개를 결제하고, 초기화하지 않은 채 손님 화면에서 바로 번호를 넣고 확인한다.
2. **기대: PIN 없이 적립 화면이 뜬다.**

예약 주문(B)은 위 "Kyu 결정 거리"가 정해진 뒤에 보는 것을 권한다. 지금 POS 순서로는 차이가 거의 안 보인다.

## 미검증
- 실제 아이패드 · 실제 POS 앱 화면 · QRIS 결제
- 무거운 CI 결과
- #582 · #583 과 합친 상태에서의 시험(충돌이 없는 것만 확인)
- POS `Collect balance` 버튼을 눌렀을 때 손님 화면에 무엇이 뜨는지

## 이연 순증감
+2 = 새로 미룬 것 4(fork 3곳 · 예약 주문이 손님 화면에 다시 안 뜨는 것) − 끝낸 것 2(떠난 주문 다시 띄우기 · 예약 주문 PIN)
