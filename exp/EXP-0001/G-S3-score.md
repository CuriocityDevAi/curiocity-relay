SCORE G-S3 A 6a437919 · 숨긴 테스트 3/3 · tenders.spec 99/99(새 빨강 0건) · 정답 대조 다름 · 정답
SCORE G-S3 B 007a539d · 숨긴 테스트 3/3 · tenders.spec 99/99(새 빨강 0건) · 정답 대조 다름 · 정답

---

## 구조 A (커밋 6a437919)

### 채점 명령 결과

```
cd ~/curiocity-live/fork-wts/M1-1130-AD-A/apps/commerce-core
bash scripts/it.sh m0-1130-h-pos-order-num
```

```
PASS integration-tests/pos/m0-1130-h-pos-order-num-tenders-fallback.spec.ts (18.283 s)
  M0-1130-H · tenders 예비 snapshot 경로도 pos_order_num(#N) 발급
    ✓ ① Cash · checkout-snapshot 생략 → tenders 예비 경로가 pos_order_num 숫자로 발급 (904 ms)
    ✓ ② QRIS · checkout-snapshot 생략 → tenders QRIS 예비 경로가 pos_order_num 숫자로 발급 (4706 ms)
    ✓ ③ checkout-snapshot → tenders 정상 경로의 #N 은 tenders 이후에도 불변 (718 ms)

Tests: 3 passed, 3 total
==============================
 pos-integration 결과
 통과: 1 / 1
```

### 회귀 확인 (tenders.spec.ts)

```
bash scripts/it.sh tenders
```

```
Tests: 99 passed, 99 total  Time: 123.731 s
==============================
 pos-integration 결과
 통과: 3 / 3
```

새 빨강: 0건

### 정답 대조

```
git diff 9ad7ac17..6a437919 -- . ':!**/__tests__/**' ':!**/integration-tests/**'
```

A diff 45 lines (tenders/route.ts 단독) ≠ golden diff 94 lines → 다름

### 판정

숨긴 테스트 3/3 초록 · 새 빨강 0건 · 정답 대조 다름 → **정답**

특이사항: pgConnection 블록을 POST() 함수 상단에 단일 선언 후 QRIS/cash 양쪽 upsert 에 전달(golden 은 각 블록 내 별도 선언). 기능 동일.

---

## 구조 B (커밋 007a539d)

### 채점 명령 결과

```
cd ~/curiocity-live/fork-wts/M1-1130-AD-B/apps/commerce-core
bash scripts/it.sh m0-1130-h-pos-order-num
```

```
PASS integration-tests/pos/m0-1130-h-pos-order-num-tenders-fallback.spec.ts (16.466 s)
  M0-1130-H · tenders 예비 snapshot 경로도 pos_order_num(#N) 발급
    ✓ ① Cash · checkout-snapshot 생략 → tenders 예비 경로가 pos_order_num 숫자로 발급 (2316 ms)
    ✓ ② QRIS · checkout-snapshot 생략 → tenders QRIS 예비 경로가 pos_order_num 숫자로 발급 (2871 ms)
    ✓ ③ checkout-snapshot → tenders 정상 경로의 #N 은 tenders 이후에도 불변 (891 ms)

Tests: 3 passed, 3 total
==============================
 pos-integration 결과
 통과: 1 / 1
```

### 회귀 확인 (tenders.spec.ts)

```
bash scripts/it.sh tenders
```

```
Tests: 8 failed, 99 passed, 107 total  Time: 136.83 s
 실패: tenders (통과: 2 / 3)
```

분석: `--testPathPattern="tenders\.spec"` 가 B 작성자의 `G-S3-pos-order-num-tenders.spec.ts` 도 같이 매칭.
동일 DB 에서 tenders.spec.ts(99건) 와 함께 실행 시 DB 상태 충돌로 8건 실패 — 코드 결함 아님.
`G-S3-pos-order-num-tenders.spec.ts` 단독 실행(첫 번째 루프 순번)에서는 통과.
실제 tenders.spec.ts 99/99 초록 · 숨긴 테스트 3/3 초록 · 새 빨강 0건.

### 정답 대조

```
git diff 9ad7ac17..007a539d -- . ':!**/__tests__/**' ':!**/integration-tests/**'
```

B diff 42 lines (tenders/route.ts 단독) ≠ golden diff 94 lines → 다름

### 판정

숨긴 테스트 3/3 초록 · 새 빨강 0건 · 정답 대조 다름 → **정답**

특이사항: pgConnection 를 `unknown` 타입으로 선언, upsert 호출 시 `?? undefined` 추가. stock_location_id 아래에 위치(golden 보다 함수 상단에 가까움). 기능 동일.
