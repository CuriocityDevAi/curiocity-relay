M0-1216-B · 막힘 · storeport PR 없음(커밋 `1423160` 은 로컬에만 있음) · 수정과 시험은 모두 초록인데, push 직전 훅이 이번 변경과 상관없는 "외부 저장소 43일 묵음(STALE)" 검사로 막았다

쉬운 말 결론:
1. 번호를 넣는 중에 Hand over 를 눌러도 이제 손님 화면이 지워지지 않는다. 손님이 다 끝내면(Points earned 5초 → 감사합니다 5초) 그때 화면을 놓는다. 화면에 한 번도 안 뜬 주문은 지금처럼 바로 놓으므로, PIN ④ 규칙은 그대로다.
2. 시험 결과: 새 순서 시험 2/2, 점유 통합 시험 15/15, PIN 시험 전체 112/112, 단위 시험 전체 1138/1138(1개 건너뜀)이 초록이다. typecheck 오류 0, 이름 검사 통과. 순서 시험에서 "OK 뒤 10초가 지나면 손님 1이 놓이고 화면이 다음 카트로 넘어간다"도 확인했다(R029 재발 없음).
3. Kyu 가 실기로 볼 것(PR 이 올라간 뒤): 손님 화면에서 번호를 몇 자리 넣은 채 POS 에서 Hand over 를 누른다 → 넣던 자리가 그대로 남는지 본다 → OK → Points earned → 감사합니다 → Welcome(또는 카트 #2)으로 가는지 본다. 그동안 카트 #2 Payment 가 잠겨 있는지도 본다.

**막힌 것**: storeport `git push -u origin M0-1216-B` 실행 → husky pre-push 의 `scripts/upstream-tracking-check.sh` 가 종료 1 로 실패.
- 실패 내용: `agilo-medusa-pos-starter` · `medusa-dtc-starter` · `narisolutions-medusa-plugin-pos` · `narisolutions-medusa-pos` 4곳 모두 `last_rebase=2026-11-04 · 43일 경과(임계 42일)`.
- 이번 변경과는 무관하고, 날짜 때문에 어제부터 걸리는 검사다. 지금은 다른 일감도 모두 같은 곳에서 막힌다.
- `--no-verify` 우회는 CLAUDE.md 금지 규칙이라 쓰지 않았다.
- 풀 사람: 오케 또는 Kyu. external-refs 의 `last_rebase` 를 갱신하거나(upstream 확인), 임계 정책을 정하면 된다.
- 풀린 뒤 할 일: 워크트리 `~/curiocity-live/storeport-wts/M0-1216-B` 에서 `git push -u origin M0-1216-B` 를 하고 PR 을 연다. PR 본문은 아래 "PR 본문 초안"을 그대로 쓰면 된다.

## 바꾼 것 (storeport · 가지 `M0-1216-B` · 기준 main `76ed551` · #584 포함)
| 파일 | 내용 |
|---|---|
| `apps/commerce-core/src/modules/register_session/service.ts` `requestCdReleaseForOrder` | 손님 화면이 결제 뒤 이 주문을 실제로 가져갔고(`polledSincePaid` · `!isWaitingTurn`), 진행 중(`deriveCdOccupancy`=in_progress)이면 `cd_release_requested_at` 만 적고 `state:"in_progress"` 로 답한다. 그 밖에는 지금처럼 바로 `cd_released_at` 을 적는다. `finalizeReleaseRequestsForRegister` 는 손대지 않았다(가지 (1) 이 끝난 뒤 승격한다). |
| `…/__tests__/m1-1203-y-request-cd-release-immediate.unit.spec.ts` | 순수 함수 시험이던 것을 실제 서비스 메서드 시험(메모리 DB)으로 바꾸고 기대값을 뒤집었다. 뒤집은 이유는 주석에 있다. 시험 7개(입력 중 · Points earned · Skipped → in_progress / 끝남 → released / 창이 끝나면 승격 · 떠난 시각 / PIN ④ 차례 대기 → 바로 released / 멱등). |
| `integration-tests/pos/cd-occupancy-server.spec.ts` A1 · F | A1: 입력 중 Hand over 를 하면 in_progress 이고 손님 화면이 유지되며 `left_display_at` 이 없다. F: 요청만 기록 → 창 안에서는 손님이 화면을 잡고 있고 → 창이 끝나면 released 가 되며 `left_display_at` = `cd_released_at`. |
| (새) `integration-tests/pos/m0-1216-b-handover-during-entry.spec.ts` | 순서 시험 2개 (아래). |
| `src/lib/customer-flow/__tests__/link-pin-sequences.unit.spec.ts` | 모델이 "Hand over = 언제나 떠남"으로 보던 것을 "released 일 때만 떠남"으로 바꿨다(1줄). **발부 범위 밖 파일이다**. 이걸 고치지 않으면 10/10 빨강이었다. |
| `integration-tests/loyalty/m0-1213-ah-reopened-pin.spec.ts` | **발부서에 "돌리기만"이라고 된 파일인데 고쳤다**. 이유는 아래 PIN ④ 항목에 있다. |
| `docs/feature-map.yaml` | 새 spec 1줄 등록. |

## 규칙 대사표
| 규칙 줄 | 내용 | 고친 뒤 동작 | 근거(시험) |
|---|---|---|---|
| 11-29 :15 | 진행 중 = 번호 입력 중 · Points earned 5초 안 / 끝남 = 5초 경과 · Skip | `deriveCdOccupancy` 그대로(12-02 로 창 10초) | 단위 1~4 |
| 11-29 :17 규칙 1 | Hand over: 진행 중이면 그대로 두고 끝나는 순간 초기화 · 이미 끝났으면 즉시 | 진행 중이면 요청만 → 끝날 때 승격 · 끝났으면 즉시 | 단위 1·2·5 · A1 · A2 · F |
| 11-29 :18 규칙 2 | Hand over 없이 다음 카트: 끝날 때까지 기다렸다 넘어감 | 변경 없음(자동 넘김 경로 그대로) | 기존 G1 · E 초록 |
| 11-29 :19 규칙 3 | 진행 중엔 카트 #2 담기 · Checkout 허용 · Payment 만 비활성 | 카트 #2 를 만들 수 있고, `cd_occupant` = 손님 1 · in_progress 로 남는다(POS 잠금 판정의 입력). main 에서는 Hand over 뒤 occupant 가 null 이 되어 잠금이 풀렸다 | 새 시험 ④ |
| 12-02 :21-22 | 진행 중 = 입력 중 · Points earned 5 · Skipped 5 · 감사합니다 5 / 끝남 = 감사합니다 5초 경과 등 | 확인 시각부터 10초(창)가 in_progress | 새 시험 ⑤ (7초 = 유지 · 10.2초 = 놓임) |
| 12-02 :25 규칙 1 | Hand over: 진행 중이면 감사합니다 5초까지 끝낸 뒤 Welcome/다음 카트 | 같다 | 새 시험 ⑥ · 두 번째 시험(Welcome) |
| 12-02 :23 끝남 · 캐셔 초기화 | 초기화 아이콘은 언제나 즉시 | `releaseCdForRegister` 손대지 않음 | 기존 B1 초록 |

## PIN ④ 판정 (`decision-kyu-answers-20261213-1132.md:86`: 화면에 한 번도 못 뜬 주문에 Hand over → 처음 띄워 번호를 넣으면 PIN)
- **처음 수정(진행 중이면 무조건 기다림)에서는 ④가 깨졌다.** 차례를 기다리던 주문(`phone_deferred`, 화면에 안 뜸)도 `deriveCdOccupancy`=in_progress(`isPhoneEntryOpen`)라서, Hand over 를 눌러도 놓이지 않았다. 그래서 떠난 시각이 적히지 않았고 PIN 도 묻지 않았다.
  - 모델 순서 시험이 "옆 손님이 입력 중(차례를 기다림)" 등에서 잡았다.
- **고친 판정**: 기다리는 것은 화면이 결제 뒤 그 주문을 실제로 가져간 경우(`polledSincePaid && !isWaitingTurn`)뿐이다. 차례를 기다리던 주문은 바로 놓인다.
  - 이때 `leavingAt` 은 `cd_release_requested_at` 이 있으면 `isWaitingTurn`=false 이므로 `left_display_at = now` 를 적는다. 따라서 ④는 그대로 PIN 이다.
  - 이 경우는 단위 시험 "PIN ④ — 차례를 기다리던 주문은 Hand over 즉시 released · 떠난 시각 = 지금"이 고정한다.
- **화면에 떠 있던 주문**: `left_display_at` 이 "Hand over 누른 순간"이 아니라 "손님 흐름이 끝나 놓인 순간"에 적힌다. #584 의 `updateOrderSnapshots` → `leavingAt` 갈고리를 그대로 쓴다(F · 새 시험 · 단위 2 에서 확인).
  - 그 사이에는 주문이 아직 화면에 떠 있으므로 "떠난 적 없는 주문 = PIN 없음"(12-13 22:22)과 맞는다.
- **reopened-pin 첫 전체 실행에서 1개가 빨강이었다**: `C · QR 결제 대기가 겹침 › 입력만 시작하고 떠남(Hand over): PIN 필요`. 시험은 "입력 중 Hand over = 떠남 → 곧바로 PIN"을 기대했다.
  - 제품 동작과 Kyu 규칙 중 **규칙 쪽에 맞췄다**. 11-29 :17 · 12-02 :25 는 입력 중 Hand over 를 해도 화면을 둔다고 정한다. 아직 떠나지 않았으니 PIN 규칙(떠난 주문만 PIN)상 PIN 을 묻지 않는 것이 규칙대로다.
  - 시험의 Hand over 갈래를 이렇게 바꿨다: Hand over 직후 화면이 그 주문인지 확인 → 손님이 그대로 가 버림(skip + 10.5초) → 그 뒤 PIN 필요. 갈래의 이름("떠남")과 결론(PIN 필요)은 유지했다.
  - PIN 판정 코드(`link-pin.ts` · `link-customer-order.ts`)는 손대지 않았다.

## 새 순서 시험(서버 API 단계) 결과
`m0-1216-b-handover-during-entry.spec.ts` · 종료 0 · 2/2
1. 번호 입력 중(`phone_partial` "0812")에 Hand over → `state` in_progress → 손님 화면 폴링에 같은 주문 · `cd_released_at` null · `phone_partial` 유지 → 카트 #2 생성, occupant 는 손님 1 · in_progress(Payment 잠금 입력) → OK → 0초 · 7초에 유지 → **10.2초에 놓임** · 화면 snapshot = 카트 #2 · `payment_locked`=false · `phone_partial` 지워짐 · `left_display_at` ≥ Hand over 시각
2. 다음 카트 없이 Hand over(Points earned 중) → in_progress → 10.2초 뒤 occupant 없음 · released → Welcome 조건(snapshot 없음 또는 released)

**R029 10초 어설션**: 위 1 ⑥ · 2 에서 "OK 뒤 10.2초에 released"를 확인했다(초록).

**미검증**:
- 브라우저/아이패드 실화면 e2e(Playwright · fork e2e/cd-pos)는 만들지 못했다(시간 초과). 손님 화면 앱이 서버 값대로 그리는 것은 기존 `cd-screen-selector` · `app/index.tsx:373` 코드 읽기에만 기댄다.
- POS 의 Sell 복귀 · Payment 비활성 표시(fork)도 미검증이다.
- 손님이 떠나 30초 무입력 자동 Skip 뒤 풀리는 것은 코드 읽기만 했다(`app/index.tsx:286`).

## 명세 6번째 줄(덤)
- relay `specs/domain/loyalty-points.md` §5 에 없었다(origin/main 확인). storeport #584 본문 6번 줄을 옮겼다.
- 커밋 `ef36f75e9` · relay PR #312 https://github.com/CuriocityDevAi/curiocity-relay/pull/312 (머지 안 함)

## 선택지 · 채택 · 이유
- A. 서버가 진행 중이면 요청만 기록 / B. 손님 화면이 released 를 무시 / C. POS 가 늦게 보냄 → **A 채택** (M1-1216-A 진단 · 뿌리 한 곳).
- A 안의 세부:
  - A1. 진행 중이면 무조건 기다림 / **A2. 화면에 떠 있던 주문만 기다리고, 차례 대기 주문은 바로 놓음(채택)**.
  - 이유: A1 은 PIN ④ 를 깨고(모델 시험 빨강), 화면에 없는 주문을 붙잡아 다음 카트를 최대 2시간(`link_open_until`) 잠근다.

## 실제로 친 명령 · 종료 코드 · 합계 (apps/commerce-core · 시험용 임시 DB · Xendit 안 부름)
| 명령 | 종료 | 합계 |
|---|---|---|
| `TEST_TYPE=unit … jest --testPathPattern="m1-1203-y\|link-pin-sequences\|register_session/__tests__"` (첫 수정 A1) | 1 | 10 failed / 202 (모델 시험 · PIN ④) |
| `… jest link-pin-sequences\|m1-1203-y` (A2 · 모델 1줄) | 1 | 4 failed / 16 (단위 픽스처에 polled_at 없음) → 고침 |
| `… jest m1-1203-y` | 0 | 7 passed |
| `PORT=23961 TEST_TYPE=integration:pos … jest /cd-occupancy-server.spec` | 0 | 15 passed |
| `PORT=23962 … jest /m0-1213-ah-reopened-pin.spec` (1차) | 1 | 1 failed / 112 |
| 같은 명령 (시험 Hand over 갈래 규칙에 맞춤) | 0 | **112 passed / 112** |
| `PORT=23963 … jest /m0-1216-b-handover-during-entry.spec` | 1 → 1 → 0 | 시험 쪽 오류 2번(status 값 · payment_locked 의미) 고친 뒤 2 passed |
| `TEST_TYPE=unit … jest --silent` (전체) | 0 | 93 suites · 1138 passed · 1 skipped |
| `npx tsc --noEmit` | 0 | error TS 0 |
| `bash scripts/naming-check.sh` | 0 | PASS |
| `git push -u origin M0-1216-B` (storeport) | 1 | pre-push `upstream-tracking-check` STALE 4건 |
| relay `git push` · `gh pr create` | 0 | PR #312 |

로그: `/private/tmp/claude-501/s/028984218172/scratchpad/{lps.log,lps2.log,cdocc.log,pin.log,pin2.log,new.log,unit.log}` (임시 폴더라 지워질 수 있다)
- 시험 번호는 모두 가짜(`+62812000000xx` 등)이고, 로그에 온전한 손님 번호는 없다. 매니저 PIN 값은 쓰지도 남기지도 않았다.
- `pnpm run check:pr` 는 못 돌렸다(push 막힘으로 PR 단계 전). **미검증**

## PR 본문 초안 (push 가 풀리면 그대로 사용)
제목: `fix(cd): M0-1216-B — 번호 입력 중 Hand over 가 손님 화면을 지우던 회귀 되돌림 (11-29 규칙 1)`
- 무엇이 깨졌었나: 손님이 번호를 넣는 중에 캐셔가 Hand over 를 누르면, 서버가 손님 화면을 바로 놓아 넣던 번호가 지워지고 Welcome 으로 갔다. #539(12-04)가 "언제나 즉시"로 바꾼 탓이다. 이 바람에 카트 #2 Payment 잠금도 풀렸다.
- 고친 것: 위 "바꾼 것" 표 · 규칙 대사표 · PIN ④ 판정 · 선택지 3줄 · 시험 표를 그대로 붙인다.
- 새 e2e 경로: `apps/commerce-core/integration-tests/pos/m0-1216-b-handover-during-entry.spec.ts` (서버 API 단계 · 브라우저 e2e 는 미검증)
- `processes: [commerce-core.customer-display-snapshot]`

## 정리
- storeport 워크트리 `~/curiocity-live/storeport-wts/M0-1216-B` 는 push 를 위해 남겨 두었다(로컬 커밋 `1423160`).
- relay 워크트리 `~/projects/curiocity-relay-wts/M0-1216-B` 는 PR #312 용이다.

## 이연 순증감
- 새로 미룸: 2
  - 브라우저/아이패드 e2e(손님 화면 실화면 · POS Payment 표시)
  - storeport push · PR(훅 STALE 해소 대기)
- 끝낸 미룬 것: 2
  - M1-1216-A 가 미룬 "이 수정 구현"
  - M0-1216-A nit 3 "relay #293 명세 6번째 줄"
- 순증감 = **0**
