fork#315 REQUEST_CHANGES(점 움직임 O · 멈추면 사라짐 O · 가운데 4자리 * O) · fork#318 APPROVE · CI #315 assertions=FAIL playwright=SKIPPING #318 assertions=PASS playwright=PASS

## CI 잡별 표

### fork#315 (head 0f73337)

| 잡 | 결과 | 비고 |
|----|------|------|
| route | PASS | — |
| lint | PASS | — |
| **assertions** | **FAIL** | `m3-1105-a-color-assertions.mjs` 1건 실패 (PR 도입) |
| unit-tests | PASS | — |
| flow-tests | PASS | — |
| **playwright** | **SKIPPING** | assertions FAIL 로 차단 |
| e2e · case 1 (실서버) | FAIL | 선행 · master 동일 |
| heavy-cloud | SKIPPING | zero-cloud 정책 |

### fork#318 (head c0cc002)

| 잡 | 결과 | 비고 |
|----|------|------|
| route | PASS | — |
| lint | PASS | — |
| assertions | **47/47 PASS** | — |
| unit-tests | PASS | — |
| flow-tests | PASS | — |
| playwright | **36/36 PASS** | — |
| e2e · case 1 (실서버) | FAIL | 선행 · master 동일 |
| heavy-cloud | SKIPPING | zero-cloud 정책 |

---

## fork#315 — REQUEST_CHANGES 근거

### 베이스 / 최신 여부
- base sha = `b10ce29` (현재 master HEAD) ✓

### 정본 ①②③ 코드 대조

| REQ | 파일:줄 | 결과 |
|-----|--------|------|
| ① 움직이는 점 | `components/customer-display/CustomerPhoneStatus.tsx:434–456` · `Animated.loop(stagger(160, [0.35→1→0.35 ×3]))` · `useTypingDots` 조건부 렌더 | O |
| ② 멈추면 소거 | `CustomerPhoneStatus.tsx:36` · `TYPING_TIMEOUT_MS=3000` · `setTimeout→setIsTyping(false)` | O |
| ③ 가운데 4자리 * | `lib/loyalty-snapshot.ts:46–51` · `maskPhonePartial`: idx 4–7 → `*` · 예 `0813-****-2480` | O |
| `#N` 보존 | `CustomerPhoneStatus.tsx:294–296` · `prefix = \`#${posOrderNum} · \`` | O |
| Unexpected text node | 단일 template literal / 단일 expression 으로 통합 | O |

### m1-1129-l-phone-chip-assertions — 직접 실행
```
최종: 17 passed · 0 failed
```
(증거 파일: `evidence/R0-1130-F/assertions-315-m1-1129-l.txt`)

### m3-1105-a-color-assertions — PR 도입 실패

```
✗ app/** · components/** 에 raw hex 0건
   components/customer-display/CustomerPhoneStatus.tsx:485: #0E1B18
   components/customer-display/CustomerPhoneStatus.tsx:485: #1D4ED8
   components/customer-display/CustomerPhoneStatus.tsx:485: #6F6F6F

36/37 passed · 1 failed
```

동일 스크립트 master(`agilo-fork-test` 4c7a7a0) 기준: **37/37 PASS** → PR315 가 도입한 회귀.
(증거 파일: `evidence/R0-1130-F/assertions-315-m3-1105-a-color.txt`)

**원인**: `Dots` 컴포넌트 `Animated.View + react-native-web className 미전파` 우회를 위해 inline `backgroundColor` 에 raw hex 를 직접 사용. 올바른 수정은 `constants/brand.ts` 의 `TOKEN_INK / TOKEN_INFO / TOKEN_INK_MUTED` 임포트 후 대체 (값 동일, assertions 통과).

### Playwright 런타임 — 미검증

CI playwright: SKIPPING (assertions 차단). 로컬 Playwright: 기존 테스트(`01-cash-sale-receipt.spec.ts` 등) 도 동일하게 `navigateTo` timeout — 환경 문제이며 PR 코드 버그 아님. CI 환경 정상 동작은 fork#318 CI playwright 36 PASS 로 간접 확인. **PR315 의 ①② 런타임은 블로커 1 수정 → CI playwright 통과로 증명 필요.**

### 추가 주의: M1-1130-C-typing-dots.spec.ts navigateTo 패턴

새 spec `setupTypingMocks` 가 `snapshot_state: 'active'` + `order_id: 'order_mock_01'` 반환 → 앱이 `/checkout/order_mock_01` 리다이렉트 → `navigateTo` `/sell` 대기 타임아웃. 블로커 수정 후 CI 환경에서도 이 spec 이 통과하는지 추가 확인 필요.

### confirming 상태 코드-설명 불일치 (비차단)

PR 설명 "confirming: 가운데 4자리 * 번호 표시" 와 달리 현재 코드는 `${prefix}Awaiting confirm` 만 표시 (`phone` 변수 미사용). ①②③ 판정 대상(entering/typing) 은 아니나 의도적 변경이면 PR 설명 수정 권장.

---

## fork#318 — APPROVE 근거

### 베이스 / 최신 여부
- base sha = `a8e37d4` → master `b10ce29` 1커밋 차이 (누락: #316 jsx-no-leaked-render). 머지 전 "Update branch" 필요.

### 코드 대조

`app/checkout/tender-cash/[draftOrderId].tsx:141`

```ts
// Before (B1 버그)
method === 'qris' ? 'checkout_review'
// After
method === 'qris' ? 'payment_qris'
```

QRIS 탭 선택 즉시 `pos_screen=payment_qris` 전송 → CD `tender.method==='qris'` 조건 → Enter phone 활성.

### QRIS 신호 Playwright — 미직접검증

로컬 Playwright 환경 문제로 직접 실행 불가 (기존 spec 도 동일 증상). CI playwright 36/36 PASS 로 대체. `m3-1125-m-qris-cd-flow.test.ts` 단위 테스트 갱신 확인 ✓.

CD 측 Enter phone 활성화 조건(`tender.method === 'qris'`)은 storeport 접근 금지로 직접 확인 불가 — 미검증 명시.

### Cash ↔ QRIS 왕복 / Card / 중복

- Cash ↔ QRIS: 동일 useEffect `deps=[method, total]` — 탭 변경마다 재실행 ✓
- Card: `'payment_card'` 변경 없음 ✓
- 중복: deps 불변 시 useEffect 미실행 ✓ (코드 분석 기준)

### 파일 겹침 / 머지 순서

| PR | 변경 파일 |
|----|----------|
| #315 | `CustomerPhoneStatus.tsx` · `lib/loyalty-snapshot.ts` · 테스트 |
| #318 | `app/checkout/tender-cash/[draftOrderId].tsx` · `__tests__/m3-1125-m-qris-cd-flow.test.ts` |

겹침 없음 → 머지 순서 #315 → #318 안전.

---

## 스크린샷 / 증거

- `evidence/R0-1130-F/assertions-315-m1-1129-l.txt` — m1-1129-l 17/17 PASS (직접 실행)
- `evidence/R0-1130-F/assertions-315-m3-1105-a-color.txt` — m3-1105-a 36/37 FAIL (직접 실행)
- 로컬 Playwright 스크린샷: 미생성 (환경 문제로 navigateTo timeout)
- CI 실행 로그: GitHub Actions run #46302692520 (PR315) · #46299920755 (PR318)
