#527 REQUEST_CHANGES · 부작용 0 ✗(openPostSettlementPhoneEntry gap) · 통합 206/206 · CI 미등록 · #528 합침 충돌 0 ✓

## 판정 요약

**REQUEST_CHANGES** (자기 PR 제한으로 COMMENT 대체 제출) — `openPostSettlementPhoneEntry` 최종 patch 에 `cd_released_at: null` 누락.

---

## REQ 1 · c4a5faf2 diff 분석

**fix 의도:** `setCustomerFlow` 에서 `state === "entering"` 일 때 `cd_released_at = null` 추가 → `isPhoneEntryOpen` 이 Q3 auto-release 플래그에 막히지 않게 함.

**올바른 위치**: `setCustomerFlow` 는 오케스트레이터 `start_entry` / `change_number` 경로에서 호출되며, 의미적으로 맞는 초기화.

### 갭 발견 — 실기 POS "Ask again" 경로

POS 결제 완료 화면 Ask again은 `useOpenPostSettlementPhoneEntry` → `POST /admin/pos/orders/:id/phone-entry` → `openPostSettlementPhoneEntry` 경로를 사용 (`success/[orderId].tsx:89`, M3-1126-S).

`openPostSettlementPhoneEntry` 최종 patch (`service.ts` ~1254줄):

```ts
const patch = {
  phone_deferred: false,
  skipped_at: null,
  customer_flow_state: "entering",
  // cd_released_at: null 없음 ← gap
};
await updateOrderSnapshots(patch);  // setCustomerFlow 미경유
```

Q3 → `cd_released_at = now` 후 POS Ask again:
1. `openPostSettlementPhoneEntry` 성공, `entering` 세팅
2. `cd_released_at` 여전히 non-null
3. `lifecycle.ts:175` `if (snapshot.cd_released_at) return false` → `phone_entry_open: false`
4. CD 키패드 미오픈 — POS 토스트만 뜨고 CD Welcome 그대로 → 실기 버그

**필요 수정:**
```ts
const patch = {
  phone_deferred: false,
  skipped_at: null,
  cd_released_at: null,   // ← 추가 (M1-1202-J 동일 이유)
  customer_flow_state: "entering",
  ...
};
```

### 부작용 대조

| 경로 | 판정 |
|---|---|
| `setCustomerFlow(entering)` c4a5faf2 | ✅ 정상 |
| `openPostSettlementPhoneEntry` 최종 patch | ❌ 실기 갭 |
| Q1 (`askPhoneOnDisplayForOrder` confirmed+in_progress) | ✅ in_progress 중 Q3 미발동 — 부작용 없음 |
| `change_number → entering` | ✅ first_visit/confirming 중 Q3 미발동 — no-op 안전 |
| Hand over (`reset → none`) | ✅ entering 아님 — 무관 |
| 다음 카트 승격 (`finalizeReleaseRequests`) | ✅ cd_released_at 세팅 쪽 — 무관 |

---

## REQ 2 · 통합 테스트 — 로컬 Postgres

| 테스트 | 결과 |
|---|---|
| `cd-occupancy-server` | **14/14 PASS** |
| `cd-pos-sync-v4` · `cd-pos-sync-v4-pos-chip-skipped` · `cd-pos-sync-v4-next-customer` | **27/27 PASS** |
| QRIS 전체 (13 suites) | **117/117 PASS** |
| `cd-pos-sync-m0-1129-c-race` | **2/2 PASS** |
| 단위 (m1-1202-e · orchestrator · customer-flow-dto) | **46/46 PASS** |

합계: **206/206 PASS**

---

## REQ 3 · CI 결과 · #528 충돌

- **CI**: `gh pr checks 527` → "no checks reported on the 'feat/M1-1202-E-thankyou-10s' branch". heavy-mac-pos·cd 미실행.
- **#527 + #528 충돌**: 없음 — `git merge-tree` all "merged" / "added in remote" ✓

---

## 리뷰 URL

https://github.com/CuriocityDevAi/storeport/pull/527
