PR-1 #508(이어쓰기 3경로 O/O/O) · PR-2 #509(자동 Skip 제거) · 결제 전 캐셔 키패드 내리기 경로 **있음** (POST /admin/pos/customer-flow { action: 'cancel_entry' } orchestrator.ts:203-219 또는 { action: 'reset' } orchestrator.ts:339). POS UI 노출은 M1 영역.

- PR-1: https://github.com/CuriocityDevAi/storeport/pull/508 (branch `feat/M0-1130-B-cd-phone-reentry` · 커밋 `8bd0bd8`)
- PR-2: https://github.com/CuriocityDevAi/storeport/pull/509 (branch `feat/M0-1130-B-cd-skip-timer` · 커밋 `39a158f`)
- 둘 다 origin/main `6706d16d` 에서 분기, 독립 머지/되돌리기 가능 (같은 줄 겹침 없음).
- 머지 안 함. 느낌표 없는 커밋 메시지.

---

## 뿌리 표 (PR-1 — 이어쓰기 3경로)

| 경로 | 캐셔/손님 UI | 서버 action | 서버 phone_partial 처리 | FE 재진입 (수정 전) |
|---|---|---|---|---|
| (a) Re-enter | CustomerFlowUiAction=`reenter` (confirmed → entering) | `start_entry` | `orchestrator.ts:193-200` isReenter 분기 → null 리셋 (새 번호 의도) | `KeypadPanel.tsx:70` `useState("")` — 빈 입력 |
| (b) Ask again | CustomerFlowUiAction=`ask_again` (skipped → entering) | `start_entry` | `orchestrator.ts:186` 그대로 (null 리셋 안 함) | `KeypadPanel.tsx:70` `useState("")` — 빈 입력 (서버는 값 가진 채로 전달) |
| (c) Enter phone number | 손님 OrderListScreen/QrisScreen/SkippedPanel 버튼 (`ask` · none→entering) | `start_entry` | 유지 | `KeypadPanel.tsx:70` `useState("")` — 빈 입력 (서버는 값 가진 채로 전달) |

**#497 (M0-1129-H) 의 구현이 어느 경로만 다뤘는지**: 구 XState 경로 전용 — `KeypadScreen` (`app/index.tsx:722`) · `KeypadAfterScreen` (`app/index.tsx:737`) 에만 `initialDigits={snapshot?.phone_partial ?? null}` 가 꽂혔다. 실 운영 (라이브 CD-sync 계약 응답) 은 `cdSnapshot` 분기를 거쳐 `PhoneFlowScreen → KeypadPanel` 로 가므로 **세 경로 전부** 이어쓰기가 실패했다.

**부분 번호 저장 지점**: 손님 키패드 누를 때 150ms debounce → `POST /customer-display/snapshots/:id` body `{ phone_partial }` (`api/.../route.ts:100-102`) → `register_session/service.ts:667` `updatePhonePartial`. DB column `order_snapshot.phone_partial` (M2-1124-B 마이그레이션).

**어느 시점에 지워지는지** (= 지우는 경우):
1. **다음 손님 / 다음 주문**: snapshot.id 교체 → 새 snapshot 에 phone_partial 없음 → `initialDigits=null`. (`service.ts:1240`, `service.ts:1718` CD release 시 null 로 리셋.)
2. **캐셔 초기화 아이콘**: POS `reset` action → `orchestrator.ts:339` → state/customer_phone 리셋 (phone_partial 도 setCustomerFlow 내부에서 null 로 세팅).
3. **번호 확정 (Yes)**: `submit_phone` → `confirming`/`first_visit` → 서버가 phone_partial 흐름을 멈춤. confirm 뒤 confirmed 로 전이.
4. (추가) Re-enter (confirmed → entering) 는 "새 번호 의도" 로 phone_partial 를 null 로 리셋 — 이 PR 은 서버 로직을 건드리지 않음.

---

