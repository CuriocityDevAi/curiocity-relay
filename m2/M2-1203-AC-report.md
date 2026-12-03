# M2-1203-AC — PR #539 리뷰 + 실측 보고

첫 줄: **#539 REQUEST_CHANGES · 실측 Hand over 해제 ✓ · 결제 중 오해제 없음 ✓ · CI ✗**

---

## 1. 수정 논리 분석

### 왜 `in_progress` 판정 시 `cd_released_at` 미세팅이었나

`requestCdReleaseForOrder` 는 `deriveCdOccupancy(target, now)` 를 호출해 상태를 판정했다.

```
confirmed/entering + < 10s → in_progress
confirmed/skipped  + ≥ 10s → finished
```

Hand over 시점(= 결제 완료 → Points earned 화면)에서 `confirmed_at` 기준으로 아직 10s 이내이면 `in_progress` 판정이 나고, 구버전 코드는 `in_progress` 일 때 `cd_release_requested_at` 만 세팅하고 `cd_released_at` 는 세팅하지 않았다:

```ts
// 구버전 (SHA 37608636)
if (occ.state === "finished") {
  patch.cd_released_at = now;   // finished 일 때만 세팅
}
// → 응답: { state: 'in_progress' }
```

CD 는 `isCdSnapshotReleased = (cd_released_at !== null)` 로 판단 — `null` 이므로 최대 10s 동안 Points earned 에 잔류.

### 수정 후

```ts
// M1-1203-Y (SHA 230c0a5c)
const patch = {
  cd_release_requested_at: ...,
  cd_released_at: now,   // 항상 즉시 세팅
};
// → 응답: { state: 'released' } (항상)
```

캐셔의 명시적 Hand over = "지금 풀어라" 의도이므로 창 종료를 기다리지 않고 즉시 `cd_released_at` 세팅. 맞다.

### 결제 도중 오해제 방어

`requestCdReleaseForOrder` 첫 번째 가드:
```ts
if (!target.paid_at) {
  return { ok: false, code: "not_paid" };
}
```
QRIS/GoPay 대기 중(= `paid_at = null`)이면 `not_paid` 로 조기 반환 → `cd_released_at` 미세팅. 오해제 없음.

---

## 2. 실측 비교 (포트 3012 · storeport_sim_8093_1796304686 DB)

**포트 구성**: M1-1203-Y 백엔드(포트 3012) + 기존 p8093 백엔드(포트 8093) · 동일 DB 공유

### Hand over 해제 비교

```
스냅샷 초기화: customer_flow_state='confirmed', confirmed_at=NOW()-1s, cd_released_at=NULL

OLD (port 8093, 수정 전):
  RESULT: state=in_progress, cd_released_at=None  ← 버그 확인

NEW (port 3012, M1-1203-Y 수정 후):
  RESULT: state=released, cd_released_at=2026-12-03T16:26:57.558Z  ← 즉시 해제 확인
```

### QRIS 결제 도중 오해제 방어

```
스냅샷: snapshot_state='active', paid_at=NULL (QRIS 결제 대기 중)

NEW (port 3012):
  RESULT: { ok: false, reason: 'not_paid', snapshot: null }  ← 오해제 없음 확인
```

---

## 3. 단위 테스트 (로컬 실행)

```
Test Suites: 84 passed, 84 total
Tests:       1 skipped, 986 passed, 987 total
```
`m1-1203-y-request-cd-release-immediate.unit.spec.ts` 5개 포함 전부 통과.

---

## 4. CI (heavy-mac-pos) 실패 원인

**실패 스펙**: `integration-tests/pos/cd-occupancy-server.spec.ts`
**결과**: `Test Suites: 1 failed · Tests: 2 failed, 13 passed`

### 실패 테스트 1: A1

```ts
// cd-occupancy-server.spec.ts:150, 153
expect(res.data.state).toBe("in_progress");   // ← 구동작 기대 · 수정 후 'released' 반환
expect(res.data.snapshot.cd_released_at).toBeNull();  // ← 'released' 이면 null이 아님
```

M1-1203-Y 수정으로 `in_progress` 에서도 즉시 `released` 반환 → A1 기대값 낡음.

### 실패 테스트 2: F

```ts
// cd-occupancy-server.spec.ts:580
expect(req.data.state).toBe("in_progress");  // ← 구동작 기대
```
F 는 "request-cd-release → in_progress → 10s 경계 넘으면 폴링이 auto-released" 시나리오 테스트.
수정 후 request-cd-release 가 즉시 released 를 반환하므로 F 의 전제(in_progress 반환)가 무효.

### 부수 경고 (비차단)

`commerce-core 독립 pnpm-lock.yaml 불일치` → Railway 빌드 위험 경고(error annotation). 단위·통합 테스트 실행은 계속됨.

---

## 5. 결론

| 항목 | 결과 |
|---|---|
| 수정 논리 | 맞음. in_progress 판단 조건 제거 · cd_released_at 즉시 세팅 |
| 결제 도중 오해제 방어 | 맞음. paid_at=null 가드 유지 |
| 실측 Hand over 해제 | ✓ 즉시 released 확인 |
| 결제 중 오해제 | ✓ not_paid 반환 확인 |
| 단위 테스트 (84 suite) | 전부 통과 |
| CI heavy-mac-pos | ✗ 통합 테스트 A1·F 2개 실패 |

**REQUEST_CHANGES 이유**: 통합 테스트 `cd-occupancy-server.spec.ts` A1, F 가 수정 전 동작을 기대 → 수정 후 동작에 맞게 갱신 필요.

필요 수정:
- **A1** (line 150, 153): `state: 'in_progress'` → `state: 'released'`, `cd_released_at: null` → `not.toBeNull()`
- **F** (line 580): `state: 'in_progress'` 전제를 `released` 로 변경 혹은 F 를 "폴링 경로는 더 이상 가지 않음" 검증으로 재작성
- 선택: `commerce-core` 독립 `pnpm-lock.yaml` 갱신(`cd apps/commerce-core && pnpm install --lockfile-only --ignore-workspace` 후 커밋)
