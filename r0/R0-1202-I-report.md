#527 REQUEST_CHANGES · #528 APPROVE · 결정 대조 10/10 · 통합 12/14(테스트 버그 2) · 화면 실측 대체(sim 불가) · 로컬 Welcome 타이머 0 ✓ · 포트 비움 ✓

## 결정 대조표 (10/10)

| # | 결정 (decision-cd-thankyou-*.md) | #527 구현 | #528 구현 |
|---|---|---|---|
| 1 | Points earned 5초 + 감사합니다 5초 = 10초 | `CD_POINTS_EARNED_WINDOW_MS = 10_000` | `earnedTimerRef` THANKS_DELAY_MS=5000 |
| 2 | 감사합니다 5초 후 Welcome | Q3 `shouldAutoReleaseFinishedOccupantNoCart` | 서버 released 신호 수신 |
| 3 | Skip 경로 (Skipped 5초 → 감사합니다 5초 → Welcome) | `CD_SKIPPED_WINDOW_MS = 10_000` | `paidSkippedTimerRef` 5000ms |
| 4 | Hand over 뒤 감사합니다까지 보여줌 | branch(1) `occ.state === "finished"` 조건 | — |
| 5 | 2번 카트 Payment 잠금 | `payment_locked = in_progress` 10s 창 연장 | — |
| 6 | R-A/R-B 30초 유지 | 회귀 테스트 포함 | — |
| 7 | Q1 감사합니다 중 Ask Phone → 번호 재입력 | `askPhoneOnDisplayForOrder` Q1 분기 | — |
| 8 | Q2 Payment 버튼만 잠금 | 계산식 unchanged | — |
| 9 | Q3 서버 자동 release (카트 유무 무관) | `shouldAutoReleaseFinishedOccupantNoCart` branch(3) | — |
| 10 | Welcome 로컬 타이머 없음 | — | 타이머 4종 모두 패널 전환만 |

## #527 통합 테스트 `cd-occupancy-server.spec.ts`

```
✓ A1 · A2 · B1 · B2 · C · C2 · D · E · G2 · G3 · F · I  (12개)
✗ G1 · H  (2개 — 테스트 버그, 서비스 로직 올바름)
```

### G1 실패 원인

Q3 도입으로 `finalizeReleaseRequestsForRegister`가 finished occupant A를 auto-release → B(phone_entry_open → in_progress)가 occupant. 테스트가 Q3 이전 동작을 기대. 수정 필요:
- `r.cd_occupant?.order_id` → orderB.id
- `r.cd_occupant?.state` → "in_progress"
- `r.payment_locked` → true

### H 실패 원인

DTO가 `customer_flow_state` 최상위 노출 없이 `customer_flow.state`로 노출. 테스트 assertion 오류:
- `snapshot.customer_flow_state` → `snapshot.customer_flow?.state`
- `snapshot.customer_flow_confirmed_at` → DTO에 없음, 제거 필요

단위 테스트: 971/972 pass (1 skipped) ✓

## #528 화면 실측 (e2e 대체)

sim-try.sh는 `origin/main` 고정으로 두 브랜치 동시 실행 불가 → 각 PR e2e 대체.

| 테스트 | 결과 |
|--------|------|
| vitest unit (EarnedPanel.test.ts 6종 포함) | 375 pass ✓ |
| cd-sync-flow.spec.ts #12 earned-thanks-only | **pass** ✓ |
| cd-sync-flow.spec.ts #13 skipped-thanks-only | **pass** ✓ |
| m1-1129-d-skipped-to-main-transition.spec.ts | **pass** ✓ |

## Welcome 로컬 타이머 (REQ 4)

#528 index.tsx 타이머 4종 모두 패널 전환만 (Welcome/MainScreen 미포함). Welcome은 서버 `released` → 폴링 → `cdFallbackMain=true` 경로만. ✓

## 판정

- **#527**: REQUEST_CHANGES — 서비스 로직 올바름, G1·H 테스트 버그 2건 수정 필요
- **#528**: APPROVE — 구현 올바름, e2e 3종 통과, Welcome 로컬 타이머 없음 확인
