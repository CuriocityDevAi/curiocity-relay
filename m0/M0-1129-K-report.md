서버 정상 (요청 시점 derive) / payment_locked 플래그 regression 수정 PR #503

# M0-1129-K — 손님 화면 점유 P2 재검증

## 결론

- `deriveCdOccupancy` (`apps/commerce-core/src/modules/register_session/lifecycle.ts:203`) 는
  **요청 시점 기준**으로 바르게 계산한다. `confirmed + customer_flow_confirmed_at` 에서
  `elapsed = now.getTime() - confirmedAt.getTime()` 을 매 호출마다 다시 재서 ≥ 5000ms 면
  `finished`. 저장된 "finished" bit 없음 — 타이머 삭제 뒤 아무도 상태를 안 바꿔도 요청이
  들어온 순간 `finished` 로 평가된다. 아무 요청도 안 들어오면 저장 상태는 그대로이지만
  서버가 그 옛 스냅샷을 돌려줄 때는 신 `now` 기준.
- 다만 라우트 `apps/commerce-core/src/api/admin/pos/registers/[id]/snapshot/route.ts` 가
  `payment_locked` 를 `Boolean(occupant)` / `order_id mismatch` 로만 계산해서
  **ledger/decision-cd-occupancy-20261129.md 규칙 4** "Payment 해제 = 앞 손님 끝남(적립
  5초 경과 · Skip)" 이 지켜지지 않는 회귀가 있었다. `finished` occupant 가 다른 snapshot
  (예: 신 paid phone_entry_open, pickBestSnapshot rank 1 로 승격) 과 공존하면
  `payment_locked=true` 가 유지돼 POS Payment 버튼이 계속 잠긴다.
- 이번 PR 은 `derivePaymentLocked` pure helper 신설 (lifecycle.ts) — `occupant.state ===
  'in_progress'` 일 때만 `true`. tenders 라우트의 `CD_OCCUPANCY_PAYMENT_GUARD` 가드
  (`apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/route.ts:445-448`) 가 이미
  사용 중이던 `in_progress + order_id mismatch` 와 정합. 응답 모양 (`snapshot`,
  `cd_occupant`, `payment_locked`) 는 그대로.

## 파일:줄

### 요청 시점 derive 가 맞는지 (REQ 1)

- `apps/commerce-core/src/modules/register_session/lifecycle.ts:203-253`
  `deriveCdOccupancy(snapshot, now)` — 전부 `now.getTime()` 기반:
  - `confirmed` 분기 (:216-229): `elapsed = now - confirmedAt` · 5000 미만 in_progress · 이상 finished
  - `skipped` 분기 (:231-244): `elapsed = now - skippedAt` · 5000 미만 in_progress · 이상 finished
  - `entering/first_visit/confirming` (:212-214): 시간 비교 없이 즉시 in_progress (규칙 7 반영)
- `apps/commerce-core/src/modules/register_session/service.ts:1629-1640`
  `getCdOccupantForRegister` 가 `findCdOccupant(rows, now)` 에 매번 신 `new Date()` 를 전달
- `apps/commerce-core/src/api/admin/pos/registers/[id]/snapshot/route.ts:52+66`
  라우트가 `new Date()` 를 만들어 `getActiveSnapshotForRegister` / `getCdOccupantForRegister`
  에 함께 전달 — 요청 1건 = now 1개

### payment_locked 가 틀렸던 자리 (M0-1129-K 수정 전)

- `apps/commerce-core/src/api/admin/pos/registers/[id]/snapshot/route.ts:79-99` (수정 전):
  - `snapshot` 없음: `payment_locked: Boolean(occupant)` ← finished 도 true
  - `snapshot` 있음: `payment_locked: occupant != null && withEarn.order_id !== occupant.order_id`
    ← finished 도 true (order_id 다르면)

### M0-1129-K 수정

- `apps/commerce-core/src/modules/register_session/lifecycle.ts:426-443`
  `derivePaymentLocked(occupant, snapshotOrderId)` 신설:
  ```ts
  if (!occupant) return false;
  if (occupant.state !== "in_progress") return false;    // ← Rule 4 자동 해제
  if (occId === snapId) return false;                     // ← 자기 자신 조회
  return true;
  ```
