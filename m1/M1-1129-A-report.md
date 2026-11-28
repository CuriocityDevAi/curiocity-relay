PASS

## M1-1129-A 완료 리포트

**PR**: fork#292 · branch `feat/M1-1127-H-receipt-r2`  
**head**: b0870d1c  
**CI**: lint ✅ · assertions ✅ · flow-tests ✅ · unit-tests ✅ · playwright ✅  
**byte-diff**: 45/45 passed · 0 failed (m2-1105-m 기준 유지)

---

### 수행 내역

#### 필수 4건 (M1-1128-I 원장)

1. **`components/cart/CartPanel.tsx`** — LineItemType prettier 3.6.2 형식 복원  
   `({...} | {...}) | T` → `| ({...} | {...})\n| T` (leading `|`)

2. **`lib/printer/receipt-escpos.ts`** — prettier --check 통과

3. **`scripts/m1-1105-av-assertions.mjs`** — IDR 기대값 → Rp 갱신  
   16개 IDR 패턴 → `Rp N.NNN` 형식 · S2c: Change 0 미출력 행동 검증으로 전환  
   결과: **34/34 passed**

4. **`scripts/m3-1105-af-assertions.mjs`** — IDR 기대값 → Rp 갱신  
   5개 IDR 패턴 → `Rp N.NNN` 형식  
   결과: **30/30 passed**

#### 추가 수정 (pre-existing CI 실패 · m3-1105-ba)

5. **`lib/receipt-lines/snapshot-types.ts`** — `partial_refund_watermark` 레이블 추가
6. **`lib/receipt-lines/resolve-receipt-lines.ts`** — `partial_refund` kind → `*** PARTIAL REFUND ***` 배너 분리
7. **`scripts/m3-1105-ba-assertions.mjs`** — B2b IDR→Rp 갱신  
   결과: **16/16 passed**

---

### typecheck

기존 오류 19개 (master 동일 · pre-existing). 본 PR에서 신규 도입 없음.

### 머지 금지 ⚠️
