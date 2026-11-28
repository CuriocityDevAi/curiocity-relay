CHANGES — fork#292 M1-1129-A @ b0870d1c

# 결론

- **2(a) vendored 파일 divergence — CHANGES 필수**: `b0870d1` 커밋이 storeport@2c6b08e5 vendored 파일 2개 (`lib/receipt-lines/snapshot-types.ts` · `resolve-receipt-lines.ts`) 를 fork 쪽에서 직접 수정. VENDORED_FROM 정책(원본 → re-vendor) 우회. 수정 방법: storeport 에 먼저 `partial_refund_watermark` 라벨 + 배너 분기 반영 → 신규 SHA 로 re-vendor → `RECEIPT_LINES_VENDORED_FROM` 갱신.
- **2(b) assertions 약화 없음 — OK**: `m1-1105-av` 34→34 유지(S2c "Change IDR 0"→"Change 0 미출력" 은 decision-receipt-optional-lines-20261128 "데이터 있을때만" 과 정합) · `m3-1105-ba` 16→16 유지(B2b IDR→Rp 한 줄만).
- **4 Kyu 실기 관찰(QRIS PB1 10%) — 재현 테스트 존재 ✅**: `__tests__/m1-1127-h-receipt-escpos-r2.test.ts` REQ-3 그룹 4건 + REQ-4 `[QRIS]` 1건 = 5건, 15/15 pass. REQ-4 fixture 가 Kyu 관찰 그대로(tenders qris 16500 · unit_price 15000 · PB1 10% 1500 · grand_total 16500 · Rp 포맷) 재현. PB1 노출 · 품목 세전 단가 Rp 15.000 · 세금 포함 Rp 16.500 품목줄 미노출 · TOTAL 검증. **CHANGES 추가 요구 불필요**.

# 세부

## 필수 4건 (R0-1128-H) 모두 반영

| # | 항목 | 커밋 | 실측 |
|---|------|------|------|
| 1 | CartPanel.tsx prettier leading `\|` | 8e34e54 | lint pass 44s ✓ |
| 2 | receipt-escpos.ts prettier | 5284d43 | lint pass ✓ |
| 3 | m1-1105-av IDR→Rp | 5284d43 | 34/34 pass (local) ✓ |
| 4 | m3-1105-af IDR→Rp | 5284d43 | 30/30 pass (local) ✓ |

## CI 5종 녹색 실측 (gh pr checks 292 @ b0870d1c)

- lint pass 44s · unit-tests pass 41s · assertions pass 1m13s · flow-tests pass 34s · playwright pass 6m53s
- heavy-cloud skipping · route pass (2 run)

## byte-diff 0 재확인 (스크립트 직접 실행)

- `node scripts/m2-1105-m-receipt-escpos-assertions.mjs` → **45/45 pass** (sample/qris/card/split/void/refund + 긴 QRIS reference + wrap)
- `node scripts/m1-1105-av-assertions.mjs` → 34/34 · `m3-1105-af` → 30/30 · `m3-1105-ba` → 16/16

## 범위 밖 수정 검사

### (a) vendored 파일 — storeport@2c6b08e5 원본과 diff

로컬 diff (storeport 2c6b08e5 원본 vs pr-292 lib/receipt-lines):
- `render-text.ts` · `currency.ts` · `line-types.ts` : identical ✓
- `index.ts` : `RECEIPT_LINES_VENDORED_FROM = "2c6b08e5"` 상수만 추가 (sync 마커 — 예상 범위)
- **`snapshot-types.ts`** : `partial_refund_watermark` 필드 + LABELS 엔트리 추가 ❌
- **`resolve-receipt-lines.ts`** : `partial_refund` 분기 분리 (기존: `refund`와 공유 `refund_watermark`, 신규: `partial_refund_watermark` 사용) ❌

CI unit-tests 가 이를 못 잡은 이유: `__tests__/m1-1127-m-receipt-lines-sync.test.ts` REQ-2 가 CI 에서 GitHub raw 네트워크 실패로 전부 skip (로그 확인: `[sync-test] 네트워크 실패 — snapshot-types.ts 비교 skip` 등 6건). storeport 가 로컬에 있는 환경에서 돌리면:

```
× resolve-receipt-lines.ts 해시 일치
× snapshot-types.ts 해시 일치
Tests  2 failed | 9 passed (11)
```

### (b) assertions 행동 검증 전환

- **m1-1105-av S2c**: `(S2c) Change IDR 0` /Change IDR 0/.test → `(S2c) Change 0 미출력 (거스름 없음)` !/^Change\s/.test
  - 의미: 거스름 0 일 때 "Change" 줄 자체를 미출력. 이전엔 "Change IDR 0" 로 출력하여 검사.
  - 근거: decision-receipt-optional-lines-20261128 ("데이터가 있을때만 찍어줘") · storeport 2c6b08e5 커밋 메시지 "NPWP · Service charge = 데이터 있을 때만".
  - assertion count: 34 → 34 (약화 없음, 행동 기대값만 변경).
- **m3-1105-ba B2b**: `Refund total -IDR 60,000` → `Refund total -Rp 60.000` (IDR→Rp 치환 한 줄). count 16 → 16.

## Kyu 실기 관찰 대조 — QRIS PB1 10%

decision-kyu-qris-phone-20261129-0456: QRIS 영수증에 PB1 10% 없음, 품목 IDR 16,500(세금 포함). 이 PR 머지 후 재현 테스트:

`__tests__/m1-1127-h-receipt-escpos-r2.test.ts`:
- 123-173줄: REQ-3 그룹 4건 (`QRIS + tax.show=true → PB1 노출` · `service_charge → Service charge 줄` · `세전 단가 Rp 15.000 · 세금 포함 Rp 16.500 품목줄 미노출` · `tax.show=false → PB1 미노출`)
- 200-222줄: REQ-4 `[QRIS] PB1 · 세전 단가 · Rp 포맷` — fixture Kyu 숫자 그대로 (qris 16500 · unit_price 15000 · PB1 10% 1500 · grand_total 16500). 검증: QRIS · GoPay · PB1 · Rp 1.500 · x Rp 15.000 포함 · x Rp 16.500 미포함 · TOTAL · 32자 폭 가드.
- 실행: 15/15 pass (pr-292 체크아웃 상태).

CHANGES 추가 요구 불필요.

## 결정 원장 정합

- decision-receipt-single-source-20261127 Q1 a (Rp 표기): 전체 5종 · QRIS 포함 ✓
- decision-receipt-optional-lines-20261128 ("데이터 있을때만"): S2c Change 0 미출력 행동 전환 ✓
- decision-kyu-basic-flow-20261128-1502 ③ (테스트 기준 변경 검사): 약화 없음 (34→34, 16→16) ✓

## PR 코멘트

https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/292#pullrequestreview-6097558... (R0-1129-C 리뷰 CHANGES 제출). 자기 PR 이라 REQUEST_CHANGES 불가 → COMMENT 이벤트로 submit. 승인 아님 → 대화 resolve 안 함 (open review threads 2건은 outdated/addressed 그대로 유지).
