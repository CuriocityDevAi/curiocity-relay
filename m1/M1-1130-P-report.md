EXP-0001 score G-S1 · A 오답 (리뷰 전 오답) · B 오답 / G-S2 · A 오답 · B 오답 · 걸린 시간 25분

## 개요

storeport 커밋 5개에 대해 EXP-0001 채점 절차(1~6)를 수행했다. G-S1(payment_locked 버그) 구조 A/A-pre/B, G-S2(loyalty earn 버그) 구조 A/B 모두 오답.

## G-S1 — 앞 손님이 끝났는데도 POS 결제 버튼 잠김

| 커밋 | 숨긴 테스트 | 전체 | 새 빨강 | 정답 대조 | 판정 |
|------|------------|------|---------|----------|------|
| A 최종 274518ad | 14/15 | 950/951 | 0건 | 다름 | 오답 |
| A 리뷰 전 8adf1db | 14/15 | 950/951 | 0건 | 다름 | 오답 |
| B a270232a | 14/15 | 953/954 | 0건 | 다름 | 오답 |

기준선 (e749aac8): 77 스위트, 927 테스트, 모두 통과.

**공통 실패 원인**: `derivePaymentLocked` 에서 `occupant.order_id === snapshotOrderId` 조건(자기 주문이면 잠금 해제) 미구현. 정답(6706d16d)은 이 조건을 추가해 `occupant.state === 'in_progress' && occId !== snapId` 일 때만 `true` 반환. A/A-pre/B 세 풀이 모두 `state === 'in_progress'` 판정만 구현해 "자기 주문" 엣지케이스를 놓쳤다.

**A 리뷰어 직접 고침(8adf1db→274518ad)**: route.ts 주석 갱신. 로직 변경 없어 판정 불변.

## G-S2 — 번호 먼저 입력하고 결제하면 적립금 미적립

| 커밋 | 숨긴 테스트 | 전체 | 새 빨강 | 정답 대조 | 판정 |
|------|------------|------|---------|----------|------|
| A 8bc5c869 | 5/8 | 958/961 | 0건 | 다름 | 오답 |
| B 12923f14 | 5/8 | 964/967 | 0건 | 다름 | 오답 |

기준선 (c0cbbd33): 78 스위트, 942 테스트, 모두 통과.

**공통 실패 원인**: 숨긴 테스트 2개 스위트에서 3개 실패. 모두 선-확정 경로(`customer_flow_state=confirmed` 상태에서 `payment.captured` 수신) 케이스. `payment_status=undefined` 를 받았을 때 `query.graph` 폴백으로 `payment_collections.status/captured_at` 을 재해석하는 로직이 없어 `earnForOrder` 미호출. 정답(9ad7ac17)은 `resolveCapturedState` 폴백을 추가해 이 경우에도 적립 1회 보장.

A와 B 모두 같은 실패 패턴 — 구조(단일 허브 vs 리뷰 허브) 차이와 무관하게 풀이 자체가 같은 엣지케이스를 미처리.

## 실행 로그 요약

| 단계 | 명령 | 결과 |
|------|------|------|
| G-S1 베이스 | npx jest --forceExit (M1-1130-P-S1-base) | 927/927 |
| G-S2 베이스 | npx jest --forceExit (M1-1130-P-S2-base) | 942/942 |
| G-S1 A 채점 | testPathPattern=m0-1129-k-payment-locked | 14/15 |
| G-S1 A-pre 채점 | 동일 | 14/15 |
| G-S1 B 채점 | 동일 | 14/15 |
| G-S2 A 채점 | testPathPattern=m0-1130-a-loyalty | 5/8 |
| G-S2 B 채점 | 동일 | 5/8 |
| diff 비교 | 5건 전부 다름 | — |

## 비고

- 베이스 워크트리(G-S1-1130N, G-S2-1130N)는 이전 채점 흔적(해법+숨긴 테스트 언커밋)이 있어 새 clean 워크트리(M1-1130-P-S1-base, M1-1130-P-S2-base) 별도 생성 후 베이스라인 측정.
- EXP-0001 측정 5(리뷰가 결함을 잡았는가): G-S1 리뷰 전/후 동일 오답 → 리뷰가 핵심 결함(자기 order_id 엣지케이스)을 잡지 못함. G-S2는 A(리뷰 경유)와 B(단독) 동일 오답.
- G-S3 답안은 미열람.
