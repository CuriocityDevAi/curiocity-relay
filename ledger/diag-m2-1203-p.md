# 진단 — M2-1203-P: 설계심 현금 영수증 Queue #N 없음 · 손님 화면 Order #1 vs POS #251

날짜: 2026-12-03  
진단자: Claude Code (M2 · hub-m2)

---

## 1줄 결론

**Queue #N 없음 = 서버 `buildSnapshot` 이 `pos_order_num` 미포함 → 앱 버그 (설계심 한정 아님)  
Order #1 vs #251 = OLD receipt-view-model이 세션 칩 번호(1)를 사용하고 POS는 Medusa display_id(251) 사용 → M2-1203-A 미배포 · 설계심만 아니라 실제 iPad도 동일**

---

## 진단 대상

| 항목 | 값 |
|------|-----|
| 설계심 POS fork SHA | 2cf6600 (remote origin/master = agilo-medusa-pos-fork) |
| 설계심 storeport SHA | 4bab308 = M1-1203-G (before M2-1203-A) |
| 로컬 agilo master | a690cdf (= remote master 2cf6600와 동일) |
| M2-1203-A agilo fix | 2a1d532 (pos-wts/M2-1203-I-wt 브랜치 · 미배포) |
| M2-1203-A server fix | 6e4fe7fb (storeport main · 미배포) |

---

## REQ 1 — Queue #N: 현금 결제 영수증에 줄 번호가 언제 찍히는지

### 코드 근거

**POS 앱 (ReceiptCard)**: `agilo/components/receipt/ReceiptCard.tsx:249-266`
```
{snap.pos_order_num != null ? (
  <View testID="receipt-queue-block">
    #{snap.pos_order_num}
    Queue
  </View>
) : null}
```
조건: `snap.pos_order_num != null` 일 때만 표시.

**ESC/POS 프린터**: `agilo/lib/printer/receipt-escpos.ts:192-194`
```
if (snap.pos_order_num != null) {
  b.alignCenter().bold(true).line(`Queue #${snap.pos_order_num}`).bold(false).alignLeft();
}
```
동일 조건.

### `snap.pos_order_num`의 출처

`snap` = `GET /admin/pos/receipts/:id` 응답의 `receipt.snapshot`.  
이 snapshot은 `receiptSvc.buildSnapshot()` 출력으로 DB에 저장된다.

**`buildSnapshot` 입력 타입** (`apps/commerce-core/src/modules/receipt/service.ts:105`):
- `ReceiptSnapshotInput`에 `pos_order_num` 필드 없음
- `buildSnapshot` 출력에 `pos_order_num` 미포함 → `snap.pos_order_num = undefined`

**결론**: Receipt 테이블에 저장된 snapshot에 `pos_order_num`이 없으므로 조건이 항상 false → Queue #N 블록 미표시.

### `pos_order_num`이 실제로 저장되는 위치

| 위치 | 경로 | 설명 |
|------|------|------|
| Draft order metadata | `draft_order.metadata.pos_order_num` | POS 앱 `useCreateNewDraft` (agilo/api/hooks/draft-orders.tsx:156) 에서 `++_sessionOrderCounter` 로 세팅 |
| CD OrderSnapshot | `order_snapshot.pos_order_num` 컬럼 | checkout-snapshot route → `upsertSnapshotForRegister(... pos_order_num: allocatePosShortNumber())` |
| Receipt snapshot | **없음** | `buildPosReceiptSnapshot` → `receiptSvc.buildSnapshot` 가 읽지 않음 |

### 설계심 DB에서 그 조건이 빠졌는지

**아니오.** 설계심/실제 iPad 무관하게 서버 코드 (`buildSnapshot`) 가 `pos_order_num`을 처리하지 않는 코드 버그. DB 데이터 문제가 아님.

### 실제 iPad라면 Queue #N이 찍히는지

**아니오.** 동일한 서버/앱 코드를 사용하면 실제 iPad에서도 Queue #N 미출력.

---

## REQ 2 — Order #1 vs #251: 손님 화면 번호 출처 vs POS 번호 출처

### POS "Order #251" 출처

`agilo/app/checkout/success/[orderId].tsx:194`:
```typescript
const displayId = receiptQuery.data?.snapshot.order_display_id;
// Stack title:
title: displayId ? `Order #${displayId}` : ''
```
`order_display_id` = receipt snapshot의 `order_display_id` 필드.  
`buildSnapshot` 출력 (`service.ts:266`): `order_display_id: input.order.display_id ?? null`  
= Medusa 주문 `display_id` = **251** (해당 주문의 Medusa 순번).

### 손님 화면 "Order #1" 출처

CD `ReceiptScreen.tsx:152`:
```typescript
const view = resolveReceiptView(snapshot, { ... });
```
`snapshot` = `OrderSnapshot` (CD 폴링 응답).  
`resolveReceiptView` (storeport 4bab308 = **M2-1203-A 이전 코드**):
```typescript
// receipt-view-model/src/receipt-view.ts (before M2-1203-A)
const topOrderNumber = typeof snapshot.pos_order_num === "number"
  ? `#${snapshot.pos_order_num}`
  : snapshot.display_id != null ? `#${snapshot.display_id}`
  : ...
