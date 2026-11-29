# M1-1130-E 완료 보고

## A. fork#315 (`fix/M1-1129-L-phone-chip-mask`)

### A1. 색 토큰 교체 (REQ A1)
- `components/customer-display/CustomerPhoneStatus.tsx` `Dots` 컴포넌트
  - `#0E1B18` → `TOKEN_INK` / `#1D4ED8` → `TOKEN_INFO` / `#6F6F6F` → `TOKEN_INK_MUTED`
  - import `{ TOKEN_INK, TOKEN_INK_MUTED, TOKEN_INFO } from '@/constants/brand'` 추가
- 색 어설션: **37/37 PASS** (`scripts/m3-1105-a-color-assertions.mjs`)

### A2. typing-dots 스펙 CI playwright 실행·통과 (REQ A2)
- 하네스 `scripts/m1-1130-e-typing-dots-spec-playwright.mjs`: `--config` 경로 `e2e/playwright.config.ts` → `playwright.config.ts` 수정
- `makeTypingSnapshot(null)`: `phone_entry_state: 'typing'` + `order_id: null`로 변경
  - 이유: `phone_entry_state: null + pos_screen: 'idle'`이면 `refetchInterval=10,000ms`(느린 폴링)
  - `'typing'` 고정 → `refetchInterval=700ms` 유지 · `order_id=null` → sell 화면 자동 이동 방지
- D1 route: `navigateTo` 전 등록으로 변경(초기 fetch 성공 → 700ms 폴링 즉시 활성화)
- **로컬 결과: 12/12 PASS** · **CI playwright job: pass (7m17s)**

### A3. confirming 상태 (REQ A3)
- chip spec 에 confirming 표기 미기재 → 코드 무수정
- PR #315 본문 "Kyu 확인 필요" 마크 완료

### CI 결과 (PR #315)
| job | 결과 |
|-----|------|
| route | pass |
| unit-tests | pass |
| flow-tests | pass |
| assertions | pass (37/37 색 검사 포함) |
| playwright | **pass** (7m17s) |
| lint | pass |
| e2e · case 1 (실서버) | fail (master 동일 — case1c pre-existing, 무관) |

---

## B. fork#319 (`fix/M1-1130-A-pr3-qris-poll-1s`)

### B5. in-flight 가드 (REQ B5 / M1-1130-E)
- `app/checkout/tender-qris/[draftOrderId].tsx`
  - `const inFlightRef = React.useRef(false)` 추가
  - `checkStatus` 진입 시 `if (inFlightRef.current) return` 가드
  - `try` 전 `inFlightRef.current = true` / `finally { inFlightRef.current = false }`
- 동시 요청 최대 1개 보장

### B6. PR 본문 1줄 추가 (REQ B6)
"대기 중 매초 서버가 외부 결제사 상태 조회를 호출(이전 10초당 1회) — 서버 쪽 호출 줄이기는 별도 결정 대기"
→ PR #319 본문 추가 완료

### B7. 리베이스 (REQ B7)
- `origin/master` (#318, #320 포함) 위로 리베이스 완료

### CI 결과 (PR #319)
| job | 결과 |
|-----|------|
| route | pass |
| unit-tests | pass |
| flow-tests | pass |
| assertions | pass |
| playwright | **pass** (6m57s) |
| lint | pass |
| e2e · case 1 (실서버) | fail (pre-existing, 무관) |

---

## 증거

- 로컬 typing-dots 스펙 스크린샷: `e2e/screenshots/M1-1130-C-*.png` (12개)
  - `M1-1130-C-dots-reappear.png` — dots 재등장 증거
  - `M1-1130-C-masked-text.png` — `0813-****` 마스킹 증거
  - `M1-1130-C-layout-*.png` — 5화면 × 2뷰포트 레이아웃 증거

## 요약

fork#315 색 검사 37/37 O · typing-dots 스펙 CI playwright pass (12/12) O · fork#319 가드 O(동시 요청 최대 1) · CI #315 playwright/assertions pass · #319 playwright/assertions pass
