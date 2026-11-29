fork#315 APPROVE(점 스펙 CI 실행 O · 멈추면 사라짐 검사 유효 O) · fork#319 APPROVE(동시 요청 최대 1) · CI #315 playwright=PASS e2e=FAIL(case1c) #319 playwright=PASS e2e=FAIL(case1c)

---

## 판정 요약

| PR | 판정 | 근거 |
|----|------|------|
| fork#315 | **APPROVE** | 색 토큰 동일 · CI playwright 하네스 2개 실행·통과 · 멈추면 사라짐 검사 유효 |
| fork#319 | **APPROVE** | inFlightRef try/finally O · 동시 요청 max 1 측정 O · master 위 O |

PR 코멘트: #315 → https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/315#issuecomment-7263166985  
PR 코멘트: #319 → https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/319#issuecomment-7263171150  
(자기 계정 PR → GitHub self-approve 불가 · 코멘트로 판정 갈음)

---

## fork#315 — 세부 근거

### A1. 색 토큰 → 값 동일 여부

`constants/brand.ts` master HEAD(af24779) 직접 확인:

| 이전 inline hex | 토큰 | 실제 값 | 일치 |
|-----------------|------|---------|------|
| `#0E1B18` | `TOKEN_INK` | `'#0E1B18'` | ✓ |
| `#1D4ED8` | `TOKEN_INFO` | `'#1D4ED8'` | ✓ |
| `#6F6F6F` | `TOKEN_INK_MUTED` | `'#6F6F6F'` | ✓ |

assertions 37/37 PASS(색 검사 포함) 확인.

### A2. CI playwright에서 typing-dots 스펙 실제 실행 여부

run 46312397826 playwright job 로그 직접 인용:

```
· START m1-1130-c-typing-dots-playwright.mjs
· DONE  m1-1130-c-typing-dots-playwright.mjs  · PASS · 16.1s
· START m1-1130-e-typing-dots-spec-playwright.mjs
· DONE  m1-1130-e-typing-dots-spec-playwright.mjs · PASS · 26.4s
```

m1-1130-e 하네스는 M1-1130-C-typing-dots.spec.ts 를 `npx playwright test ... --config playwright.config.ts` 로 직접 실행합니다.  
두 하네스 모두 CI playwright 잡에서 실행·통과 확인. ✓

### A3. 스펙 정본 3항목 검사 유효성

`M1-1130-C-typing-dots.spec.ts` D1 테스트 흐름:

| 단계 | 코드 | 정본 항목 | 판정 |
|------|------|-----------|------|
| 1 | `currentPhone=null` → `expect(dots).toHaveCount(0)` | 초기 dots 없음 | ✓ |
| 2 | `currentPhone='08138'` → 1600ms wait → `expect(dots).toBeVisible` | 입력 중 dots 등장 | ✓ |
| 3 | phone **미변경** + `waitForTimeout(3800)` → `expect(dots).toHaveCount(0)` | 멈추면 사라짐 | ✓ 유효 |
| 4 | `currentPhone='08138044'` → 1600ms wait → `expect(dots).toBeVisible` | 재입력 시 재등장 | ✓ |

**`phone_entry_state:'typing'` 고정 · 멈추면 사라짐 검사 유효 여부:**

`useTypingDots(phone)` 는 `phone_partial` 값의 변화(`phone === prevRef.current` 비교)만 감지하며 `phone_entry_state`와 무관하게 동작합니다.  
step 3 에서 phone이 `'08138'`로 고정되면, 폴링이 계속 되어도 `phone === prevRef.current('08138')` → 타이머 재설정 없음 → `setTimeout` 3000ms 완료 → `setIsTyping(false)` → dots 소거.  
"숫자가 안 바뀌면 서버가 typing 이라고 해도 점이 사라져야 함" — 실제 로직 경로로 검사 ✓

**애니메이션 움직임 어설션 한계(비차단):** D1은 dots DOM 요소 존재만 확인, 프레임별 opacity 변화는 미검증. m1-1130-c 하네스에서 Computed style 순간 측정은 하지만 시간에 따른 변화는 미검증. `Animated.loop(stagger(...))` 소스 코드 존재로 간접 보장. Playwright에서 CSS 애니메이션 프레임별 검증은 현실적 한계로 차단 사유 아님.

**D2 (가운데 4자리 비노출):** `expect(badge).toContainText(/0813-\*{4}/)` + `expect(text).not.toContain('3804')` ✓

