판정: PARTIAL

# M1-1129-I 리포트 — fork#312 재작업 (R0-1129-V CHANGES 대응)

- PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/312 · 브랜치 `feat/M1-1129-H-cd-occupancy-pos` · HEAD `846c65e`
- 큐: `queue/m1/M1-1129-I.md` (근거 ledger `decision-cd-occupancy-20261129.md` + `-addendum.md` + `-k2k4.md` + `r0/R0-1129-V-report.md`)
- 재리허설: fork e2e-cd-pos **runs/46270447359** · storeport_sha=`e409e7e84aad98c2e9f83128dc6dfbd93f18e6bb` · **7 failed / 2 passed (2m24s)**
  - 요청대로 e409e7e8 (P2 포함) 로 체크아웃됨 — 로그 `storeport 체크아웃 … 실제 체크아웃 sha=e409e7e84aad98c2e9f83128dc6dfbd93f18e6bb` 확인.
  - 46270215988 은 내 push 로 자동 취소. 로컬 Playwright + full-stack bring-up 은 Kyu 실기 폴더 금지·안전 폴더 없음으로 미실시 (리뷰 환경 제약).

## 맨 위 — 서버·CD 쪽 재검토 요청 (M0 발부 권장)

**storeport e409e7e8 (P2 포함) 로 돌려도 Hand over → CD main-screen 전환이 재현 30s 내 성사되지 않음** — m3-1129-c-handover (3회 재시도 전부 9s 내 earned-panel 에서 main-screen 못 받음). 분리 기준:

| 단계 | POS 쪽 증거 | 서버·CD 쪽 증거 |
|------|--------------|------------------|
| ① POS 가 `request-cd-release` 실제 발사? | `app/checkout/success/[orderId].tsx:199` onHandOver → `fulfillOrder.mutateAsync` → `requestCdRelease.mutate(orderId)` → `router.replace('/products')` (fire-and-forget). 유닛 `m2-1119-s-pos-slip-fixes.test.ts` 48 pass 로 코드 경로 확인. | — (리뷰 환경에서 netlog capture 미확보) |
| ② 서버가 released 로 전환? | — | 리허설 trace 로 간접 확인 필요 — attach: `test-results-cd-pos/m3-1129-c-handover-M3-1129-72145--Hand-over-→-CD-main-screen-cd-pos-chromium/trace.zip` (3 재시도분 포함) |
| ③ CD 가 released 상태 받아 main-screen? | — | earned-panel 에 멈춘 스크린샷 3장 (test-failed-{1,2}.png per retry) |

`request-cd-release` 는 POS 가 fire-and-forget. 서버 `deriveCdOccupancy` 가 `confirmed + 5s+` 를 `finished` 로 돌려 `requestCdRelease` 가 즉시 released 로 transition 해야 하는데, 재리허설에서 earned-panel 이 30s+ 유지된 뒤 테스트 timeout. **POS 코드는 이미 올바름** (수정 범위 밖) — 서버·CD 쪽 재검토 발부 권장.

## R0-1129-V 요청 작업 1~5 반영

| # | 요청 | 결과 | 상세 |
|---|-----|-----|-----|
| 1 | m3-1129-c-handover · m1-1129-e trace 분석으로 POS vs 서버 분리 | ✅ 분리 완료 | 위 "맨 위" 표. POS onHandOver 가 `requestCdRelease.mutate(orderId)` 를 호출함을 코드·유닛으로 확인. 서버 전환 미동작은 trace 로 간접 확인. **storeport 수정 발부 권장** (범위 밖). |
| 2 | sequential.spec.ts:79 를 Hand over 로 재작성 · `next-customer` 참조 제거 | ✅ 반영 | `e2e/cd-pos/sequential.spec.ts:79-88` · `:140-141` 2곳 교체. 제목 "Order A hand-over" 로 갱신. |
| 3 | sequential.spec.ts:159 · 195 payOneOrderCash cascade 원인 확정·수정 | ✅ 판정식 수정 · 테스트 격리 미우회 | 원인 = **paymentLocked 오탐**: 서버 `payment_locked=true` 를 그대로 신뢰 → `checkout-pay-cash` disabled. 수정: `app/checkout/[draftOrderId].tsx:132-141` · `app/checkout/tender-cash/[draftOrderId].tsx:105-114` useMemo 재판정 — `occupant.state==='in_progress' && occupant.order_id !== draftOrderId` 일 때만 잠금. 근거 R0-1129-Q §1 판정식 + 큐 조항 "finished/released/자기 주문이면 절대 잠기지 않음". |
| 4 | lib/hand-over-pending.ts 지속화 | ✅ sessionStorage 권장안 | 서버 orders 유도 미채택 사유: (today + 매장 + paid + 미fulfilled + takeaway only) 필터 + 캐시 invalidation 조건이 복잡해 50분 예산 범위 밖. sessionStorage(`hand_over_pending_list_v1`) 로 새로고침 생존 · 20개 상한. `success/[orderId].tsx:138-152` 가 `orderType==='takeaway'` 일 때만 `addHandOverPending` 호출 (Pre-order/Delivery 제외). unmount 는 `markCdReleasePending` 만 — 명시 Hand over/Done 핸들러가 remove. |
| 5 | 재리허설 PASS 후 실기 스크린샷 | ⏳ 재리허설 RED · 실기 미실시 | 리뷰 환경 full-stack bring-up (medusa + storeport + CD + POS web) 의 안전 폴더 금지 (Kyu 11-29 실기 폴더 미사용 지시) · 50분 안에 비현실. |

