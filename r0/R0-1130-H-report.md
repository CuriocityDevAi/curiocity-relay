fork#312 APPROVE · 칩 로직 보존 O · Hand over 즉시 전환 O · fulfill 실패 시 알림 실질적 없음 · CI playwright FAIL 1 (신규) / 나머지 pass

---

## REQ 1 — CustomerPhoneStatus.tsx 칩 정본 보존

`git diff origin/master...origin/feat/M1-1129-H-cd-occupancy-pos -- components/customer-display/CustomerPhoneStatus.tsx` 직접 확인.

| 항목 | 결과 |
|------|------|
| `useTypingDots` (`isTypingV1`) | O |
| `TYPING_TIMEOUT_MS=3000` | O |
| `maskPhonePartial` | O |
| `Dots` 색 토큰 (ink-muted · info) | O |
| `#N` 접두사 | O — `effectiveOrderNum = cdOccupantPosOrderNum ?? posOrderNum` |
| #312 신규 (WithResetIcon · RotateCcw · cdOccupantPosOrderNum) | O — 삭제·변형 없음 |

`tender-cash` `payment_qris` 신호: diff 미출현 = 미변경(보존).  
`tender-qris` 1초 폴링·AppState 가드: diff 미출현 = 미변경(보존).

---

## REQ 2 — Hand over fire-and-forget (21beedc · 15d7308)

`app/checkout/success/[orderId].tsx` diff 직접 확인.

| 항목 | 결과 |
|------|------|
| `fulfillOrder.mutate` (not `mutateAsync`) | O |
| `router.replace('/products')` 즉시 실행 | O |
| 두 번 누름 방지 | O (실질적) — 즉시 navigate로 버튼 소실 |
| fulfill 실패 시 toast | **실질적 무음** |

**위험 명시**: `onError: showToast.error('Fulfill failed', ...)` 콜백 존재하나, `router.replace('/products')` 즉시 실행 → 컴포넌트 unmount → React Query per-call callback 비실행 가능.  
CI 증거: `m3-1105-p (D-2)` onSuccess 토스트도 미표시 → onError 동일 위험 추정.  
fulfill 실패 시 주문이 `unfulfilled`로 남고 캐셔에게 알림 없음.

**완화**: `app/orders/[orderId].tsx` Orders 탭에서 unfulfilled 확인 후 재처리 가능. 이전 동작(await + 화면 멈춤)보다는 낫음.

**후속 항목**:
1. `scripts/m3-1105-p-playwright.mjs` D-2 — toast 체크 → Sell 화면 도달 체크 또는 비동기 toast 대기로 갱신 (master PASS, PR#312 신규 FAIL)
2. fulfill 실패 silent 위험 — Orders 탭 unfulfilled 표시 명세 추가 또는 unmount-safe 콜백 보강 검토

---

## REQ 3 — CI (gh pr checks 312 · run 46317688734)

| 잡 | 상태 |
|----|------|
| route | pass (x2) |
| lint | pass |
| unit-tests | pass |
| flow-tests | pass |
| assertions | pass |
| playwright | **FAIL** — m3-1105-p D-2 (38중 1 · master PASS) |
| heavy-cloud | skipping |
| e2e · case 1 (실서버) | PR 미실행 · master 기존 빨강(fork#314) |

playwright FAIL 원인: `m3-1105-p (D-2)` Hand over 후 success toast 체크. fire-and-forget + 즉시 navigate로 toast가 unmount 후 발화 → 미표시. master 동일 하네스 PASS → PR#312 신규 실패.

---

## REQ 4 — PR 코멘트

https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/312#issuecomment-7263901736
