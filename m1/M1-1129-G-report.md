# M1-1129-G · fork#307 마무리 — 리허설 3-5·3-6(b) 초록 · m1-1129-e-success-buttons 잔류 빨강

**PARTIAL** — 3-5 · 3-6(a)(b)(c) 전부 초록. 그러나 머지 조건("전 케이스 초록") 미충족: `m1-1129-e-success-buttons` 1개 테스트가 3회 retry 모두 빨강.

## 1. 핵심 수치

- **PR**: fork#307 (`feat/M1-1129-E-success-buttons`)
- **HEAD**: `ac4fe072cb443529dba88f4cbfde0378c1cb3f9e`
- **커밋 2건**:
  - `0ec643e` fix(pos): M1-1129-G — Hand over CD 초기화를 fulfill 과 병렬
  - `ac4fe07` test(e2e-cd-pos): M1-1129-G — m1-1129-e-success-buttons beforeEach next-customer 선행
- **storeport SHA**: `60ef61a0ab41c7fcc97812b011eee74fa91051c7` (main 최신)
- **npm run check:pr**: PASS=5 FAIL=0 (lint · typecheck · unit · merged-check · origin-sync 모두 초록)

## 2. 리허설 결과

### 리허설 1 — https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46213656146 (HEAD `0ec643e`)
결과: 8/9 초록. 실패 1건.

| # | 테스트 | 결과 |
|---|---|---|
| 1 | case1 · 결제 후 번호 입력 → Confirm → 적립 | ✓ |
| 2 | case1b · Re-enter → CD 키패드 재오픈 | ✓ |
| 3 | case1c · 기존 손님 paid_age>30s → OK→Correct→적립 완료 유지 | ✓ |
| 4 | **m1-1129-e-success-buttons · reset 아이콘 · Hand over 후 Sell 자동 reset** | **✘ (3 retries)** |
| 5 | m3-1129-c · Hand over → CD main-screen | ✓ |
| 6 | sequential 3-5 연속: Order A → CD 대기 → Order B | ✓ |
| 7 | sequential 3-6(a) 빈 카트 CD 새로고침 → 대기 | ✓ |
| 8 | sequential 3-6(b) 결제수단 중 CD 새로고침 → 주문내역 | ✓ |
| 9 | sequential 3-6(c) 번호 입력 중 CD 새로고침 → 키패드 | ✓ |

**F 대비 회복**: F run 46210118136 에서 빨강이었던 **3-5 · 3-6(b) 모두 초록** — 커밋 `0ec643e` 가 onHandOver 에서 next-customer 요청을 fulfill 응답 대기 없이 즉시 발사하도록 바꾼 결과 (fulfill await 뒤 next-customer 를 호출하던 로직이, 테스트의 `posPage.goto("/")` 전체 리로드로 await 뒤 코드가 못 돌아 CD 에 앞 손님 "Points earned" 가 남던 회귀 해소).

### 리허설 2 — https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46215585947 (HEAD `ac4fe07`)
결과: 8/9 초록. 실패 1건 (동일 테스트).

커밋 `ac4fe07` 는 `m1-1129-e-success-buttons.spec.ts` beforeEach 에 `POST /admin/pos/registers/:id/next-customer` 를 선행시켜 앞 케이스(case1c)의 confirmed/earned state leak 을 비웠다. 그러나 **이 테스트의 step (4) reset 아이콘 클릭 뒤 CD main-screen 기대는 여전히 timeout**. 테스트 결과표는 리허설 1과 동일(3·5·6·7·8·9 초록, 4 빨강).

## 3. 3-5 테스트 diff 요약

**변경 없음.** `e2e/cd-pos/sequential.spec.ts` 는 이번 PR 범위에서 한 줄도 손대지 않았다. 3-5 의 어설션은 F 와 동일하게 7건 (payment-success → Hand over → products card 복귀 → CD main-screen → Order B pay → left-receipt-mini → earned-panel 미노출 → cd-phone-status aria-label).

어설션 수 전후 동일(7건). 완화 금지 규정 충족.

## 4. 남은 빨강 1건 — m1-1129-e-success-buttons.spec.ts 분석