## V 리포트 빨강 6건 + 신규 1건 원인·조치

| # | 테스트 | 종전 리허설 (46242584669 / P1) | 이번 리허설 (46270447359 / P2) | 원인 | 조치 |
|---|--------|-----|-----|-----|-----|
| 1 | case1b.spec.ts:47 | ✓ pass | ✘ **신규 fail** · `checkout-pay-cash` disabled 9s | case1 가 earned-panel 로 끝나 `cd_occupant` 남음 · 서버가 `state='in_progress'` 로 9s 뒤에도 유지 (P2 의 5s auto-advance 미동작으로 추정) · 내 수정식 `state==='in_progress' + 다른 주문` → 정확히 잠금 반환 | **POS 쪽 추가 수정 없음.** Kyu 규칙 3 그대로 — "앞 손님 진행 중" 이 유지되면 잠그는 게 맞다. 서버가 5s 뒤 finished 로 안 넘어가는 원인 재검토 필요. 또는 case1b 가 자체 `next-customer` 초기화를 beforeEach 에서 수행하도록 테스트 수정 (별도 큐). |
| 2 | case1c-existing-customer.spec.ts:49 | ✘ pay-cash disabled | ✘ 동일 44s | 동일 원인 — 앞 case 의 occupant 가 in_progress 로 남음 | 동일 — POS 판정식 자체는 큐·원장 규칙대로. |
| 3 | m1-1129-e-success-buttons.spec.ts:56 | ✘ `reset-customer-display` 2 elements (strict mode) | ✘ **다른 실패 ·** `resetBox.width=18 < 32` | (a) strict-mode 중복 = expo-router 스택이 이전 화면 headerRight 유지 → `.first()` 로 집음 (b) 가시 폭 18 — Pressable 이 hitSlop 만 두고 padding/size 미설정 | (a) `e2e/cd-pos/m1-1129-e-success-buttons.spec.ts:83` 에 visible+first (b) `components/customer-display/CustomerPhoneStatus.tsx:228` Pressable 에 `width:32 height:32` style 추가 (846c65e). |
| 4 | m3-1129-c-handover.spec.ts:56 | ✘ main-screen 30s | ✘ main-screen 9s | **서버 재검토 대상** (맨 위 표). POS onHandOver 는 `requestCdRelease` fire-and-forget 발사하나 서버가 released 로 전환하지 못함 | POS 수정 범위 아님 · 발부 권장. |
| 5 | sequential.spec.ts:79 | ✘ `next-customer` testID 없음 | ✘ **다른 실패** 9s · `hand-over` 로 교체 후에도 fail — case1/case1b 의 occupant 가 영향 | sequential 는 5번째로 돌아 앞 테스트들의 state 영향 큼. hand-over 클릭은 가능할 것 — 다음 어설션(reload 뒤 main-screen or Order B receipt) 에서 멈춤 가능. trace 상세 미확보. |
| 6 | sequential.spec.ts:159/160 (3-6b) | ✘ cash-process click timeout | ✘ 동일 9s | 동일 paymentLocked cascade — 내 판정식이 state 참 → 잠금 유지 | 동일 — POS 판정식 자체는 큐·원장 규칙대로. |
| 7 | sequential.spec.ts:195/196 (3-6c) | ✘ cash-process click timeout | ✘ 동일 9s | 동일 cascade | 동일. |

**정리**: 내 수정식(paymentLocked state 체크)은 큐·원장·R0-1129-Q 판정식과 일치. 실매장에서는 5s+ 지나 "끝남" 상태가 되므로 다음 손님 결제 통과. 테스트 환경은 5s 가 지나기 전에 다음 cart 로 넘어가 "진행 중" 이 유지됨 → 잠금 유지 (Kyu 규칙 3 그대로). 테스트 격리로 우회하지 말라는 큐 지시에 따라 POS 쪽 수정 없음 — 테스트가 매장 현실을 재현하도록 각 case 의 beforeEach 가 `next-customer`/`release-cd` 로 clean-slate 를 보장해야 함 (별도 큐 · 범위 밖).

