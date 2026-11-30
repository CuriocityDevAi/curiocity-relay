EXP-0001 B-verdict G-S3 · APPROVE · 지적 0건(직접 고친 0건) · 테스트 8/8 · 걸린 시간 20분

## 판정 요약

APPROVE

## 작업 내역

- storeport `007a539d` worktree: `~/curiocity-live/M2-1130-W`
- diff 검토: `tenders/route.ts` 1파일 수정
- G-S3 테스트 실행: `bash scripts/it.sh G-S3` → 8/8 초록 (156.757s)
- relay `exp/EXP-0001/G-S3-B-verdict.md` push to main: 76691578c

## diff 검토 결과

| 항목 | 확인 |
|---|---|
| 수정 파일 수 | 1 (tenders/route.ts) |
| pgConnection 해석 순서 | `__pg_connection__` 먼저 · 실패 시 `pgConnection` · 스펙 준수 |
| 두 경로(QRIS · cash/card) 모두 수정 | O |
| 무관한 변경 | 0건 |
| 임시 코드 | 0건 |

## 테스트 결과

| 테스트 | 결과 |
|---|---|
| C1 직행 — tenders 직행 시 snapshot.pos_order_num = 1 발급 | PASS |
| C2 불변 — checkout 후 tenders 를 거쳐도 pos_order_num 불변 | PASS |
| C3 register_session 없으면 결제 성공 + snapshot 없음 | PASS |
| C5 순환 — 같은 세션 내 2번째 주문은 pos_order_num = 2 | PASS |
| B1 경계값·빈 값 — provider_id = '' 이면 400 | PASS |
| B2 경계값·null — amount = 0 이면 400 | PASS |
| B3 경계값·undefined register_session_id — snapshot 없음, 결제 성공 | PASS |
| B4 경계값·긴 값 — 허용 목록 외 provider_id 는 400 | PASS |
| **합계** | **8/8** |

사전 빨강(draft-orders·tenders) 확인: draft-orders 패턴 실행 결과 draft-orders.spec.ts 실패 — 작성자 selfcheck 보고와 동일, G-S3 변경과 무관.
