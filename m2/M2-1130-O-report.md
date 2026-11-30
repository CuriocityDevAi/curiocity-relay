EXP-0001 A-review G-S2 · APPROVE · 지적 0건(직접 고친 0건) · 테스트 953/953 · 걸린 시간 20분

## 수행 내용

- 브랜치 `exp/EXP-0001/A/G-S2`(커밋 `8bc5c86`) diff 확인 (수정 전 `c0cbbd33` 대비)
- 수정 파일 2개: `loyalty-earn-on-paid.ts`, `loyalty-earn-on-paid.unit.spec.ts`
- `earn.ts` 직접 읽어 `earnForOrder` customer_id:null 처리 경로 확인
- 단위 테스트 11/11 직접 실행 ✓
- 전체 테스트 953/953 (79 suites) 직접 실행 ✓

## 판정 근거

버그 뿌리(customer_id 체크가 customer_flow_state 체크보다 먼저) 정확히 식별·수정.  
채점 조건(confirmed → earnForOrder 1회, 미결제·non-confirmed → 미호출) 모두 충족.  
기존 non-confirmed 경로 동작 불변. earnForOrder 계약 불변.  
race fallback(no_customer → linkCustomerToOrder 재시도) 경로 확인. 지적 없음.

## 결과 파일

relay `exp/EXP-0001/G-S2-A-review.md`
