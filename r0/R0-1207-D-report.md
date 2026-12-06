fork PR #348 · 수정요청 · 0원 비활성 ✓ · 대기 안내 토스트 ✓ · 현금 회귀 ✓ · 실측 불가(sim-build-fork.mjs/sim-try.sh는 origin/master 고정 · fork PR 브랜치 지정 불가 · storeport/Postgres 미가동)

## 검사 요약

| 항목 | 결과 |
|------|------|
| 변경 범위 | split-tender · CashTenderPanel · fixture · 테스트만 ✓ |
| 단위 테스트 85개 | PASS ✓ |
| Lint | 경고 4건 모두 기존 코드 기인, 오류 0 ✓ |
| Typecheck | PR 파일 내 `variant="ghost"` TS 오류 → master 에도 동일 존재하는 기존 오류 ✓ |

## 로직 확인

- **0원 차단(현금)**: `CashTenderPanel` `disabled={insufficient || total <= 0}` + `onProcessFirst` 조기 반환 — 이중 방어 ✓
- **QRIS 대기 토스트**: `body.code === 'qris_pending_cannot_split_next' || body.type === ...` 우선 판별, 토스트 "1st QRIS payment still pending" ✓
- **fixture 갱신**: `type:"conflict", code:"qris_pending_cannot_split_next"` 서버 실제 형식 반영 ✓
- **하위 호환**: `body.type` fallback 유지 ✓
- **현금 회귀**: 로직 변경 없음, 기존 테스트 모두 통과 ✓

## 수정 필요 (수정요청 사유)

**카드 패널 `onConfirmFirstCard` 에 0원 가드 누락**

| 수단 | UI 비활성 | 핸들러 가드 |
|------|-----------|-------------|
| 현금 | `total <= 0` ✓ | `firstAmount <= 0` 조기 반환 ✓ |
| QRIS | `firstAmountInvalid` ✓ | `firstAmountInvalid` 조기 반환 ✓ |
| 카드 | `!allValid`(bank/approval/last4) only | **없음** ✗ |

카드 세부 정보(은행명·승인번호·last4)만 입력하면 `firstAmount === 0` 인 채로 서버에 `amount: 0` POST 가능. 최소 수정: `onConfirmFirstCard` 첫 줄에 `if (firstAmount <= 0) return;` 추가.

`onConfirmSecondCard`는 1차 완료 후에만 진입하므로 별도 가드 불필요.

## 실측

`sim-build-fork.mjs` · `sim-try.sh` 모두 `sim.config.json`의 `ref: "origin/master"` 고정 — 임의 PR 브랜치 지정 인수 없음. 로컬 dev 서버 기동에 필요한 storeport + Postgres 미가동 상태. 실측 불가.

## PR 코멘트

COMMENT 이벤트로 제출 (자기 PR REQUEST_CHANGES 불가 GitHub 제한). 파일 코멘트 포함.
