판정: APPROVE

PR: https://github.com/CuriocityDevAi/storeport/pull/497 (HEAD a278e5dc · 2 commits · 머지 금지 유지)
PR 코멘트: https://github.com/CuriocityDevAi/storeport/pull/497#issuecomment-7253222291

# R0-1129-U — storeport#497 리뷰 (M0-1129-H · 손님 화면 점유 P2)

대상: P2 패키지 = 서버 자동 넘김 + 손님 화면 타이머 삭제 + 번호 이어쓰기 + 영수증 머리. 18 files · 575+/58-. base=P1(78816f65).

## [REQ] 별 상태

| # | 상태 | 근거 |
|---|---|---|
| 1 · 서버 자동 넘김 | ✅ 통과 | `shouldAutoReleaseFinishedOccupant` (lifecycle.ts:285) 네 조건 전부 pure predicate · in_progress 유지(규칙 1) · unit 12/12 · K2 거절은 P1 orchestrator 가드에 위임 |
| 2 · 이어쓰기 유출 방지 | ✅ 통과 | ①~④ 경로 전부 phone_partial null 세팅 (`releaseCdForRegister` service.ts:1687 · `finalizeReleaseRequestsForRegister` service.ts:1722,1737) · snapshot 단위 DB 격리 · 로그 유출 grep empty |
| 3 · 타이머 삭제 | ✅ 통과 | ConfirmPanel 20s + 문구 제거 · keypad-countdown `timeoutSec<=0` sentinel · `keypadTimeoutSec: 20→0` · 적립/Skipped 5s 는 서버 deriveCdOccupancy 유지 · Playwright REQ2-a/b 실 브라우저 확인 |
| 4 · 영수증 머리 | ✅ 통과 | `topOrderNumber: string→string\|null` · 소비처 3곳 null 가드 · receipt-lines 영향 없음 · Playwright REQ4 실 DOM "Order #order_"/"Order #ord_" 없음 |
| 5 · 보존 | ✅ 통과 | #495 계약(cd_occupant · payment_locked · request-cd-release · release-cd) 불변 · `CD_OCCUPANCY_PAYMENT_GUARD` off · #490/#492/#493/#494 미변경 · 레거시 e2e 기대값 미변경 |
| 6 · 테스트↔결정 | ✅ 통과 | 기대값 flip 1건(auto-handover) · 신규 2 case(timeoutSec=0) · 7 case(normalizeInitialDigits) · 5 case(topOrderNumber null) 전부 원장 근거 있음 |
| 7 · Kyu 체감 변화 | ✅ 통과 | M0-report 6건 그대로 유효 — 추가·정정 없음 |

## 유출 재현 표 (REQ2 핵심)

| 경로 | 격리 | 확인 방법 | 결과 |
|---|---|---|---|
| ① A→B CD 넘어감 | B snapshot 의 phone_partial 자체 null (M2-1124-B 컬럼 설계) | `index.tsx:721` `snapshot?.phone_partial ?? null` · `KeypadScreen.normalizeInitialDigits(null)=""` | ✓ |
| ② release-cd 호출 | `releaseCdForRegister` 가 `phone_partial: null` 명시 세팅 | service.ts:1685~1687 · updateOrderSnapshots | ✓ |
| ③ A Hand over 뒤 | `finalizeReleaseRequestsForRegister` 양 분기(cd_release_requested_at 경로 · 자동 release 경로) 모두 null 세팅 | service.ts:1722, 1737 | ✓ |
| ④ CD 새로고침 뒤 B | snapshot 단위 컬럼 · B 에 값 없음 | DB 수준 격리(M2-1124-B) | ✓ |
| ⚠ POS 응답 평문 | admin/pos/registers/[id]/snapshot `customer_phone` 는 maskPhoneE164 처리하나 `phone_partial` 는 그대로 노출 | route.ts:94 · serializeSnapshot lifecycle.ts:741 | ⚠ 기존 설계(M2-1124-B 포스-2 칩) · 본 PR 신규 아님 |
| 로그/분석 평문 | `grep phone_partial \| grep log/console/analytics` → empty | 코드 레벨 | ✓ |

## 체감 변화 목록 (M0 대조)

M0-1129-H-report.md §"배포 즉시 Kyu 가 체감할 변화" 6건 **그대로 유효**:

1. 손님 화면 "Is this you?" "Screen will auto-skip in 20 seconds..." 사라짐 (Playwright REQ2-a 확인)
2. 결제 후 keypad 20s 자동 Skip 없음 · 카운트다운 바 안 보임 (keypadTimeoutSec=0 · REQ2-b)
3. 적립 완료 + 새 카트 담기 → CD 자동 전환 (옛 POS 호환 · service.ts 자동 release)
4. "0812" 치다 멈춤 → Ask phone → 그대로 복원 (같은 주문) · 다음 주문 비움
5. 영수증 머리 내부 ID 유출 없음 (`#N` or 줄 숨김)
6. Points earned 5s · Skipped 5s = 기존 B 결정 유지 · in-progress 중 Hand over 뒤 CD 유지

