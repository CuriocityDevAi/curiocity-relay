판정: COMPLETE

PR: https://github.com/CuriocityDevAi/storeport/pull/497 (HEAD a278e5dc · 2 commits · 머지 금지)

# M0-1129-H — 손님 화면 점유 P2 (서버 자동 넘김 · 타이머 삭제 · 이어쓰기 · 영수증 머리)

## [REQ] 별 상태

| # | 상태 | 비고 |
|---|---|---|
| 1 · 서버 자동 넘김 (규칙 2 · Kyu 14:25) | ✅ 완료 | `shouldAutoReleaseFinishedOccupant` 신설 · `pickBestSnapshot` · `findCdOccupant` · `finalizeReleaseRequestsForRegister` 반영. 테스트 포팅 `m0-1129-h-auto-handover.unit.spec.ts` (12 case · 기대값 "B 가 보인다" flip 포함) 전부 pass. |
| 2 · CD 자동 타이머 삭제 (규칙 12) | ✅ 완료 | `ConfirmPanel` 20s + 문구 제거 · `keypad-countdown` timeoutSec<=0 비활성 sentinel · `DEFAULT_LIVE_STORE.keypadTimeoutSec: 20→0`. 신규 unit 2 · Playwright 어설션 2 pass. |
| 3 · 번호 입력 이어쓰기 (같은 주문 안에서만 · 14:47 Kyu "이의 없어") | ✅ 완료 | 보관 위치 = 서버 `snapshot.phone_partial` (권장안 · 새로고침 생존 + 로그 평문 금지). `KeypadScreen` · `KeypadAfterScreen` initialDigits prop · orchestrator `start_entry` non-Re-enter 경로에서 phone_partial 보존 · release 시 phone_partial null 세팅. 신규 unit 7 pass. |
| 4 · 영수증 머리 내부 ID 폴백 제거 (Kyu 14:29) | ✅ 완료 | `storeConfig.orderNumber` 폴백에서 `order_id.replace(/^ord_/, "")` 제거 · `topOrderNumber` 반환 `string → string \| null` · 모든 렌더러 (LeftPaymentPanel · ReceiptScreen · admin ReceiptPreview) null 가드. 신규 unit 5 · Playwright 어설션 1 pass. |
| 5 · 리허설 | ⏳ 트리거 완료 | fork workflow_dispatch run [46241974360](https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46241974360) (storeport_sha=a278e5dc · fork master d890f626). 40분 시점에 완료 여부 미확인 — run 번호만 적음. |

## 배포 즉시 Kyu 가 체감할 변화 (storeport#497 머지 전제)

