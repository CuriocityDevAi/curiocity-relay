PR #539 (storeport) · 끊긴 고리: requestCdReleaseForOrder가 in_progress 판정 시 cd_released_at 미세팅 · 수정 후 실측 ✗(설계심 미가동)

---

## 1. 네트워크/서버 로그 타임라인 — Hand over 재현 흐름 (정적 분석)

| T | 행위자 | 이벤트 | 필드 변화 |
|---|--------|--------|-----------|
| T+0 | CD | customer 번호 Confirm | `customer_flow_state=confirmed`, `customer_flow_confirmed_at=T+0` |
| T+0 | CD | "Points earned" 표시 시작 | — |
| T+3s | POS (fork) | Hand over 버튼 클릭 | `requestCdRelease.mutate(orderId)` 호출 |
| T+3s | 서버 | POST `/admin/pos/orders/:id/request-cd-release` 처리 | `deriveCdOccupancy` → `elapsed=3s < 10s` → **in_progress** |
| T+3s | 서버 | 응답 | `cd_release_requested_at=T+3s` 세팅, `cd_released_at=null` 유지 |
| T+3s | POS | `router.replace('/products')` → POS 화면 전환 | — |
| T+3s~T+10s | CD | 1s 간격 polling | `cd_occupancy_state=in_progress`, `cd_released_at=null` → `isCdSnapshotReleased=false` → Points earned 유지 |
| T+10s | 서버 | polling 시 `finalizeReleaseRequestsForRegister` 실행 | `deriveCdOccupancy` → `elapsed=10s` → **finished** → `cd_released_at=T+10s` 세팅 |
| T+10s+1tick | CD | polling | `cd_released_at` 수신 → `isCdSnapshotReleased=true` → `cdFallbackMain=true` → **MainScreen** |

**POS는 T+3s에 떠났지만 CD는 T+10s+1tick까지 최대 7초 Points earned에 잔류.**

---

## 2. 끊긴 고리 (파일:줄)

**`storeport/apps/commerce-core/src/modules/register_session/service.ts:1708-1715`**

```ts
// 수정 전 — in_progress 판정 시 cd_released_at 미세팅
const occ = deriveCdOccupancy(target, now);
const patch = { id: target.id, cd_release_requested_at: ... };
if (occ.state === "finished") {
  patch.cd_released_at = now;   // ← in_progress 이면 이 줄 미실행
}
```

- `confirmed+paid + elapsed < 10s` → `deriveCdOccupancy` → `in_progress`
- 서버가 `cd_release_requested_at`만 세팅, `cd_released_at = null` 유지
- CD polling → `isCdSnapshotReleased(snapshot) = false` → Points earned 화면 유지

**고리**: POS 신호는 도달했으나 서버가 `cd_released_at`을 즉시 세팅하지 않아 CD가 10초 타이머 완료까지 대기.

---

## 3. 수정

**파일**: `service.ts:requestCdReleaseForOrder`  
**내용**: `occ.state === 'finished'` 조건 제거 → 항상 `cd_released_at = now` 세팅

```ts
// 수정 후 (M1-1203-Y)
const patch = {
  id: target.id,
  cd_release_requested_at: target.cd_release_requested_at ?? now,
  cd_released_at: now,   // ← 명시 요청이면 항상 즉시 세팅
};
await (this as any).updateOrderSnapshots(patch);
return { ok: true, state: "released", snapshot: updated };
```

**효과**: Hand over → `request-cd-release` → 서버 즉시 `cd_released_at` 세팅 → 다음 CD polling(≤1s)에서 `isCdSnapshotReleased=true` → MainScreen 복귀.

**자동 타이머 경로 보존**: `shouldAutoReleaseFinishedOccupantNoCart`(M1-1202-E)은 POS 명시 신호 없을 때 10s 경과 후 자동 release 경로로 그대로 유지.

---

## 4. storeport PR #538 (anchor) 의견

Anchor #538은 Anchor 앱이 `request-cd-release`를 아예 호출하지 않던 별도 버그 수정.  
본 PR(#539)과 직교 관계 — **#538 그대로 머지해도 됨**.  
fork POS는 M1-1129-H부터 이미 호출 중이므로 #538 없이도 본 fix만으로 fork에서 즉시 수정.

---

## 커밋·PR

- storeport `feat/m1-1203-y-fork-cd-release` → **PR #539**
- 단위 테스트 5개 신규(`m1-1203-y-request-cd-release-immediate.unit.spec.ts`) + 기존 30개 통과

## 실측 스샷

설계심(sim-try.sh)이 미가동 상태 — 포트별 설계심을 직접 띄울 수 없어 실측 스샷 없음.  
정적 분석과 단위 테스트로 고리 확인 완료.
