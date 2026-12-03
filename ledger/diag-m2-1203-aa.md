# M2-1203-AA 진단 — 손님 화면 Points earned 화면 3건

날짜: 2026-12-03
작성: Claude Code (hub-m2 · fix/m2-1203-a-receipt-numbers 브랜치 기준)

## 진단 방법

sim-try.sh 미존재 · 포트 9593/9595 미가동 → 코드 정적 분석으로 대체.
참조 코드: hub-m2 `fix/m2-1203-a-receipt-numbers` 브랜치 (2693b23c 포함 · main 최신).

---

## R027 — Points earned +Rp 0

### 현황
**재현 없음.** Kyu 2026-12-03 캡처에서 `+Rp 180` 정상 표시 확인.

### 원인 경로
1. **서버** `lifecycle.ts:659-665` (`deriveCustomerFlow`):
   ```
   let pointsEarned: number | null = null;
   if (state === "confirmed" && snapshot_state === "paid") {
     const earnedRaw = Number(receipt.earned ?? 0);
     if (Number.isFinite(earnedRaw) && earnedRaw > 0) pointsEarned = earnedRaw;
   }
   ```
   → `receipt.earned ≤ 0` 이면 `points_earned: null` 로 직렬화.
2. **CD 클라이언트** `PhoneFlowScreen.tsx:139-158` (M1-1130-A guard):
   ```
   const earnedValue = flow.points_earned > 0 ? flow.points_earned
     : receipt.earned > 0 ? receipt.earned : null;
   ```
   → `null` 이면 EarnedPanel에 금액 줄 미표시 ("+Rp 0" 방지).

### 잔여 race condition
`confirmed_at` 세팅 직후 첫 polling tick에서 earn subscriber가 아직 `receipt.earned`를 갱신 전이면 금액 없이 "Points earned!" 헤딩만 표시. 2~3s 후 earn 반영 → 금액 표시. 사용자에게 거의 불가시.

### 결론
**앱에서 fix됨 (M1-1130-A)**. 원장 R027 close 가능.

---

## R028 — Points earned 자동 복귀 안 됨

### 현황
**재현 없음.** M1-1202-E(d0d0a4b4)가 10초 auto-release 구현 완료.

### 타이머 경로 (2단계)

#### 1단계: CD 클라이언트 5초 → 감사합니다
`index.tsx:484-504` (`earnedTimerRef`):
- rawFlowState=`confirmed` + rawPhase=`paid` → 5초 후 `earnedThanksOnly=true`
- `panelRemainingMs=0` → `EarnedPanel:THANKS_THRESHOLD_MS≤0` → "감사합니다" 표시

#### 2단계: 서버 10초 → cd_released_at 세팅
`lifecycle.ts:296-305` (`shouldAutoReleaseFinishedOccupantNoCart`):
```
if (deriveCdOccupancy(s, now).state === "finished") → true
```
`deriveCdOccupancy` confirmed: `elapsed = now - customer_flow_confirmed_at ≥ 10_000ms → finished`

`service.ts:1806-1815` (`finalizeReleaseRequestsForRegister` branch 3):
```
if (shouldAutoReleaseFinishedOccupantNoCart(s, now)) {
  cd_released_at = now;  // set
}
```

#### 3단계: CD polling → Welcome 복귀
`cd-screen-selector.ts:22-29` (`isCdSnapshotReleased`): `cd_released_at` → true  
`index.tsx:348-349`: `cdFallbackMain = true` → `MainScreen` 표시

### 전체 흐름
```
T=0  : confirmed → Points earned full view
T=5s : earnedTimerRef 발화 → "감사합니다"
T=10s: 서버 finalizeReleaseRequestsForRegister 호출(polling) → cd_released_at=now
T=10s+1tick: CD polling → isCdSnapshotReleased=true → Welcome
```

### 결론
**서버 Q3(M1-1202-E)+클라이언트 5s 타이머로 fix됨**. 원장 R028 close 가능.

---

## R029 — Hand over 후 손님 화면이 Points earned에 남음

### 현황
**재현 Y (10초 이내 Hand over 시).**

### 원인

#### Anchor Hand over 버튼 호출 경로
`apps/anchor/src/components/order/fulfillment-dialog/hooks.ts:124`:
```
await sdk.admin.order.createFulfillment(order.id, fulfillmentPayload);
```
→ Medusa 표준 fulfillment API만 호출. CD release 신호 없음.

#### 필요한 API 미호출
`POST /admin/pos/orders/:id/request-cd-release` → 미호출  
`POST /admin/pos/registers/:id/release-cd` → 미호출

#### 결과
- `cd_release_requested_at` 세팅 안 됨
- `finalizeReleaseRequestsForRegister` branch(1) = skip (cd_release_requested_at 없음)
- CD는 Q3 10s auto-release 대기 → 최대 10초 지연

#### 10초 후 자동 복귀는 가능
Q3 branch(3)가 10초 후 자동 release → CD Welcome 복귀. 단, Hand over 직후 즉시 아님.

#### 설계 의도 vs 현실
설계(M0-1129-F): Hand over → 즉시 `request-cd-release` → in_progress 중이면 finished 때 auto → released  
현실: Anchor가 `request-cd-release`를 호출하지 않아 10초 완료까지 CD가 Points earned 화면에 잔류.

#### spec-guard 확인
`scripts/spec-guard-cd-map.json` CD-FORCE-RELEASE:
```json
{ "todo": true, "tests": [], "note": "M0-1129-F 미구현 — release-cd 라우트 신설 예정. 테스트 없음." }
```
(라우트는 존재하나 Anchor 미연결)

### 고칠 위치
| 항목 | 파일 | 내용 |
|------|------|------|
| Hand over | `apps/anchor/src/components/order/hooks.ts` or `payment-dialog/hooks.ts` | Hand over 완료 후 `POST /admin/pos/orders/:id/request-cd-release` 호출 |
| 고칠 허브 | hub-m2 (Anchor) | |
| 크기 | Medium | Anchor에 `request-cd-release` 호출 추가 + CD-FORCE-RELEASE spec-guard todo 해제 |

---

## 결론 표

| 항목 | 재현 Y/N | 원인 (앱/설계심) | 고칠 파일 | 고칠 허브 | 크기 |
|------|----------|----------------|----------|-----------|------|
| R027 · Points earned +Rp 0 | N (fix됨) | 앱(M1-1130-A guard) | - | - | - |
| R028 · Points earned 자동 복귀 안 됨 | N (fix됨) | 앱(M1-1202-E Q3+클라 5s) | - | - | - |
| R029 · Hand over 후 CD 잔류 | Y | 앱(Anchor 미구현) | apps/anchor/src/components/order/hooks.ts | hub-m2 | Medium |

## 실 iPad 동일 여부 (코드 근거)
실제 iPad(= react-native WebView)도 같은 `index.tsx` 경로를 사용. `earnedTimerRef`는 platform-agnostic `setTimeout`. `isCdSnapshotReleased`는 polling 결과 기반. R029는 iPad/웹 동일하게 재현.
