R0-1217-K · storeport #596 · APPROVE · blocker 0 · nit 6 · 본 head 45a119c1c1f8291413201369239e73937e41398c

쉬운 말 결론
- 손님이 번호를 넣는 중 Hand over 를 눌러도 이제 넣던 번호가 안 지워진다 (main 에서 새 시험 2개 빨강 → 이 가지에서 2개 초록, 로컬 실측).
- 매니저 PIN 규칙은 그대로다: 화면에 한 번도 못 뜬 주문은 Hand over 즉시 놓이고 PIN, 화면에 떠 있던 주문은 손님 흐름이 끝나 놓인 뒤에만 PIN.
- Kyu iPad 실기: 번호 몇 자리 넣은 채 Hand over → 자리 유지 · 그동안 카트 #2 Payment 잠김 → OK/Skip(또는 30초 무입력 자동 Skip) + 10초 뒤 카트 #2/Welcome.

막힌 것: 없음. (같은 계정이라 GitHub APPROVE 가 거절됨 → COMMENT 리뷰 첫 줄 `판정: APPROVE`.)
머지 조건: heavy-cloud(리뷰 시각 IN_PROGRESS) · fork e2e-cd-pos(QUEUED) 초록 뒤 오케가 머지.

## PR 리뷰 주소
https://github.com/CuriocityDevAi/storeport/pull/596#pullrequestreview-6381859750 (COMMENTED · commit 45a119c · `storeport/pull/596` 확인, 올리기 전 `gh repo view` · `gh pr view 596` 로 리포/번호 두 번 확인)

## 1. 규칙 대사표 (7줄)
6줄 원문과 맞음. 1줄 줄번호만 어긋남: "12-02 :23 끝남 · 캐셔 초기화" → 실제 `decision-cd-thankyou-20261202.md:18`(캐셔 초기화 R-C) · `:22`(끝남). nit.

## 2. 회귀 재현 (로컬 postgres · scratch worktree)
| 대상 | 명령 | 종료 | 합계 |
|---|---|---|---|
| main 20a1933 + 새 spec 복사 | `PORT=24612 TEST_TYPE=integration:pos NODE_OPTIONS=--experimental-vm-modules npx jest --runInBand --forceExit /m0-1216-b-handover-during-entry.spec` | 1 | 2 failed/2 (Expected in_progress · Received released) |
| 가지 45a119c | 같은 명령 (PORT=24611) | 0 | 2 passed/2 |

## 3. 변이 시험 (scratch 사본 · 커밋 없음 · 끝나고 worktree 삭제)
| 변이 | 단위 | 새 spec | cd-occupancy-server | reopened-pin |
|---|---|---|---|---|
| (a) 언제나 즉시 `hold=false` | 4 빨강/203 (종료 1) | 2 빨강/2 (1) | 2 빨강 A1·F (1) | 112 초록 (0) |
| (b) 언제나 기다림 `onDisplay=true` | 203 초록 (0) | 2 초록 (0) | 1 빨강 A2 (1) | 3 빨강 (1): Hand over→Phone entry→PIN · 11분 예약 · QR 대기 Hand over |
두 방향 다 잡힘. (b) 는 통합만 잡고 단위는 못 잡음(nit 2·3).

## 4. PIN ④
- 가드 `polledSincePaid && !isWaitingTurn` 일 때만 hold. 못 뜬 주문은 즉시 `cd_released_at` → `leavingAt` 이 `left_display_at=now` → PIN. 변이 (b) 에서 reopened-pin ④ 시험 3개 빨강 = 가드가 실제로 ④를 지킴.
- 발부 범위 밖 시험 2개 = **규칙 쪽으로 맞춤 (고장 덮기 아님)**: link-pin-sequences 는 hold 응답이면 아직 안 떠남, 나중 놓임은 모델 `:272` 가 화면 전환으로 잡음. reopened-pin Hand over 갈래는 11-29:17 · 12-02:25 대로 "직후 화면 유지" 어설션 추가 + 결론(PIN 필요) 유지. PIN 판정 코드 무변경.

## 5. 잠금 길이
confirmed/skipped = 10초 창. entering/keypad = 서버 상한 없음 → 손님 화면 앱 keypad timeout → `handleTimeout`(apps/customer-display/app/index.tsx:684) → `skipPhoneOnServer` → skipped 10초 → finished → POS/CD 폴링의 `finalizeReleaseRequestsForRegister (1)` 승격. 손님 화면이 살아 있으면 최대 ≈30초+10초(12-02 흐름과 동일). `link_open_until` 까지 붙잡는 길은 손님 화면이 죽었을 때뿐 → 탈출 = 초기화 아이콘 · held "손님 화면 2" 일감(nit 5).

## 6. 시험 합계 (main 20a1933 vs 가지 45a119c · 로컬)
| 묶음 | main | 가지 |
|---|---|---|
| 단위 `TEST_TYPE=unit jest --testPathPattern="register_session/__tests__\|link-pin-sequences"` | 201/201 종료 0 | 203/203 종료 0 |
| 통합 cd-occupancy-server | 15/15 종료 0 | 15/15 종료 0 |
| 통합 m0-1213-ah-reopened-pin (TEST_TYPE=integration:loyalty) | 112/112 종료 0 | 112/112 종료 0 |
| 통합 새 spec | 0/2 종료 1 | 2/2 종료 0 |
실패 목록 증가 0. PR CI: check · route · markers-and-forbidden · changes-filter SUCCESS / heavy-cloud IN_PROGRESS / fork e2e-cd-pos QUEUED (미검증 — 리뷰 시각 미완).
기타: `pnpm install --frozen-lockfile --offline` 종료 0 (scratch 4곳) · `gh pr review --approve` 거절(own PR) → `gh pr review --comment` 종료 0.

## nit 6 (머지 막지 않음 · 리뷰 본문에 상세)
1. 대사표 12-02 :23 줄번호.
2. cd-occupancy A2 전제 낡음(M1-1213-Q 로 paid 기준 창 → 실제 in_progress, DBG 실측 remaining≈9975ms) · 폴링 안 해서 통과할 뿐 → paid_at 11초 전 + 폴링 1회.
3. 단위 "PIN ④" 시험은 phone_deferred 라 가드 없이도 released → 가드 고정 못함. PR 본문 "단위가 ④ 고정" 과장.
4. reopened-pin Hand over 갈래에 "직후 left_display_at 비어 있음" 1줄 더.
5. 손님 화면 죽은 채 entering 이면 Hand over 로 못 풀림(main 은 풀림) → 초기화 아이콘 · 손님 화면 2 일감에서.
6. 결제 직후 첫 폴링 전(폴링 주기 이내) Hand over 는 즉시 놓임 — 기록만.

## 이연 순증감
+0 (새로 미룬 것 0 · nit 6개는 리뷰 제안이며 이연 등록 안 함 − 끝낸 미룬 것 0) = **0**

## 미검증
- 브라우저/iPad 실화면 e2e · POS Payment 비활성 표시(fork) — PR 도 미검증으로 적음 · fork e2e-cd-pos CI 미완.
