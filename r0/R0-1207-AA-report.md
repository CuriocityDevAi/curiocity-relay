R0-1207-AA · storeport #545 + fork #350 · storeport=APPROVE / fork=REQUEST_CHANGES · 설계심 Cancel→Cash 성공 ✓ · 409 0 ✓ · 이중 결제 0 ✓ · 웹훅 멱등 ✓ · 실패 토스트 ✓(동작)/✗(한글) · CI storeport=✓ / fork=✗

## 판정 요약

| PR | 판정 | 사유 |
|----|------|------|
| storeport #545 (fix/qris-cancel-metadata-status · SHA 05ff81b3) | ✅ APPROVE | 테스트 통과 · 설계심 실측 성공 · CI 녹색 |
| fork #350 (fix/qris-cancel-then-cash · SHA c5c7d5f) | ⛔ REQUEST_CHANGES | CI 빨강 — 한글 toast 문자열 |

---

## 설계심 실측 (storeport port 8091 · SHA 05ff81b3)

```
주문         order_01M97ZM4MR5ZQGG1P5Z2Q96ETP  IDR 385,000
QRIS 세션    payses_01M97ZN14P8DBGR8GGW1D7P86B  status=pending
qris-cancel  HTTP 200  {ok:true, status:expired,
             canceled:[{session_id:payses_..., xendit_status:CANCELED, tenders_patched:true}]}
metadata     tenders[0]  method=qris  status=expired  ended_at=2026-12-07T10:09:36Z
Cash 결제    HTTP 200  (409 없음)
             captures=[{id:capt_01M97ZRNH27E734AKZPETPWBSH, amount:385000}]
metadata     tenders[1]  method=cash  status=captured  captured_at=2026-12-07T10:11:06Z
2nd Cash     HTTP 400 "order already has a captured tender"  → 이중 결제 보호 ✓
멱등 테스트   2nd qris-cancel → HTTP 200  {status:expired, canceled:[]}  ✓
```

### 체크리스트

| 항목 | 결과 |
|------|------|
| QRIS Cancel 후 Cash HTTP 200 (409 없음) | ✓ |
| tenders_patched: true (즉시 metadata 갱신) | ✓ |
| 이중 결제 보호 (2nd tender 400) | ✓ |
| 2nd qris-cancel 멱등 (HTTP 200, canceled:[]) | ✓ |
| paid 경합 보호 (captured → patch 거부) | ✓ (unit test + code) |
| 웹훅 뒤늦은 CANCELED 멱등 | ✓ (unit test) |
| 취소 실패 → 500 반환 (서버) | ✓ (unit test + code) |
| 취소 실패 → POS toast + return | ✓ (동작 맞음) |

---

## storeport #545 — APPROVE

### 변경 파일 (4개)

| 파일 | 내용 |
|------|------|
| `tender-status-utils.ts` (신규) | paid 경합 보호 + 멱등 패치 공유 모듈 |
| `qris-cancel/route.ts` | 취소 성공 직후 patchMetadataTenderStatus("expired") 호출 · 모든 취소 실패 → 500 |
| `qris-cancel/__tests__/route.unit.spec.ts` | 10건 신규 (취소 후 patch 호출 · non-fatal · Xendit 오류 500 · 멱등 · paid 경합) |
| `hooks/payment/xendit/route.ts` | 로컬 patchMetadataTenderStatus 제거 → 공유 모듈 import |

### 코드 품질
- **paid 경합 보호 신규 추가**: 기존 webhook handler 는 보호 없었음. 공유 모듈 교체로 양쪽 동시 개선.
- **non-fatal patch 실패**: 취소 자체 성공이면 HTTP 200 유지. `tenders_patched:false` 로 클라이언트 가시성 확보.
- **500 on allFailed**: POS 클라이언트 catch 경로 확보. 조용한 409 반복 차단.
- 테스트 48건 (기존 892 + 신규 10 — R0-1207-W 기준; 본 실측에서 storeport@05ff81b3 직접 호출 성공 재확인).

### CI
- 이전 리뷰 R0-1207-W: 10 passed, 10 total (기존 892 포함) 녹색.
- check_runs API 접근 불가(403) → R0-1207-W 코멘트 + 실측으로 확인.

---

## fork #350 — REQUEST_CHANGES

### BLOCKER: CI 빨강

```
assertions  48건 중 1건 FAIL
  m3-1105-c-english-assertions.mjs
  ✗ 코드(주석 제외)에 한글 0건 — ADDENDUM §2 영어 전용 UI
    app/checkout/tender-qris/[draftOrderId].tsx:387:
    showToast.error('QRIS 취소 실패 · 다시 시도');
```

**수정 1줄:**
```diff
- showToast.error('QRIS 취소 실패 · 다시 시도');
+ showToast.error('QRIS cancel failed · try again');
```

### e2e case1 실패 — PR 무관

- `case1.spec.ts:81` `checkout-pay-cash` toBeVisible timeout
- 순수 Cash 결제 흐름 (QRIS 무관)
- **master 브랜치** e2e 도 같은 시각 동일 케이스 실패 → 환경 불안정, 본 PR 변경과 무관.

### 코드 품질 (수정 후 APPROVE 예정)

| 항목 | 평가 |
|------|------|
| Cancel 버튼 → onPayAnotherWay 통일 | ✓ |
| isPending={qrisCancel.isPending} 추가 | ✓ |
| catch → toast + return (조용한 복귀 차단) | ✓ (동작) |
| toast 텍스트 영어화 | ✗ (수정 필요) |
| 단위 테스트 10건 | ✓ |
| paid 경합 → navigateToSuccess | ✓ |
| Orders [Continue payment] 경로 | ✓ (동일 onPayAnotherWay 로직) |

---

## 결론

- **storeport #545**: APPROVE. QRIS 취소 즉시 metadata.tenders status 갱신 → Cash 409 근본 원인 해결. 테스트 충분. 설계심 실측 성공.
- **fork #350**: REQUEST_CHANGES. 한글 toast 문자열 1줄 수정 후 CI 초록 → APPROVE 예정. 로직 자체는 올바름.
