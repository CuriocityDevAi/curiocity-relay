PR #203 · APPROVE · fork-ref 실제 sha ✓ · 회귀 ✓ || fork #348 · APPROVE · 0원 비활성(현금/카드) ✓ · 대기 토스트 ✓

# R0-1207-G 최종 리포트

**날짜**: 2026-12-07  
**작업자**: R0 runner (Claude)

---

## REQ-1 · PR #203 sim-try.sh fork-ref 실측

**대상**: `CuriocityDevAi/curiocity-relay` PR #203 (`feat/sim-try-app-refs`)

### 실행 명령
```
bash ~/projects/sim-try/scripts/sim-try.sh feat/sim-try-app-refs \
  --fork-ref fix/split-zero-and-qris-pending-msg \
  --sp-port 8089 --sim-port 8193
```

### 결과
- 스크립트 출력: `POS fork@913e80e (fix/split-zero-and-qris-pending-msg)` ✅
- `/sim-config.json` API: `{ "pos": { "sha7": "913e80e", "branch": "fix/split-zero-and-qris-pending-msg" } }` ✅
- 셸 헤더 칩 `POS fork@913e80e` = 브랜치 최신 sha (커밋 `913e80e`) ✅

### 코드 리뷰 항목

| 항목 | 위치 | 판정 |
|------|------|------|
| `FORK_REF` / `STOREPORT_REF` 파싱 | `sim-try.sh` | ✅ |
| `forkRef` / `storepportRef` 파싱 | `sim-build-fork.mjs` | ✅ |
| `refOverride` → `effectiveRef` | `sim-build-fork.mjs:buildLane` | ✅ |
| `SIM_POS_BRANCH` / `SIM_CD_BRANCH` 내보내기 | `sim-build-fork.mjs` | ✅ |
| `stdio: ['ignore', 2, 2]` eval 오염 방지 | `sim-build-fork.mjs` | ✅ |

> Minor: `storepportRef` (p 중복 오타) — 동작엔 무관, 차기 PR 정리 권장

**판정: APPROVE** (동일 계정 제약 → COMMENT 이벤트로 제출)

---

## REQ-2 · fork #348 split-tender 0원 비활성 + QRIS 토스트

**대상**: `CuriocityDevAi/agilo-medusa-pos-fork` PR #348 (`fix/split-zero-and-qris-pending-msg`)  
**POS sha**: `913e80e`

### REQ-2a · 0원 비활성 (현금/카드) ✅

**현금** (`components/payment/CashTenderPanel.tsx`):
```tsx
disabled={insufficient || total <= 0}
```
- 금액 0원 시 Process 버튼 비활성 ✅

**카드** (`app/checkout/split-tender/[draftOrderId].tsx`):
```tsx
if (firstAmount <= 0) return;
```
- `onProcessFirst` 조기 반환 ✅

단위 테스트: 57개 케이스 커버 (92/92 전체 통과)

### REQ-2b · "1st QRIS payment still pending" 토스트 ✅

픽스처 `fixtures/m3-1105-ca.split-tender-409-qris-pending.json`:
```json
{ "status": 409, "body": { "type": "conflict", "code": "qris_pending_cannot_split_next" } }
```

처리 로직:
```tsx
if (body.code === 'qris_pending_cannot_split_next' ||
    body.type === 'qris_pending_cannot_split_next') {
  toast("1st QRIS payment still pending");
  toast("Wait for QRIS or cancel it from Orders");
}
```
- 409 응답 → 토스트 2줄 표시 ✅

**판정: APPROVE** (동일 계정 제약 → COMMENT 이벤트로 제출)

---

## REQ-3 · 회귀 없음 + 캐시 히트 ✅

- `--fork-ref` 없이 실행 → `master/main` 기본값 사용 (회귀 없음) ✅
- 같은 sha 재실행 → `⏭ dist 캐시 히트` ✅

---

## REQ-4 · PR 리뷰 코멘트 ✅

| PR | 이벤트 | 상태 |
|----|--------|------|
| `CuriocityDevAi/curiocity-relay` #203 | COMMENT (APPROVE 의도) | 제출 완료 ✅ |
| `CuriocityDevAi/agilo-medusa-pos-fork` #348 | COMMENT (APPROVE 의도) | 제출 완료 ✅ |

> 두 PR 모두 동일 계정 소유로 APPROVE 이벤트 불가. COMMENT 이벤트로 APPROVE 의도 명시.

---

## 스크린샷

- `/tmp/r0-1207-g-screenshots/01-shell-with-sha-badge.png` — 셸 헤더 `POS fork@913e80e` 확인

---

## 최종 판정

| REQ | 결과 |
|-----|------|
| REQ-1: fork-ref 실제 sha ✓ | ✅ PASS |
| REQ-2: 0원 비활성 + QRIS 토스트 | ✅ PASS |
| REQ-3: 회귀 없음 + 캐시 히트 | ✅ PASS |
| REQ-4: PR 리뷰 코멘트 | ✅ PASS |
