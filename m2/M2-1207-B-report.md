M2-1207-B · fork PR #348 · storeport PR 생략 · 0원 방어 ✓ · 대기 안내 토스트 ✓ · 실측 ✗

## 작업 범위

### fork PR #348 — `fix/split-zero-and-qris-pending-msg`
https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/348

### storeport PR — 생략
서버 `tenders/route.ts:401-411` 는 이미 `type:"conflict"` · `code:"qris_pending_cannot_split_next"` 형식으로 송신 중.
앱 쪽 fix(REQ1)으로 충분하므로 서버 변경 없음.

---

## 변경 내용

### REQ1 — `body.code` 판별 + 토스트 문구 갱신
파일: `app/checkout/split-tender/[draftOrderId].tsx`

- `onError` 함수: `body.type`(구버전 하위 호환) 외에 `body.code === 'qris_pending_cannot_split_next'` 우선 판별 추가
- 타입 단언에 `code?: string` 추가
- 토스트 제목: `"1st QRIS payment pending"` → `"1st QRIS payment still pending"`
- text2: `"Wait for payment confirmation or cancel and retry"` → `"Wait for QRIS or cancel it from Orders"`

### REQ2 — 0원 방어
파일: `app/checkout/split-tender/[draftOrderId].tsx`
- `onProcessFirst`: `firstAmount <= 0` 이면 서버 호출 없이 조기 반환

파일: `components/payment/CashTenderPanel.tsx`
- `ProcessButton` disabled 조건: `insufficient || total <= 0` (기존 `insufficient` 만 → `total <= 0` 추가)

### fixture 갱신
파일: `fixtures/m3-1105-ca.split-tender-409-qris-pending.json`
- 구버전: `body.type="qris_pending_cannot_split_next"` (잘못된 fixture)
- 갱신: `body.type="conflict"` · `body.code="qris_pending_cannot_split_next"` (서버 실제 응답 반영)

### 테스트 추가 / 갱신
- `__tests__/cash-tender-panel.test.ts`: `isDisabled` helper 추가, `total=0` 비활성 케이스 3건 추가
- `__tests__/split-tender.test.ts`: `isQrisPendingError` helper + 409 code 분기 5건 추가
- `tests/flows/m3-1105-ca.test.ts`: fixture 타입 변경 반영 (type=conflict, code=…) + 토스트 문구 갱신

---

## precheck 결과
```
 precheck 요약  PASS=5  FAIL=0
  PASS: 머지 여부
  PASS: origin/master 충돌 없음 · 최신 상태
  PASS: lint
  PASS: typecheck
  PASS: 단위 테스트 (1365 passed)
```

---

## 실측 미수행 사유
Dev 서버(포트 8091/8195) 미기동 상태. PR 본문에 Kyu 실기 항목(체크리스트) 명시:
- QRIS Generate 후 Orders → Continue payment → 금액 비워두고 버튼 비활성 확인
- 금액 입력 후 Process → "1st QRIS payment still pending" 토스트 확인

**머지 전 Kyu 직접 실기 확인 필요.**