```
`snapshot.pos_order_num = 1` (해당 세션의 첫 번째 주문 · 칩 번호 1)  
→ `topOrderNumber = "#1"` → CD 표시: `{labels.order} ${view.topOrderNumber}` = **"Order #1"**  
(CD 언어 설정에 따라 "Pesanan #1" 가능성도 있으나, 한국어 설정 시 "주문 #1")

### 둘이 다른 값을 쓰는 이유

| 화면 | 번호 출처 | 값 | 의미 |
|------|----------|-----|------|
| POS 헤더 | `receipt.snapshot.order_display_id` | 251 | Medusa 전체 주문 순번 |
| 손님 CD | `OrderSnapshot.pos_order_num` | 1 | 해당 레지스터 세션 내 첫 번째 주문 (칩 번호) |

**두 번호는 서로 다른 카운터**: Medusa `display_id`는 전체 주문 누적 순번, `pos_order_num`은 레지스터 세션 내 1~99 순환.

### 실제 iPad에서도 같은 불일치가 나는지

**예.** OLD 코드(`storeport 4bab308` / `agilo a690cdf`)를 사용하는 모든 환경에서 동일. 설계심만의 문제 아님.

### R031과 같은 원인인지

**예.** R031("손님 화면 영수증 Order #1 vs POS 번호 불일치")의 근본 원인이 이것.  
M2-1203-A 배포 후 해소 예정:
- CD: "Queue #1" (pos_order_num, 세션 칩 번호) + "Order PIM-26C1003" (custom_display_id)
- POS: Queue #1 블록 (단, buildSnapshot 버그 미수정 시 여전히 미표시) + "Order PIM-26C1003"

---

## REQ 3 — 그 밖에 캡처에서 실제 앱과 다른 점

### Points earned Rp 180 · New balance Rp 11.520

이 값들은 loyalty 모듈의 실제 계산 결과다. 보이는 금액이 맞는지 판단하려면 구매 금액·포인트 적립율 설정이 필요하다. 코드 버그 의심 없음 (설계심 DB의 로열티 잔액 데이터에 따른 정상 동작).

### POS 영수증에 "No. R-..." 여전히 표시

agilo a690cdf (= 설계심 POS)는 M2-1203-A 이전 코드. `ReceiptCard.tsx:270-271`:
```typescript
<Text testID="receipt-no">No. {receipt.receipt_no}</Text>
```
M2-1203-A agilo fix(2a1d532)가 이 줄을 제거했으나 미배포 → "No. R-..." 여전히 표시됨.

---

## REQ 4 — 결론 표

| 항목 | 원인 | 원인 유형 | 고칠 곳 (파일) | 제안 허브 ID | 크기(분) |
|------|------|---------|--------------|------------|--------|
| Queue #N 없음 | `ReceiptSnapshotInput`에 `pos_order_num` 필드 없음 → `buildSnapshot` 출력 미포함 | 앱(서버) 버그 · 설계심 무관 | `apps/commerce-core/src/modules/receipt/service.ts` (ReceiptSnapshotInput 추가) · `src/api/admin/pos/_shared/receipt-snapshot.ts` (order metadata에서 읽기) · `tenders/route.ts` (전달) | M2-1203-R (신규) | 30~45 |
| Order #1 vs #251 불일치 | M2-1203-A 미배포 · OLD receipt-view-model이 Medusa display_id 대신 pos_order_num(세션 칩) 사용 | 배포 미완 · 설계심+iPad 공통 | storeport `packages/receipt-view-model/src/receipt-view.ts` + agilo `components/receipt/ReceiptCard.tsx` → M2-1203-A 배포로 해소 | M2-1203-A 설계심 배포 | 10 |
| "No. R-..." 여전히 표시 | M2-1203-A agilo fix(2a1d532) 미배포 | 배포 미완 | agilo `ReceiptCard.tsx` → 2a1d532 배포로 해소 | 위와 동일 | (동상) |

---

## 설계심만의 문제 Y/N

**N.** Queue #N 없음 · Order #1 vs #251 불일치 모두 설계심에 한정되지 않는다.  
실제 iPad(같은 SHA)에서도 동일 현상 발생.  
단, "No. R-..." 표시 + "Order #1" 표시는 M2-1203-A 미배포에 기인하므로  
M2-1203-A 배포 후 iPad에서는 개선됨.  
Queue #N은 별도 서버 버그 수정(buildSnapshot) 필요.
