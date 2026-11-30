e2e 건 5·6 CI 대기 · PR #326 · 초기화 아이콘 원인 확정 · 고칠 곳 storeport/apps/customer-display/app/index.tsx:328

CI-WAIT:
- run 46408949840 (e2e · case 1 실서버) — pending
- PR https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/326
- 건 5·6 초록 확인은 CI 완료 후 가능

## 작업 요약

### 건 5·6 — sequential.spec.ts 세션 초기화 (테스트 파일만)

**브랜치**: `test/M1-1130-Z-e2e-isolation` (fork master 기준)
**worktree**: `~/curiocity-live/M1-1130-Z`
**커밋**: `e3b1860` — `test(e2e-cd-pos): M1-1130-Z — sequential beforeEach next-customer 초기화(건 5·6)`
**PR**: #326

**변경 내용**: `e2e/cd-pos/sequential.spec.ts` 의 `setup()` 함수에 `next-customer POST` 초기화 추가.
- `import ... MEDUSA_URL` 추가 (fixtures/two-browser)
- `setup()` 최상단에 `await fetch(.../next-customer, { method: 'POST' }).catch(() => {})` 삽입
- 패턴 출처: `m1-1129-e-success-buttons.spec.ts:33-39`

**뿌리**: 3-5 테스트가 CD 점유를 `in_progress`로 남기고 종료 → 3-6b/3-6c `beforeEach`의 `setup()`이 세션 초기화 없이 시작 → `payment_locked=true` → `checkout-pay-cash` disabled → TimeoutError

### 건 2 — 초기화 아이콘 버그 원인 확정 (코드 수정 없음)

**trace 확인**: run 46390054799, `m1-1129-e-success-buttons--de6ef-and-over-request-cd-release-cd-pos-chromium/trace.zip`

**API 흐름**:
1. `reset-customer-display` 클릭 → `2-trace.network`: POST `release-cd` → 200 `{ ok: true, released_order_id: "order_01M8NWD4...", released_snapshot_id: "ordsnap_01M8NWD2..." }`
2. CD 폴링 계속 (1-trace.network: 1s 간격 · 35회) → 모두 200 반환
3. 마지막 CD 폴링 응답(`09:26:35`): `cd_released_at: "2026-11-30T09:26:06.396Z"`, `cd_occupancy_state: "released"`, `payment_phase: "paid"`, `customer_flow.state: "entering"`

**원인 한 줄**: `storeport/apps/customer-display/app/index.tsx:328` — `useMemo(cdSnapshot/cdFallbackMain)` 가 `snapshot.cd_released_at` / `snapshot.cd_occupancy_state` 를 체크하지 않아 released 스냅샷을 계속 렌더링.

**고칠 곳 제안**:
- `storeport/apps/customer-display/app/index.tsx:328` (useMemo 내부, payment_phase 체크 직후):
  ```ts
  if ((snapshot as any).cd_released_at) {
    return { cdSnapshot: null, cdFallbackMain: true };
  }
  ```
- `storeport/apps/customer-display/src/types/order-snapshot.ts:135` (OrderSnapshot 인터페이스):
  ```ts
  cd_released_at?: string | null;
  cd_occupancy_state?: string | null;
  ```

**서버 측 보조 맥락**: `isPostSettlementStale()` 은 `paid_age < 30s` 이면 false → released 스냅샷이 `alive` 배열에 포함됨 → `pickBestSnapshot`이 rank 3으로 반환 → CD가 계속 snapshot을 받음. 서버는 정상 동작이며 CD 앱이 missing field.

## 다음 허브가 알아야 할 것

1. **건 5·6**: PR #326 CI 완료 후 e2e-cd-pos 건 5·6 초록 여부 확인 필요. 나머지 건 1·3·4 는 Kyu 새 규칙(decision-kyu-cd-handover-phone-20261130-1718) 구현 완료 후 처리.
2. **건 2**: 원인 확정 — `storeport/apps/customer-display/app/index.tsx:328` + `order-snapshot.ts:135`. 수정 티켓 발부 시 storeport 소유자(M0 담당)에게 위임 필요. 판단: `cd_released_at` 체크 추가는 단순하나 storeport 테스트(display-machine·cd-screen-selector) 연동 확인 필요.
3. **건드린 파일**: fork `e2e/cd-pos/sequential.spec.ts` 만. 제품 코드·다른 e2e 파일·운영 서버 미접근.
4. **worktree**: `~/curiocity-live/M1-1130-Z` (git worktree · 삭제는 CI 확인 후).
5. **건 1·3·4** 는 Kyu 규칙(R-A/R-B/R-E) 설계심 승인 후 별도 티켓 처리.
