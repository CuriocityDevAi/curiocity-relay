PR #521 REQUEST_CHANGES · 통합 테스트 실행 ✓ · 실서버 curl: env켬 advance ✓ · 비인증 401 ✓ · env꺼짐 404 ✓ · getNow 추종 ✓

## 검증 환경

- Branch: `fix/sim-clock-route` (6dfcc21)
- 서버 1: port 8093 (`SIM_CLOCK_MODE=tick`) — 실서버 curl + 통합 테스트
- 서버 2: port 8094 (env 없음) — env꺼짐 404 확인

## 통합 테스트 (REQ 1)

```
PASS integration-tests/pos/sim-clock.spec.ts (54.857 s)
  ✓ (a) env켬+인증: advance 30000 후 offset_ms=30000  (15120 ms)
  ✓ (b) env켬+인증: reset 후 offset_ms=0              (28229 ms)
  ✓ (c) 비인증: GET → 401                             (438 ms)
Tests: 3 passed, 3 total
```

**누락 케이스**: `env꺼짐 → 404` 가 통합 테스트에 없음.
주석은 단위 테스트(`sim-clock.unit.spec.ts`)가 커버한다고 명시하나,
단위 테스트는 라우트 핸들러를 직접 import — 라우터를 경유하지 않음.
PR #520 과 동일한 맹점.

## 실서버 curl (REQ 2)

| 항목 | HTTP | 비고 |
|------|------|------|
| GET /admin/sim-clock (인증) | 200 | `{"now":"…","offset_ms":0}` |
| POST advance 30000 | 200 | `{"ok":true,"offset_ms":30000}` |
| GET 후 offset_ms 확인 | 200 | 30000 ✓ |
| GET 비인증 | 401 | `{"message":"Unauthorized"}` ✓ |
| env꺼짐 서버(8094) + 인증 GET | 404 | `{"error":"sim clock not enabled"}` ✓ |

## getNow 추종 (REQ 3)

advance 30000 후 loyalty polling `server_now` 확인:

```
Real time:  2026-12-01T13:01:19Z
server_now: 2026-12-01T13:01:49Z  (차이 ≈ 30s ✓)
```

## 판정: REQUEST_CHANGES

`apps/commerce-core/integration-tests/pos/sim-clock.spec.ts:15` —
env꺼짐 → 404(운영 거동 · A3) 케이스가 통합 테스트에 없다.
단위 테스트는 라우터 직접 import 방식이므로 라우터 등록 여부를 검증하지 못함.
별도 `sim-clock-off.spec.ts` (SIM_CLOCK_MODE 없이 부팅 → GET 인증 → 404) 추가 필요.

같은 계정이라 REQUEST_CHANGES 가 막혀 COMMENT 에 "REQUEST_CHANGES" 명시.
PR 코멘트: CuriocityDevAi/storeport#521
