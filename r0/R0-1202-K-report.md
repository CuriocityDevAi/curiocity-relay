#129 APPROVE · 개발 DB verify 36/36(A 6 · B 0 · C 0) · 폴백 verify 36/36 · 쓰기 0 ✓ · 포트 비움 ✓

## 코드 점검

| 항목 | 결과 |
|------|------|
| 버전 감지 psql 1회 (dev DB) | ✓ — `SHOW server_version_num` 1회, COUNT 2회는 행 수 단언 |
| 개발 DB 쓰기 0 | ✓ — SHOW · SELECT COUNT · pg_dump 전부 읽기 전용 |
| 주소 노출 0 | ✓ — `_mask` 필터 stderr 적용 · 직접 쿼리 `2>/dev/null` |
| 18→16 필터 데이터 줄 미삭제 | ✓ — `^SET transaction_timeout` 한 패턴만 제거, P-3 DDL 보존 확인 |

## 실측

```
devdb_copy: 서버 v18 감지 · pg_dump v18 · 60초 · 2MB · 상품 10/10 · verify 36/36
fallback  : fallback_seed · verify 36/36
단위 테스트: sim-pgdump-version.test.sh 7/7 PASS
```

## pane 30/36 실패 6개 분류

| 키 | 이유 | 분류 |
|----|------|------|
| G-ask-phone | 실 고객 전화번호 이미 등록 → ask-phone 미트리거 | A |
| M-order-match | fixme:S5 플래그 — 기존 알려진 미구현 | A |
| N-insert-step | + 스텝 UI 미구현 — 기존 회귀 | A |
| V1-no-step-record | V1 기능 미구현 | A |
| V1-bubble-icon | V1 기능 미구현 | A |
| V1-event-picker | V1 기능 미구현 | A |

pane "기존 회귀" — M1-1202-G 변경 무관. 머지 비차단.

PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/129