- `apps/commerce-core/src/api/admin/pos/registers/[id]/snapshot/route.ts:86 · 97-100` —
  helper 사용으로 교체.

## 재현 테스트 (REQ 2)

### 신규 단위 — `src/modules/register_session/__tests__/m0-1129-k-payment-locked.unit.spec.ts` (15/15 PASS)

| 케이스 | 기대 | 결과 |
|---|---|---|
| `confirmed + earned_at 6s 전` | `finished` | ✓ |
| `confirmed + earned_at 4s 전` | `in_progress` | ✓ |
| `skipped + 6s 전` | `finished` | ✓ |
| `skipped + 4s 전` | `in_progress` | ✓ |
| `entering + 60분 경과` | `in_progress` (Rule 7) | ✓ |
| 같은 snapshot 2시점 derive | 2s→in_progress / 12s→finished | ✓ |
| `occupant=null` → `payment_locked` | `false` | ✓ |
| `in_progress + 다른 order` | `true` | ✓ |
| `in_progress + 신 cart 없음` | `true` | ✓ |
| **`finished + 다른 order` [핵심 flip]** | `false` | ✓ |
| `finished + 신 cart 없음` | `false` | ✓ |
| `in_progress + 자기 order` | `false` | ✓ |
| `findCdOccupant([A finished, B empty])` → A | 유지 | ✓ |
| 같은 배치 `derivePaymentLocked` | `false` (Rule 4) | ✓ |
| A 4s in_progress + B empty | `true` | ✓ |

### 통합 — `integration-tests/pos/cd-occupancy-server.spec.ts` (12/12 PASS)

| 케이스 | 결과 |
|---|---|
| A1~F (기존) | ✓ |
| **G1** finished(A 6s) + paid phone_entry_open(B) → cd_occupant.state='finished' + payment_locked=false (Rule 4) | ✓ |
| G2 in_progress(A 2s) + paid phone_entry_open(B) → payment_locked=true (Rule 3) | ✓ |
| G3 entering + 60분 경과 → cd_occupancy_state='in_progress' (Rule 7) | ✓ |

main `76ad49c9` 에서 G1 은 **red** 로 확인 (`expected false, received true`). 수정 후 초록.

## 기존 손님 화면 e2e 회귀 없음 (REQ 3)

로컬 Postgres 상 CD 관련 통합 테스트 12/12 PASS:

- cd-full-flow · cd-parallel-pay · cd-pos-screen-sync
- cd-pos-sync-m0-1129-c-race · cd-pos-sync-v3
- cd-pos-sync-v4 · cd-pos-sync-v4-next-customer · cd-pos-sync-v4-pos-chip-skipped
- cd-occupancy-server · cd-phone-partial · cd-snapshot-skip
- short-order-num · checkout-handover-smoke 등 (helpers 공유)

## fork#312 case1→case2 10초 뒤 Payment 잠김 설명 (REQ 4)

`deriveCdOccupancy` 자체는 5초 경과를 요청 시점에 올바르게 `finished` 로 돌려준다 (저장된
bit 없이 매번 재계산). 그럼에도 Payment 버튼이 잠긴 관찰은, 라우트가 `payment_locked`
플래그를 `Boolean(occupant) || order_id mismatch` 로 세팅했기 때문이다. case1 의 paid
스냅샷은 5초 경과 뒤 `finished` 지만 `findCdOccupant` 는 여전히 `cd_occupant` 로 돌려준다
(아직 명시 `cd_released_at` 미세팅 · `hasAnyActiveWithItems` 도 case2 카트에 상품이 1건
이상 들어오기 전까지는 false). 이 때 pickBestSnapshot 이 다른 snapshot (예: case2 가
QRIS 결제를 바로 완료한 paid B) 를 승격하면 `snapshot.order_id !== occupant.order_id` 가
돼 옛 라우트가 `payment_locked=true` 를 돌려 POS 가 10초 뒤에도 Payment 버튼을 잠근 채
유지했다. 수정 후: `derivePaymentLocked` 는 `in_progress` 에만 true 를 돌려주므로
`finished` occupant 는 자동 해제 (Rule 4) — 타이머 없이 요청 시점에 "끝남" 이 계산되는
설계와 일치.

