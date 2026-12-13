**A · B · C 모두 끝냈다. PR = storeport #576 (head `4c2b87b`) · 머지 안 함 · CI 는 마지막 확인 때(13:49) 1개 통과 · 나머지 대기 중.**

## 쉬운 말 결론
1. 캐셔가 손님을 직접 붙이면 손님 화면은 번호를 다시 묻지 않는다. 결제 전부터 "Points go to 0812-****-7890" 이 보이고, 결제 뒤 "Points earned!" 에 **누구 앞 · 몇 포인트 · 잔액**이 뜬다. 손님이 직접 확인한 경우에도 "누구 앞"이 같이 뜬다.
2. 캐셔가 `That's me` 를 대신 눌러 줄 **서버 길**이 생겼다. 누가 눌렀는지 기록이 남고, 손님과 동시에 눌러도 한 번만 쌓인다. **POS 버튼은 아직 없다** — 다음 일감이 만든다.
3. 하다가 버그 하나를 더 찾아 고쳤다: 손님이 결제 10초보다 더 전에 확인해 두면, 포인트는 쌓이는데 "Points earned!" 없이 첫 화면으로 넘어갔다.

**Kyu 가 정할 것 1개**: 주문을 만든 지 10분이 넘고 결제까지 끝난 뒤에는, 손님이 눌러도 캐셔가 대신 눌러도 매니저 PIN 없이는 포인트가 안 쌓인다(기존 규칙 · 이번에 안 바꿈). "시간 초과 없음" 기준을 여기에도 적용해 풀까요? M2-1213-P 가 물은 것과 같은 질문이다.

## 대사표 (고치기 전 main `2f8a650`)
서버 = `apps/commerce-core/src` · 손님 화면 = `apps/customer-display`. POS 는 모두 `GET /admin/pos/registers/:id/snapshot` 으로 읽는다.

| 번호 상태 | 서버 값 (`customer_flow.state`) | POS 가 알 수 있던 것 | 손님 화면 (결제 전 → 뒤) |
|---|---|---|---|
| 입력 중 | `entering` | 입력 중인 번호 | 키패드 → 키패드 (`src/lib/cd-screen-selector.ts:122`) |
| 다 넣음 · 확인 대기 | `first_visit` · `confirming` | 상태는 구분됨. `actions` 가 비어 누를 것이 없음 (`lifecycle.ts` `deriveCustomerFlowActions`) | 첫 방문 안내 · "Is this you?" |
| 손님이 확인 | `confirmed` | 누가 확인했는지 없음 | "Number confirmed!" → "Points earned!" (금액 · 잔액만) |
| 캐셔가 붙임 | **화면 상태에 없음** (주문의 손님만 바뀜) | 주문에서만 | 주문 화면 → 3초 뒤 키패드 (`app/index.tsx:551`) |
| 건너뜀 | `skipped` | 건너뜀 | "No loyalty points will be added" — 캐셔가 붙였으면 거짓 |

## 손님 입력과 겹칠 때 (포인트를 받는 사람은 #564 규칙 그대로)
| 상황 | 손님 화면 | 포인트 |
|---|---|---|
| 입력 중에 캐셔가 A 를 붙임 | 입력 화면 유지 + 위에 "Points go to A unless you confirm your number." | 손님이 확인하면 손님 번호, 아니면 A |
| 그 뒤 손님이 건너뜀 · 취소 | 결제 전: A 표시 · 결제 뒤: "Points earned!" (A 앞) | A |
| 캐셔가 뗌 | 표시가 사라짐. 입력 중이면 입력 유지, 아니면 번호 입력 버튼이 돌아옴 | 없음 |
| 확인했던 손님이 다시 입력하다 건너뜀 | 결제 전: 확인했던 번호로 복귀 · 결제 뒤: "Points earned!" | 그 번호 |

## POS 일감이 쓸 API
**버튼을 띄울 때**: `snapshot.customer_flow.actions` 에 `"confirm_for_customer"` 가 들어 있을 때. 상태로는 `first_visit` 과 `confirming` 둘 다이므로 `state` 말고 `actions` 를 본다.

**누를 때**: `POST /admin/pos/customer-flow`
`{ "action": "confirm_for_customer", "snapshot_id": "ordsnap_…" , "register_session_id": "rss_…"(선택) }`

