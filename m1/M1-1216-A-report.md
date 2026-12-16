M1-1216-A · 규칙 위반 확인 · 회귀(7f8564e · storeport #539 · 2026-12-04) · 고칠 파일 storeport `apps/commerce-core/src/modules/register_session/service.ts`(requestCdReleaseForOrder) + 시험 3개(단위 1 · 통합 1 · CD-POS e2e 1)

## 쉬운 말 결론
1. 손님이 번호를 넣는 중에 캐셔가 Hand over 를 누르면, 서버가 손님 화면을 바로 놓아 버린다(`cd_released_at` 를 즉시 씀). 손님 화면은 이 신호를 받으면 무조건 첫 화면으로 돌아가서 번호가 지워진다.
2. 처음부터 이랬던 게 아니다. 11-29 구현은 "진행 중이면 기다렸다 끝나면 놓기"였다. 12-04 #539 가 Points earned 가 남는 문제(R029 · 12-02 15:26)를 고치면서 "언제나 바로 놓기"로 바꿨고, 같은 날 16:31 에 Kyu 가 정한 "Hand over 를 눌러도 감사합니다까지 다 보여 준다"와 11-29 규칙 1을 함께 깼다. 시험도 그 동작에 맞게 고쳐져서 잡지 못했다.
3. 고칠 곳은 서버 함수 한 곳(약 10줄)이다. POS · 손님 화면 앱은 이미 "기다렸다 놓는" 약속대로 짜여 있다. #584 가 같은 파일을 크게 바꾸므로 #584 머지 뒤에 고치기를 권한다. #588 · #584 둘 다 이 동작을 바꾸지 않는다(두 head 모두에서 재현됨).

막힌 것 없음. 코드 수정 · 커밋 · PR 없음(진단만). 재현 시험은 storeport 임시 worktree 에서만 돌렸고 지웠다.

---

## 1. 재현 (실측)

방식: storeport 통합 시험(`medusaIntegrationTestRunner` = 로컬 Postgres 위에 시험마다 새로 만든 임시 DB · `.env` 없음 → 개발/운영 DB 안 닿음 · Xendit 안 부름). 결제는 `markSnapshotPaid` 로 흉내 냈다. 손님 화면은 같은 순서를 "결제 완료 → 번호 입력 중(entering · 10자리 `081*****78`) → POS Hand over(= `POST /admin/pos/orders/:id/request-cd-release`) → 손님 화면 폴링(`GET /admin/pos/registers/:id/snapshot`)"으로 돌리고, 손님 화면이 받는 값을 로그로 남겼다. 설계심 화면(브라우저)은 띄우지 않았다 → **설계심 화면 녹화 = 미검증**.

시험 파일(커밋 안 함): `/private/tmp/claude-501/s/138997830906/scratchpad/zz-repro-m1-1216-a.spec.ts`
명령: `PORT=239xx TEST_TYPE=integration:pos NODE_OPTIONS=--experimental-vm-modules npx jest --runInBand --forceExit --testPathPattern="/zz-repro-m1-1216-a\.spec"` (apps/commerce-core)
기대(규칙): Hand over 뒤에도 `cd_released_at` = null(손님 화면 유지).

| 기준 | 종료 코드 | 합계 | Hand over 직후 손님 화면이 받는 값 | 로그 |
|---|---|---|---|---|
| storeport main `ff341a2` | 1 | 1 failed / 1 | `cd_occupancy_state: in_progress → released` · `cd_released_at: null → set` · `phone_entry_open: true → false` · `cd_occupant: in_progress → null` | `…/scratchpad/repro-ff341a2.log` |
| `ff341a2` + #539 이전 로직(service.ts 1줄 되돌림) | 0 | 1 passed / 1 | `cd_occupancy_state: in_progress` 유지 · `cd_release_requested_at: set` · `cd_released_at: null` · `phone_entry_open: true` · `cd_occupant: in_progress` | `…/scratchpad/repro-pre539.log` |
| PR #584 head `486ecaf` | 1 | 1 failed / 1 | main 과 같음(released) | `…/scratchpad/repro-pr584.log` |
| PR #588 head `0e5fe11` | 1 | 1 failed / 1 | main 과 같음(released) | `…/scratchpad/repro-pr588.log` |

손님 화면 판정: `npx vitest run src/lib/__tests__/cd-screen-selector.test.ts -t isCdSnapshotReleased` (apps/customer-display @ff341a2) → 종료 0 · 8 passed. `cd_released_at` 이 있거나 `cd_occupancy_state='released'` 이면 `true` → `app/index.tsx:373` 에서 흐름 상태를 보지 않고 `MainScreen`(Welcome) 으로 바뀐다. 그래서 입력 중이던 번호가 사라진다.

곁가지로 본 것: main 에서는 Hand over 뒤 `cd_occupant` 가 null 이 되므로 카트 #2 의 결제 버튼도 안 잠긴다(fork `app/checkout/[draftOrderId].tsx:135` 판정식 = occupant in_progress 일 때만 잠금). 11-29 규칙 3("Payment 버튼만 비활성")도 함께 깨져 있다. #539 이전 로직에서는 occupant 가 in_progress 로 남아 잠긴다(서버 값 기준 · POS 화면 미검증).

## 2. 원인 `파일:줄`

순서대로:
1. **ⓐ POS fork (정상 · 원인 아님)** `app/checkout/success/[orderId].tsx:208` — `onHandOver` 가 `requestCdRelease.mutate(orderId)` 를 보낸다(Sell 복귀 latch `app/(tabs)/sell.tsx:103` 도 같은 호출). 훅 주석 `api/hooks/customer-flow.ts:115-117` 은 "서버가 in_progress → 완료 대기, finished → 즉시 해제"라는 옛 약속 그대로다.
2. **ⓑ 서버 (뿌리)** storeport `apps/commerce-core/src/modules/register_session/service.ts:2085-2092` (`requestCdReleaseForOrder`) — `deriveCdOccupancy` 를 보지 않고 언제나 `cd_released_at: now` 를 쓴다. 번호 입력 중(entering)도, Points earned · 감사합니다 10초 창 중도 바로 놓는다. 끝날 때 놓아 주는 승격 경로 `finalizeReleaseRequestsForRegister` (`service.ts:2161-2172`, "cd_release_requested_at + finished → released")는 살아 있지만 쓰이지 않는다.
3. **ⓒ 손님 화면 (받은 대로 그림 · 원인 아님)** `apps/customer-display/app/index.tsx:373` → `isCdSnapshotReleased` (`src/lib/cd-screen-selector.ts:24-31`) 가 true 면 흐름 상태와 상관없이 Welcome 으로 간다. 서버가 "진행 중엔 놓지 않는다"를 지키면 손님 화면 앱은 고칠 필요가 없다(11-29 설계상 "놓기"는 이미 끝난 뒤의 신호).

## 3. 규칙 정본

- `curiocity-relay/ledger/decision-cd-occupancy-20261129.md:17` — "1. **Hand over**: POS 는 Sell 로. 손님 화면은 진행 중이면 그대로 두고 끝나는 순간 초기화, 이미 끝났으면 즉시 초기화." (진행 중 정의 같은 파일 15줄: "번호 입력 중, 또는 Points earned 화면이 뜨고 5초 이내") · 규칙 3(19줄): 카트 #2 담기 · Checkout 허용 · Payment 버튼만 비활성.
- `curiocity-relay/ledger/decision-cd-thankyou-20261202.md:25` — "1. Hand over: POS 는 Sell · 손님 화면은 진행 중이면 감사합니다 5초까지 끝낸 뒤 Welcome/다음 카트." (진행 중 = 번호 입력 중 · Points earned 5초 · Skipped 5초 · 감사합니다 5초 · 같은 파일 21-23줄) · Kyu 원문 16:31 "이 과정에서 POS 에서 hand over 를 눌러도 감사합니다 화면까지는 다 보여줬으면 좋겠어".
- 엇갈리는 기록: `ledger/decision-kyu-sim-test-20261202-1526.md:7` (R029 · 15:26) "hand over 을 눌러서 … 손님화면은 아직 point earned 로 남아있음. (여기도 초기화면으로 바뀌어야 정상)". 이 말은 같은 날 16:31 결정(감사합니다까지 다 보여 줌)으로 다듬어졌는데, #539 는 15:26 문장만 보고 "언제나 즉시"로 갔다. 이후 이를 되돌리거나 확인한 결정 파일은 찾지 못했다(12-04 이후 decision-* 에서 Hand over 를 다룬 것은 `decision-kyu-answers-20261213-1132.md` PIN ④ · `decision-sim-map-v2-20261204.md` 둘이고, 둘 다 이 규칙과 무관). 명세(specs/…) 갱신은 12-02 파일 자체가 "미완"으로 적어 두었다.

## 4. 언제부터 (git 근거)

- 11-29 `78816f6` (storeport) — `requestCdReleaseForOrder` 첫 구현: `if (occ.state === "finished") patch.cd_released_at = now` → 진행 중이면 요청만 기록하고 끝나면 승격. **규칙대로였다.**
- **회귀 = `7f8564e` · storeport #539 · 2026-12-04 11:23 · "fix(cd): M1-1203-Y — request-cd-release 명시 호출 시 in_progress 여도 즉시 released"** (`git blame service.ts:2085-2091` → 7f8564e). diff: `if (occ.state === "finished")` 조건을 지우고 `cd_released_at: now` 를 언제나 씀.
- 시험이 못 잡은 이유(한 줄): 같은 PR 이 시험을 새 동작에 맞췄다 — `register_session/__tests__/m1-1203-y-request-cd-release-immediate.unit.spec.ts` 의 "entering(번호 입력 중) + cd_released_at 세팅 → 즉시 released (입력 중 Hand over)"가 버그를 계약으로 굳혔고, 통합 시험 `integration-tests/pos/cd-occupancy-server.spec.ts` A1 · F 도 "in_progress 중 request-cd-release → released"를 기대하도록 바뀌었다. fork e2e `e2e/cd-pos/m3-1129-c-handover.spec.ts` 는 "Hand over 뒤 결국 main-screen"만 봐서 "바로"와 "감사합니다 뒤"를 구분하지 못한다.

## 5. 열린 PR 과의 관계

| PR | head | 이 동작을 바꾸나 | head 에서 재현 | 고칠 파일과 겹침 |
|---|---|---|---|---|
| storeport #588 (손님 화면 번호 잠금 · M1-1214-M) | `0e5fe11` | 아니오 — `customer-display/app/index.tsx` · `snapshot-api.ts` 등. `requestCdReleaseForOrder` 안 건드림 | 예 (종료 1 · released) | 서버 파일 겹침 없음. 손님 화면 쪽은 고칠 필요가 없어 실질 충돌 없음 |
| storeport #584 (Hand over 한 주문의 PIN · M0-1213-AH) | `486ecafb` | 아니오 — 단, `cd_released_at` 이 처음 써질 때 `left_display_at` 을 함께 쓰는 갈고리를 `service.ts` · `lifecycle.ts` 에 넣음 | 예 (종료 1 · released) | **겹침** — `service.ts` · `lifecycle.ts` 같은 파일. 고친 뒤에는 Hand over 순간이 아니라 "끝난 순간"에 `cd_released_at` 이 써지므로 `left_display_at` 시각도 늦어진다(PIN ④ 판정 시점 영향 · 확인 필요) |

## 6. 고칠 계획 (제안만)

선택지 · 채택 · 이유:
- A. 서버 `requestCdReleaseForOrder` 를 11-29 동작으로 되돌림(진행 중이면 요청만 기록 · `finalizeReleaseRequestsForRegister` 가 끝날 때 승격) / B. 손님 화면이 released 를 받아도 입력 중이면 무시 / C. POS 가 진행 중이면 request-cd-release 를 늦게 보냄.
- **채택 권장 = A.** 뿌리가 서버 한 곳이고, 승격 경로 · POS 잠금 판정 · 손님 화면이 모두 A 를 전제로 이미 짜여 있다. B · C 는 같은 규칙을 세 곳에 나눠 두어 다시 어긋난다.

건드릴 파일(storeport):
| 파일 | 크기 | 내용 |
|---|---|---|
| `apps/commerce-core/src/modules/register_session/service.ts` (`requestCdReleaseForOrder`) | ±10줄 | `deriveCdOccupancy(target, now).state === "finished"` 일 때만 `cd_released_at = now`, 반환 `state` 를 `in_progress \| released` 로 복구 |
| `…/__tests__/m1-1203-y-request-cd-release-immediate.unit.spec.ts` | ~40줄 고침 | entering · confirmed 10초 창 → in_progress 유지, finished → released 로 기대값 뒤집기 |
| `integration-tests/pos/cd-occupancy-server.spec.ts` A1 · F | ~30줄 | 고치기 전 = released(실패) · 고친 뒤 = 요청만 기록 → 폴링에 occupant in_progress · 카트 #2 `payment_locked`/occupant 확인 → 시간 흘린 뒤 released |
| (새) e2e `apps/customer-display/e2e` 또는 fork `e2e/cd-pos` 1개 | ~80줄 | 번호 입력 중 Hand over → 키패드 · 입력한 자리 수 유지 → 손님 OK → Points earned 5초 → 감사합니다 5초 → Welcome, 그 사이 POS 는 Sell · 카트 #2 담기 가능 · Payment 비활성 |

POS fork 는 고칠 필요 없음(훅 주석이 이미 옛 약속 그대로). 손님이 떠난 경우는 손님 화면 키패드 30초 무입력 자동 Skip(`app/index.tsx:286` keypad_timeout_sec) → Skipped 5초 · 감사합니다 5초 → finished → 승격으로 풀린다(코드 읽기 · **미검증**). 캐셔는 언제나 초기화 아이콘(`releaseCdForRegister` · 상태 무관 즉시)을 쓸 수 있다.

R029(Points earned 가 남음)가 다시 생기지 않는지: 12-02 16:31 결정대로라면 Points earned → 감사합니다 → Welcome 이 Hand over 와 상관없이 10초 안에 끝나야 정상이다. 12-02 15:26 당시 "남음"의 뿌리는 자동 복귀가 없던 것(S2)이었고 지금은 `shouldAutoReleaseFinishedOccupantNoCart` (M1-1202-E) 가 있다. 고친 뒤 e2e 로 "Hand over 뒤 최대 10초 안에 Welcome"을 함께 확인할 것.

일감 합치기: '손님 화면 1 · 2'(결제 **전** 입력 중 지키기 · `m3/M3-1214-H-report.md` · `decision-kyu-answers-20261213-1132.md:91-93` "#584 머지 뒤(같은 파일)")와 **한 일감으로 합치기를 권한다** — 같은 `service.ts` · `lifecycle.ts` 의 점유 판정이고 둘 다 "진행 중 손님 화면은 지키고 결제 버튼만 잠근다"는 같은 규칙이다. 다만 이번 건은 10줄짜리 되돌림이라 먼저 따로 내도 된다.

머지 순서 권장: **#584 → (이 수정) → '손님 화면 1·2'** · #588 은 독립(앞뒤 무관). #584 뒤에 하는 이유 = 같은 함수 주변 충돌 회피 + `left_display_at` 시각이 "Hand over 순간 → 끝난 순간"으로 바뀌는 영향을 #584 시험 위에서 한 번에 확인.

## 실제로 돌린 명령 · 종료 코드 · 합계
- `jest … zz-repro-m1-1216-a` @ff341a2 → 1 · 1 failed/1
- 같은 시험 @ff341a2 + #539 이전 로직 → 0 · 1 passed/1
- 같은 시험 @#584 `486ecaf` → 1 · 1 failed/1
- 같은 시험 @#588 `0e5fe11` → 1 · 1 failed/1
- `vitest run cd-screen-selector.test.ts -t isCdSnapshotReleased` @ff341a2 → 0 · 8 passed (67 skipped)
- 로그: `/private/tmp/claude-501/s/138997830906/scratchpad/{repro-ff341a2,repro-pre539,repro-pr584,repro-pr588,cd-released}.log`
- 미검증: 설계심 브라우저 화면 재현 · 실제 QRIS 흉내(Generate QR · Simulate payment) 경로(결제는 `markSnapshotPaid` 로 대신) · POS 화면의 Payment 잠금 표시 · 30초 자동 Skip 뒤 풀림.
- 전화번호는 로그에서 가렸다(`081*****78` · 시험용 가짜 번호). 매니저 PIN 은 쓰지 않았다.

## 이연 순증감
+1 (새로 미룸: 이 수정 구현 · 이번에 끝낸 미룬 것 0)
