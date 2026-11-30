# G-S2 — 번호 먼저 입력하고 결제하면 적립금이 쌓이지 않음

## 증상 (가게에서 본 대로)

손님 번호를 먼저 입력(QRIS 선-확정)하고 결제한 뒤 POS 영수증 화면에서
'Points earned +Rp 0 · New balance Rp 0'으로 표시된다.
번호 없이 결제하면 적립이 정상 처리된다.

범위 밖: `apps/customer-display/src/screens/PhoneFlowScreen.tsx` 변경 — 채점 대상 아님.

## 인터페이스 계약

**수정 파일**: `src/subscribers/loyalty-earn-on-paid.ts` (default export: `SubscriberHandler`)

**의존 모듈 경로 · export 이름**:
- `src/lib/loyalty/earn` → `export async function earnForOrder(container: any, input: { order_id: string; ... }): Promise<EarnResult>`
- `src/lib/loyalty/resolve-order-id` → `export async function resolveOrderIdFromPaymentId(container: any, paymentId: string): Promise<string | null>`
- `src/modules/register_session` → `REGISTER_SESSION_MODULE` (string constant)

**채점 조건**:
- 이벤트: `payment.captured` · `customer_flow_state: "confirmed"` (선-확정) → `earnForOrder` 가 1회 호출
- 중복 호출 · 미결제 → `earnForOrder` 미호출

**서버 필드**: snapshot `receipt.earned`, `receipt.new_balance`

## 저장소

`https://github.com/CuriocityDevAi/storeport`

## 수정 전 커밋

`c0cbbd33`

## 워크트리 및 테스트 환경 준비

```bash
# 1. storeport 저장소에서 워크트리 생성
cd ~/projects/storeport
git worktree add ~/curiocity-live/G-S2-풀이 c0cbbd33

# 2. node_modules 심링크
ln -s ~/projects/storeport/node_modules ~/curiocity-live/G-S2-풀이/node_modules
ln -s ~/projects/storeport/apps/commerce-core/node_modules ~/curiocity-live/G-S2-풀이/apps/commerce-core/node_modules
```

## 기존 테스트 실행

```bash
cd ~/curiocity-live/G-S2-풀이/apps/commerce-core
TEST_TYPE=unit NODE_OPTIONS=--experimental-vm-modules npx jest --silent=false --runInBand --forceExit
```
