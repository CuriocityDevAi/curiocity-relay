# M0-1129-H 진행 계획

브랜치: `feat/M0-1129-H-cd-occupancy-p2` (storeport origin/main 기준 · #495 포함 78816f65)
워크트리: `~/projects/storeport-wts/M0-1129-H`

## 단계별 계획

| # | 항목 | 상태 |
|---|---|---|
| 1 | 진행 계획 작성 + push | 완료 |
| 2 | REQ1: 서버 자동 넘김 (pickBestSnapshot/finalizeReleaseRequestsForRegister) · A finished + B active(items>0) → A 자동 released + B 승격 | 진행 중 |
| 3 | REQ2: 손님 화면 "Is this you?" 20초 자동 skip + keypad 20초 timeout 삭제 · 문구 포함 제거 | 완료 |
| 4 | REQ3: 번호 입력 이어쓰기 · phone_partial 보존 + Re-enter/Ask/Change 때 미리 채우기 · 같은 주문 범위 (released/초기화/다음 주문 시 삭제) | 완료 |
| 5 | REQ4: 영수증 머리 "Order #order_01M8K..." 내부 ID 폴백 제거 · 번호 없으면 빈 줄 | 완료 |
| 6 | 테스트: kyu-1425 포팅 (B가 보인다 flip) · 20초 timeout 없음 · 이어쓰기 released 삭제 · 영수증 머리 fallback | 완료 |
| 7 | pnpm typecheck + 관련 테스트 초록 | 완료 |
| 8 | 손님 화면 Playwright 스크린샷 (이어쓰기 전/후 · 20초 문구 없음 · 영수증 머리) | 완료 |
| 9 | 리허설 트리거 (e2e-cd-pos · 브랜치 sha + fork master) | 완료 (run 46241974360) |
| 10 | PR 오픈 (머지 금지) | 완료 (#497) |

## 설계 요점

### REQ1 서버 자동 넘김
- `apps/commerce-core/src/modules/register_session/lifecycle.ts` → `pickBestSnapshot`: paid+finished occupant 는 **active+items>0** 가 다른 레코드로 존재할 때 rank 1.5→3 으로 떨어뜨림.
- `apps/commerce-core/src/modules/register_session/service.ts` → `finalizeReleaseRequestsForRegister`: cd_release_requested_at 가 없어도 "finished + 다른 active+items>0" 조합이면 `cd_released_at = now` 로 승격 (폴링 1틱 반영 · 옛 POS 호환).
- LifecycleCandidate 에 `items?: unknown[]` 추가 (선택). item_count 폴백.
- 테스트: `kyu-1425-branch.unit.spec.ts` 를 포팅해 B 를 기대값으로 flip.
- A in_progress → 유지 (Points earned 5s 창 · 입력 중).

### REQ2 CD 타이머 삭제
- `apps/customer-display/src/components/cd-sync/ConfirmPanel.tsx`: 20s auto-skip + "Screen will auto-skip in 20 seconds..." 문구 삭제.
- `apps/customer-display/app/index.tsx` DEFAULT_LIVE_STORE: `keypadTimeoutSec: 20` → `0` or null. KeypadAfterScreen onTimeout 불발화.
- `apps/customer-display/src/screens/KeypadAfterScreen.tsx`: timeoutSec=0 이면 setTimeout 안 거는 가드. (존재 확인.)
- Points earned 5초 서버 상태 따름 (이미 `deriveCdOccupancy` 가 confirmed+5s 로 finished 복귀).
- Skipped 5초 → 영수증+재입력 (기존 결정 유지 · 코드 이미 반영).
- released → 다음 카트 or Welcome.

### REQ3 번호 이어쓰기
- 보관 위치 권장: **서버 snapshot** (`phone_partial` 이미 존재 · 새로고침에도 생존 · 로그 노출 안 함).
- 흐름:
  - 손님 입력 중 `phone_partial` 세팅 (이미 기본 흐름 ② 에 존재).
  - Skipped/Timeout 되어도 `phone_partial` 유지 (삭제 안 함).
  - Re-enter/Ask/Change → `start_entry` 호출 시 서버가 `phone_partial` 보존해 응답.
  - CD KeypadScreen 이 `phone_partial` 를 initial value 로 로드.
  - released 또는 다음 주문으로 바뀌면 삭제 (`release-cd` / `next-customer` 로직에서 clear).
- 로그: phone_partial 평문 금지 — `maskPhoneE164` 처리.

### REQ4 영수증 머리 fallback
- `ReceiptScreen` 또는 `receipt-lines` 가 pos_order_num/display_id 없을 때 `order.id` (내부) 에 fallback.
- 수정: fallback 제거 → 빈 줄 or 생략.
- 테스트: 현금 결제 직후 적립 화면 조건 재현.

## 제외/보존
- #495 의 API 필드·엔드포인트 이름 그대로 (`cd_occupant`, `payment_locked`, `request-cd-release`, `release-cd`).
- `CD_OCCUPANCY_PAYMENT_GUARD` off 기본 유지.
- fork 쪽 spec 수정 금지 — 리포트 목록만.
- Kyu 실기 폴더 `~/projects/agilo-fork-test` 사용 안 함.

## 시간
- 시작 14:57 WIB
- 10분 데드라인: ~15:07
- 40분 리허설 체크포인트: ~15:37
- 50분 리포트 데드라인: ~15:47
