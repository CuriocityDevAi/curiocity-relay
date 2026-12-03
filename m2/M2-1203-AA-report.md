# M2-1203-AA Report — 손님 화면 Points earned 화면 진단

진단 · R027 재현 N(M1-1130-A fix) · R028 재현 N(M1-1202-E Q3 10s auto-release fix) · R029 재현 Y(Anchor request-cd-release 미호출 · Hand over 즉시 CD 미해제)

## 작업 요약

sim-try.sh 미존재 · 포트 9593/9595 미가동으로 Playwright 실행 불가 → 코드 정적 분석 수행.
허브: hub-m2 `fix/m2-1203-a-receipt-numbers` 브랜치 (HEAD 2693b23c · 2026-12-03).

---

## R027 — Points earned +Rp 0

**재현: N**

Kyu 2026-12-03 캡처에서 `+Rp 180` 정상 확인. 두 개의 guard가 존재:

1. **서버** `apps/commerce-core/src/modules/register_session/lifecycle.ts:659-665`  
   `deriveCustomerFlow`: `state=confirmed+paid && receipt.earned > 0` 조건만 `points_earned` 직렬화

2. **CD 클라이언트** `apps/customer-display/src/screens/PhoneFlowScreen.tsx:139-158`  
   `flow.points_earned > 0 || receipt.earned > 0` 아니면 `null` 전달 → "+Rp 0" 미표시

**원장 처리**: R027 close 가능.

---

## R028 — Points earned 자동 복귀 안 됨

**재현: N**

M1-1202-E(커밋 d0d0a4b4)가 10초 auto-release 구현:

| 단계 | 코드 | 내용 |
|------|------|------|
| T=5s | `index.tsx:495-497` `earnedTimerRef` | `earnedThanksOnly=true` → "감사합니다" |
| T=10s | `lifecycle.ts:298-305` `shouldAutoReleaseFinishedOccupantNoCart` | `deriveCdOccupancy='finished'` → true |
| T=10s+1tick | `service.ts:1806-1815` branch(3) | `cd_released_at=now` |
| 다음 polling | `cd-screen-selector.ts:22-29` `isCdSnapshotReleased` | true → `cdFallbackMain=true` → MainScreen |

**원장 처리**: R028 close 가능.

---

## R029 — Hand over 후 손님 화면이 Points earned에 남음

**재현: Y (Hand over가 10초 이내에 눌릴 경우)**

### 원인

Anchor의 Hand over 버튼(`apps/anchor/src/components/order/fulfillment-dialog/hooks.ts:124`):
```
await sdk.admin.order.createFulfillment(order.id, fulfillmentPayload);
```
→ Medusa 표준 fulfillment만 호출. `POST /admin/pos/orders/:id/request-cd-release` 미호출.

결과:
- 서버에 `cd_release_requested_at` 미세팅
- `finalizeReleaseRequestsForRegister` branch(1) skip
- Q3 auto-release(10s)까지 CD 잔류

spec-guard `CD-FORCE-RELEASE` = `"todo": true` (Anchor 미연결 확인).

### 고칠 위치

| 항목 | 파일:행 | 내용 |
|------|---------|------|
| Anchor Hand over hook | `apps/anchor/src/components/order/hooks.ts` or `payment-dialog/hooks.ts` | Hand over/fulfill 완료 후 `POST /admin/pos/orders/:id/request-cd-release` 호출 |
| spec-guard | `scripts/spec-guard-cd-map.json` CD-FORCE-RELEASE | `"todo": false` + 테스트 등록 |
| 고칠 허브 | hub-m2 (Anchor) | |
| 크기 | Medium | |

### 실 iPad 동일 여부
코드 근거: `index.tsx`는 platform-agnostic. `earnedTimerRef`=setTimeout, `isCdSnapshotReleased`=polling. R029 iPad/웹 동일 재현.

---

## 종합 결론표

| 항목 | 재현 Y/N | 원인 | 고칠 파일 | 고칠 허브 | 크기 |
|------|----------|------|-----------|-----------|------|
| R027 · Points earned +Rp 0 | N | 앱(fix됨, M1-1130-A) | — | — | — |
| R028 · Points earned 자동 복귀 안 됨 | N | 앱(fix됨, M1-1202-E Q3) | — | — | — |
| R029 · Hand over 후 CD 잔류 | Y | 앱(Anchor 미구현) | apps/anchor/hooks.ts | hub-m2 | Medium |

**상세 진단**: `ledger/diag-m2-1203-aa.md`
