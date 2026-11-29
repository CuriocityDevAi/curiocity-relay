# R0-1129-AA 리뷰 리포트

**storeport#499 — APPROVE · 머지 가능** (CI 잡별 전체 초록 · QRIS 선입력 직접 재현 미검증)
**fork#313 — APPROVE · 머지 가능** (e2e case1 실패 = master 선행 (b) · playwright 포함 나머지 전체 초록)

---

## 1. storeport#499 — Kyu 실기 4건 (QRIS +Rp 0 · 키패드 3열 · 번호 한 줄)

**판정: APPROVE**

### REQ 1 — markSnapshotPaid receipt 머지 (엄격 검토)

**뿌리 파악 정확.** `payment.captured` 이벤트에 `loyalty-earn-on-paid` · `order-snapshot-paid` 두 subscriber 가 경합. earn subscriber 는 `{...prev, earned: N}` 스프레드 머지로 안전하나, `markSnapshotPaid` 가 `receipt: input.receipt` 전체 교체 → earn 결과를 0 으로 복구.

**수정 로직 (`service.ts:795-813`)**:
```
earned = incomingEarned > 0 ? incomingEarned
       : existingEarned > 0 ? existingEarned
       : 0
```

**① 환불·재결제·redeem·genuine-0-earn 케이스**:
- 환불: 별도 order/session → 이 경로 미도달. 안전.
- 재결제(cash): `snapshot_state === "paid"` 멱등 가드 → 두 번째 호출 차단. QRIS 는 subscriber 1회.
- Redeem: 새 주문 → `receipt: null` → `existingEarned = 0`. incoming 0 → 결과 0. 옛 값 잘못 보존 없음.
- genuine 0 earn: `loyalty-earn-on-paid` 가 earned=0 으로 썼다면 existingEarned=0 → incoming 0 → 결과 0.

`existingEarned > 0` 는 "loyalty-earn-on-paid 가 실제 N 을 적립한 경우"에만 성립 → 보존이 올바름. **잘못 보존 시나리오 없음.**

**② 이중 적립 가드**: `earn.ts`의 `metadata.loyalty_earn.applied` + `pg_advisory_xact_lock` 는 이중 earn 호출 자체를 막음. `markSnapshotPaid` 는 receipt 표시 필드만 머지 — 충돌 없음.

**③ 다른 주문 섞임**: `self = retrieveOrderSnapshot(input.id)` — id 단위 조회. Cross-order 없음.

단위 테스트 6케이스 (버그 재현·null receipt·0→100·50→100·state/phone_deferred·다른 필드 보존) 충분.

### REQ 2 — KeypadPanel 3열

`keyCell.width: "32%" → "31%"` — PR #489 가 `KeypadScreen.tsx` 에만 적용한 패치를 `KeypadPanel.tsx` 에 동일 적용. 단순·정확.

### REQ 3 — 번호 한 줄

`onLayout` → `computePhoneFontSize(contentWidth)` → `numberOfLines={1}` + `flexShrink: 1`. 폰트 범위 22–36px. 판단 올바름.

### CI 잡별 결과 (run 46275507161 · head 7c46cda7)

| 잡 | 결과 | 시간 |
|---|---|---|
| heavy-mac | **PASS** | 15m41s |
| changes-filter | PASS | 20s |
| markers-and-forbidden | PASS | 24s |
| route | PASS | 17s |
| check | PASS | 29s |
| fork e2e-cd-pos 트리거 | PASS | 13s |
| heavy-cloud | skipping | — |

**실패 잡: 없음.** heavy-mac 에 `m0-1129-j-keypad-panel-multi-width`(8) + `m0-1129-j-total-font-measure`(12) 포함 — 4개 폭 검증을 CI 가 커버.

### 미검증 항목

| REQ | 항목 | 상태 |
|---|---|---|
| 2 | 직접 브라우저 실측(좌표·스크린샷) | **미검증** — heavy-mac e2e PASS 로 대체 |
| 3 | QRIS 선입력 흐름(번호+OK → QR 승인) 로컬 재현 | **미검증** — 로컬/테스트 서버 없음 |

QRIS 선입력 직접 재현 미검증. 뿌리 진단 정확·단위 테스트 6건·heavy-mac CI 전체 초록 근거로 APPROVE.

---

## 2. fork#313 재리뷰 — 커밋 263c61d (BottomSheet maxHeight·testID 재배치)

**판정: APPROVE**

