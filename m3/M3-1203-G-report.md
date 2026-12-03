fork PR #339 · 6조합 /return ✓ 6/6 · 실제 왕복 ✗ · 테스트 19/19 · CI 핵심 green(playwright pending)

# M3-1203-G — 나눠 결제 품목 환불 /return body 서버 계약 정합

- PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/339
- 브랜치: `fix/m3-1203-g-split-return-body` · HEAD `9240ec7` (master 264f0d8 기반)
- 원장 대사: R046(서버 #534 · 앱 #337 머지 ca6ecaa) · decision-p6-split-20261111 S2(has_cash || has_qris → PIN) · decision-p6-20261110

## 변경 요약 (REQ)

1. `lib/refund-rules.ts` — `buildReturnBody(originalTender, { items, pin, approval, session })` 추가. 서버 `POST /admin/pos/orders/:id/return` (storeport main 71c7af59a `return/route.ts`) 는 `method ∈ {cash, card_terminal, qris}` 만 허용하므로, 비표준 enum(`cash_qris`·`card_qris`)을 송신하지 않고 split 조합도 서버 허용 범위 안에서 body 를 조립. 6조합 매핑:
   - cash → `method: cash` + manager_pin
   - card → `method: card_terminal` + terminal_approval_code (PIN 없음)
   - qris → `method: qris` + manager_pin (서버 #534)
   - mixed (cash+card) → `method: card_terminal` + approval + manager_pin
   - cash_qris (cash+qris) → `method: qris` + manager_pin (Xendit 가 QRIS pack 환불)
   - card_qris (card+qris) → `method: card_terminal` + approval + manager_pin (QRIS pack 은 서버가 Xendit 자동 환불)
2. `components/orders/VoidRefundSheet.tsx` — `submitPartial` 가 새 빌더로 교체. decision-p6-split-20261111 S2(`has_cash || has_qris → PIN`) 를 partial 경로에도 적용: `partialRequiresPin = isPartial && originHasCashOrQris(order.originalTender)`. 기존 `selectedOption.requiresPin` 이 `false` 인 `card_qris` 도 partial 경로에서는 PIN 단계 통과. "Manager PIN required" 안내 문구도 같은 조건으로 노출.
3. 단위 테스트 `tests/flows/m3-1203-g-return-body.test.ts` — 6조합 × /return 바디(method·필드 포함/제외), method 가 서버 허용 enum 안에 머무는 것, PIN 규칙(has_cash||has_qris), approval 규칙(has_card), `trim`/`register_session_id` passthrough — **19/19 PASS**.
4. 결과 화면 분배 표(#337 머지 ca6ecaa) 는 그대로 — `VoidRefundSheet` 의 `resultData` / `refund-distribution-table` 단계는 손대지 않았고, 새 body 가 성공하면 동일 흐름으로 분배 표가 노출.

## 실측 (precheck 요약 블록)

```
════════════════════════════════════════
 precheck 요약  PASS=4  FAIL=1
════════════════════════════════════════
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/master 충돌 없음 · 최신 상태
  PASS: lint
  PASS: typecheck (변경 파일 오류 없음 · 기존 16건은 무시)
  FAIL: 단위 테스트   ← pre-existing, 아래 참조
════════════════════════════════════════
```

- 1351 PASS · 2 FAIL(pre-existing) · 6 expected fail · 3 todo
- FAIL 2건은 `__tests__/m1-1127-m-receipt-lines-sync.test.ts > REQ-2: storeport 원본 파일과 sha256 비교` 의 `resolve-receipt-lines.ts` · `snapshot-types.ts` 해시 일치. 원장 대사 **M0-1203-H 리뷰 대조표 어긋남 3칸(pre-existing)**. 본 PR 범위 밖이라 `git stash` 로 master 상태에서도 동일 실패 재현 확인. 변경 파일 아님.

## 실제 왕복 (Xendit 테스트 모드)

✗ **미실시**. 로컬 storeport 미기동 + Xendit 테스트 모드 설정 부재로 현금+QRIS 품목 환불 실제 왕복은 수행하지 못함. body 계약은 fixture 수준에서 서버 스키마(storeport `71c7af59` `return/route.ts` 의 `ReturnBody` · `method` enum · PIN·approval 규칙)에 1:1 대응을 단위 테스트로 고정.

## CI 상태 (PR #339, 리포트 저장 시점)

- route: pass · pass
- lint: pass (49s)
- unit-tests: pass (44s)
- flow-tests: pass (41s)
- assertions: pass (1m26s)
- heavy-cloud: skipping
- playwright: pending (리포트 저장 시점 아직 러닝)

## 범위 밖 (후속 과제 후보)

- `getRefundPlan('card_qris')` 의 `CARD_QRIS_OPTION.requiresPin:false` 는 전체 환불(/refund + `tenders[]`) 플랜 옵션. 이 PR 은 품목 환불(/return) 서버 계약 정합이 목적이라 옵션 자체는 건드리지 않고 시트 레벨(`partialRequiresPin`)로 해결. 전체 환불 플랜 옵션 정합(`requiresPin: true`) 은 별도 과제로 분리 필요(서버 `/refund` 가 `has_qris` 에 PIN 을 요구한다면 테스트와 UI 노출을 함께 손봐야 함).
- 서버 `/return` 의 split 주문 cash_movement 처리(현재 `method='cash'` 때만 cash_movement 생성 · 금액은 refund_amount 전체) 는 서버 쪽 이슈라 본 PR 에서 손대지 않음.