## 뿌리 표 (PR-2 — 자동 Skip)

| 파일:줄 | 코드 | 효과 (수정 전) |
|---|---|---|
| `apps/customer-display/src/components/cd-sync/KeypadPanel.tsx:22` | `const SKIP_TIMEOUT_MS = 20_000;` | 20초 inactivity 상수 |
| `KeypadPanel.tsx:91-96` | `timerRef = setTimeout(() => onSkip?.(), SKIP_TIMEOUT_MS)` | 20초 뒤 자동 skip |
| `KeypadPanel.tsx:99-111` | `useEffect([resetKey])` + `useEffect([digits])` | mount/입력마다 타이머 재설정 |

### 다른 자동 skip 성 타이머 (큐 요구: 표로 보고)

| 위치 | 효과 | 이 PR 조치 |
|---|---|---|
| `KeypadScreen` / `KeypadAfterScreen` 초기 20s + idle 30s | `computeCountdown` 바 + `onTimeout` fire → skip | **이미 비활성** (M0-1129-H · live conf `keypadTimeoutSec=0` · `keypad-countdown.ts:45` early return). PR 범위 밖. |
| Skipped panel 5초 자동 해제 (`SKIPPED_DISMISS_MS`) | 5초 후 영수증+Enter phone 복귀 | 정본 규칙 (M1-1129-B) · **유지**. |
| EarnedPanel points earned 5초 | Receipt → 다음 손님 | 정본 규칙 · **유지**. |
| ConfirmPanel 20s 자동 skip 문구 | 자동 skip | 이미 M0-1129-H 에서 삭제됨 (확인). |

### 결제 전 캐셔 키패드 내리기 경로 (큐 REQ5)

**서버 API 기준: 있음.** POS UI 가 버튼을 노출할지는 M1 영역.

- `POST /admin/pos/customer-flow { action: 'cancel_entry' }` — orchestrator.ts:203-219, entering→none (has_prior_phone=false) 또는 entering→confirmed (has_prior_phone=true). phone_partial=null 리셋.
- `POST /admin/pos/customer-flow { action: 'reset' }` — orchestrator.ts:339, 어떤 상태에서도 none 으로 복귀.

**POS 결제 (Cash · QRIS) 는 keypad 가 떠 있어도 안 막힘** — `/admin/pos/orders/[id]/tenders` 경로가 `customer_flow_state` 교차 검사를 하지 않음. customer_flow 와 payment 는 평행 축.

---

## 수정 전 (RED) · 수정 후 (GREEN) 로그

### 설정
- 창 **1050×1370** (Kyu 실기 폭).
- 임시 워크트리 `/tmp/m0-1130-b-red-check` (origin/main `6706d16d`) 에 신규 e2e 2개 복사 → `pnpm run build:web` → Playwright.
- 수정 후 워크트리 `~/projects/curiocity-relay-wts/M0-1130-B` (PR-1 커밋 · Playwright) + `~/projects/curiocity-relay-wts/M0-1130-B-pr2` (PR-2 커밋 · Playwright).

