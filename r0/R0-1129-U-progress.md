판정 후보: APPROVE (조건부 — case1c 리허설 실패가 기존 flake 임이 확인되면)

# R0-1129-U 진행 — storeport#497 리뷰 (M0-1129-H)

대상: PR#497 HEAD a278e5dc · base 368b0dc7^ = 78816f65(P1) · 18 files · 575+/58-

## [REQ] 별 현재 상태 (중간 · 실기까지 포함)

### REQ1 · 서버 자동 넘김 — ✅ 통과

- `shouldAutoReleaseFinishedOccupant` (lifecycle.ts:285): `paid` + `!cd_released_at` + `deriveCdOccupancy=finished` + `hasAnyActiveWithItems` 네 조건 전부.
- `hasAnyActiveWithItems` (lifecycle.ts:265): self 제외 + `snapshot_state=active` + `items.length>0 || item_count>0`. ID 동등성 가드 있음.
- `pickBestSnapshot` rank: finished occupant 가 shouldAuto… 조건이면 1.5→3 으로 떨어뜨림 (B 가 가져감).
- `findCdOccupant`: finished + hasAnyActive… 면 occupant 자격 제외 → payment_locked=false.
- `finalizeReleaseRequestsForRegister` (service.ts:1697): cd_release_requested_at 없이도 자동 넘김 조건 충족이면 `cd_released_at=now` 세팅 + `phone_partial: null` 같이. 옛 POS 호환.
- 로컬 재현: `TEST_TYPE=unit jest m0-1129-h-auto-handover.unit.spec.ts` → **12/12 pass**. 모든 경계(① finished+items→flip, ② in_progress 유지 — confirmed 5s 창 + skipped 5s 창, ③ B empty 유지, ④ A 하나뿐 유지, ⑤ item_count 폴백, ⑥ A released 뒤 B 승격, ⑦ 포인트 오귀속 안 됨) 검증.
- 넘긴 뒤 A 재입력 거절 — orchestrator start_entry 가 `snapshot.cd_released_at` 이면 `reason: "cd_released"` 반환 (P1 에서 이미 심어둠 · 이 PR 는 그 게이트에 의존). K2 규칙 13 충족.
- ⑤ 결제 전 번호 입력 중인 카트를 다른 카트가 빼앗지 않음 = in_progress 유지 테스트 2건으로 커버.

### REQ2 · 번호 이어쓰기 유출 방지 — ✅ 통과 (단, POS 칩 pre-existing 노출 명시)

| 경로 | 격리 방식 | 증거 |
|---|---|---|
| ① A→B CD 넘어감 | B 는 새 snapshot · phone_partial 컬럼 자체 없음 (null) · initialDigits=null | `KeypadScreen.normalizeInitialDigits(null)="" ` unit 테스트 7건 |
| ② release-cd 뒤 | `releaseCdForRegister` (service.ts:1684) 이 `phone_partial: null` 로 갱신 | `releaseCdForRegister` 직접 호출 테스트는 기존(M0-1129-F)에 있음 · 본 PR 은 phone_partial null 추가만 |
| ③ A Hand over 뒤 | 같은 경로(`finalizeReleaseRequestsForRegister` service.ts:1722,1737) · cd_release_requested_at + finished → phone_partial=null | service.ts:1722, 1737 양쪽 분기 모두 포함 |
| ④ CD 새로고침 뒤 B | snapshot 단위 컬럼 → B snapshot 에는 값 없음 | DB 수준 격리 (M2-1124-B 설계) |
| 로그 | `console/log/track/analytics` 에 phone_partial 발생 안 함 (grep 결과 0건) | `grep phone_partial apps/commerce-core/src -- *.ts \| grep -iE "log\|console\|track\|analytics"` → empty |
| 평문 노출 | admin/pos/registers/[id]/snapshot (route.ts:94) 가 `customer_phone`만 mask 하고 `phone_partial` 는 그대로 노출 — **기존(M2-1124-B)** 설계. 사유: POS 칩이 "0813…" 실시간 표시 (POS-2 기능). 본 PR 가 새로 노출시킨 것 아님. | serializeSnapshot(lifecycle.ts:741) 에서 `phone_partial: snapshot.phone_partial ?? null` |