Kyu 14:25 실기 (M0-1129-H) 의 "서버 자동 넘김" 은 `shouldAutoReleaseFinishedOccupant` 가
`hasAnyActiveWithItems` 를 요구하므로 case2 카트에 상품이 담기기 전까진 case1 을 감추지
못한다 — 그 점을 보완하는 서버 쪽 레이어가 이번 payment_locked 좁힘.

## PR

- #503 https://github.com/CuriocityDevAi/storeport/pull/503
- branch: `feat/M0-1129-K-cd-occupancy-finished`
- 커밋: `6b893b4` (fix(cd): M0-1129-K — finished occupant 은 payment_locked 자동 해제 (Rule 4))
- 머지 금지 (task 지시)

## PR 체크 결과

| 잡 | 결과 | 시간 | 분류 |
|---|---|---|---|
| markers-and-forbidden | pass | 26s | — |
| route | pass | 17s | — |
| changes-filter | pass | 18s | — |
| check | pass | 32s | — |
| heavy-mac | pass | 15m34s | — (전체 단위·통합) |
| heavy-cloud | skipping | 0s | — (unchanged 패키지) |
| fork e2e-cd-pos 트리거 | pass | 13s | — (fork 리포 실행 비동기) |

전체 잡 통과 · 실패 없음.

## 로컬 로그

### 단위 (`pnpm test` in `apps/commerce-core`)
```
Test Suites: 78 passed, 78 total
Tests:       942 passed, 942 total
Snapshots:   18 passed, 18 total
```
(베이스 927 + 신규 15)

### 통합 (`bash scripts/it.sh cd-occupancy-server`)
```
PASS integration-tests/pos/cd-occupancy-server.spec.ts (14.689 s)
  M0-1129-F · 손님 화면 점유 규칙 서버 상태 모델 (P1)
    ✓ A1 · in_progress 중 request-cd-release ... (517 ms)
    ✓ A2 · finished (confirmed + 5s 경과) 상태에서 request-cd-release → 즉시 'released' (865 ms)
    ...
    ✓ G1 · finished occupant (A) + phone_entry_open paid (B) → payment_locked=false (Rule 4) (428 ms)
    ✓ G2 · in_progress occupant (A confirmed 4s 창 안) → payment_locked=true (Rule 3) (423 ms)
    ✓ G3 · entering + 60분 경과 → in_progress (Rule 7) (391 ms)
    ✓ F · request-cd-release (in_progress) → 5초 경계 넘으면 폴링이 released 로 자동 승격 (462 ms)

Test Suites: 1 passed, 1 total
Tests:       12 passed, 12 total
```

### 통합 (전체 CD-* `bash scripts/it.sh cd-`)
```
pos-integration 결과 — 통과: 12 / 12
```

### 타입
```
> commerce-core@0.0.1 typecheck
> tsc --noEmit
```
(0 에러)

## 보존 요소 (확인)

- #495 · #497 점유 규칙 (자동 시간 초과 없음 · 20초 타이머 삭제 · 이어쓰기 · 내부 ID 미노출) — 변경 없음
- #498 "Order #N" 줄 — 변경 없음
- #499 markSnapshotPaid receipt 머지 (적립 표시) — 변경 없음
- 포인트 정책 — 변경 없음
- 운영 환경 변수 (`CD_OCCUPANCY_PAYMENT_GUARD` 등) — 변경 없음 (Kyu 몫)
- `apps/customer-display` 화면 코드 — 미수정
- fork 리포 — 미수정

## 기술 선택지

채택: **pure helper `derivePaymentLocked` 로 추출 + 라우트에서 사용** · 이유 3줄:
- (1) tenders 라우트의 CD_OCCUPANCY_PAYMENT_GUARD 가드가 이미 같은 `in_progress + order_id
  mismatch` 식을 사용 — 서버 2곳의 "잠금 판정" 을 한 helper 로 묶어 어긋남 방지.
- (2) 라우트 인라인 식만 바꾸면 테스트 가능성 낮음 (route 통합 테스트 필요) — helper 로
  빼면 유닛 레벨에서 cheap 하게 전수 검증 가능.
- (3) 응답 모양/API 계약은 그대로 — POS/CD 클라이언트 영향 없음.
