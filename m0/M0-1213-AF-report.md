M0-1213-AF · 착지 · storeport PR #583 · head 1de6eeb

## 쉬운 말 결론
- 21:59 에 결제한 손님이 번호를 치는 도중 22:00 에 끊기던 것을 고쳤습니다.
- 이제 마감 전에 결제한 손님은 마감이 지나도 결제 뒤 10분까지 번호를 붙여 적립할 수 있습니다(21:59 결제 → 22:09 까지).
- 아직 머지 전입니다. 시험은 통과했고, 실제 기기 확인은 하지 않았습니다.

## Kyu 가 알아야 할 것
- 매장에서 달라지는 것: 마감 직전에 결제한 손님도 번호를 끝까지 칠 수 있습니다. 나머지는 그대로입니다.

## PR
- storeport #583 (코드 · 시험) — https://github.com/CuriocityDevAi/storeport/pull/583 · CI 는 작성 시점에 진행 중, 결과를 기다리지 않음
- curiocity-relay #290 (명세서 D6 줄 · 시한 절, head bd58fdb49) — https://github.com/CuriocityDevAi/curiocity-relay/pull/290
  - 발부문은 "storeport 만 · PR 1개"였지만 `loyalty-points.md` 가 relay 에만 있어 PR 이 하나 늘었습니다. #583 과 함께 머지하면 됩니다.

## 대사표 (고치기 전)

| 물음 | 사실 | 위치 |
|---|---|---|
| 시한을 어디서 정하나 | 결제 완료로 바뀔 때 한 번 계산해 화면 기록에 저장 | `register_session/service.ts` `markSnapshotPaid` · `requestPhoneEntry` |
| 마감 값 | 매장 설정 `closing_time` · 안 넘어오면 22:00 · 형식이 틀리면 23:59 (모두 WIB) | `lifecycle.ts` `computeLinkOpenUntil` |
| 마감 뒤 결제 | 당일 23:59 (그것도 지났으면 다음날 23:59) | 같은 함수 |
| 시한이 지나면 · 손님 화면 | `phone_entry_open` 이 false 가 되고 기록이 만료되어 입력이 끊김 | `lifecycle.ts` `isPhoneEntryOpen` · `evaluateLifecycle` |
| 시한이 지나면 · POS | "Link window closed" 안내 (POS 코드는 읽기만 함 · 안 바꿈) | fork `components/customer-display/PhoneEntryButton.tsx` · `lib/loyalty-link.ts` |
| 시한이 지나면 · 서버 | 번호 연결 409 `link_window_closed` · PIN 이 맞아도 거절 | `lib/link-customer-order.ts` |
| 10분 규칙 | 주문을 **만든** 지 10분이 넘으면 매니저 PIN · 같은 날만 | `lib/link-customer-order.ts` `isLate` |

## 선택지

- A(채택) 시한을 계산할 때 "마감과 결제 + 10분 중 늦은 쪽". B 마감 때 손님이 입력 중인지 보고 그때만 늘림. C 마감 시각 자체를 10분 뒤로.
- 채택 이유: 저장되는 시한 하나만 바뀌어 손님 화면 · POS · 서버가 같은 값을 그대로 따른다.
- B 는 입력 상태를 보는 새 장치가 필요하고 POS 에서 붙이는 길은 못 돕는다. C 는 21:45 결제까지 늘어난다.

## 시험

| 시험 | 고치기 전 | 고친 뒤 |
|---|---|---|
| 21:55 결제 → 22:03 연결 (마감 22:00 / 마감 값 없음) | 실패 | 됨 · 320 포인트 |
| 21:55 결제 → 22:05 | 닫힘 | 닫힘 |
| 21:45 결제 → 22:03 (PIN 이 맞아도) | 안 됨 | 안 됨 |
| 22:05 결제 → 22:10 / 22:20 / 23:59 | 됨 / PIN 필요 / 닫힘 | 같음 |
| 여유 중 · 손님 화면을 떠남 → PIN 없이 | 닫힘(409) | PIN 필요(403) |
| 여유 중 · 계산대를 닫음 → PIN 없이 | 닫힘(409) | PIN 필요(403) |
| 여유 중 · 같은 번호 두 번 | 실패 | 한 번만 쌓임 |
| 시한 계산 (경계 · 매장 설정 21:00 · 자정 넘김 · WIB) 단위 13개 | 8개 실패 | 통과 |

- `bash scripts/it.sh m0-1213-af` → 종료 코드 0 · 8/8 (고치기 전 코드로는 5개 실패)
- 주변 통합 시험 7파일(m3-1213-q · link-earn · customer-display-link-phone · customer-link · post-pay-link-balance · cd-parallel-pay · m2-1213-p) → 99/99 · 전부 종료 코드 0
- 통합 시험은 로컬에 새로 만들고 지우는 임시 DB 로만 돌렸습니다.

```
 precheck 요약  PASS=5  FAIL=0
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/main 충돌 없음 · 최신 상태
  PASS: lint (바뀐 패키지 1개)
  PASS: typecheck
  PASS: 단위 테스트  (1121 통과 · 1 건너뜀)
```

## 그대로 남는 것

- 주문을 만든 지 10분이 넘었으면 여유 안이라도 매니저 PIN 이 필요합니다(기존 10분 규칙은 결제가 아니라 주문 생성부터 셉니다).
- 다른 매장 규칙은 코드를 바꾸지 않았고, 기존 시험(m3-1213-q 의 D 묶음)으로만 확인했습니다.

## 미검증

- POS 와 손님 화면 실기(실제 기기에서 마감 시각을 넘기는 확인)는 하지 않았습니다.

## 이연 순증감
- -1 (새로 미룬 것 0 · 끝낸 것 1 = D6, 머지되면 확정)
