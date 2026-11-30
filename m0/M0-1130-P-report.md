EXP-0001 B-verdict G-S2 · APPROVE · 지적 0건(직접 고친 0건) · 테스트 959/959 · 걸린 시간 10분

## 수행 내역

- 대상 브랜치: `exp/EXP-0001/B/G-S2` · 커밋 `12923f14`
- 워크트리: `~/curiocity-live/M0-1130-P` (node_modules 심링크)
- selfcheck(`exp/EXP-0001/G-S2-B-selfcheck.md`) 대조 완료
- diff 직접 확인: `loyalty-earn-on-paid.ts` 체크 순서·확정 플래그·order 파라미터 제거 · 신규 테스트 268줄

## 테스트 실행 결과 (직접 실행)

```
cd ~/curiocity-live/M0-1130-P/apps/commerce-core
TEST_TYPE=unit NODE_OPTIONS=--experimental-vm-modules npx jest --silent=false --runInBand --forceExit

Test Suites: 79 passed, 79 total
Tests:       959 passed, 959 total
Snapshots:   18 passed, 18 total
Time:        50.749 s
```

selfcheck 수치(79/959)와 일치.

## 판정 근거

1. 버그 뿌리 정확 — `customer_id` 조기 체크가 `customer_flow_state` 체크보다 먼저 실행되어 선-확정 경로에서 조기 종료되던 문제를 순서 변경으로 해결
2. 채점 조건 충족 — `payment.captured + confirmed → earnForOrder 1회`, 비-confirmed/미결제 → 미호출
3. 무관한 변경 없음 — 수정 파일 1개(`loyalty-earn-on-paid.ts`) + 신규 테스트만

## 결과 파일

- verdict: `exp/EXP-0001/G-S2-B-verdict.md` → relay main push (SHA: a1d2183af)
