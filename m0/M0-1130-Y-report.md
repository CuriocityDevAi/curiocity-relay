초기화 아이콘 버그 수정 · PR storeport#514 · 테스트 381/381 (새 빨강 8 → 초록) · e2e success-buttons 미검증

## 작업 요약

**브랜치**: `fix/M0-1130-Y-cd-released` (origin/main 85968530 분기)
**worktree**: `~/curiocity-live/M0-1130-Y`
**커밋**: `9ad7707` — `fix(cd): M0-1130-Y — 초기화 아이콘 눌러도 손님 화면 안 바뀌던 버그`
**PR**: https://github.com/CuriocityDevAi/storeport/pull/514

### 수정 (4 파일 · +93 / -2)

- `apps/customer-display/src/types/order-snapshot.ts` — `OrderSnapshot` 에 `cd_released_at?: string | null` · `cd_occupancy_state?: 'none'|'in_progress'|'finished'|'released'` 추가. 서버 `apps/commerce-core/src/types/customer-display.ts:301-303` 과 1:1.
- `apps/customer-display/src/lib/cd-screen-selector.ts` — 순수 함수 `isCdSnapshotReleased(snapshot)` export. `cd_released_at` 세팅됐거나 `cd_occupancy_state==='released'` 이면 true.
- `apps/customer-display/app/index.tsx:328` — `cdSnapshot/cdFallbackMain` useMemo 의 첫 가드(nullish payment_phase/customer_flow) 바로 뒤에 `isCdSnapshotReleased(snapshot)` 분기 삽입. true 면 `{ cdSnapshot: null, cdFallbackMain: true }` 로 MainScreen 복귀. `selectCdView` 와 import 동시 export.
- `apps/customer-display/src/lib/__tests__/cd-screen-selector.test.ts` — `describe("M0-1130-Y · isCdSnapshotReleased")` 8 케이스 (released / in_progress+released / released+cd_released_at / in_progress 단독 / finished / 미설정 / null / undefined) 추가.

### 설계 선택 (PR 본문)

지시 "가능하면 판단을 `cd-screen-selector.ts`(순수 함수)로 옮겨" 를 따라 `isCdSnapshotReleased` 를 selector 모듈에 두었다. 기존 `selectCdView` 가 `(phase, flow, tender)` 시그니처라 snapshot 을 받지 않으므로 **별개 export 함수**로 신설 — 설계심 가짜 서버·테스트가 같은 함수를 공유할 수 있다. index.tsx 는 useMemo 안에서 한 줄로 호출.

### 검증

- `pnpm test` (vitest run · customer-display workspace): **21 files · 381 tests passed** (이전 61 테스트 → 신규 8 추가 · 모두 초록).
- `tsc --noEmit` (customer-display): 에러 0.
- fork e2e `m1-1129-e-success-buttons.spec.ts` 로컬 실행: **미검증** — 실서버 접근이 이 트랙 범위 밖. fork 리포 CI 대기 또는 설계심 재배포 후 확인.

### 뿌리 (M1-1130-Z trace 재확인)

서버는 정상. `POST /release-cd` → `cd_released_at=now` · `cd_occupancy_state='released'` 세팅 완료. 다만 `isPostSettlementStale()` 가 `paid_age<30s` 이면 false 를 반환 → released snapshot 이 폴링 응답에 실려 CD 로 계속 내려옴. CD 앱의 `OrderSnapshot` 에 이 두 필드가 없어 useMemo 가 신호를 못 보고 phone-flow 패널을 그대로 렌더링했다.

### 보존 요소 (의도적 미구현)

- Kyu 2026-11-30 17:18 · 17:30 · 17:40 새 규칙(30 초 자동 Ask / Ask Phone / 초기화 버튼 확대) — 설계심 승인 대기 · 이 트랙에서 손 안 댐.
- 서버 코드 변경 없음 · 마이그레이션 없음 · 운영 서버/DB 미접근 · Kyu 폴더(`~/projects/storeport`) 미변경.

## 다음 허브가 알아야 할 것

1. **PR #514 머지 보류** — R0 리뷰 뒤 오케. CI 결과 확인 필요.
2. **실기 확인 항목** (PR 본문 하단): POS 초기화 아이콘 → 손님 화면이 MainScreen 으로 돌아가는지. 재입력/영수증/earned 패널이 사라져야 함.
3. **fork e2e success-buttons 초록 재확인**: M1-1130-Z PR #326 머지 + 이 PR #514 머지 후 fork 리포 e2e 재실행 필요. 설계심 서버에 둘 다 반영되어야 trace 가 초록.
4. **건드린 파일 범위**: CD 앱 4 파일만 (types · lib · lib/__tests__ · app/index.tsx). 서버 · migrations · 다른 workspace 미접근.
5. **worktree**: `~/curiocity-live/M0-1130-Y` 유지 (CI 결과 확인 후 삭제).
6. **Kyu 새 규칙 (R-A/R-B/R-C/R-D/R-E) 설계심 승인** 후 별도 티켓 발부 필요 — 이 PR 은 "이미 승인된 동작의 버그 수정" 범위로만 한정.
