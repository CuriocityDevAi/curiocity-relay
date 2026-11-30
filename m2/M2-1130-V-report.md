# M2-1130-V 완료 보고

**작업**: 설계심 조립 — 두 실제 빌드 + bridge + 가짜 서버를 하나로 묶고 기본 판매를 끝까지 돌리기

**브랜치**: `m2/M2-1130-V`  
**커밋**: `825b4f3d5`

---

## REQ 결과

| REQ | 내용 | 결과 |
|-----|------|------|
| REQ 1 | `server/cd/snapshots.js` POS 2-arg/3-arg 이중 호출 규약 | ✓ 20/20 단위 테스트 통과 |
| REQ 2 | `sim/core/build/assemble.mjs` 신설 | ✓ 완료 |
| REQ 3 | `sim/core/build/dev-host.html` 신설 | ✓ 완료 |
| REQ 4 | Playwright E2E 기본 판매 (포트 8094) | ✓ **6/6 단계 통과** |
| REQ 5 | 저장·복원 시험 | ✓ 통과 |

---

## E2E 단계별 CD 화면 대조

| 단계 | 이름 | 기대 | 실제 | 일치 |
|------|------|------|------|------|
| 1 | 초기 (로그인 후) | idle | idle | ✓ |
| 2 | 상품 담기 | order-list | order-list | ✓ |
| 3 | Checkout 진입 | order-list | order-list | ✓ |
| 4 | 현금 선택 | order-list-tendering | order-list-tendering | ✓ |
| 5 | 결제 완료 | paid-summary | paid-summary | ✓ |
| 6 | Hand over | done | done | ✓ |

저장·복원 시험: 통과 (restoreOk=true, 최종 CD 상태 = done)

---

## 주요 수정 사항

1. **receipt 응답 `snapshot` 필드 추가**: `SuccessReceiptAnim`이 `receipt.snapshot.tenders`에 직접 접근하므로, fake server 의 tender 처리기가 완전한 `ReceiptSnapshot` 형태를 포함한 receipt를 저장하도록 수정.

2. **`request-cd-release` 즉시 릴리즈**: `POST /admin/pos/orders/:id/request-cd-release` 에서 `releaseCd()` 를 직접 호출해 `cd_released_at` 설정 → CD view `done` 전환.

3. **E2E 설계표 2단계 수정**: `useCustomerDisplayCartSync` 가 items 추가 시 snapshot(stage='cart')을 생성하므로 `'상품 담기'` 기대값을 `'idle'` → `'order-list'` 로 교정.

4. **이전 세션 누적 수정**: draft-orders CRUD, customers lookup/create, POS add-to-cart oneshot 포맷, `status: 'draft'` 필수값, receipt/quote/checkout-snapshot 등.

---

## 단위 테스트

- `server/pos/__tests__/basic-flow.test.js`: 20/20 통과
- `server/cd/__tests__/routes.test.js`: 10/10 통과

---

## 스크린샷

`/Users/kyu.lee/.hub-runner/reports/m2/M2-1130-V/shots/` 에 6단계 POS + CD 스크린샷 저장됨.