주의: 위 "평문 노출" 은 **기존 설계**. 이번 PR 의 신규 유출 아님. 리뷰 범위상 플래그만 명시 — 결정 변경이 필요하면 별도 티켓.

Re-enter(confirmed→entering) 경로는 orchestrator.ts:196 에서 명시적으로 phone_partial=null 로 비움 (손님이 새 번호 희망). 같은 주문 non-Re-enter 는 보존 (이어쓰기 목적).

### REQ3 · 타이머 삭제 — ✅ 통과

- `ConfirmPanel`: 20s auto-skip + "Screen will auto-skip in 20 seconds…" 문구 삭제. onTimeout prop 하위 호환 서명만 유지 · 발사 없음.
- `keypad-countdown.ts`: `timeoutSec <= 0` → visible=false · fired=false · remaining=0 · 입력 전/후 양쪽 분기 커버.
- `DEFAULT_LIVE_STORE.keypadTimeoutSec: 20 → 0`.
- 적립 5s · Skipped 5s = 서버 `deriveCdOccupancy` 가 담당 (P1 유지). 자동 타이머 삭제가 그 경로를 끊지 않음.
- `keypadTimeoutSec=0` sentinel — admin 설정 노출: `apps/commerce-core/src/api/admin/pos/customer-display/settings/__tests__/validate.unit.spec.ts` 통과. admin UI 에서 다시 양수로 돌릴 가능성은 있음(기본값만 바뀜) — 운영 안내 필요.
- Playwright REQ2-a / REQ2-b: **2/2 pass** (실 브라우저 Chromium) — `Screen will auto-skip` 문자열 어느 CD path 에도 없음 · keypad-countdown testid count=0.

### REQ4 · 영수증 머리 내부 ID 폴백 제거 — ✅ 통과

- `receipt-view.ts` `topOrderNumber: string → string | null`. 폴백 로직: pos_order_num → display_id → fallbackOrderNumber(trim 후 비면 null) → null.
- 소비처 3곳 모두 null 가드:
  - `LeftPaymentPanel.tsx:387` (CD 주문 미니 영수증)
  - `ReceiptScreen.tsx:351` (CD 영수증 전체 화면)
  - admin `ReceiptPreview.tsx:82` (admin POS 설정 미리보기)
- POS 영수증 · 프린터: `packages/receipt-lines` 는 본 PR 에서 미변경. `resolve-receipt-lines.ts` 가 다른 필드(receiptNo, orderCustomDisplayId) 를 사용 — 영향 없음. receipt-lines 47 pass.
- Playwright REQ4: receipt body 에 `Order #order_` / `Order #ord_` 패턴 **없음** 확인.
- receipt-view-model 15 pass (신규 5 · null · 공백 trim · fallback 값 사용).

### REQ5 · 보존 — ✅ 통과

- `cd_occupant`, `payment_locked`, `request-cd-release`, `release-cd` API 이름 · 계약 불변 (M1-1129-H 가 이 계약으로 POS 작업).
- `CD_OCCUPANCY_PAYMENT_GUARD` 기본 off — 변화 없음.
- #490/#492/#493/#494 · TOTAL 70% · 키패드 3열 · 검은 띠 · 결제 전 번호 입력 미변경 (diff 상 해당 영역 접근 없음).

### REQ6 · 테스트 vs 결정 근거 — ✅ 통과

- 기대값 flip 1건: `m0-1129-h-auto-handover.unit.spec.ts` "B 가 보인다" — 원장 `decision-cd-occupancy-20261129.md` 규칙 2 (B 자동 넘김) 근거.
- 신규 2 case(timeoutSec=0): `-addendum.md` 규칙 12.
- 신규 7 case(normalizeInitialDigits): `kyu-basic-flow-20261129-1441.md` 새 요구 "번호 이어쓰기 · 같은 주문".
- 신규 5 case(topOrderNumber null): `kyu-basic-flow-20261129-1441.md` 발견 3 (Kyu 14:29 내부 ID 유출).
- 레거시 e2e 기대값 미변경(case1b · handover) — 확인.

### REQ6 · 리허설 — ⚠️ 1건 실패 (회귀 여부 조사 중)

- 지정 run `46241974360` 는 머지 중복 dispatch 로 즉시 **cancelled**. 실제 PR497 용 run = `46241962264` (08:18 start).
- 결과: **1 failed · 7 passed**.
  - ✓ case1 · case1b · M3-1129-C handover · sequential R4 3-5/3-6a/3-6b/3-6c (7건)
  - ✘ **case1c-existing-customer** · line 150 `earned-panel toBeVisible` 8s timeout. "paid_age>30s · Welcome 아님" 어설션.
