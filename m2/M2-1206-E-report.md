# case1c 진단 · 재현 3/3 · 판정 낡은 테스트 · 원인 d0d0a4b4 (M1-1202-E)

## 재현 결과

- **항상 실패** (3/3): `e2e/cd-pos/case1c-existing-customer.spec.ts:153`
- 실패 메시지: `Expected: visible · Timeout: 8000ms · Error: element(s) not found` (getByTestId('earned-panel'))
- 테스트 환경: `STOREPORT_PATH=~/curiocity-live/storeport-wts/hub-m2` (M1-1202-E 포함) · CD port 8083 · POS port 4322 · Medusa port 9000

### 스크린샷 경로

- earned-panel 등장 직후(step 8): `e2e/screenshots/M2-1128-F-case1c-cd-earned.png` — "Points earned!" 화면 정상 표시
- 25s 대기 후 실패 시 CD(step 9): `e2e/test-results-cd-pos/case1c-existing-customer-C-e4e20--paid-age-30s-·-Welcome-아님--cd-pos-chromium/test-failed-2.png` — Welcome(main-screen) 표시
- repeat1·repeat2 동일 패턴: `test-results-cd-pos/…-repeat1/test-failed-2.png`, `…-repeat2/test-failed-2.png`

---

## 원인 분석

### 마지막 성공 런 (#46909459269) 기준선

- fork HEAD: `24d36bc6` (2026-12-02 21:37 +0700) — 상품 상세 사진 cover 복원
- 런 시각: 2026-12-02T15:01:10Z (= 22:01 WIB)
- storeport 미러 상태: `2c6b08e5` (Nov 28) — M1-1202-E 없음

### 문제 커밋

| SHA | 날짜(WIB) | 내용 |
|---|---|---|
| `d0d0a4b4` | 2026-12-03 02:28 | M1-1202-E — 감사합니다 10s 윈도 · **Q3 카트 없음 자동 release** |
| `d2764def` | 2026-12-03 02:29 | M2-1202-I — EarnedPanel 5s 후 감사합니다 전환 |

마지막 성공 런(Dec 02 22:01) → M1-1202-E main 머지(Dec 03 02:28) 사이 공백 약 4.5시간. 이후 스토어포트 미러가 self-sync로 M1-1202-E를 반영하면서 케이스 실패 시작.

### 메커니즘 (파일:줄)

```
storeport lifecycle.ts:298-305
  shouldAutoReleaseFinishedOccupantNoCart(occupant, now)
    → deriveCdOccupancy: confirmed + elapsed ≥ CD_POINTS_EARNED_WINDOW_MS(10_000) → "finished"
    → true (카트 유무 무관)

storeport service.ts:1808-1814
  finalizeReleaseRequestsForRegister (매 CD 폴링 시 호출)
    → shouldAutoReleaseFinishedOccupantNoCart = true
    → updateOrderSnapshots({ cd_released_at: now })
    → CD occupancy = "released" → Welcome(main-screen) 전환
```

### 타임라인

1. `Correct` 클릭 → `confirmed` state + `customer_flow_confirmed_at = T`
2. CD → earned-panel 표시 (step 8: 정상 ✓)
3. T+10s: `deriveCdOccupancy` = `finished` → `shouldAutoReleaseFinishedOccupantNoCart` = true
4. 다음 폴링(≤1s): `cd_released_at` 세팅 → CD → Welcome(main-screen) 전환
5. T+25s(step 9): `earned-panel` not found → **FAIL**

---

## 판정

**(나) 낡은 테스트** — M1-1202-E / Q3가 의도적으로 변경한 동작을 테스트가 따라가지 못함.

**테스트가 검증하던 옛 규칙 (테스트 주석 line 149)**:
> "규칙 7·12: release 신호(Hand over·다음 카트·초기화 아이콘) 없이는 earned-panel 유지 = 정상"

**Q3가 대체한 새 규칙** (Kyu R0-1202-Q APPROVE):
> "confirmed/skipped + 10s 뒤 카트 유무와 무관하게 자동 release → Welcome 복귀 보장"

사용자가 겪는 증상: Correct 누른 뒤 "Points earned!" 화면이 10초 후 자동으로 Welcome으로 전환됨 — **이는 버그가 아니라 의도된 동작임**.

---

## 수정 권장안

**건드릴 파일**: `e2e/cd-pos/case1c-existing-customer.spec.ts`

**변경 범위**: lines 147-155 (step 9 postEarnedWait 블록)

**방안**: step 9를 Q3 신동작 검증으로 교체

```typescript
// 기존 step 9 (삭제):
// await cdPage.waitForTimeout(T.postEarnedWait);            // 25s
// await expect(cdPage.getByTestId("earned-panel")).toBeVisible({ timeout: T.visible });
// await expect(cdPage.getByTestId("main-screen")).not.toBeVisible();

// 신 step 9: Q3 — 10s 후 자동 release → Welcome 복귀 확인
// (CD_POINTS_EARNED_WINDOW_MS = 10_000 + 폴링 최대 1s + 여유 4s = 15s 대기)
await expect(cdPage.getByTestId("main-screen")).toBeVisible({ timeout: 15_000 });
// earned-panel 은 사라져야 함
await expect(cdPage.getByTestId("earned-panel")).not.toBeVisible();
```

**주의**: `T` 상수 블록에서 `postEarnedWait: 25_000` 제거 가능.

테스트 목적 주석(lines 7-15)도 Q3 신동작 반영 필요:
- 규칙 7·12 → "confirmed + 10s 뒤 자동 release (Q3)"
- "earned-panel 유지 = 정상" → "earned-panel 10s 내 → Welcome 자동 전환 = 정상"
