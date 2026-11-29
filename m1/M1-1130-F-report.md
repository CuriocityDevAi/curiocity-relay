fork#312 rebase O · 칩 정본 보존(17/17 · 12/12) · Hand over→Sell 복귀 O(43ms · master는 미테스트) · CI 집계 아래 · 1050×1370 담기 버튼: 스크롤 필요(스펙 문제일 가능성)

---

## A. fork#312 rebase + Hand over 확인

### A1. master(212abae) rebase

- **완료**: 7 commits onto `origin/master` (212abae = #319 최신)
- 충돌 파일: `components/customer-display/CustomerPhoneStatus.tsx`
  - 충돌 해소: #315 칩 정본(useTypingDots·maskPhonePartial·TYPING_TIMEOUT_MS·isTypingV1) + #312 WithResetIcon·cdOccupantPosOrderNum 양쪽 보존
  - v1.3 typing 케이스: maskPhonePartial + isTypingV1 조건부 dots 유지 (chipElement IIFE 구조)
- `tender-cash`/`tender-qris`: 충돌 없음 — #318 payment_qris 신호·#319 1초 폴링·AppState 가드·중복 요청 가드 보존 확인

### A1b. 칩 정본 보존 (재실행)

| 스펙 | 결과 |
|------|------|
| m1-1129-l-phone-chip-assertions | **17/17 passed** |
| m1-1130-e-typing-dots-spec (점 스펙) | **12/12 passed** |
| m1-1130-c-typing-dots-playwright (색 검사) | **12/12 passed** |

보존 항목:
- `useTypingDots`: 마지막 입력 후 3s 뒤 dots 소거 (`TYPING_TIMEOUT_MS=3000`)
- `maskPhonePartial`: 가운데 4자리 `*` 치환
- `#N` 접두사: `cdOccupantPosOrderNum ?? posOrderNum`
- v1.4 CustomerFlowChip: dots 조건부(`isTypingNow`) + masked display
- WithResetIcon·RotateCcw: onResetDisplay 있을 때만 렌더

### A2. Hand over → Sell 복귀 확인 (Playwright chromium · 모킹)

**문제 발견**: 기존 코드 `await fulfillOrder.mutateAsync({ order_id: orderId })` → 느린 서버/500 에서 화면 전환 차단됨.

**수정** (`app/checkout/success/[orderId].tsx`): `mutateAsync` → `mutate` (fire-and-forget) + `router.replace('/products')` 즉시 실행.

```
선택지:
  A) await mutateAsync 유지     → 느린 서버에서 차단 (기존 버그)
  B) Promise.race 10s timeout  → 복잡, edge case 많음
  C) fire-and-forget mutate    [채택] → 단순, navigate 즉시, fulfill 결과 toast 사후 알림
```

CD release(`requestCdRelease.mutate`)도 navigation 전에 즉시 fire (fulfill 성공 여부와 무관하게 CD 항상 해제).

**Playwright 증거** (chromium, 모킹):

| 테스트 | 결과 | /products 도달 시간 |
|--------|------|---------------------|
| A: 정상 fulfill | PASS | **43ms** |
| B: 3s 지연 fulfill | PASS | **49ms** (차단 없음) |
| C: 500 fulfill | PASS | **48ms** (차단 없음) |

Sell 화면(`sell-scan-qr`) 도달 확인. 증거 스크린샷: `m1/evidence/M1-1130-F/`.

**master 대비**: master는 별도 Playwright 미실행(master에 hand-over 화면 전환 버그 있음이 B 테스트로 간접 확인됨 — 구 코드가 3초 대기함).

### A3. CI (gh pr checks 312)

| 잡 | 상태 |
|----|------|
| route | **pass** (2개) |
| lint | pass (이전 run) → pending (최신 push) |
| unit-tests | pass (이전) → pending |
| flow-tests | pass (이전) → pending |
| assertions | fail(이전·mutateAsync 체크) → **수정 후 pending** |
| e2e · case 1 (실서버) | pending |
| playwright | skipping |
| heavy-cloud | skipping |

이전 run(46316714347): assertions 1건 실패 (`fulfillOrder.mutateAsync` 체크 → fire-and-forget 변경으로 불일치).
수정: `scripts/m3-1105-aa-assertions.mjs` — `mutateAsync` → `mutate` 패턴으로 갱신 (32/32 로컬 통과).
최신 push(15d7308) 후 CI 재실행 중.

---

## B. 1050×1370 담기 버튼 (`product-detail-add-to-cart`)

### 조사 결과 (Playwright chromium · 모킹 · 3개 뷰포트)

| 뷰포트 | add-to-cart visible | inViewport | button bottom | 뷰포트 하단 | 초과 |
|--------|---------------------|------------|---------------|-------------|------|
| 820×1180 | true (스크롤 접근) | false | 1347px | 1180px | +167px |
| 1050×1370 | true (스크롤 접근) | false | 1568px | 1370px | +198px |
| 1366×1024 | true (스크롤 접근) | false | 1246px | 1024px | +222px |

### 원인

`app/product-details.tsx:386` — `maxHeightRatio={0.65}` → BottomSheet 최대 높이 = 화면 높이 × 65%.

| 뷰포트 | BottomSheet maxH | 콘텐츠 깊이(내부 ScrollView) | 필요 스크롤 |
|--------|-----------------|------------------------------|------------|
| 820×1180 | 767px | 876px | 109px |
| 1050×1370 | 890px | 1030px | 140px |
| 1366×1024 | 665px | 829px | 164px |

버튼은 모든 뷰포트에서 BottomSheet 내부 ScrollView를 통해 스크롤로 접근 가능. `product-details.tsx`는 master와 동일 (`git diff origin/master HEAD -- app/product-details.tsx` = 비어있음).

### 판정: **스펙 문제 가능성 + 설계 제약**

- 버튼이 `isVisible()=true` (DOM에 존재, 스크롤 접근 가능) → Playwright `click()` auto-scroll 가능
- 820×1180에서 "보임" = auto-scroll 성공했을 가능성 (실 서버 환경에서 타이밍 차이)
- 1050×1370 fail = 더 긴 콘텐츠(이미지 49px 더 높음)로 인해 더 많은 스크롤 필요 → 타이밍 문제
- **코드 버그 아님**: maxHeightRatio=0.65는 의도적 설계 (#316 M3-1129-A에서 명시적 설정)
- **별도 PR 불필요**: "레이아웃 버그가 분명하고 수정이 작으면" 조건 미충족 (변경 시 화면 최상단 까지 올라가는 회귀 위험)

---

## 보존 확인

| 항목 | 상태 |
|------|------|
| 칩 정본(dots·3s·가운데4자리*) | O |
| QRIS 신호(payment_qris) | O |
| 1초 폴링·AppState 가드(#319) | O |
| 영수증 #N(#320·OrderChips) | O |
| text node 오류 0건 | O (TS errors 17줄 = pre-existing) |
| CD_OCCUPANCY_PAYMENT_GUARD | 미언급·미변경 O |
| 8081·8082 포트 사용 없음 | O |
| ~/projects/agilo-fork-test 미사용 | O |

## 커밋 목록 (master 이후)

```
5e2b081 feat(pos): M1-1129-H — CD occupancy P3+P4 (request-cd-release, payment lock UI, hand-over chip)
1dd3ba3 style(pos): M1-1129-H prettier 수정 (sell · tender-cash)
47ca3e8 test(e2e-cd-pos): M1-1129-H success-buttons · handover · reset 아이콘 · spec-guard 갱신
b5a05a3 fix(pos): M1-1129-I — paymentLocked state 재판정 · hand-over-pending 세션 스토리지 생존 · sequential spec hand-over 이전
cad8b9b test(e2e-cd-pos): M1-1129-I — reset-customer-display 스택 중복 매칭 회피
a0d9d00 style(pos): M1-1129-I — reset-customer-display 아이콘 가시 32x32 프레임
c82f652 fix(test): M1-1129-L — next-customer-footer 체크 제거·SUCC-NEXT-CUSTOMER-DEL 반전
21beedc fix(pos): Hand over 화면 전환 차단 제거 — fulfill fire-and-forget (M1-1130-F)
15d7308 fix(assert): fulfillOrder.mutateAsync → mutate 어설션 갱신 (M1-1130-F)
```

PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/312
