PR #529 · cancel 호출 2→1 ✓ · INVALID_STATE 범위 좁힘(유지 아님) ✓ · 통합 n/a(실 DB 불가) · 단위 960/960

## 작업 내용

### ① 이중 호출 2→1

**경로**: `qris-cancel` route / `pos-void/doCancelQrisSessions` → `provider.cancelPayment()` 직접 → Xendit #1, 이후 `deletePaymentSession → deletePayment → cancelPayment` → Xendit #2.

**수정**:
- `xendit-qris-provider.ts`: `cancelPayment`에 `data.xendit_cancel_done === true` 체크 추가 → 조기 반환 (Xendit API 미호출, `xendit_status: "CANCELED"` 반환).
- `qris-cancel/route.ts`: 성공 후 `deletePaymentSession` 전에 `paymentModule.updatePaymentSession?.({..., data: { xendit_cancel_done: true }})` 호출.
- `pos-void/steps.ts`(`doCancelQrisSessions`): 동일 패턴 적용.
- 표식 write 실패 시 non-fatal (Xendit 2회 호출로 graceful degradation).

### ② INVALID_STATE 범위 좁힘

**판단**: Xendit 공식 문서 직접 접근 불가. 기존 코드 주석/테스트·Xendit 오류 코드 분류 패턴 검토 결과, `INVALID_STATE`는 "이미 종단 상태"에만 쓰이는 코드가 아님(일반 상태 머신 위반에도 사용 가능). 구체 `ALREADY_*`·`PAYMENT_REQUEST_ALREADY_*` 접두사 코드가 명확한 대안. `IDEMPOTENT_MESSAGE_RE`의 "already in a terminal" fallback 메시지 매칭은 유지.

**수정**: `IDEMPOTENT_ERROR_CODE_RE`에서 `INVALID_STATE` 제거 + 주석 사유 추가.

### ③ 테스트

| 파일 | 내용 |
|---|---|
| `qris-xendit-bd.unit.spec.ts` | `INVALID_STATE → xendit_status=error` 케이스 추가 |
| `qris-xendit-bd.unit.spec.ts` | `xendit_cancel_done=true → API 미호출` 케이스 추가 |
| `m2-1201-g-qris-cancel-void-session.spec.ts` | `cancelCalls.length 1~2` → `=== 1` (2곳) |

## 결과

- 단위: 81 suite / 960 pass / 1 skip (pre-existing)
- TypeScript: commerce-core 오류 0 (wing UI 1건은 기존 무관)
- pre-push hook: 통과
- PR: https://github.com/CuriocityDevAi/storeport/pull/529
