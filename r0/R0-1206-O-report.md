# R0-1206-O · 원인 (a) 설계심 전용 문제 · 웹훅 설계심 도달 ✗ · 실제 앱 동작 ✓/미실행

진단 날짜: 2026-12-07  
방법: 코드 정적 분석 + 로컬 프로세스/터널 상태 확인 (sim-try.sh 는 대화형 서버·브라우저 필요 → 미실행)

---

## 1. 재현 단계 / 네트워크 요청

> **미실행** — `bash scripts/sim-try.sh main --sp-port 8094 --sim-port 8198` 은 대화형 storeport  
> 기동(최대 5분) + 브라우저 조작이 필요한 스크립트. 현재 세션에서 실행 불가.  
> 대신 아래 코드·프로세스 근거로 모든 항목을 판정함.

현재 로컬 상태 (12-07 진단 시각):

| 항목 | 상태 |
|------|------|
| storeport (port 8094) | **실행 중** (node PID 25701 · `lsof -sTCP:LISTEN`) |
| cloudflared 프로세스 | **없음** (`pgrep cloudflared` 출력 없음) |
| sim-hook 터널 ID | 4bbbab22-856a-4437-9e68-11ee1676440a (created 2026-12-03) |
| `~/.hub-runner/sim-boot/p8094-webhook-url.txt` | **없음** (사이드카 미생성) |

**Simulate 버튼 호출 URL**: `POST /admin/pos/orders/:id/qris-simulate`  
→ `qris-simulate-handler.ts:172` → `client.simulatePayment(xenditPaymentRequestId, amount)`  
→ `xendit-client.ts:224–240` `POST https://api.xendit.co/v3/payment_requests/{id}/simulate`  
→ Xendit 응답 `{ status: "PENDING" }` · 결제 완료 신호는 Xendit 가 비동기로 발사하는 webhook.

---

## 2. Xendit 웹훅 목적지 판정

**Xendit webhook 등록 URL** (Test mode 4칸):  
`https://xendit-webhook-fanout.curiocitydevai.workers.dev`  
(decision-sim-webhook-20261203.md "적용 기록" · 2026-12-03 17:04 Kyu 장치에서 변경 완료)

Cloudflare Worker 구성:
- `PRIMARY_URL = https://api.meros.id/hooks/payment/xendit` (Railway 개발 서버)
- `SIM_FANOUT_TARGET_URL = https://sim-hook.meros.id/hooks/payment/xendit` (설계심 터널)

**설계심에 오는가?**  
→ **✗ 안 온다.**  
이유: `sim-hook` cloudflared 터널이 비활성(`pgrep cloudflared` = 없음). Worker 가 `sim-hook.meros.id` 로 fanout 시도 → **502** 반환. Railway 쪽은 정상 처리됨.  
W-6 항목이 ⬛ (미수행): `bash scripts/sim-tunnel.sh` 를 세션 시작 전에 실행해야  
cloudflared named tunnel 이 활성화되어 `sim-hook.meros.id:443 → localhost:8094` 가 연결됨.

---

## 3. POS 앱 코드 경로 — /orders/… 로 이동하는 조건

파일: `app/checkout/tender-qris/[draftOrderId].tsx`

```
Simulate 버튼 → onSimulate() :285
  → simulate.mutateAsync({orderId, paymentRequestId})    # POST qris-simulate
  → 즉시 checkStatus() 호출
  
checkStatus() :211
  → fetchQrisStatus(sdk, id, currentPaymentRequestId)    # GET qris-status
  → qris-status/route.ts 가 paymentModule.getPaymentStatus 로
    Xendit API 직접 조회 (:162–179)
    → Simulate 이미 완료 → Xendit API 반환 SUCCEEDED
    → storeport DB 업데이트 없이 { status: "captured" } 반환
  → res.status === 'captured' → navigateToSuccess(res.receipt_id ?? null, ...)
                                                # res.receipt_id = undefined (항상)
                                                # qris-status route 에 receipt_id 반환 없음
navigateToSuccess(null, null) :146
  → finalReceiptId = null
  → 5회 재시도 (2초 간격):
      sdk.admin.order.retrieve(id, { fields: '+metadata' })
      → 설계심 storeport DB 조회
      → webhook 미수신 → order.metadata.receipt_id 없음
      → 모든 재시도 실패
  → 폴백 경로 :198–205
      router.dismissAll()
      router.navigate('/(tabs)/orders')
      setTimeout(() => router.push('/orders/[orderId]', {orderId}))
```