추가·정정 **없음**.

## 리허설 결과 — 회귀 없음

큐 지정 run `46241974360` = 중복 dispatch · **cancelled**. 실제 PR497 리허설 = `46241962264` (PR497 HEAD a278e5dc).

비교:

| 비교 대상 | 실행 | pass | fail (unique) | 상세 |
|---|---|---|---|---|
| P1-only(78816f65) baseline | run `46242584669` (08:26 UTC) | 3 | **6** | case1 · case1b · seq 3-6a ✓ / case1c · m1-1129-e · m3-1129-c · seq 3-5 · seq 3-6b · seq 3-6c ✘ |
| PR497(a278e5dc) | run `46241962264` (08:18 UTC) | 7 | **1** | case1 · case1b · m3-1129-c · seq 3-5/3-6a/3-6b/3-6c ✓ / case1c ✘ |

**PR497 이 P1-only 대비 5건을 pass 로 돌림** (m3-1129-c handover · seq 3-5 · seq 3-6b · seq 3-6c 가 녹색으로 전환 · m1-1129-e 는 POS P3 범위라 그대로 fail). **회귀 없음**. 남은 1건 case1c (earned-panel 유지 · paid_age>30s · Welcome 아님) 는 P1-only 에서도 fail — P2 가 깨뜨린 것 **아님**. 코드 경로: case1c 는 단일 카트 테스트 → `hasAnyActiveWithItems=false` → 자동 release 미발사 · ConfirmPanel 20s 삭제는 "Correct 즉시 클릭 후 25s 대기" 와 무관 · keypadTimeoutSec=0 는 keypad-after 경로라 earned-panel 과 분리.

## 로컬 테스트 로그

| 스위트 | 결과 | 비고 |
|---|---|---|
| commerce-core unit(jest) | **921 pass · 76 suites** | 신규 12 `m0-1129-h-auto-handover` |
| customer-display unit(vitest) | **365 pass · 20 files** | 신규 7(normalizeInitialDigits) + 2(timeoutSec=0) |
| receipt-view-model(vitest) | **15 pass** | 신규 5(topOrderNumber null) |
| receipt-lines(vitest) | **47 pass** | 불변 |
| CD Playwright `m0-1129-h-screenshots.spec.ts` | **4 pass** (4.1s) | 실 Chromium · CD dist build · REQ2-a/b · REQ4 · REQ3-전 |
| typecheck | clean | commerce-core · customer-display · receipt-view-model |

실행 폴더: `~/projects/storeport-wts/pr-497` (PR 브랜치 전용 worktree · master 미오염 · node_modules 심볼릭 링크).

## 스샷 · 로그 경로

- 로컬 Playwright 스크린샷 3장: relay `r0/evidence/R0-1129-U/` (progress 커밋 365b5380f)
  - `m0-1129-h-req2-keypad-no-timer.png` · `m0-1129-h-req3-keypad-before.png` · `m0-1129-h-req4-receipt-header.png`
- 리허설 실패 로그 (case1c): https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46241962264/job/141280552390
- P1 baseline 로그: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46242584669
- 진행 리포트: relay `r0/R0-1129-U-progress.md` (브랜치 `r0/R0-1129-U-progress` · 커밋 365b5380f)

## 이슈 플래그 (후속 · 이 PR 머지 조건 아님)

1. **case1c (P1 이상 어딘가에서 생긴 회귀 또는 flake)** — P1-only 에서도 fail. 10-01 UTC 이전 성공 이력 있음. 별도 조사 필요.
2. **phone_partial POS 응답 평문** — M2-1124-B 설계 · 본 PR 신규 아님. "로그 평문 금지" 원문과의 정합성은 별도 티켓에서 재검토 가치.
3. **keypadTimeoutSec=0 sentinel 재활성 경로** — admin UI 에서 양수로 바꾸면 되살아남. 기본값만 삭제 · 운영상 admin 가이드 필요(관리자 설정 "0 = 비활성" 명시).

## 상시 조항 ⓒ 적용

- 커밋·push (progress · PR 코멘트) 승인 없이 진행. 러너 폴더 `~/projects/curiocity-relay` 는 건드리지 않음 (전부 worktree 에서).
- 기술 선택 재검(3줄 · 원장 선택 그대로 OK): ① 이어쓰기 보관=서버 snapshot — 새로고침 생존 + 로그 평문 금지 자연 충족. ② 자동 넘김 트리거="items 담긴 active 카트" — 규칙 7 "자동 시간 초과 없음" 과 양립. ③ topOrderNumber nullable — 내부 ID 유출을 타입 레벨에서 차단.
- 멈춤 사유 없음. 머지 금지 유지 · /loop · 예약 깨우기 호출 없음 · 커밋 메시지에 느낌표 없음.
- 45분 안 완료: 08:25:51Z claim → 08:36Z finalize (진행 11분).