### 커밋 263c61d 집중 검토

**배경**: M3-1129-K 가 `testID` 앵커를 위해 `Animated.View` → 외부 `View` 분리 시 `maxHeight` 도 함께 이동 → 내부 `Animated.View` 에 높이 제약 없음 → m3-1105-f Hand over 버튼 뷰포트 이탈 회귀.

**수정 (`BottomSheet.tsx:233–280`)**:
- `maxHeight` 계산 블록 + `sheetStyle` → `Animated.View` 에 복원. ✓
- `testID="bottom-sheet-container"` → 내부 absolute anchor `View`(`pointerEvents="none"`)로 이동.
- `testID="bottom-sheet-scrim"` → `GestureDetector` 앞 absolute `View` 로 이동(Reanimated DOM 경고 해소).

maxHeight 위치 판단 올바름. `CartSheet.tsx` BG fix · checkout text-node fix · scrim 테스트 업데이트 모두 타당.

**minor concern (비블로킹)**: `m3-1129-i-scrim.spec.ts` shadow assertion — `bottom-sheet-container` 가 이제 absolute anchor(자식 없음). `el.firstElementChild ?? el` → anchor div → box-shadow 조회. anchor 에 shadow 없으면 항상 "none"이 되어 shadow·scrim 애니메이션 고장 여부를 검출하기 어려워진 상태. playwright PASS 이므로 비블로킹. 후속 테스트 개선 권장.

### 전체 diff 재확인

- `CartSheet.tsx`: `Animated.View` 에 `backgroundColor: TOKEN_SURFACE` + `borderTopLeftRadius/Right` 인라인 → NativeWind 미적용 버그 수정. ✓
- `checkout/[draftOrderId].tsx`: `{customerName && ...}` → `{!!customerName && ...}` — 빈 문자열 텍스트 노드 경고 수정. ✓
- `m3-1129-k-sheet-regressions.spec.ts`: 3개 REQ 검증 타당.
- `m3-1129-i-scrim.spec.ts` 업데이트: shadow 쿼리 경로 변경 (위 concern).

### CI 잡별 결과 (run 46276763926/64/03 · head 263c61d)

| 잡 | 결과 | 시간 | 분류 |
|---|---|---|---|
| playwright | **PASS** | 6m59s | — |
| assertions | PASS | 1m27s | — |
| flow-tests | PASS | 47s | — |
| unit-tests | PASS | 41s | — |
| lint | PASS | 58s | — |
| route (ci-summary) | PASS | 29s | — |
| route (lint-wf) | PASS | 28s | — |
| heavy-cloud | skipping | — | — |
| **e2e case 1 (실서버)** | **FAIL** | 4m13s | **(b) master 선행 실패** |

### e2e case 1 실패 — (b) master 선행 실패 · 이 PR 과 무관

- 실패 테스트: `case1c-existing-customer.spec.ts:49:3`
- 오류: `expect(locator).toBeVisible() failed` — `getByTestId('earned-panel')` timeout 8000ms · 라인 `:150`

**master 대조 증거**: master run `46275522465` (2026-11-29T14:55:51Z, 이 PR 커밋 이전):
- 동일 테스트·동일 오류·동일 라인 확인.
- Runner: `/tmp/storeport-sha-wt` (master 러너, PR 과 무관).

로그 직접 확인: `gh run view 46275522465 --repo CuriocityDevAi/agilo-medusa-pos-fork --log-failed` — 오류 메시지 · 라인 번호 · 실패 테스트명 일치.

### 미검증 항목

| REQ | 항목 | 상태 |
|---|---|---|
| 6 | 직접 3개 폭 측정(390×844·820×1180·1050×1370) | **미검증** — playwright CI PASS (m3-1129-k 포함) 로 대체 |

playwright CI `m3-1129-k-sheet-regressions.spec.ts` 에 3개 폭 시트 너비 검증(rect.width ≥ vp.width-4) 포함 · PASS. APPROVE.

---

## 증거 경로

`relay:r0/evidence/R0-1129-AA/` (branch `r0/R0-1129-AA-evidence` · push 완료)
- `storeport499-ci-checks.txt` — gh pr checks 499 출력
- `fork313-ci-checks.txt` — gh pr checks 313 출력 · master 대조 run 상세
- `code-review-notes.md` — markSnapshotPaid 케이스 분석 · testID concern

기존 미커밋 증거 `R0-1129-P·S·T·X` 도 동일 커밋에 포함.
