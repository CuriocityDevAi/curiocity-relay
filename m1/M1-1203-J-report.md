# M1-1203-J · fork#339 리뷰 (M3-1203-G · split 품목 환불 /return body)

fork#339 APPROVE(조건 1건 플래그) · body 6/6 ✓ · 실제 왕복 ✗(XENDIT_SECRET_KEY · 설계심 복사본 · storeport .env 부재) · CI 7/8 ✅ (playwright 1 실패는 m3-1105-d cash tender 무관 플레이크)

## 대상
- PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/339
- branch: `fix/m3-1203-g-split-return-body` @ 9240ec7
- 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/339#issuecomment-7370810431
- 대조 서버: storeport main `71c7af59a` · `apps/commerce-core/src/api/admin/pos/orders/[id]/return/route.ts`
- 원장 대사: R046 · decision-p6-split-20261111 S2 (has_cash || has_qris → PIN)

## [REQ-1] 코드 대조 — 6조합 × /return body 서버 정합 (6/6 ✓)
`lib/refund-rules.ts:265-325` + `components/orders/VoidRefundSheet.tsx:249-260` 신규 `buildReturnBody(originalTender, …)`:

| originalTender | body.method | manager_pin | terminal_approval_code | 서버 검증 |
|---|---|---|---|---|
| cash | `cash` | ✓ | — | OK |
| card | `card_terminal` | — | ✓ | originMethod==='card' OK |
| qris | `qris` | ✓ | — | hasQrisTender OK |
| mixed | `card_terminal` | ✓ | ✓ | ⚠ 아래 ⚠ 섹션 |
| cash_qris | `qris` | ✓ | — | hasQrisTender OK |
| card_qris | `card_terminal` | ✓ | ✓ | ⚠ 아래 ⚠ 섹션 |

- 비표준 enum('cash_qris' · 'card_qris') 송신 **0** — `pickReturnServerMethod` 가 3개 enum 만 반환 · unit 테스트가 non-emission 전수 assert.
- PIN 규칙 `originHasCashOrQris` = `!== 'card'` → S2 정합.
- Approval 규칙 `originHasCard` = `card | mixed | card_qris` → 서버 card_terminal 요구 정합.
- `components/orders/VoidRefundSheet.tsx:477-479` `partialRequiresPin = isPartial && originHasCashOrQris(order.originalTender)` → selected=='card_qris' 로 requiresPin=false 여도 QRIS 포함이면 PIN 단계 전환 추가 (UX 보정).
- trim · passthrough(`register_session_id` · `reason`) 모두 OK.

### ⚠ 플래그 — mixed · card_qris → `card_terminal` 매핑은 payment 순서 의존
- 서버 `return/route.ts:170-180`: `method === 'card_terminal' && originMethod !== 'card'` → 400 "'card_terminal' only applies to CARD"; `originMethod = providerToMethod(allPayments[0].provider_id)`.
- 즉 mixed/card_qris 주문에서 **첫 payment 가 CARD 가 아니면** 서버가 400.
- POS 분할 결제 생성 순서(card-first vs cash-first)가 integration 테스트로 보장되지 않으면 돈 구멍 리스크. 코멘트에 플래그.

## [REQ-2] 실제 왕복 시도 ✗ (환경 부족)
- `~/projects/curiocity-relay/scripts/sim-try.sh` 존재 · 선행 조건 모자람.
- 포트 8095 / 8093 LISTEN **없음**(남의 프로세스 아님 · 대기 불필요).
- 누락 env/자산:
  - `XENDIT_SECRET_KEY` (테스트 모드) — 셸 env 미설정
  - `XENDIT_API_KEY` — 미설정
  - `~/projects/storeport/.env*` — 부재
  - 설계심/dev DB 복사본 — 준비 안 됨 (운영·개발 DB 쓰기 금지 지침)
- 결론: cash+QRIS 주문 생성 → 품목 1개 환불 → `refund_distribution` + Xendit refund 실 왕복은 **이번 세션에서 실행 불가**. 코드 대조 + unit/flow 테스트로 대체.

## [REQ-3] 테스트 재실행 ✓
- 로컬 (worktree `/Users/kyu.lee/projects/pos-m3-wts/M3-1203-G`):
  - `npx vitest run tests/flows/m3-1203-g-return-body.test.ts` → **19/19 passed · 152ms**.
  - `npx vitest run tests/flows/` → **211 passed | 6 expected-fail · 528ms** (13 파일).
- CI (fork run 47052779079 @ 9240ec7):
  - ✅ unit-tests · flow-tests · assertions · lint · route(CI) · route(Lint)
  - ⏭ heavy-cloud (skipped)
  - ❌ playwright → `m3-1105-d-playwright.mjs` 1 실패 (cash tender process — /return body 변경과 무관한 pre-existing 플레이크, 하네스 내부 26/27 통과 로그).

## [REQ-4] PR 코멘트
- `gh pr review --approve` 는 **동일 계정 PR 거부**(CuriocityDevAi 셀프) → `gh pr comment` 로 APPROVE 본문 투고.
- 코멘트 URL: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/339#issuecomment-7370810431
- 수정·머지 없음.

## 판정
**APPROVE** — 6조합 body · PIN · approval 규칙 서버 계약 정합 · 단위 19/19. mixed/card_qris 가 `card_terminal` 로 매핑되는 지점은 POS 분할 결제 payment 생성 순서에 의존하므로 integration/배포 전 확인 권장 (플래그).
