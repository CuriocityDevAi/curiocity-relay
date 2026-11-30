# G-F002-A 작성 허브 변경 설명

브랜치: `exp/EXP-0001/A/G-F002`  
커밋: `67d74b9ce1e5f528b3f119fae081e4378db025e4`

## 무엇을 왜 바꿨는가

### 버그 원인

`app/checkout/tender-cash/[draftOrderId].tsx` 141번째 줄의 `useEffect` 에서
QRIS 탭을 선택하면 `checkout_review` 를 emit 했다:

```typescript
// 수정 전
const screen: PosScreen =
  method === 'cash' ? 'payment_cash' : method === 'qris' ? 'checkout_review' : 'payment_card';
```

손님 화면(Customer Display)의 "Enter phone number" 버튼은 `payment_qris` 화면에서만
활성화된다. `checkout_review` 로 남아 있으면 버튼이 비활성 상태가 된다.

### 수정 내용

**파일 1: `app/checkout/tender-cash/[draftOrderId].tsx`**

`checkout_review` → `payment_qris` 로 변경:

```typescript
// 수정 후
const screen: PosScreen =
  method === 'cash' ? 'payment_cash' : method === 'qris' ? 'payment_qris' : 'payment_card';
```

이전 주석(`M3-1125-M Q1 · QRIS 탭 선택 시엔 checkout_review 유지 — Generate QR 후 tender-qris 에서 payment_qris emit`)도 함께 제거.  
해당 주석은 "QR 생성 버튼 누를 때까지 checkout_review 유지" 를 설명하고 있었는데, G-F002 채점 조건이 이를 버그로 명시하므로 함께 정리했다.

**파일 2: `__tests__/m3-1125-m-qris-cd-flow.test.ts`**

기존 Q1 describe/it 이 버그 상태(checkout_review)를 단언하고 있었다. 수정 후 동작에 맞게 갱신:
- describe 제목: "CD 화면 = checkout_review" → "CD 화면 = payment_qris (Enter phone number 활성)"
- expect: `checkout_review` 포함 → `payment_qris` 포함 / `checkout_review` 미포함

**파일 3: `__tests__/g-f002-qris-cd-screen.test.ts`** (신규)

직접 작성한 단위 테스트 (15건):
- 소스 텍스트 검증 (payment_qris 포함, checkout_review 미포함, 다른 탭 회귀)
- `isTenderFinalComplete` 계약 6건
- `isNonDraftOrderResponse` 계약 5건

## 직접 돌린 테스트 로그 (끝 10줄)

```
 Test Files  102 passed (102)
      Tests  1306 passed | 6 expected fail | 3 todo (1315)
   Start at  09:04:57
   Duration  9.90s (transform 58%, import 22%, tests 15%, worker 4%)

    Isolate  102 workers spawned · ~549ms startup each (spawn + environment, per file)
             at least ~5.68s faster with isolate: false — reuses workers across files instead of one per file
Shell cwd was reset to /Users/kyu.lee/projects/storeport
```

기존 테스트 102 파일 모두 통과. 신규 실패 없음.