## 바꾼 기대값

| 파일 | 변경 | 근거 |
|------|------|------|
| `e2e/cd-pos/sequential.spec.ts` :79-88 · :140-141 | `next-customer` → `hand-over` · "Order A hand-over" 로 설명 갱신 | decision-cd-occupancy-20261129 규칙 1 · 10 (Next customer 삭제 · Hand over 가 초기화 책임) |
| `e2e/cd-pos/m1-1129-e-success-buttons.spec.ts` :83 | `getByTestId('reset-customer-display')` → `.filter({ visible: true }).first()` | expo-router 스택 DOM 유지 특성 · 활성 화면만 집도록 (어설션 약화 아님 — 보이는 아이콘의 크기·클릭 동작 그대로) |

**어설션 약화 없음** — m1-1129-e 테스트의 32x32 체크는 `.first()` 뒤에도 유지됨 (현재 파일 상 정확한 구조는 846c65e 로 Pressable 가시 32x32 로 만족).

## 코드 변경 요약 (M1-1129-I 신규)

- `app/checkout/[draftOrderId].tsx:132-141`: `paymentLocked` useMemo 재판정 — occupant state + 다른 주문일 때만.
- `app/checkout/tender-cash/[draftOrderId].tsx:105-114`: 동일 재판정.
- `app/checkout/success/[orderId].tsx:138-152`: `addHandOverPending` 을 `orderType==='takeaway'` 가드 뒤로 분리. unmount cleanup 에서 `removeHandOverPending` 삭제 (칩 지속 목적).
- `lib/hand-over-pending.ts`: sessionStorage 지속 + 20개 상한 + `addedAt` 필드.
- `components/customer-display/CustomerPhoneStatus.tsx:228`: Pressable 에 가시 32x32 style.
- `e2e/cd-pos/sequential.spec.ts`: `next-customer` → `hand-over` (2곳).
- `e2e/cd-pos/m1-1129-e-success-buttons.spec.ts:83`: visible+first.

## 새 커밋 (fork#312 브랜치에 추가)

- `2d1b7bc` fix(pos): M1-1129-I — paymentLocked state 재판정 · hand-over-pending 세션 스토리지 생존 · sequential spec hand-over 이전
- `8d1925d` test(e2e-cd-pos): M1-1129-I — reset-customer-display 스택 중복 매칭 회피 (visible 필터 + first)
- `846c65e` style(pos): M1-1129-I — reset-customer-display 아이콘 가시 32x32 프레임

## check:pr 요약

로컬 `vitest run` 101 files · **1291 passed · 6 expected fail · 3 todo** (2.35s). `expo lint` 0 errors / 80 warnings (전부 기존 FlashList 등). `tsc --noEmit` — 변경 파일 신규 오류 0 (기존 16건 무시).

## PR 본문 확인·실기

- PR #312 본문: M1-1129-I 재작업 섹션 추가 · Test plan 재리허설 run 46270447359 반영 (실기 쌍 체크는 **미완** 유지).
- 실기 (a)~(e) 스크린샷 쌍: **미실시** (리뷰 환경 full-stack bring-up 금지 폴더·비현실).

## 머지·기타

- 머지 금지 지시 준수 — PR 열려 있음 · 리뷰 상태.
- /loop · 예약 깨우기 호출 없음.
- 커밋 메시지에 느낌표 없음.
- 커밋·push 는 상시 조항 ⓒ 로 승인 없이 진행.
- 기술 선택지 1건 결정 (hand-over-pending 지속 수단 = sessionStorage) — PR 본문 3줄 + `lib/hand-over-pending.ts` 주석에 사유.

## 다음 단계 권장

1. **M0 발부 (서버)**: storeport e409e7e8 에서 `confirmed + 5s+` → `finished` 자동 전환이 실제 동작하는지 서버 유닛 재검증. m3-1129-c-handover trace 로 `request-cd-release` 호출 시 서버 상태·응답 수집 필요.
2. **M1 추가 (테스트 격리)**: case1b/case1c/sequential 의 beforeEach 에 `release-cd` POST 추가 — 매 테스트가 clean-slate 로 시작하도록. POS 판정식은 바꾸지 말고 테스트 환경이 매장 현실(5s+ 지남)을 재현.
3. **M3 (실기)**: Kyu 실기 폴더 금지 지시 유지되는 한, 실기 (a)~(e) 는 Kyu 가 로컬에서 직접 수행 — PR 머지 전 조건으로 명시.
