# M2-1212-K — 완료(머지 대기): 적립이 꺼진 매장에서는 서버가 번호 입력 요청을 받지 않는다

PR: https://github.com/CuriocityDevAi/storeport/pull/558 (브랜치 `M2-1212-J` · HEAD `4af8f53`) · 무거운 검사 `heavy-mac-pos` 는 아직 대기 중

## 쉬운 말 결론
1. 적립을 끄면 옛 앱이나 늦게 온 요청이 와도 서버가 번호 입력을 열어 주지 않습니다. 취소·초기화와 캐셔가 직접 손님을 연결하는 기능은 그대로 되고, 적립이 켜진 매장은 달라지지 않습니다.
2. 손님 화면 변경(#556)과 **함께 내보내야 합니다**. 이것만 먼저 나가면 지금 손님 화면은 번호판을 띄우는데 서버는 번호를 거절합니다.
3. 남은 문제 하나: 적립이 꺼진 매장에서 POS 의 "다음 손님" 신호가 실패하면 다음 주문이 손님 화면에 안 뜰 수 있습니다. 이번 파일 범위 밖이라 고치지 않았고, 고칠 곳을 아래에 적었습니다.

## 앞선 시도(M2-1212-J)가 막힌 이유
코드·테스트·PR #558 은 이미 끝나 있었고, 검사 기계 순서를 기다리는 `heavy-mac-pos` 결과를 보다가 60분을 넘겼습니다(발부문의 "PR 없음"은 실제와 다릅니다). 이번에는 기다리지 않았고, 새 커밋도 올리지 않았습니다(올리면 검사가 처음부터 다시 돕니다). PR 제목과 본문만 고쳤습니다.

## 거절하는 곳 (저장된 흐름 상태는 안 바뀜)
| 요청 | 상태 코드 | 사유 |
|---|---|---|
| `customer-flow` (손님 화면 · POS): `start_entry` · `submit_phone` · `confirm` · `continue_first_visit` · `change_number` · `link_phone` | 200 | `ok:false` · `reason: loyalty_disabled` |
| `POST /admin/pos/orders/:id/phone-entry` | 200 | `eligible:false` · `reason: loyalty_disabled` |
| `POST /admin/pos/orders/:id/ask-phone-on-display` | 409 | `type: loyalty_disabled` |
| `POST /customer-display/snapshots/:id/link-phone` | 409 | `type: loyalty_disabled` |
| `POST /admin/pos/loyalty/sessions/snapshots/:id/link-phone` | 409 | `type: loyalty_disabled` |
| `PATCH` 위 두 `snapshots/:id` 의 번호·입력 중 신호 | 409 | `type: loyalty_disabled` |

- `customer-flow` 와 `phone-entry` 는 거절도 200 으로 답하는 기존 방식을 따랐습니다.
- 발부 목록의 7곳보다 넓습니다: `continue_first_visit` · `change_number` · `link_phone` 과 `PATCH` 도 같은 흐름을 열거나 이어 가서 함께 막았습니다.
- 계속 받는 것: `cancel_entry` · `reset` · `skip` · `confirm_timeout` · `skip-phone` · 캐셔 직접 연결.
- REQ 3: `phone-entry` · `ask-phone-on-display` 가 주는 스냅샷에 `loyalty_enabled` 를 실었습니다.
- 파일 범위: `lib/loyalty/snapshot-earn.ts` 는 발부 목록에 없지만 화면에 줄 값을 정하는 자리라 고쳤습니다(앞선 시도의 변경). 금지 파일은 건드리지 않았습니다.

## REQ 4 판단 — 입력 도중 꺼짐
- `actions=[]` + 깃발이면 #556 을 합친 손님 화면에는 충분합니다(#556 코드로 확인).
- 깃발을 모르는 옛 앱을 위해 응답의 흐름 상태도 `none` 으로 보여 줍니다. 저장값은 그대로입니다.

## REQ 5 판단 — 결제 10초 뒤 서버가 스스로 해제: 범위 밖, 안 고침
- 원인: 꺼짐이면 흐름이 `none` 이라 서버가 "아직 번호를 넣을 수 있는 손님"으로 보고 자리를 계속 잡습니다. 자동 해제는 "끝난 손님"만 풉니다.
- 건드릴 파일: `modules/register_session/lifecycle.ts`(판정 함수 1개 추가) · `modules/register_session/service.ts`(`finalizeReleaseRequestsForRegister` 에 분기 1개 + 꺼짐 여부 인자) · 그것을 부르는 조회 라우트 3곳(`customer-display/snapshots/active` · `admin/pos/registers/[id]/snapshot` · `admin/pos/loyalty/sessions/snapshots/active`).
- 마이그레이션은 필요 없습니다. 별도 일감을 권합니다.
- 대안: 손님 화면이 영수증 10초 뒤 `skip-phone` 을 한 번 보내는 방법. 꺼짐에서 이 호출로 자리가 풀리는 것은 테스트로 확인했습니다(호출 10초 뒤).

## 실측
이번 세션에서 로컬 일회용 DB 로 다시 돌린 것 (`bash scripts/it.sh <이름>` · 모두 exit 0 · 실패 0):

| 테스트 | 통과 |
|---|---|
| `loyalty-off-no-phone` (새 테스트) | 25 |
| `cd-pos-sync-v4` (파일 3개) | 27 |
| `loyalty-enabled-flag` | 1 |
| `link-earn` | 7 |
| `customer-link` | 12 |

- `commerce-core` typecheck 통과 · #556 · #557 과 병합 충돌 없음.
- 로그: `/private/tmp/claude-501/s/632840331255/scratchpad/<이름>.log` (임시 폴더라 지워질 수 있음)
- 앞선 시도의 기록이며 이번에 다시 돌리지 않은 것: 수정 전 코드에서 새 테스트 20 실패 / 5 통과 · 기존 통합 19개 파일 181 통과 · check:pr 5개 통과.
- CI: 가벼운 검사와 `heavy-mac-cd` 통과 · `heavy-mac-pos` 대기 중.

## 남음
1. `heavy-mac-pos` 초록 확인 — 오케
2. 결제 10초 뒤 서버 자동 해제(REQ 5) — 새 일감 필요
3. fork `e2e-cd-pos`(필수 아님) 5 실패 · 3 통과 — PR 본문에 적힌 앞선 시도의 기록입니다. 시험 DB 에서 적립이 꺼져 있고 main 에서도 빨강이던 시험이라, 이 PR 때문인지 가르지 못했습니다. 시험 DB 에서 적립을 켜고 다시 돌려야 합니다.
4. 미검증: 실제 POS · 손님 화면 기기, #556 과 합친 상태. 이 PR 만의 화면 확인 항목은 없고, Kyu 실기는 W3~W5 뒤 한 번에 합니다.

이연 순증감: **+1** (새로 미룸 2: 위 2 · 3번 / 끝냄 1: W1 리뷰에서 미룬 "스냅샷 깃발 빠짐")
