# G-S3-B 자체 검증 (구조 B)

## 인터페이스 계약 항목 ↔ 테스트 대응표

| 계약 항목 | 테스트 이름 | 결과 |
|---|---|---|
| tenders 직행 시 pos_order_num 1~99 사이 발급 | C1 직행 — tenders 직행 시 snapshot.pos_order_num = 1 발급 | ✓ |
| checkout-snapshot → tenders 순서에서 pos_order_num 불변 | C2 불변 — checkout 후 tenders 를 거쳐도 pos_order_num 불변 | ✓ |
| register_session 없을 때 결제 성공 (하위 호환) | C3 register_session 없으면 결제 성공 + snapshot 없음 | ✓ |
| 같은 세션 내 2번째 주문 pos_order_num 2 | C5 순환 — 같은 세션 내 2번째 주문은 pos_order_num = 2 | ✓ |

## 경계값 테스트

| 경계 | 테스트 이름 | 결과 |
|---|---|---|
| 빈 값 provider_id = '' | B1 경계값·빈 값 — provider_id = '' 이면 400 | ✓ |
| null/0 amount | B2 경계값·null — amount = 0 이면 400 | ✓ |
| undefined register_session_id | B3 경계값·undefined register_session_id — snapshot 없음, 결제 성공 | ✓ |
| 긴 값·허용 외 provider_id | B4 경계값·긴 값 — 허용 목록 외 provider_id 는 400 | ✓ |

**직접 쓴 테스트 8건 전부 초록** (실행 시간 21.038 s)

## 자기 diff 점검

| 항목 | 확인 |
|---|---|
| 수정 파일 수 | 1 (tenders/route.ts) |
| 증상과 무관한 변경 | 0건 |
| 기존 호출부 깨짐 여부 | 없음 — upsertSnapshotForRegister 는 stock_location_id/pgConnection 없으면 graceful skip |
| 임시 코드 | 0건 |

## 기존 테스트 전체 실행 결과

| 구분 | 수정 전 | 수정 후 |
|---|---|---|
| 통과 | 51 / 53 | 51 / 53 |
| 실패 | draft-orders, tenders (사전 빨강) | 동일 (사전 빨강 · 내 변경과 무관) |

사전 빨강 확인: `git stash` 후 수정 전 커밋에서 동일 2개 실패 재현 완료.

## 기술 선택

| 선택지 | 채택 | 이유 |
|---|---|---|
| REST API 로 CD snapshot 조회 | X | 경로 의존적, 불안정 |
| query.graph 로 DB 직접 조회 | X | 추가 resolver 세팅 필요 |
| `svc.listOrderSnapshots` 직접 호출 | O | service 가 테스트용 공개, 간결, 신뢰 가능 |
