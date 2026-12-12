R0-1213-A · storeport #558 · CHANGES · blocker 1 · nit 4

**쉬운 말 결론**
1. 서버 동작은 맞습니다. 적립을 끄면 찾아본 모든 길에서 번호 입력이 거절되고, 취소 · 초기화 · 캐셔 직접 연결은 그대로 됩니다. 켜진 매장은 전과 같습니다.
2. 막는 것은 하나입니다. **필수 검사 `heavy-mac-pos` 가 이 PR 때문에 빨강입니다.** 기존 시험 파일 2개가 적립을 켜지 않은 채 번호 입력을 시험해서 거절당합니다. 파일마다 두 곳만 고치면 됩니다.
3. "다음 손님" 문제는 실제로 생기고, 화면만 안 뜨는 것이 아니라 **다음 주문의 결제 버튼까지 막힙니다.** 다만 main 에도 있는 문제이고 POS 의 Reset 으로 풀리므로 머지를 막지 않습니다.

## blocker 1 — 시험 2개에 "적립 켜기" 가 빠짐
| 파일 | 이 PR | main | 아래처럼 고치면 |
|---|---|---|---|
| `integration-tests/pos/cd-pos-screen-sync.spec.ts` | 1 실패 · 6 통과 (`:504` `phone_entry_open`) | 통과 | 7 통과 |
| `integration-tests/loyalty/cd-phone-partial.spec.ts` | 2 실패 (`:91` · `:126` 200 대신 409) | 통과 | 2 통과 |

CI 와 로컬의 실패가 같습니다. 고칠 것: `enableLoyaltyForPhoneFlow` 를 import 하고 `describe` 안에 `beforeEach(() => enableLoyaltyForPhoneFlow(getContainer()));` 추가. 이 PR 이 다른 시험 4개에 이미 쓴 방법입니다. **이 두 파일만 고치고 CI 가 초록이면 다시 리뷰하지 않고 머지해도 됩니다.**

## 거절 표 실측 (새 시험 DB · 실제 호출)
| 요청 (꺼짐) | 응답 | 저장된 흐름 |
|---|---|---|
| `customer-flow` 6동작 | 200 `ok:false` `loyalty_disabled` | 안 바뀜 |
| `phone-entry` | 200 `eligible:false` `loyalty_disabled` | 안 바뀜 |
| `ask-phone-on-display` · 두 `link-phone` | 409 `loyalty_disabled` | 안 바뀜 |
| 두 `PATCH snapshots/:id` 의 번호 · 입력 중 신호 | 409 `loyalty_disabled` | 안 바뀜 |
| `cancel_entry` · `reset` · `skip` · `skip-phone` | 성공 | 닫힘 |
| 캐셔 직접 연결 `orders/:id/customer` | 200 · 손님 연결됨 · 적립 없음(`earn:null` · 잔액 0) | 해당 없음 |

도중 전환(설정 API 로 끄고 켬): 끈 바로 다음 요청부터 거절되고 화면 상태는 `none`, 다시 켜면 `entering` 으로 돌아와 번호가 바로 접수됩니다.
매니저 PIN 은 POS 화면 단계라 이번 서버 호출에는 넣지 않았습니다.

## 빠진 길 — 없음
흐름을 바꾸는 서비스 함수의 호출부를 모두 찾았습니다.

| 진입점 | 꺼짐 |
|---|---|
| `applyCustomerFlow` ← 손님 화면 · POS `customer-flow` (`snapshot_id` 없이 보내도) | 거절 |
| `openPostSettlementPhoneEntry` ← `phone-entry` | 거절 |
| `askPhoneOnDisplayForOrder` ← `ask-phone-on-display` | 거절 |
| `setSnapshotPhoneEntry` · `markSnapshotTyping` · `updatePhonePartial` ← 두 `PATCH` | 거절 |
| `linkCustomerToOrder` ← 두 `link-phone` | 거절 |
| `linkCustomerToOrder` ← `orders/:id/customer` | 허용 (Q2 A) |
| `checkout-snapshot` 의 `pos_screen=loyalty_entry` (옛 POS 가 보내는 신호) | 200 이지만 번호 입력은 안 열림 |
| `admin/pos/customer-display/snapshots/:id` PATCH | 번호 필드를 안 받음 (400) |

발부의 7곳보다 넓힌 것은 맞습니다. `continue_first_visit` · `change_number` · `link_phone` · `PATCH` 는 main 에서 꺼짐이어도 흐름을 열거나 이어 갑니다.