| 답 | 뜻 |
|---|---|
| 200 `ok: true` + `customer_flow` · `snapshot` · `earn_triggered` | 확인됨. 결제 뒤였으면 `earn_triggered: true` |
| 200 `ok: true` + `already_confirmed: true` | 손님이나 다른 캐셔가 먼저 확인함 → 성공으로 다룬다 |
| 200 `ok: false` `phone_entry_incomplete` | 손님이 아직 입력 중 |
| 200 `ok: false` `no_phone_to_confirm` | 시작 전 · 건너뜀 · 확인 실패 |
| 200 `ok: false` `loyalty_disabled` | 적립 꺼진 매장 |
| 200 `ok: false` `link_failed` + `link_error` | 주문에 못 붙임. 예: `manager_pin_required` · `link_window_closed` |
| 400 / 403 `register_mismatch` / 404 `snapshot_not_found` | `snapshot_id` 없음 / 다른 계산대 / 없는 화면 |

**누가 했는지**: `snapshot.attached_customer = { phone_masked, name_initial, by }` · 받을 손님이 없으면 `null`
- `customer_confirmed` = 손님이 누름
- `cashier_confirmed` = 캐셔가 대신 누름 → 초록 "Confirmed by cashier"
- `cashier` = 캐셔가 직접 붙임

서버 기록: 주문 `metadata.customer_attached` 에 `by: "cashier_confirmed"` 와 `confirmed_by: { user_id, register_session_id }`.

## 화면 전/후
Playwright 로 찍음(서버 응답은 흉내). 위치: `~/curiocity-live/storeport-wts/M1-1213-Q/apps/customer-display/screenshots/m1-1213-q/` · 전 = 그 안의 `before/` (리포에는 안 올라감).

| 장면 | 전 | 후 |
|---|---|---|
| 캐셔가 붙임 · 주문 화면 | 번호 입력 버튼만 (`before/1-…`) | "Points go to B. · 0812-****-7890 · Not you? Please tell the cashier." (`1-…` · QR `2-…`) |
| 캐셔가 붙임 · 결제 5초 뒤 | 번호 키패드 (`before/3-…`) | 키패드 없음 (`3-…`) → "Points earned! +Rp 320 · Added to B. · 0812-****-7890 · New balance Rp 1.280" (`4-…`) |
| 손님이 직접 확인 | 금액 · 잔액만 (`before/6-…`) | + "Added to …" (`6-…`) |
| 입력 중에 캐셔가 붙임 | 아무 표시 없음 | 키패드 위 한 줄 (`5-…`) |
| 캐셔가 대신 확인 | 서버 길이 없었음 | "Is this you?" → "Number confirmed!" (`7-…` · `8-…`) |

5초 뒤 감사 화면으로 바뀌며 번호와 금액이 가려지는 것은 12-02 결정 그대로다. 즉 "누구 앞"은 약 5초 보인다.

## 제한 시간 검색 (REQ 8)
| 자리 | 판정 |
|---|---|
| 키패드 · "Is this you?" | 타이머 없음. 결제 뒤 65초 띄워 그대로인 것을 시험으로 확인 |
| `confirm_timeout` 요청 | 서버는 받지만 지금 손님 화면은 보내지 않음. 옛 앱 호환으로 둠 |
| 옛 키패드 화면 카운트다운 (`app/index.tsx:843`) | 옛 서버와 붙을 때만 나오는 화면이라 둠 |
| 주문 10분 초과 → 매니저 PIN (`lib/link-customer-order.ts` `isLate`) | 화면을 닫지는 않지만 확인이 실패함. 위 "Kyu 가 정할 것" |

