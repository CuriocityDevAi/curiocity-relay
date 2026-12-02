# M2-1202-I 실행 리포트

**작업**: 감사합니다 화면 — EarnedPanel·SkippedPanel 5초 후 thanks-only 전환  
**브랜치**: `feat/M2-1202-I-cd-thankyou-flow`  
**커밋**: `1fc037c0`  
**PR**: https://github.com/CuriocityDevAi/storeport/pull/528  
**완료 시각**: 2026-12-02

---

## 완료 항목 (계획서 §7 R3 전부)

| # | 파일 | 변경 내용 |
|---|------|-----------|
| 1 | `EarnedPanel.tsx` | `remaining_ms` prop 추가. `remaining_ms ≤ 5000` → thanks-only(`감사합니다`) 렌더. testID `earned-thanks-only`. |
| 2 | `SkippedPanel.tsx` | 동일 패턴. testID `skipped-thanks-only`. M1-1129-B 헤더 주석 제거. |
| 3 | `PhoneFlowScreen.tsx` | `panelRemainingMs?: number \| null` prop 추가. `EarnedPanel` · `SkippedPanel` 에 `remaining_ms={panelRemainingMs}` 전달. |
| 4 | `index.tsx` | `earnedThanksOnly` / `skippedThanksOnly` 5s 타이머 2종 추가. `panelRemainingMs` 계산 (타이머 만료 시 `0`). `flowForView` override `&& phase !== "paid"` 조건 추가 (M1-1129-B "paid 유지" 삭제). `skippedDismissed` 타이머도 paid 경로 제외. |
| 5 | `adapter.ts` | `remaining_ms` URL 파라미터 읽기 (`cd-sync` 목업 경로). |
| 6 | `cd-sync.tsx` | `panelRemainingMs={params.remaining_ms ?? null}` → phone-flow `PhoneFlowScreen`. |
| 7 | `EarnedPanel.test.ts` | **신규**. 순수 로직 임계값 테스트 6종 (Vitest, `environment: "node"`). 0 · 5000 · 5001 · 10000 · null · undefined. |
| 8 | `cd-sync-flow.spec.ts` | 테스트 #12 (earned thanks-only) · #13 (skipped thanks-only) 추가. `remaining_ms=0` URL 파라미터 경유. |
| 9 | `m1-1129-d-skipped-to-main-transition.spec.ts` | M2-1202-I 흐름으로 전면 개정. 5.5s → `skipped-thanks-only` 어설션. receipt→keypad 단계 제거. |

---

## 보존 확인 (계획서 §6)

- `receipt-same-as-pos.spec.ts` — 미수정 ✓
- `m1-1129-b-qris-skipped-button.spec.ts` — 미수정 ✓
- `receipt-done.spec.ts` — 미수정 ✓
- Case 2 (building/tendering+skipped) — `flowForView` override `phase !== "paid"` 조건으로 보존 ✓

---

## 테스트 결과

```
pnpm --filter customer-display typecheck   → 에러 0
pnpm --filter customer-display test        → 387 passed (22 files)  ← EarnedPanel.test.ts 6종 포함
```

---

## 아키텍처 결정 (안 A)

- `remaining_ms` = **로컬 5초 타이머**로 계산 (서버 M1-1202-E 미머지 대응).
- Welcome(MainScreen) = 서버 `released` 신호 전용. 로컬 타이머 없음.
- `THANKS_THRESHOLD_MS = 5_000` — EarnedPanel · SkippedPanel · EarnedPanel.test.ts 모두 동일 상수.

---

## 의존성

- **M1-1202-E** (서버 window 10s 확장 + auto-release): 미머지. 현재 CD는 로컬 타이머(5s)로 `remaining_ms=0` 주입. M1-1202-E 머지 후 서버가 `remaining_ms` 를 직접 제공하면 로컬 타이머를 제거할 수 있음.