## 켜짐 — 전과 같음
- 같은 요청 89개를 main 과 이 PR 에 보내 상태 코드와 본문을 비교했습니다. 차이는 `phone-entry` · `ask-phone-on-display` 의 스냅샷에 `loyalty_enabled:true` 가 추가된 것(6건)뿐입니다.
- `cd-pos-sync-v4` 27 · `link-earn` 7 · `customer-link` 12 · `loyalty-enabled-flag` 1 통과.
- #558 + #556 + fork #351 을 합쳐 실제 POS · 손님 화면으로 fork `e2e-cd-pos` 묶음을 돌렸습니다: **9 통과 · 0 실패 · 1 skip**.

## "다음 손님" 판정 — 원래 있던 문제 · 머지 안 막음 · 새 일감 필요
꺼짐에서 결제한 뒤 `request-cd-release` 를 일부러 끊고 다음 주문을 만들었습니다.

| 조합 | 다음 주문 결제 버튼 | 손님 화면 |
|---|---|---|
| main 서버 + 옛 POS + 옛 손님 화면 | **막힘** | 앞 손님 키패드 |
| 이 PR + 옛 POS + 옛 손님 화면 | **막힘** | 앞 손님 키패드 |
| 이 PR + #351 POS + #556 손님 화면 | **막힘** | 최초 화면(다음 주문 안 뜸) |

- 세 조합 모두 Reset 을 누르면 바로 풀립니다. 신호가 성공하면 문제없습니다.
- 통신 실패가 아니어도 생깁니다. 결제 완료 화면에서 POS 를 새로고침했더니 다음 주문이 똑같이 막혔습니다.
- POS 는 이때 "Customer display: #? entering phone…" 라고 보여 줍니다. 아무도 입력하지 않으므로 틀린 안내입니다(fork `app/checkout/[draftOrderId].tsx:406`).
- 새 손님 화면에는 Skip 도 없어서, 꺼진 매장에서는 POS 신호만이 자리를 풉니다.
- 고칠 곳: `modules/register_session/lifecycle.ts:298` 옆에 "꺼짐 + 결제 10초 경과" 판정 추가, `service.ts:1769` `finalizeReleaseRequestsForRegister` 에 분기 추가.

**REQ 5(결제 10초 뒤 서버 자동 해제)** 가 바로 이 수정입니다. 빠져도 이 PR 이 전보다 나빠지게 하지는 않으므로 머지에 문제없습니다. 다만 결제가 막히는 일이라 곧 이어서 하기를 권합니다.

## 머지 순서
#556 은 리뷰 중에 머지됐고(`8de2889`), 서버 코드가 겹치지 않아 충돌이 없습니다. fork #351 도 머지됐습니다. 그래서 **시험 2개를 고친 뒤 #558 을 머지하면 됩니다.**

늦게 갱신되는 옛 앱이 거절을 받을 때 본 화면(꺼짐):

| 옛 앱 | 동작 |
|---|---|
| 손님 화면 "Enter phone number" | 눌러도 아무 변화 없음 |
| 손님 화면, 결제 3초 뒤 | 키패드가 뜸. 번호를 넣고 OK 를 눌러도 **문구 없이 그대로** |
| 그 뒤 | 34초에 보니 최초 화면으로 돌아와 있음(코드상 30초). Skip 은 정상 |
| POS 주문 상세 "Phone entry" | 안내 없이 버튼만 사라짐 |

멈춤이나 화면 오류는 없었고 결제는 끝까지 됐습니다. 허브의 "함께 내보내야 한다" 는 권장으로는 맞지만, 어긋나도 손님이 헛입력을 하는 정도입니다.

## CI
- `heavy-mac-pos`: 실패 — 위 blocker. 그 뒤 단계는 건너뛰었으니 고친 뒤 전체 초록을 확인해야 합니다.
- fork `e2e-cd-pos` 5 실패(run 48992604858):
  - `case1` · `case1b` · `handover` 는 **이 PR 과 맞물린 실패입니다.** 시험 DB 의 적립이 꺼져 있어 번호가 거절됩니다. 로컬에서 같은 조건으로 같은 지점에서 실패했습니다. main 서버도 적립이 꺼져 있으면 이 셋이 실패하지만 지점은 더 뒤입니다.
  - `case1c` · `3-6(c)` 는 번호 입력 전의 화면 대기 실패로, 이 PR 이 없는 실행(48982466953)에도 같은 종류가 있습니다. 이 PR 탓으로 볼 근거가 없습니다.
  - #351 이 시험 전에 적립을 켜므로 위처럼 전부 통과합니다.

## 시험이 진짜인지
`loyalty-off-no-phone` 25개: main 코드에서 **20 실패 · 5 통과**, 이 PR 에서 25 통과. 통과한 5개는 원래도 되던 동작입니다.

