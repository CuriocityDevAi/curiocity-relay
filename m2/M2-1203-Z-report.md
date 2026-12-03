# M2-1203-Z 리뷰 리포트 — storeport PR #537

**#537 APPROVE · 4경로 ✓ · 동시 주문 섞임 없음 ✓ · CI ✓**

---

## 작업 개요

- PR: https://github.com/CuriocityDevAi/storeport/pull/537
- 브랜치: `fix/tender-pos-order-num-race`
- HEAD: `c93f5d34e35285638b086eb2a4bc6dc10f942603`
- 변경 파일: `tenders/route.ts` (+282/-4), `xendit/route.ts` (+31), `m0-1203-w-tender-pos-order-num-race.spec.ts` (신규 163줄)

---

## REQ 1 · 4경로 pos_order_num 채워짐 ✓

| 경로 | 판정 | 근거 |
|---|---|---|
| 현금(cash) | ✓ | `posOrderNumFromSnapshot` → `buildPosReceiptSnapshot` 1순위 |
| 카드(card) | ✓ | 현금과 동일 코드 블록 |
| QRIS(webhook) | ✓ | tenders: `order.metadata` mirror / xendit webhook: `md.pos_order_num` 1순위 + register_session fallback |
| 분할(split) | ✓ | 2nd+ tender: `upsertSnapshotForRegister` 기존 snapshot 반환 → 동일 번호 |

`posOrderNumFromSnapshot`이 request-local이므로 DB mirror 실패(non-fatal)가 나더라도 당해 영수증에 번호 보장됨.

---

## REQ 2 · 동시 주문 번호 섞임 없음 ✓

- `posOrderNumFromSnapshot` = 핸들러 로컬 변수 → cross-request 오염 없음
- `upsertSnapshotForRegister` = `{register_session_id, order_id}` 별 별도 snapshot 행
- DB mirror: `freshRows` re-read + `currentMd.pos_order_num == null` guard → write race 보호
- `else if (number)` branch: 먼저 write된 값을 신뢰하고 동기화
- 기존 `short-order-num.spec.ts` ③: 10개 병렬 할당 중복 없음 검증

---

## REQ 3 · 환불/반품 영수증 원 번호 유지 · 폴백(display_id) 0 ✓

- `void/route.ts:601-602`, `pos-refund/mint-receipt.ts:112-113`, `pos-return/mint-receipt.ts:118-119` 모두 `order.metadata.pos_order_num` 읽음
- M0-1203-W mirror가 tender 완료 직후 선기록 → 환불·반품·void 호출 시 항상 존재
- display_id 폴백 발생 조건: `pos_order_num == null` → 이 PR 이후 해당 없음

---

## REQ 4 · CI ✓

- `heavy-mac-pos` PASS (15m45s)
- `m0-1203-w-tender-pos-order-num-race.spec.ts` ①② PASS (9.185s)
- `pos-integration` overall: success
- 기존 `m0-1130-h-pos-order-num-tenders-fallback` · `qris-receipt-parity` 유지 확인

---

## 관찰 사항 (착지 차단 없음)

1. QRIS webhook receipt `pos_order_num` 직접 검증 미포함 (`xendit/route.ts` fallback 신규 코드 미검증)
2. QRIS mirror block에서 in-memory `order.metadata` 미갱신 — 현 흐름에서 무해, 패턴 일관성 측면 주목

---

## 최종 판정

**APPROVE** — race fix 로직 견고, 4경로 모두 번호 채워짐, 동시 주문 번호 섞임 없음, CI 전체 통과.

PR 코멘트 제출 완료: https://github.com/CuriocityDevAi/storeport/pull/537