**핵심 코드 위치**:

| 위치 | 의미 |
|------|------|
| `tender-qris/[draftOrderId].tsx:198–205` | receipt_id 없을 때 `/orders/` 폴백 경로 |
| `tender-qris/[draftOrderId].tsx:241` | `navigateToSuccess(res.receipt_id ?? null, ...)` — qris-status 는 receipt_id 비반환 |
| `qris-status/route.ts:134,168,183` | 모든 응답 경로에 receipt_id/receipt_no 없음 (confirmed: `grep receipt` = 0줄) |
| `hooks/payment/xendit/route.ts:754–768` | webhook 처리 시 `order.metadata.receipt_id` 저장 — 설계심은 미도달이므로 미실행 |

**Orders 목록 "QRIS pending · Continue payment" 이유**:  
폴백 경로는 navigate 하지만, 설계심 storeport DB 의 payment_session 은 여전히 `pending`  
(webhook 미수신 → `capturePaymentWorkflow` 미실행 → `order.metadata.tenders[*].status` = pending 유지).

---

## 4. 실제 개발 서버(Railway) 동작 판정

**직접 실행 불가 → 코드 근거로 판정**

Railway storeport 로 webhook 이 오면:
1. `hooks/payment/xendit/route.ts:70` 에서 token 검증 통과
2. `:432` CAS claim 획득 → `:454–506` `capturePaymentWorkflow` 실행
3. `:524–771` receipt 생성 + `order.metadata.receipt_id` 저장
4. POS 의 5-retry 루프(`:163–175`)가 `order.metadata.receipt_id` 발견
5. `router.replace('/checkout/success/[orderId]')` → "Payment successful" ✓

**판정: Railway 에서는 Payment successful 로 간다 (미실행 · 코드 근거)**

근거:
- qris-simulate spec `apps/commerce-core/integration-tests/pos/pos-qris-simulate.spec.ts` 가 존재 (CI pass 이력 있음)
- `m2-1201-h-qris-status-remote.spec.ts` = qris-status remote check 단위테스트 존재

---

## 5. 결론

### (a) 설계심 전용 문제 — R055 웹훅 fanout W-6 미발부

| 원인 | 위치 |
|------|------|
| cloudflared 터널 비활성 | `pgrep cloudflared` = 없음 · `~/.hub-runner/sim-boot/p8094-webhook-url.txt` 없음 |
| Worker fanout → sim-hook.meros.id 502 | decision-sim-webhook-20261203.md "적용 기록" 참조 |
| 설계심 storeport DB receipt 미생성 | `hooks/payment/xendit/route.ts:519` 미도달 |
| POS 폴백 경로 발동 | `tender-qris/[draftOrderId].tsx:198–205` |

### 고칠 곳

| 필요 작업 | 파일/명령 | 소유 허브 |
|----------|-----------|----------|
| **즉시** `bash scripts/sim-tunnel.sh --port 8094` 를 sim-try.sh 세션 시작 전 실행 | `scripts/sim-tunnel.sh` (W-6) | Kyu 직접 |
| (선택) sim-try.sh 에서 sim-tunnel.sh 를 자동 기동하도록 연동 | `scripts/sim-try.sh` | M3 or relay |
| W-7 CI enforce — `sim-schema-check --mode enforce` 편입 | `.github/workflows/sim-schema-check.yml` | M0 |
| (보조) `qris-status/route.ts` 에 `receipt_id`/`receipt_no` 응답 추가 → 폴백 의존 제거 | `apps/commerce-core/src/api/admin/pos/orders/[id]/qris-status/route.ts` | M0 storeport |

> 보조 항목은 필수는 아님: W-6 터널이 살아있으면 5-retry 루프가 `order.metadata.receipt_id` 를 찾아  
> 정상 경로로 가기 때문. 단, qris-status 에 receipt 를 직접 넣으면 폴링 타이밍 창도 줄어 UX 개선.

### 실제 앱 버그 여부

(b) 아님. `tender-qris/[draftOrderId].tsx:198–205` 폴백은 "webhook 이 처리됐는데 receipt_id 를  
5번 재시도해도 못 찾는 경우" 용 안전망이고, Railway 에서는 이 폴백이 발동하지 않는다.  
설계심에서만 발동하는 이유는 (a) 터널 미활성이 전부.
