#135 APPROVE · #529 APPROVE 통합 33/33 · 호출 1회 ✓ · 상태 전이 변경 0 ✓

## #135 (relay — M1-1202-I fail-closed)

판정: **APPROVE** (자기 승인 불가 → COMMENT로 제출)

| REQ | 결과 |
|-----|------|
| 실패 모의 → send_failed | ✓ `r.pushed === false` → `send_failed:true` 세팅 |
| 재시도 → 보냄 | ✓ "다시 보내기" 버튼 → `sendToOke()` 재호출, `sent:true` |
| sim-inbox 유실 0 | ✓ 로컬 commit 선행, push 실패 시 로컬 보존 |
| 공개 relay 말풍선 내용 쓰기 0 | ✓ 변경 범위 `sim/core/` 내부만 |
| 코어 앱 이름 추가 0 | ✓ diff 없음 |

테스트: `sim/core/store/__tests__/channel.test.mjs` — push 성공·실패·재시도 (5 케이스)

## #529 (storeport — M2-1202-M QRIS 취소 2→1)

판정: **APPROVE** (자기 승인 불가 → COMMENT로 제출)

### 통합 테스트 결과: 33/33 통과

| spec 파일 | 건수 | 결과 |
|-----------|------|------|
| m2-1201-g-qris-cancel-void-session | 6 | ✓ PASS |
| pos-qris-simulate | 12 | ✓ PASS |
| refund-qris-tender | 4 | ✓ PASS |
| refund-retry-qris | 7 | ✓ PASS |
| m2-1201-h-qris-status-remote | 2 | ✓ PASS (단독 실행) |
| qris-receipt-parity | 2 | ✓ PASS |

환경: 로컬 Postgres, 모의 Xendit(fetch intercept), 운영 DB 미접촉.
*m2-1201-h는 다른 spec과 동시 실행 시 cross-realm Map 충돌 발생 — 단독 실행 시 정상 통과. 기존 known issue.*

### REQ 확인

| REQ | 결과 |
|-----|------|
| "정확히 1회" 단언 | ✓ `expect(cancelCalls.length).toBe(1)` — route 265행, pos-void 555행 |
| 상태 전이 변경 0 | ✓ 성공 경로: `cancelPayment → xendit_cancel_done=true → deletePaymentSession → CANCELED` 불변 |
| INVALID_STATE 제거 근거 | ✓ 주석 명시: 범용 코드(잠금 등)라 멱등 흡수 시 진짜 실패 숨김 위험; ALREADY_* 접두사 코드가 실제 종단 상태 |
| 좁혀서 진짜 실패 경보 1건 | ✓ 통합 테스트: SERVER_ERROR(5xx) → `QRIS_CANCEL_REJECTED` logger.error ≥1회 확인 통과 |

### 비고

- `xendit_cancel_done=true` 표식 실패 시 Xendit 2회 호출(멱등)로 degradation — 주석에 명시됨.
- pos-void/index.ts 변경: `order_id` 전달 추가만 (재조회 쿼리 생략 최적화), state machine 무변경.