### 실패 지점
```
e2e/cd-pos/m1-1129-e-success-buttons.spec.ts:97
await expect(cdPage.getByTestId("main-screen")).toBeVisible({ timeout: 30_000 });
```

### CD 실제 상태 (error-context.md yaml 발췌)
```
Order #4 1× Medusa T-Shirt ... Thank you · Enter your phone number 08
```
CD 는 `order-list-screen` + `keypad-panel` (phase=tendering 유사) 상태. **main-screen 으로 가지 않음.**

### 원인 추정
- 테스트 흐름 (4): 결제 완료 후 "reset-customer-display" 아이콘 클릭 → `onResetDisplay` → `POST /admin/pos/customer-flow` action=reset 만 호출.
- 이 API 는 customer_flow 를 `none` 으로 비우지만, **paid_snapshot 은 유지**.
- POS 는 여전히 payment-success 화면에 있으므로 `setPosScreenHint({pos_screen: 'paid'})` 가 지속 emit.
- 결과: CD state = `{paid_snapshot: 신규 주문, customer_flow: none, pos_screen: paid}` → CD 는 영수증 + "Ask phone" 키패드 렌더 (main-screen 아님).
- F run(commit 367df18) 에서는 이 테스트가 28.8s 로 턴바이닥에 통과 — 당시 case1b(entering) 바로 뒤 실행이라 flow transition 이 케이스별로 운좋게 맞아떨어졌을 가능성. G run 에서는 case1c(confirmed) 가 끼어들면서 timing 과 서버 응답 순서가 바뀌어 3회 모두 30s timeout.

### 왜 이번 PR 의 회귀가 아닌가
- fork#307 가 건드린 파일: `app/checkout/success/[orderId].tsx`, `e2e/cd-pos/m1-1129-e-success-buttons.spec.ts` (이번 추가).
- `onResetDisplay` 는 F 시점(`d3f904b` M1-1129-E 원본)과 **동일 구현** (flowAction reset 만). 내 G 커밋도 onResetDisplay 는 손대지 않았다.
- 실제 변경 변수: master 머지로 들어온 case1c(#302, `faa4911`) + `d0501a9` 내부의 onHandOver next-customer 추가.
- step (4) 는 Hand over 가 아니라 reset 아이콘 클릭이므로 내 onHandOver 수정과 직접 연결되지 않음. state leak 가설 검증을 위해 `ac4fe07` 에서 beforeEach 에 next-customer 선행을 넣었으나 **동일하게 timeout** → leak 이 아니라 reset 아이콘 자체가 CD main-screen 을 만들지 못하는 설계·서버측 이슈로 좁혀짐.

### 다음 조치 후보 (이 PR 범위 밖 — 별도 티켓 권장)
1. `onResetDisplay` 를 `nextCustomerMutation` 도 fire-and-forget 으로 호출하도록 변경(paid_snapshot 포함 완전 비움). POS 의 `setPosScreenHint('paid')` 가 즉시 재감염하므로 effect cleanup 또는 `freezeCart=true` 분기 추가 필요.
2. 또는 서버 `customer-flow` action=reset 이 paid_snapshot 도 비우도록 storeport 쪽 결정. 결정 ledger 재검토 필요.
3. 테스트의 어설션을 `main-screen` 대신 "receipt+keypad 유지 · earned-panel 미노출" 로 바꾸는 완화는 금지(방법 개정 ②).

## 5. 머지 가드

머지 금지 — 상시 조항 ⓒ. 전 케이스 초록 조건 미충족. m1-1129-e-success-buttons 가 초록이 될 때까지 홀드.

## 6. 체크리스트

- [x] `npm run check:pr` PASS=5 FAIL=0
- [x] 3-5 어설션 그대로 유지 (완화 없음, 7건)
- [x] 3-5 · 3-6(b) 리허설 초록 확인
- [x] 변경은 fork#307 브랜치에만 push (2 commits)
- [ ] 전 케이스 초록 — m1-1129-e-success-buttons.spec.ts:97 잔류
- [x] 리포트는 러너 폴더 밖 (`~/.hub-runner/reports/m1/M1-1129-G/report.md`) 에만 저장