## nit (머지를 막지 않음)
1. fork: `loyalty_disabled` 안내 문구가 없습니다(`PhoneEntryButton.tsx` 의 `REASON_TOAST` · `LinkCustomerSheet.tsx`). 옛 설정을 본 몇 초 사이에 누르면 조용히 무시됩니다.
2. 입력 도중 껐다가 같은 주문 중에 다시 켜면 키패드가 저절로 다시 뜹니다. 저장값을 남기는 설계 때문입니다.
3. 계약 문서 §7.4 와 PR 본문의 "`payment_locked` 가 true" 는 실제와 다릅니다. 이 상황에서 서버 값은 `false` 였고, POS 가 `cd_occupant` 를 보고 스스로 막습니다.
4. 옛 손님 화면은 거절당하는 동안 번호 조각을 약 1초마다 다시 보냅니다(409 반복). 동작에는 영향이 없습니다.

## 미검증
실제 iPad · 안드로이드 기기(브라우저로만 봄) · 실제 QRIS 결제 · 꺼짐에서 옛 POS 의 주문 칩 "Ask on display" 와 결제완료 "Link customer" 화면(코드로만 확인) · 시험을 고친 뒤의 CI 전체 결과

---

## 리포트 추가분
- PR 코멘트: https://github.com/CuriocityDevAi/storeport/pull/558#issuecomment-7656265469
- 막힌 것: 없음. 코드 수정 · 커밋 · 머지 없음.

### 오케가 할 일
1. **M2 에게**: `cd-pos-screen-sync.spec.ts` · `cd-phone-partial.spec.ts` 에 `enableLoyaltyForPhoneFlow` 추가(파일당 두 곳) → `heavy-mac-pos` 초록 → #558 머지. 재리뷰는 필요 없습니다.
2. **새 일감(서버 · 곧)**: 적립 꺼짐이면 결제 10초 뒤 서버가 손님 화면 자리를 스스로 풀기. 지금은 POS 신호가 한 번 빠지면 다음 주문 결제가 Reset 을 누를 때까지 막힙니다.
3. **새 일감(fork · 작음)**: `loyalty_disabled` 안내 문구 추가 + 아무도 입력하지 않는데 "entering phone…" 이라고 나오는 안내 고치기.

### 실측 증거
시험은 모두 새 시험 DB 와 별도 포트(서버 9281 · 9282, 화면 4521 · 4522 · 8281 · 8282)에서 했습니다. 개발/운영 DB, 8093~8098, 개발 서버의 적립 설정은 건드리지 않았습니다.
서버는 #558 에 main(82e6c28)을 합친 것입니다. 뒤에 머지된 #556 은 서버 코드를 바꾸지 않습니다.

| 명령 | 결과 |
|---|---|
| `bash scripts/it.sh loyalty-off-no-phone` (PR / main 코드) | exit 0 · 25 통과 / exit 1 · 20 실패 · 5 통과 |
| `bash scripts/it.sh cd-pos-screen-sync` (PR / main / 고친 뒤) | exit 1 · 1 실패 / exit 0 / exit 0 · 7 통과 |
| `bash scripts/it.sh cd-phone-partial` (PR / main / 고친 뒤) | exit 1 · 2 실패 / exit 0 / exit 0 · 2 통과 |
| `cd-pos-sync-v4` · `link-earn` · `customer-link` · `loyalty-enabled-flag` (PR) | 모두 exit 0 · 27 · 7 · 12 · 1 통과 |
| 리뷰용 시험(서버 2가지 × 손님 화면 2가지) | 4회 모두 exit 0 · 각 4 통과 |
| `playwright test --config=e2e/cd-pos` (세 PR 합본 · 적립 켜짐) | exit 0 · 9 통과 · 1 skip |
| 꺼짐 · 다음 손님 신호 끊기 (3조합) | 각 1 통과. 새 POS 첫 실행은 앞 시험이 남긴 자리 때문에 시간 초과로 실패했고, 자리를 비우고 다시 돌려 통과 |
| 적립 꺼진 DB + fork master 의 `case1` · `case1b` · `handover` | PR 서버 3 실패 · main 서버 3 실패(더 뒤 단계) |

로그 · 스샷(이 Mac 임시 폴더 · 정리되면 사라짐): `/private/tmp/claude-501/s/291480296713/scratchpad` 아래 `out/`(비교 기록 · `out/shots`) · `rs/`(POS 스샷) · `e2e-final.log` · `heavy558.log` · `fork558.log`

정리: 시험 서버 · 시험 DB 2개 · 임시 worktree 4개를 지웠습니다. 소요 약 30분.

이연 순증감: **0** (새로 미룸 1: fork 안내 문구 / 끝냄 1: M2-1212-K 가 남긴 "fork e2e 5 실패가 이 PR 때문인지")