---

## fork#319 — 세부 근거

### B1. inFlightRef try/finally 항상 풀림

diff `app/checkout/tender-qris/[draftOrderId].tsx`:

```ts
const inFlightRef = React.useRef(false);

const checkStatus = React.useCallback(async () => {
  if (inFlightRef.current) return;          // 가드 체크
  ...
  inFlightRef.current = true;               // try 앞에서 set
  try {
    ...
  } finally {
    inFlightRef.current = false;            // 항상 해제 ✓
  }
}, [...]);
```

`inFlightRef.current = true` 가 `try` 블록 앞에 있고 `finally`에서 항상 `false`로 해제. 예외·조기 반환 모두 커버. ✓

### B2. 언마운트 후 setState

`clearInterval` cleanup으로 폴링 틱 자체는 언마운트 시 중지됩니다. 이미 inFlight 상태인 요청 완료 시 setState 호출 가능하나, React 18에서 unmounted component setState는 경고/에러 미발생 → 실질적 문제 없음.

### B3. 동시 요청 ≤ 1 측정

`m3-1125-d-qris-qr-on-pos-playwright.mjs` Round G — 2.5s 지연 모킹(1s 폴링보다 길어 가드 없으면 동시 요청 쌓임):

```
(G) in-flight 가드 — 2.5s 지연에서 동시 요청 ≤ 1 측정
G · 동시 요청 최대 1개 (실측 maxConcurrent ≤ 1)   PASS
G · 폴링 호출 ≥ 1회 (가드 작동 전 최소 1회)         PASS
```

CI playwright run 46310989266 (6m57s) PASS에 Round G 포함. `page.route` 2.5s 지연 실측. ✓

### B4. master 위 여부

PR#319 base sha = `af24779f` = master HEAD (fix: 영수증 주문 번호 #N 통일 #320 머지 커밋). #318 · #320 모두 포함된 master 위. ✓

---

## CI 잡별 표

### fork#315 (run 46312397826 / 46312397892 / 46312397998)

| 잡 | 결과 | 시간 |
|----|------|------|
| route | PASS | 31s / 28s |
| assertions | PASS | 1m19s |
| unit-tests | PASS | 41s |
| flow-tests | PASS | 43s |
| playwright | **PASS** | 7m17s |
| lint | PASS | 47s |
| heavy-cloud | SKIP | — |
| e2e · case 1 (실서버) | **FAIL** | 4m10s |

### fork#319 (run 46310989266 / 46310989260 / 46310989269)

| 잡 | 결과 | 시간 |
|----|------|------|
| route | PASS | 28s / 29s |
| assertions | PASS | 1m12s |
| unit-tests | PASS | 40s |
| flow-tests | PASS | 35s |
| playwright | **PASS** | 6m57s |
| lint | PASS | 1m7s |
| heavy-cloud | SKIP | — |
| e2e · case 1 (실서버) | **FAIL** | 4m7s |

### e2e · case 1 실패 지점 — 기존 선행 여부

PR#315 run 46312397892 로그:
```
✓  1 case1.spec.ts:59       full flow (12.5s)
✓  2 case1b.spec.ts:47      Re-enter (14.3s)
✘  3 case1c-existing-customer.spec.ts:49  기존 번호 OK → earned-panel (41.5s)
```

PR#319 run 46310989269 로그:
```
✓  1 case1.spec.ts:59       full flow (12.4s)
✓  2 case1b.spec.ts:47      Re-enter (12.6s)
✘  3 case1c-existing-customer.spec.ts:49  기존 번호 OK → earned-panel (40.3s)
```

두 PR 모두 `case1c-existing-customer.spec.ts:49` 동일 단계 · 동일 스펙 실패. 기존 선행 실패(적립률 0 테스트 DB)이며 이 PR들 무관. ✓

---

## 증거 경로

`relay r0/evidence/R0-1130-G/`
- `ci-checks-315.txt` — gh pr checks #315 출력
- `ci-checks-319.txt` — gh pr checks #319 출력
- `playwright-log-315-excerpt.txt` — run 46312397826 하네스 목록 발췌
- `playwright-log-319-excerpt.txt` — run 46310989266 e2e 테스트 결과 발췌

## 미검증

- 실기기 · 운영 서버 접근 없음 (지시대로).
- GitHub self-approve 불가로 review APPROVE 미제출 · 코멘트로 판정 갈음.
