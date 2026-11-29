storeport#512 APPROVE · 빨강 증명 O · 남은 누락 호출 지점 0 · 운영에서 여전히 null 가능 O(경고+비-차단) · 필수 5개 초록 O · head 5f7df7a4f8dbed14b5a0c097bbe7738729523b2a

## 빨강 증명 (로컬 직접 실행)

### 2줄 제거 상태 (stock_location_id · pgConnection 없음)
```
FAIL integration-tests/pos/m0-1130-h-pos-order-num-tenders-fallback.spec.ts (17.60 s)
  ✕ ① Cash · checkout-snapshot 생략 → tenders 예비 경로가 pos_order_num 숫자로 발급
      Expected: "number" · Received: "object" (= null)
  ✕ ② QRIS · checkout-snapshot 생략 → tenders QRIS 예비 경로가 pos_order_num 숫자로 발급
      Expected: "number" · Received: "object" (= null)
  ✓ ③ checkout-snapshot → tenders 정상 경로의 #N 은 tenders 이후에도 불변
Tests: 2 failed, 1 passed, 3 total
```

### 2줄 복원 후
```
PASS integration-tests/pos/m0-1130-h-pos-order-num-tenders-fallback.spec.ts (16.96 s)
  ✓ ① Cash · checkout-snapshot 생략 → tenders 예비 경로가 pos_order_num 숫자로 발급 (3403 ms)
  ✓ ② QRIS · checkout-snapshot 생략 → tenders QRIS 예비 경로가 pos_order_num 숫자로 발급 (1973 ms)
  ✓ ③ checkout-snapshot → tenders 정상 경로의 #N 은 tenders 이후에도 불변 (753 ms)
Tests: 3 passed, 3 total
```

## 필수 5항목

① **stock_location_id 출처**: `tenders/route.ts:316-317` — `order.metadata.stock_location_id ?? order.metadata.location_id ?? null`. 운영 주문에 없으면 여전히 null — 경고 로그(`[M0-1130-H] missing short-number deps`) 보장, 결제 차단 없음. 운영에서 null 경로 남음(O) — 하위 호환 허용.

② **__pg_connection__ 패턴**: `checkout-snapshot/route.ts:132-141` 와 완전 동일 resolve 패턴 — `__pg_connection__` → `pgConnection` → null 2중 try/catch. ✓

③ **#N 재발급 없음**: `service.ts` existing-match branch(`updateOrderSnapshots`)에서 `pos_order_num` 미포함 — 기존 번호 보존. `allocatePosShortNumber` 는 신규 snapshot 생성 시에만. 테스트 ③ 직접 검증. ✓

④ **결제 차단 없음**: 양쪽 upsert 모두 `try { ... } catch { console.warn }` 비-치명 래퍼. ✓

⑤ **누락 호출 지점 전수 grep** (`upsertSnapshotForRegister|startSnapshotForRegister`):
- `checkout-snapshot/route.ts:145` — 이미 수정 완료
- `tenders/route.ts:1117` (QRIS) — 이번 PR 수정
- `tenders/route.ts:1249` (cash/card) — 이번 PR 수정
- 남은 누락 지점: **0개** ✓

## 브랜치·CI·기타

- 브랜치 기준: main `9ad7ac17` ✓
- Migration: 없음 ✓
- `gh pr checks 512` 결과:
  | job | 결과 | 시간 |
  |---|---|---|
  | heavy-mac-cd | pass | 2m23s |
  | heavy-mac-pos | pass | 15m13s |
  | heavy-cloud | skipping | — |
  | changes-filter | pass | 18s |
  | check | pass | 33s |
  | markers-and-forbidden | pass | 23s |
  | route | pass | 17s |
- 필수 5개 초록 ✓
- 중복 pgConnection 블록: 동작 영향 없음, 차단 사유 아님 (R4 선택사항)
- PR 코멘트 제출: COMMENT(APPROVE 버튼은 같은 계정 제약으로 불가)