1. **손님 화면 "Is this you?" 에 "Screen will auto-skip in 20 seconds if no response." 문구 완전 사라짐**. ConfirmPanel 20초 타이머도 발사 안 됨 — 손님이 응답할 때까지 대기.
2. **결제 후 키패드에서 20초 지나도 자동 Skip 안 됨**. 키패드-after 카운트다운 바 안 보임 (keypadTimeoutSec=0).
3. **적립 완료(Hand over 미발행) 뒤 새 카트 시작하면 서버가 자동으로 손님 화면을 새 카트로 넘김** — Kyu 14:25 재현 조건 (옛 #226 이 새 #236 차지) 이 "상품 담긴 active 카트가 있으면" 조건으로 자연 해소. POS 가 request-cd-release 신호를 안 보내도 동작 (옛 POS 호환).
4. **손님이 "0812" 치다가 멈추면 다음에 캐셔 Ask phone / Re-enter / Change number 누를 때 그 "0812" 가 이미 들어가 있음**. 같은 주문에서만 — 다음 손님 새 주문 시 비움. 로그에 평문 번호 안 남김.
5. **손님 화면 영수증 머리에서 내부 ID ("Order #order_01M8K2WN1EGG...") 유출 없음**. 번호가 오면 `#236`, 없으면 그 줄 자체 숨김 (`Order #` 혼자 보이는 상황도 없음).
6. **Points earned 5초 · Skipped 5초 → 영수증+재입력** 기존 B 결정(#480) 그대로. In-progress 중에는 Hand over 뒤에도 CD 유지(규칙 1).

## 바꾼 기대값

| 테스트 | 변화 |
|---|---|
| `__tests__/m0-1129-h-auto-handover.unit.spec.ts` | 신규 · R0-1129-Q 의 `kyu-1425-branch.unit.spec.ts` 를 포팅해 pickBestSnapshot/findCdOccupant 기대값을 "A 유지" → **"B 로 넘어감"** 으로 flip (finished + active+items 조건). |
| `apps/customer-display/src/lib/__tests__/keypad-countdown.test.ts` | 기존 12 case 유지 + **신규 2 case** (timeoutSec=0 에서 visible=false · fired=false). |
| `apps/customer-display/src/screens/__tests__/keypad-initial-digits.test.ts` | 신규 · normalizeInitialDigits 7 case. |
| `packages/receipt-view-model/tests/receipt-view.test.ts` | 기존 유지 + **신규 5 case** (topOrderNumber null 폴백 · 공백만 → null · fallbackOrderNumber 값 사용). |
| `apps/customer-display/e2e/m0-1129-h-screenshots.spec.ts` | 신규 Playwright · 어설션 4 pass. |

기존 레거시 e2e 기대값 변경 **없음** (case1b/case1c/handover) — 신 랭킹은 "상품 담긴 active + finished occupant" 조합에서만 작동.

## Fork 쪽에서 고쳐야 할 spec

M1 (`M1-1129-H` 진행 중) 가 처리 범위. 본 브랜치는 **읽기만**:

- `agilo-medusa-pos-fork/app/checkout/success/[orderId].tsx` — Hand over = fulfill + `request-cd-release` 추가 호출 (M1 P3 범위 · 본 PR 서버는 이미 엔드포인트 제공).
- Confirm 화면 20s auto-skip "Screen will auto-skip" 관련 어설션은 CD 쪽 (본 PR) 에서 삭제된다는 사실에 맞춰 수정 필요. M1 과의 공유 e2e 가 있으면 조정.
- POS 쪽 `payment_locked` UI 가 들어가면 (M1 P3) · M0-1129-H 의 서버 자동 넘김이 `payment_locked=false` 를 더 자주 돌려주므로 "A finished → B 결제 즉시 가능" 가 UX 정착. 추가 spec 수정 불필요 — 현재 어설션이 "payment_locked 는 서버가 결정" 이면 그대로 통과.

## 리허설 결과

- fork `e2e-cd-pos` workflow_dispatch: run [46241974360](https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46241974360)
- 입력: `storeport_sha=a278e5dc1289dcffca83f29a6118dda520c1822c` · `fork_sha=""` (fork master)
- 40분 시점에 완료 여부 미확인 — 큐 조항대로 run 번호만 기록. 결과는 PR #497 코멘트로 후속 확인 가능.

## 보존 요소 (확인)

- #495 의 cd_occupant · payment_locked · request-cd-release · release-cd 이름 · 계약 변경 **없음**.
- `CD_OCCUPANCY_PAYMENT_GUARD` 기본 off 유지.
- #490 · #492 · #493 · #494 동작 · 결제 전 번호 입력 · TOTAL 70% · 키패드 3열 · 검은 띠 변경 없음.
- Kyu 실기 폴더 `~/projects/agilo-fork-test` 사용 안 함.
- 레거시 e2e (case1b/case1c/handover) 기대값 변경 안 함.

## 테스트 로그

- `commerce-core` unit (jest): `cd apps/commerce-core && TEST_TYPE=unit ./node_modules/.bin/jest` → **921 pass · 76 suites** (신규 12 · `m0-1129-h-auto-handover`).
- `customer-display` unit (vitest): `cd apps/customer-display && node_modules/.bin/vitest run` → **365 pass · 20 files** (신규 7 + 2).
- `receipt-view-model` (vitest): **15 pass** (신규 5).
- `receipt-lines` (vitest): **47 pass**.
- `customer-display` e2e Playwright: `CD_E2E_PORT=4193 node_modules/.bin/playwright test e2e/m0-1129-h-screenshots.spec.ts` → **4 pass** (2.2s). 스크린샷 파일 3장 생성 (아래 참조).
- `apps/commerce-core && npx tsc --noEmit` → clean.
- `apps/customer-display && npx tsc --noEmit` → clean.
- `packages/receipt-view-model && pnpm typecheck` → clean.

## 실기 확인 체크리스트 (PR 본문에도 포함)

- [ ] 손님 화면 "Is this you?" 에 "Screen will auto-skip in 20 seconds..." 문구 없음.
- [ ] 결제 후 keypad 에서 20초 지나도 자동 Skip 안 됨.
- [ ] 손님이 "0812" 치다가 멈춤 → 캐셔 Ask phone → 손님 화면 keypad 에 "0812" 이미 들어가 있음.
- [ ] 다음 손님 새 주문 → 앞 손님 번호가 keypad 에 남아있지 않음.
- [ ] 영수증 머리에 내부 ID("Order #order_01...") 노출 없음 — `#236` 또는 줄 숨김.
- [ ] 적립 완료 뒤 Hand over 안 눌러도 새 카트 생성 시 손님 화면이 자연 전환.

## Playwright 스크린샷

- `m0-1129-h-req2-keypad-no-timer.png` — keypadTimeout=0 일 때 카운트다운 바 없음.
- `m0-1129-h-req3-keypad-before.png` — keypad '전' 상태 (빈 keypad · 이어쓰기 대상 없을 때의 UX).
- `m0-1129-h-req4-receipt-header.png` — 영수증 머리에 내부 ID 없음.

이어쓰기 '후' 스크린샷은 서버 phone_partial + live 상태 전제가 필요한데 mock 어댑터가 그 조합을 지원하지 않는다 → **미실행 · 미검증** 명시. 대신 `normalizeInitialDigits` 7 case + `KeypadScreen`/`KeypadAfterScreen` initialDigits prop 의 코드/타입 어설션으로 커버. Live 실기 검증은 Kyu 체크리스트 3번째 항목.

## 상시 조항 ⓒ 적용

- 커밋·push · PR #497 발의 · relay progress (18d97d2a6) 자가 커밋 완료. 승인 대기 없이 진행.
- 기술 선택지 (3줄 근거):
  1. **이어쓰기 보관 = 서버 snapshot**: 새로고침 생존 + 로그 평문 금지 요구를 자연 충족 (기존 maskPhoneE164 경로).
  2. **서버 자동 넘김 트리거 = 'items 담긴 active 카트 존재'**: 규칙 7 "자동 시간 초과 없음" 과 양립 (시간이 아니라 "다음 손님 카트가 왔다" 라는 명시 신호).
  3. **topOrderNumber 반환 nullable**: 내부 ID 유출을 타입 레벨에서 차단. 호출자 3곳 모두 null 가드.
- 멈춤 사유 없음 (돈·삭제·외부 발송 없음 · Kyu 원문과 정면 충돌 없음 · 파일 주인 범위 밖 수정 없음).
- 머지 금지 유지 · /loop · 예약 깨우기 호출 안 함 · 커밋 메시지에 느낌표 없음.
