EXP-0001 A-review G-S1 · APPROVE · 지적 1건(직접 고친 1건) · 테스트 936/936 · 걸린 시간 15분

## 수행 내용

- 대상 브랜치: `exp/EXP-0001/A/G-S1` (commit `8adf1db0`)
- 수정 전 커밋: `e749aac8`
- 워크트리: `~/curiocity-live/R0-1130-R` (detached HEAD)

## diff 분석 (e749aac8 → 8adf1db0)

변경 3파일:
1. `lifecycle.ts` — `derivePaymentLocked` 순수 함수 신규 추가
2. `snapshot/route.ts` — 두 경로 `payment_locked` 계산 교체
3. `__tests__/m0-1130-o-payment-locked.unit.spec.ts` — 신규 테스트 9건

버그 근본 원인 확인:
- snapshot 없을 때: `Boolean(occupant)` → finished 여도 잠금 (버그)
- snapshot 있을 때: `occupant != null && order_id 불일치` → finished 여도 잠금 (버그)
→ `derivePaymentLocked` 로 교체 후 state만 보도록 수정 — 계약 규칙과 일치

인터페이스 계약(G-S1.md) 전부 준수 확인.

## 테스트 실행 (직접)

```
cd ~/curiocity-live/R0-1130-R/apps/commerce-core
TEST_TYPE=unit NODE_OPTIONS=--experimental-vm-modules npx jest --silent=false --runInBand --forceExit
```

결과: 78 suites · 936 tests · 0 fail (기존 927 + 신규 9)

## 지적 및 처리

### 직접 수정 (R4)
- `snapshot/route.ts:19` 주석이 구 order_id 비교 로직을 기술 — state 기반 설명으로 교체
- commit `274518ad` → `exp/EXP-0001/A/G-S1` push 완료

### 부가 관찰 (수정 요청 아님)
- `derivePaymentLocked` 의 `snapshotOrderId` 미사용 — 계약 명세 준수 의도적 설계
- `customer-display.ts` 310–323 줄 구 주석 — diff 범위 밖, 별도 처리 권장

## push 이슈 및 해결

pre-push hook 실행 중 `packages/receipt-lines` vitest ENOENT 오류 발생.  
원인: `packages/receipt-lines/node_modules/node_modules` circular symlink (이전 세션 생성 추정).  
해결: circular symlink 제거 후 `pnpm install --filter @storeport/receipt-lines` 실행 → receipt-lines 47 tests 통과.  
이후 storeport push 성공.

## relay

- 결과 파일: `exp/EXP-0001/G-S1-A-review.md` → relay main push 완료 (commit `d6056dd08`)