### 수정 전 (RED · main 6706d16d + 신규 e2e)
```
Running 12 tests using 1 worker
  ✘  e2e/m0-1130-b-phone-reentry.spec.ts:40 › REQ1-a · Re-enter · partial-5 → '12-345' (TIMEOUT)
  ✘  e2e/m0-1130-b-phone-reentry.spec.ts:40 › REQ1-a · Re-enter · full-unconfirmed → '12-3456-7890' (TIMEOUT)
  ✘  e2e/m0-1130-b-phone-reentry.spec.ts:57 › REQ1-b · Ask again · partial-5 → '12-345' (TIMEOUT)
  ✘  e2e/m0-1130-b-phone-reentry.spec.ts:57 › REQ1-b · Ask again · full-unconfirmed → '12-3456-7890' (TIMEOUT)
  ✘  e2e/m0-1130-b-phone-reentry.spec.ts:74 › REQ1-c · Enter phone · partial-5 → '12-345' (TIMEOUT)
  ✘  e2e/m0-1130-b-phone-reentry.spec.ts:74 › REQ1-c · Enter phone · full-unconfirmed → '12-3456-7890' (TIMEOUT)
  ✓  e2e/m0-1130-b-phone-reentry.spec.ts:90 › REQ2 · 다음 주문 (phone_partial 없음) → 빈 입력
  ✘  e2e/m0-1130-b-phone-reentry.spec.ts:108 › REQ3 · 결제 전(building) + 이어쓰기 (locator unexpected value "08")
  ✘  e2e/m0-1130-b-phone-reentry.spec.ts:116 › REQ3 · 결제 후(paid) + 이어쓰기 (locator unexpected value "08")
  ✘  e2e/m0-1130-b-no-auto-skip.spec.ts:20 › REQ4 · 결제 전 keypad → 60초 경과 → keypad 그대로 (skipped 로 전이)
  ✘  e2e/m0-1130-b-no-auto-skip.spec.ts:46 › REQ4 · 결제 후 keypad → 60초 경과 → keypad 그대로 (skipped 로 전이)
  ✓  e2e/m0-1130-b-no-auto-skip.spec.ts:62 › REQ5 · 손님 Skip 버튼 → Skipped 화면 전이
  10 failed · 2 passed (1.6m)
```
해석: 번호 표시 박스에 `08` prefix 만 떠 있고 뒤 숫자 (12-345 등) 가 비어 있음 → 세 경로 모두 FAIL. 60초 clock fastForward 하면 20s 자동 skip 타이머 3번 fire → keypad 사라지고 skipped panel.

### 수정 후 PR-1 (GREEN · feat/M0-1130-B-cd-phone-reentry)
```
Running 9 tests using 1 worker
  ✓  REQ1-a · Re-enter · partial-5 → '12-345' (518ms)
  ✓  REQ1-a · Re-enter · full-unconfirmed → '12-3456-7890' (337ms)
  ✓  REQ1-b · Ask again · partial-5 → '12-345' (306ms)
  ✓  REQ1-b · Ask again · full-unconfirmed → '12-3456-7890' (348ms)
  ✓  REQ1-c · Enter phone · partial-5 → '12-345' (290ms)
  ✓  REQ1-c · Enter phone · full-unconfirmed → '12-3456-7890' (269ms)
  ✓  REQ2 · 다음 주문 (phone_partial 없음) → 빈 입력 (256ms)
  ✓  REQ3 · 결제 전(building) + 이어쓰기 (220ms)
  ✓  REQ3 · 결제 후(paid) + 이어쓰기 (237ms)
  9 passed (4.1s)
```
+ 유닛: `pnpm test` 373/373 pass (M0-1130-B normalize 8 신설).

### 수정 후 PR-2 (GREEN · feat/M0-1130-B-cd-skip-timer)
```
Running 3 tests using 1 worker
  ✓  REQ4 · 결제 전 keypad → 60초 경과 → keypad 그대로 (620ms)
  ✓  REQ4 · 결제 후 keypad → 60초 경과 → keypad 그대로 (263ms)
  ✓  REQ5 · 손님 Skip 버튼 → Skipped 화면 전이 (2.8s)
  3 passed (4.6s)
```
+ 유닛: `pnpm test` 365/365 pass.

---

## gh pr checks

### PR #508 (PR-1 · 이어쓰기)
| Job | Status | Duration | Run |
|---|---|---|---|
| changes-filter | pass | 20s | 46293172453 |
| check | pass | 30s | 46293172484 |
| markers-and-forbidden | pass | 23s | 46293172453 |
| route | pass | 16s | 46293172453 |
| heavy-cloud | skipping | — | 46293172453 |
| heavy-mac-cd (필수) | pending | — | 46293172453 |
| heavy-mac-pos (필수) | pending | — | 46293172453 |
| fork e2e-cd-pos 트리거 | pending | — | 46293172443 |

