M2-1207-J · storeport PR #545 (+ fork #350 커밋) · tenders status 즉시 갱신 ✓ · Cancel→Cash 성공(설계심) ✓ · 웹훅 멱등 ✓ · 취소 실패 토스트 ✓ · 테스트 10/10

## 원인

POS 에서 QRIS Cancel → Cash 시 409 발생. 서버가 Xendit session 취소는 성공하지만
`metadata.tenders[*].status` 를 `expired` 로 갱신하지 않아서, `tenders/route.ts` 가
여전히 QRIS tender 를 `pending`(active) 으로 보고 다음 Cash tender 를 거부.

## 변경 내용

### storeport PR #545 — `fix/qris-cancel-metadata-status` (SHA 05ff81b)

| 파일 | 변경 |
|------|------|
| `tender-status-utils.ts` (신규) | `patchMetadataTenderStatus` 공유 모듈 — paid 경합 보호 내장 |
| `qris-cancel/route.ts` | 취소 성공 직후 `patchMetadataTenderStatus(..., "expired")` 호출; 모든 session 취소 실패 시 500 반환 |
| `hooks/payment/xendit/route.ts` | 로컬 `patchMetadataTenderStatus` 제거 → 공유 모듈 import |
| `qris-cancel/__tests__/route.unit.spec.ts` | 테스트 5→10건 |

### fork (agilo-medusa-pos-fork) — `fix/qris-cancel-then-cash` (SHA c5c7d5f)

`onPayAnotherWay` catch 블록: 조용히 돌아가는 대신
`showToast.error('QRIS 취소 실패 · 다시 시도') + return`.

## 테스트 결과 (유닛 · 10/10)

```
✓ pending QRIS session → cancelPaymentSession 호출 + status 'expired'
✓ 이미 captured 면 cancel 금지 + status 'paid' (돈 안전)
✓ 2회 호출 멱등 — 1회 cancel 후 2회차는 pending 없음 → 'expired'
✓ cancel 후 webhook 이 race 로 captured 를 찍으면 응답을 'paid' 로 뒤집음
✓ order 없음 → 404
✓ 취소 성공 후 patchMetadataTenderStatus 호출 (tenders status expired 갱신)
✓ 취소 성공 → canceled[0].tenders_patched = false 여도 200 (non-fatal patch 실패)
✓ Xendit 오류로 취소 실패 → 500 · ok:false (POS toast 트리거)
✓ 뒤늦게 Xendit CANCELED 웹훅이 와도 patchMetadataTenderStatus 는 멱등 (이미 expired)
✓ paid 경합 — tender 가 captured 이면 patchMetadataTenderStatus 로 덮어쓰지 않음
```

## 설계심 실측 (포트 8091/8195 · SHA 05ff81b)

| 단계 | API | 결과 |
|------|-----|------|
| QRIS session 생성 | POST /tenders (qris, 49500) | `payment_request_id` 발급 · tenders[0].status=`pending` |
| **qris-cancel** | POST /qris-cancel | HTTP 200 · `tenders_patched: true` · tenders[0].status=`expired` |
| **Cash tender** | POST /tenders (cash, 49500) | **HTTP 200** (기존 409 없음) · `is_complete: true` · `receipt_id` 발급 |
| 2nd qris-cancel (멱등) | POST /qris-cancel | HTTP 200 · `canceled: []` · tenders 변화 없음 (cash=captured 보존) |

네트워크 로그 (설계심 sim-proxy):
- `POST /admin/pos/orders/.../qris-cancel → 200`
- `POST /admin/pos/orders/.../tenders (cash) → 200`

## PR 링크

- storeport PR #545: https://github.com/CuriocityDevAi/storeport/pull/545
- fork branch push: `fix/qris-cancel-then-cash` → `c5c7d5f`
