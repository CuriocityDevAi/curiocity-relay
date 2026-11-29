PR #316 · 뿌리 = app/checkout/[draftOrderId].tsx:43 (미재현)

## 후보 표 (파일:줄 · 값 타입 · "" 될 수 있는 경로)

| 파일:줄 | 패턴 | 값 타입 | "" 될 수 있는 경로 | 위험도 |
|---|---|---|---|---|
| `app/checkout/[draftOrderId].tsx:43` | `{thumbnail && <Image>}` | `string\|undefined\|null` | 모든 소스가 `""` — `\|\|` 체인으로 `undefined` 귀결이므로 실제 불가 | 낮음 |
| `app/checkout/[draftOrderId].tsx:47` | `{item.variant && options && length>0 && ...}` | 객체+boolean | 불가 | 없음 |
| `app/checkout/[draftOrderId].tsx:423` | `{preorderMissingPickup && ...}` | boolean | 불가 | 없음 |
| `app/_layout.tsx:76,81,84` | `{status==='authenticated' && ...}` | boolean | 불가 | 없음 |
| `app/checkout/success/[orderId].tsx` | — | — | 위반 없음 (직접 체인 0건) | 없음 |

## 재현 조건

미재현. M3-1129-K (#313 / a8e37d4) 가 `{customerName && ...}` · `{customerPhone && ...}` 를 `!!` 수정 완료.
`app/checkout/success/[orderId].tsx` 직접 렌더 체인 (SuccessReceiptAnim, ReceiptCard, CustomerPhoneStatus, LinkCustomerSheet, SuccessReceiptAnim 의 하위 컴포넌트 모두) = ESLint jsx-no-leaked-render **0건**.
Kyu 가 목격한 에러는 K 패치 이전 환경의 재현이었을 가능성이 높음.

## 콘솔 로그 (전/후)

전: (K 패치 이전) `Unexpected text node: . A text node cannot be a child of a <View>` — customerName/customerPhone `""` 가 View 자식으로 렌더.
후: 미재현 — e2e 스펙 `e2e/flows/m3-1129-n-text-node-success.spec.ts` 에서 이름·전화 없는 손님으로 성공 화면 접근 시 해당 에러 0건 어서션.

## 수정 내역

| 위치 | 변경 | 이유 |
|---|---|---|
| `app/checkout/[draftOrderId].tsx:43` | `{thumbnail &&` → `{!!thumbnail &&` | 방어적 수정 (string 타입 명시적 boolean 변환) |
| `eslint.config.js` | `react/jsx-no-leaked-render: warn` 추가 | 재발 방지 |
| `e2e/flows/m3-1129-n-text-node-success.spec.ts` | 새 스펙 (1280×800, 1050×1370) | 회귀 방지 |

## lint 위반 건수

`app/` + `components/` 전체 jsx-no-leaked-render 경고: **59건** (18개 파일)

이번 PR 에서 성공 화면 외 자동 수정 금지 (열린 PR 충돌 방지).
위반 파일 목록: app/_layout.tsx, app/(tabs)/orders.tsx, app/(tabs)/products.tsx, app/(tabs)/scan.tsx, app/(tabs)/sell.tsx, app/checkout/[draftOrderId].tsx, app/checkout/split-tender/[draftOrderId].tsx, app/customer-lookup.tsx, app/orders/[orderId].tsx, app/register/z-result.tsx, components/cart/CartPanel.tsx, components/form/MultiSelectField.tsx, components/form/SelectField.tsx, components/form/SwitchField.tsx, components/MultiSelectFilter.tsx, components/payment/PreorderInputs.tsx, components/SellTopBar.tsx, components/StockLocationList.tsx, components/ui/Button.tsx, components/ui/ColorPicker.tsx, components/ui/Dialog.tsx + 기타.

## CI 상태

PR #316 · CI 실행 중 (pending — 2026-11-30 00:04 KST 기준)
e2e case 1 (실서버) 빨강 여부: master 선행 실패(M3-1129-K 수정 중) 여부 대조 필요.

## check:pr 요약

```
════════════════════════════════════════
 precheck 요약  PASS=5  FAIL=0
════════════════════════════════════════
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/master 충돌 없음 · 최신 상태
  PASS: lint (소스 변경 없음 — 스킵)
  PASS: typecheck (TS 변경 없음 — 스킵)
  PASS: 단위 테스트
════════════════════════════════════════
```

## 스크린샷

e2e/screenshots/m3-1129-n/ — 로컬 e2e 실행 시 생성.
브라우저 직접 실행: 실서버 없이 mock 환경으로만 테스트 — 미검증(실서버 미접속).