### PR #509 (PR-2 · 자동 Skip 제거)
| Job | Status | Duration | Run |
|---|---|---|---|
| changes-filter | pass | 18s | 46293670605 |
| check | pass | 27s | 46293670616 |
| markers-and-forbidden | pass | 24s | 46293670605 |
| route | pass | 19s | 46293670605 |
| heavy-cloud | skipping | — | 46293670605 |
| heavy-mac-cd (필수) | pending | — | 46293670605 |
| heavy-mac-pos (필수) | pending | — | 46293670605 |
| fork e2e-cd-pos 트리거 | pending | — | 46293670563 |

(리포트 push 시점 기준. heavy-mac 잡은 self-hosted 러너 큐이므로 ~5-15분 뒤 완료 예상.)

---

## 실행 스크린샷 (ChromeHeadless · viewport 1050×1370)

`screenshots/` 하위 저장. 7개 (PR-1) + 1개 (PR-2):

- `m0-1130-b-req1-a-reenter-partial-5.png` — Re-enter 경로 · 부분 번호 5자리 (`08 | 12-345`).
- `m0-1130-b-req1-a-reenter-full-unconfirmed.png` — Re-enter 경로 · 전체 미확정 번호 (`08 | 12-3456-7890`).
- `m0-1130-b-req1-b-ask-again-partial-5.png` — Ask again 경로 · 부분 5자리.
- `m0-1130-b-req1-b-ask-again-full-unconfirmed.png` — Ask again 경로 · 전체 미확정.
- `m0-1130-b-req1-c-enter-phone-partial-5.png` — Enter phone 경로 · 부분 5자리.
- `m0-1130-b-req1-c-enter-phone-full-unconfirmed.png` — Enter phone 경로 · 전체 미확정.
- `m0-1130-b-req2-clear-next-order.png` — 다음 주문 (phone_partial 없음) → 빈 입력.
- `m0-1130-b-req4-no-auto-skip-60s.png` — 결제 전 60초 가짜 타이머 경과 뒤 keypad 그대로 유지.

CI heavy-mac-cd 가 완료되면 CI artifact 로 동일 스크린샷이 올라감.

---

## 보존 확인
- #495·#497 점유 규칙: KeypadPanel 만 수정 · 점유 로직 (register_session / cd_released) 손 안 댐.
- Skipped 5초 → 영수증+다시 입력 버튼 (규칙 9): `SKIPPED_DISMISS_MS = 5000` 그대로 (`app/index.tsx:439`).
- Points earned 5초: EarnedPanel 그대로.
- #499 키패드 3열·번호 한 줄: `KeypadPanel` width 31% · phoneFontSize 축소 그대로.
- 번호 가림 표시 · 내부 ID 미노출: 건드리지 않음.
- 운영 DB · 환경 변수 변경: 없음 (마이그레이션 0 · env 0).
- fork 리포 수정: 없음 (`apps/customer-display` + `apps/commerce-core` 만).
- `~/projects/agilo-fork-test` 사용: 안 함.
- PR #506 (loyalty-earn-on-paid) 파일 건드림: 없음 (`git diff --stat 6706d16d..` 확인).

## 분리 순서
PR-1 과 PR-2 는 같은 `KeypadPanel.tsx` 파일을 건드리지만 서로 **다른 줄**:
- PR-1: props/useState/normalize 추가 (타이머 로직 안 건드림).
- PR-2: 타이머 상수/ref/effect 제거 (initialDigits 쪽 안 건드림).

둘 다 origin/main `6706d16d` 에서 직접 분기 → 겹침은 "같은 함수 몸체 안쪽" 뿐이라 merge 하면 양쪽 변경이 자연 통합 (실제 머지 시 간단 merge commit 1개 예상). 둘 다 독립 revert 가능.