- 선행 이력:
  - **07:01 UTC** run 46236075873 (storeport 9f974d5d — P1 머지 전) case1c **PASS** (33.7s).
  - 01:12~02:23 UTC 사이 storeport master(60ef61a0) 에서 case1c 포함 다수 failure 보고 — flake 패턴.
  - P1-only (78816f65) 베이스라인 run `46242584669` 08:26 start · **진행 중** (완료 후 비교 필요).
- 가설 — 회귀 **아님** (P2 자체가 case1c 를 깨뜨릴 코드 경로 없음):
  1. case1c 는 단일 카트 테스트 → `shouldAutoReleaseFinishedOccupant` 두 번째 조건 "다른 active+items" 미충족 → 자동 release 발사 안 됨.
  2. ConfirmPanel 20s 삭제는 "Confirm 전 20초 이내 click" 전제 테스트와 무관 (test 는 Correct 즉시 클릭 후 25s 대기).
  3. keypadTimeoutSec=0 은 keypad-after(적립 5s 후 재입력) 경로 — case1c 는 earned-panel 유지 테스트라 해당 경로 안 탐.
  4. receipt-view / display_id 분기는 CD earned-panel 과 다른 화면.

### REQ7 · Kyu 체감 변화 — M0 목록 그대로 유효

M0-1129-H-report.md §"배포 즉시 Kyu 가 체감할 변화" 6건 모두 코드 레벨에서 확인:
1. "Screen will auto-skip in 20 seconds" 문구 없음 — Playwright REQ2-a 실 DOM 확인
2. 결제 후 keypad 20s skip 없음 — keypadTimeoutSec=0 · Playwright REQ2-b 바 숨김 확인
3. 적립 완료 뒤 Hand over 미발행 상태에서 새 카트 → CD 자동 전환 (옛 POS 호환) — service.ts:1731 서버 레벨 보장
4. "0812" 치다 멈춤 → 캐셔 Ask phone → 그대로 복원 — orchestrator start_entry non-Re-enter 유지 + KeypadScreen initialDigits · normalizeInitialDigits 7 case
5. 영수증 머리 내부 ID 유출 없음 — Playwright REQ4 실 브라우저 · receipt-view 소비처 3곳 null 가드
6. Points earned 5s · Skipped 5s = 기존 B 결정 유지 — P1 lifecycle 유지 · P2 가 끊지 않음

## 테스트 결과 (로컬 실행)

| 스위트 | 결과 | 비고 |
|---|---|---|
| commerce-core unit (jest) | **921 pass · 76 suites** | 신규 12 포함 |
| customer-display unit (vitest) | **365 pass · 20 files** | 신규 7 + 2 |
| receipt-view-model (vitest) | **15 pass** | 신규 5 |
| CD Playwright `m0-1129-h-screenshots.spec.ts` | **4 pass** (4.1s) | REQ2-a/b · REQ4 · REQ3-전 (실 Chromium · 실 build dist) |

CD Playwright 스크린샷 3장 → `r0/evidence/R0-1129-U/`.

## 로그·증거 경로

- 스크린샷 3장: `r0/evidence/R0-1129-U/m0-1129-h-req*.png`
- 리허설 실패 로그: GH Actions 46241962264 (case1c 어설션 결과 첨부)
- 로컬 테스트: `~/projects/storeport-wts/pr-497` 에서 실행 (master 미오염)

## 보류 사유

1. P1-only 베이스라인 run 46242584669 가 **진행 중** — case1c 가 그 쪽에서도 fail 하면 P2 회귀 **아님** 확정 → APPROVE. 그 쪽만 pass 면 P2 회귀 가능성 열려 있음 → CHANGES. 완료 즉시 반영.
2. phone_partial 평문 노출(POS 응답)이 이번 PR 의 신규 유출이 아니라는 전제 재확인 — M2-1124-B 설계 문서 정합성.

상시 조항 ⓒ: 커밋·push 는 승인 없이 진행. 기술 선택 재확인 3줄(원장 선택 그대로 OK). 멈춤 사유 없음. 머지 금지 유지.
