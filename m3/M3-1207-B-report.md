M3-1207-B · PR #199 · 실패 종류 5개 · Kyu 질문 3개

## 완료 항목

- 계획서 작성: `plans/pos-qris-failure-20261207.md` (relay repo)
- 브랜치: `docs/pos-qris-failure-plan`
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/199

## 조사 요약

**현재 갭**: `failed` 상태와 네트워크 오류 상태에서 텍스트 에러만 표시되고 다음 행동 버튼이 없음.

**실패 종류 5개**
- F1: QR 만료 (15분) — [New QR] [Pay another way] [Cancel order]
- F2: 고객 결제 실패 / 은행 거절 — [New QR] [Pay another way] [Cancel order]
- F3: 고객 앱 취소 — [New QR] [Pay another way] [Cancel order]
- F4: 상태 확인 불가 (네트워크) — [Check again] [Pay another way] [Cancel order]
- F5: 금액 불일치 — [Pay another way] [Cancel order]

**건드릴 파일**
1. fork: `app/checkout/tender-qris/[draftOrderId].tsx` (주요)
2. fork: `api/hooks/pos-qris.ts` (useQrisCancel 주석 해제)
3. storeport: `qris-status/route.ts` (옵션: canceled status 추가)

**Kyu 결정 질문 3개**
- Q1: [Pay another way] 클릭 시 qris-cancel 호출 여부 → 권장: 호출(이중 결제 방지)
- Q2: [Cancel order] 확인 모달 형태 → 권장: 간단한 alert (매니저 PIN 불필요)
- Q3: CD 실패 화면 이번 라운드 포함 여부 → 권장: 후속 라운드 (CD 별도 배포 필요)
