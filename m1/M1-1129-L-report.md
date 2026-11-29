PR #315(칩 번호 가리기) · PR #312 실패 17건 → 0건

---

## REQ 1 · 칩 코드 위치

**master 기준 — 새 PR #315**

`CustomerPhoneStatus.tsx` 는 master 에 존재. `fix/M1-1129-L-phone-chip-mask` 브랜치에서 작은 별도 PR #315 를 발의함.

---

## REQ 2 · 뿌리(파일:줄) + fork#303 미적용 이유

### 버그 뿌리 — 3곳

| 경로 | 케이스 | 수정 전 | 수정 후 |
|------|--------|---------|---------|
| `components/customer-display/CustomerPhoneStatus.tsx:141` | v1.3 fallback `typing` | `{status.partial \|\| ' '}` (실제 타이핑 번호 렌더) | `Entering…` |
| `components/customer-display/CustomerPhoneStatus.tsx:311` (pre-fix) | v1.4 `entering`/`first_visit` | `${prefix}${partial}` | `${prefix}Entering…` via `entryLabel` |
| `components/customer-display/CustomerPhoneStatus.tsx:~302` (pre-fix) | v1.4 `confirming` | `\`Awaiting confirm${phone ? \` · ${phone}\` : ''}\`` | `${prefix}Entering…` |

### fork#303 의 "점 보이기"가 왜 안 먹었는지

- **M3-1127-G (#288, 11-24)**: 주석 "③ typing 상태: `#N · <phone>` + dots" 에서 보이듯, 원 스펙이 _번호 + dots 동시 표시_ 였음. dots + #N prefix 추가하되 `${partial}` 텍스트를 그대로 렌더.
- **M3-1129-A~E (#303)**: dots CSS(inline `width/height`)를 수정해 도트를 가시화(0×0 → 8px). 번호 텍스트는 건드리지 않음.
- **M1-1129-L (#315)**: 스펙 변경 — 입력 중 번호 완전 비노출. `${partial}` 삭제, `Entering…` 고정 텍스트로 교체.

요약: #303 은 dots 를 보이게 했지만 번호도 여전히 보였다. 이번 PR 이 번호를 처음으로 제거한다.

---

## REQ 3 · 화면별 스크린샷

**브라우저 미실행 — dist 는 2026-11-24 빌드(수정 전). 스크린샷 대신 SRC 어설션으로 대체.**

어설션 스크립트: `scripts/m1-1129-l-phone-chip-assertions.mjs`

로컬 실행 결과:
```
--- [M1-1129-L] 입력 중 칩 번호 비노출 ---
  ✓ (1) v1.3 typing: status.partial 직접 렌더 없음
  ✓ (1) v1.3 typing: "Entering…" 텍스트 존재
  ✓ (2) v1.4 entering: entryLabel 에 phone/partial 아닌 Entering…
  ✓ (2) v1.4 entering: 렌더 텍스트가 entryLabel (phone 아님)
  ✓ (3) v1.4 confirming: phone_masked 직접 렌더 없음
  ✓ (3) v1.4 confirming: Entering… 렌더
  ✓ (4) typing 텍스트 노드: JSX string+expression 혼합 없음
  ✓ (5) Checkout 화면 CustomerPhoneStatus import
  ✓ (5) TenderCash 화면 CustomerPhoneStatus import
  ✓ (5) TenderQris 화면 CustomerPhoneStatus import
  ✓ (5) Success 화면 CustomerPhoneStatus import

최종: 11 passed · 0 failed
```

Sell 화면은 `OrderChips` + `phone_entry` 타이머(remainingSec) 사용 — phone digits 비노출, 별도 조치 불필요.

---

## REQ 4 · fork#312 재작업 — 실패 17건 → 0건

### 원인 분류

| 스크립트 | 실패 수 | 원인 |
|---------|---------|------|
| `m3-1124-c-receipt-scroll-playwright.mjs` | 15 | fork#312 가 `SuccessReceiptAnim` 에서 `next-customer-footer` / `next-customer` 제거 → `assertScrollWorks` (9회 × 1체크) + split 블록(3뷰포트 × 2체크) |
| `spec-guard-pos-playwright.mjs` | 2 | (1) `[SUCC-NEXT-CUSTOMER] next-customer testID 존재` 체크 fail — 버튼 삭제됨<br>(2) 단위 테스트 `m3-1128-k-text-node-cd-preview.test.ts` confirming 패턴 미갱신 |

### 수정 내용

1. `m3-1124-c-receipt-scroll-playwright.mjs`: `assertScrollWorks` 의 footer 체크 블록(3체크) + split 의 footer 2체크 삭제 (총 15체크 제거)
2. `spec-guard-pos-playwright.mjs`: `[SUCC-NEXT-CUSTOMER] 존재` → `[SUCC-NEXT-CUSTOMER-DEL] 부재 (M1-1129-H)` 반전
3. `git rebase origin/master` — origin/master 위로 클린 rebase

CI 결과(PR #312 · run 46287818267): `m3-1124-c-receipt-scroll-playwright.mjs PASS · spec-guard-pos-playwright.mjs PASS`

---

## REQ 5 · PR CI 잡별 표

### PR #315 (칩 번호 가리기)

| 잡 | 결과 |
|----|------|
| lint | ✅ pass |
| assertions | ✅ pass (1m26s) |
| flow-tests | ✅ pass (44s) |
| unit-tests | ✅ pass (49s) |
| route | ✅ pass ×2 |
| playwright | 🕐 queued (러너 대기 중) |
| e2e · case 1 (실서버) | 🕐 queued (러너 대기 중) |
| heavy-cloud | skip |

### PR #312 (fork rebase + 실패 17건 수정)

| 잡 | 결과 |
|----|------|
| lint | ✅ pass |
| assertions | ✅ pass |
| flow-tests | ✅ pass |
| unit-tests | ✅ pass |
| playwright | ✅ pass 6m59s (m3-1124-c-receipt-scroll PASS · spec-guard-pos PASS) |
| route | ✅ pass ×2 |
| e2e · case 1 (실서버) | 🔴 fail — M2-1129-O ci-mirror 환경 문제 (pre-existing) |
| heavy-cloud | skip |

---

## 커밋 목록

### PR #315 (fix/M1-1129-L-phone-chip-mask)
1. `fix(pos): 입력 중 칩 번호 완전 가리기 (M1-1129-L)` — CustomerPhoneStatus 3케이스 수정
2. `fix(pos): 입력 중 칩 한글→영어 "Entering…" · 테스트 갱신 (M1-1129-L)` — 영어 가드 통과
3. `test(assert): M1-1129-L 입력 중 칩 번호 비노출 SRC 어설션 추가`

### PR #312 (feat/M1-1129-H-cd-occupancy-pos)
1. `fix(test): M1-1129-L — next-customer-footer 체크 제거·SUCC-NEXT-CUSTOMER-DEL 반전`
2. (이전 세션) `git rebase origin/master` — 1 master commit (a8e37d4) 위로 clean rebase