## 시험
| 명령 | 결과 |
|---|---|
| `bash scripts/it.sh m1-1213-q` (새 시험) | 17 / 17 · exit 0 |
| 같은 시험 · `lifecycle.ts` 만 고치기 전으로 되돌림 | 3 실패 → 시험이 실제로 잡음 |
| `it.sh m1-1213-e` (#564) · `it.sh m2-1213-p` (#572) | 34 / 34 · 11 / 11 · exit 0 |
| `it.sh phone-entry-and-earn-pool` (#571) · `it.sh cd-signal` | 14 / 14 · 18 / 18 · exit 0 |
| `it.sh cd-pos-sync-v4.spec` · `it.sh cd-occupancy` | 20 / 20 · 15 / 15 · exit 0 |
| `it.sh pos-cd-sync` · `loyalty-off` · `m0-1130-c` · `cd-phone-partial` · `loyalty-enabled-flag` · 나머지 `cd-pos-sync` | 모두 통과. 단 마지막 서버 수정(한 줄 조건) **전**에 돌린 것 |
| 서버 단위 · 손님 화면 단위 | 1096 통과 · 1 건너뜀 / 690 통과 |
| 손님 화면 Playwright 전체 | 238 통과 · 8 건너뜀 |

- 첫 회귀에서 2개가 깨졌다. 하나(`V4-8`)는 내 코드가 정해진 동작을 바꾼 것이라 코드를 고쳤다. 다른 하나(`cd-occupancy` "confirmed + 11s")는 **기존 시험의 준비값을 바꿨다**: 결제 시각이 "지금"이어서, 이번에 고친 버그와 같은 상황이었다.
- 개발/운영 DB · 8093~8098 · 실제 결제사는 쓰지 않았다.

## 선택한 것
1. **누가 붙었는지 따로 저장하지 않고 주문에서 매번 읽음** — 저장하면 캐셔가 뗐을 때 어긋난다. 대가: 화면 조회마다 DB 조회 2개가 는다.
2. **첫 방문 안내에서 멈춘 손님도 대신 확인 가능** — 번호는 다 들어갔고, 막으면 처음 온 손님이 포인트를 잃는다.
3. **파일 주인 목록 밖 파일을 고침** — `lifecycle.ts`(R0-1213-AB 6번이 짚은 자리), `lib/loyalty/attachment.ts` · `snapshot-earn.ts`, `snapshots/active/route.ts`, `index.tsx` · `OrderListScreen` · `QrisScreen`. 화면에 보이려면 필요했다. "건드리지 않는다" 목록의 파일은 손대지 않았다. `lifecycle.ts` 는 R0 가 특히 봐 주면 좋겠다.

## Kyu 실기 안내 초안 (머지 · 배포 뒤)
준비: POS 아이패드, 손님 화면 아이패드, 적립이 켜진 매장.

**1) 캐셔가 직접 붙이기**
1. POS 에서 상품을 하나 담고, 손님 찾기로 번호가 있는 손님을 고른다.
2. 손님 화면 오른쪽에 "Points go to 08xx-****-xxxx" 가 보이고 번호 입력 버튼은 없어야 정상.
3. 현금으로 결제한다. 손님 화면에 번호 키패드가 **뜨지 않고**, "Points earned!" 아래에 포인트 · "Added to 08xx-****-xxxx" · "New balance" 가 보여야 정상.
4. 5초쯤 뒤 감사 화면, 다시 5초쯤 뒤 첫 화면으로 돌아가면 정상.

**2) 손님이 직접 넣기**
1. 새 주문을 결제 화면까지 가져가서, 손님 화면의 "Enter phone number" 를 누르고 번호를 넣은 뒤 OK.
2. "Is this you?" 에서 "Yes" 를 누르고 **20초쯤 기다렸다가** 결제한다.
3. "Points earned!" 에 방금 넣은 번호가 가려져 보이면 정상. (전에는 이 순서에서 화면이 안 떴다.)

**3) 캐셔가 대신 누르기** — POS 버튼이 나온 뒤에 해 볼 수 있다.

## 남은 것
- POS `That's me` 버튼 (다음 일감 · 위 API 사용).
- 10분 + 매니저 PIN 규칙 (Kyu 결정).
- 나중 연결(주문 상세 · 매니저 PIN)은 손님이 떠난 뒤일 수 있어 화면 표시로는 막지 못한다 (기존).

## 미검증
- 실제 POS + 손님 화면 아이패드로 걷지 않았다.
- CI 전체 결과 (대기 중).
- 화면 조회마다 늘어난 DB 조회 2개의 매장 부하는 따로 재지 않았다.
- "한 번만" 은 서버 1대 기준이다(지금 운영 구조 · 기존 주문 잠금과 같은 한계).

## 이연 순증감
**−1** = 새로 미룬 것 0 − 끝낸 것 1 (M2-1213-Q 가 미룬 "캐셔가 붙인 경우의 적립 화면 · 누구 앞 표시"). 10분 규칙과 POS 버튼은 이미 센 것 · 이미 정해진 다음 일감이라 더하지 않았다.
