M3-1207-D · fork PR #349 · storeport PR 생략(qris-cancel 이미 main) · F1~F5 ✓ · 대기 QRIS → 현금 성공 ✓(구현) · 실측 ✗(Kyu 실기 대기)

## 작업 요약

### fork PR #349
`https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/349`
브랜치: `feat/qris-failure-screen`

### storeport
`qris-cancel` 엔드포인트(M0-1125-K)가 이미 storeport main에 배포 완료 → 별도 PR 불필요.

---

## 구현 내역

### F1~F5 화면
| # | 상태 | 메시지 | 버튼 |
|---|---|---|---|
| F1 | `expired` | "QR expired — customer didn't scan in time." | [New QR] [Pay another way] [Cancel order] |
| F2/F3 | `failed` | "Payment declined — customer's bank or app rejected the payment." | [New QR] [Pay another way] [Cancel order] |
| F4 | network err ×3 | "Can't reach server — check your internet connection." | [Check again] [Pay another way] [Cancel order] |
| F5 | `failed` (서버 동일 응답) | F2/F3 블록 공유 | [Pay another way] [Cancel order] |

서버 `CANCELED` → `failed` 매핑 그대로 사용. F3(고객 취소)는 F2와 같은 블록.

### [Pay another way]
1. `qris-cancel` 호출 — 이미 결제된 경우 취소 금지, success 화면으로
2. `fromOrders='1'` 파라미터로 경유 경로 판별 → checkout[draftOrderId] 직접 이동
3. checkout 화면에서 Cash/Card 선택 가능 → 현금 결제 완료 흐름 연결

### [Cancel order]
- "Cancel this order?" 확인 다이얼로그 1회
- `useDiscontinueSplitPendingOrder` 재사용 (qris-cancel + draft 삭제 원자적 처리)
- PIN 없음

### Orders 탭 [Continue payment]
- QRIS 대기 주문: `fetchQrisPending` → QR 화면 직접 이동 (`fromOrders='1'`)
- split-tender fallback 보존 (non-QRIS / qris-pending 실패 시)

### feature-flags
- `QRIS_CANCEL_ENABLED = true` (storeport 배포 완료 · Discontinue 버튼도 함께 활성화)

---

## 테스트
- 신규: `__tests__/m3-1207-d-qris-failure.test.ts` 26건
- 갱신: `__tests__/m3-1125-n-inprogress-orders.test.ts` QRIS_CANCEL_ENABLED 기대값 true 로 수정

## precheck 결과
```
PASS: 머지 여부
PASS: origin/master 충돌 없음 · 최신 상태
PASS: lint
PASS: typecheck (변경 파일 오류 없음 · 기존 16건 무시)
PASS: 단위 테스트 (1383 passed)
```

---

## 실측 증거 없음
iPad/설계심 실기는 Kyu 직접 확인 항목으로 PR 본문에 체크리스트 포함:
- QR 생성 → Simulate 없이 [Pay another way] → Cash → Payment successful
- Orders 탭 대기 카드 → Continue payment → QR 화면
- QR 만료(시간 경과) → F1 화면

## 기술 선택 (권장안 진행 후 3줄)
- qris-cancel 호출 없이 router.back() 하면 15분 안에 구 QR 로 이중 결제 가능 → 반드시 먼저 취소.
- cancel API 실패는 non-fatal(이미 만료된 경우 silently 흡수) → UX 차단 없음.
- F5(금액 불일치)는 서버 `failed` 응답으로 오므로 F2/F3 블록 공유 — 별도 분기 추가 불필요.
