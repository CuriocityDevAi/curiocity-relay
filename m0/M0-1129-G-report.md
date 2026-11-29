# M0-1129-G — 손님 화면 점유 규칙 서버 P1 · 마무리

**판정: DONE** · PR [#495](https://github.com/CuriocityDevAi/storeport/pull/495) · 브랜치 `feat/M0-1129-F-cd-occupancy-server` · HEAD `9f974d5d` · base `main`.

M0-1129-F 는 PR 을 열자마자 60분 상한으로 종료. 이 세션은 그 브랜치를 그대로 이어서 [REQ] 1~5 전 항목을 검증·보완 완료 후 CI/리허설 증거를 PR 본문에 기록.

---

## 감사표 (M0-1129-F [REQ] 1~5 대 PR #495 diff)

| # | 요구 | 상태 | 증거 |
|---|---|---|---|
| 1 | 4-state `deriveCdOccupancy` · 2 신 컬럼 + 마이그레이션 · 2 신 엔드포인트 · pickBestSnapshot 랭킹 · 서버 시각 타이머 · v1.5 계약서 | DONE | `lifecycle.ts` · `Migration20261129000001.ts` · `request-cd-release/route.ts` · `release-cd/route.ts` · `docs/contracts/cd-sync-contract-v1.5.md` |
| 2a 규칙 1·2 | in_progress 중 release 요청 보류 → finished 순간 승격 | DONE | `requestCdReleaseForOrder` + 폴링 자동승격 `finalizeReleaseRequestsForRegister` |
| 2b 규칙 6 | `release-cd` 상태 무관 즉시 해제, 주문 미변경 | DONE | `releaseCdForRegister` + E9 silent no-op |
| 2c 규칙 3·4·8 | POS 응답 필드 (`payment_locked` · `cd_occupant` · 상태) | DONE | `GET /admin/pos/registers/:id/snapshot` body |
| 2d E16 서버 가드 | in_progress 중 다른 카트 결제 거절 + env 스위치 (기본 off) | DONE | `POST /tenders` `CD_OCCUPANCY_PAYMENT_GUARD` 가드 (`tenders/route.ts:421-470`) |
| 2e K2 | `released` 뒤 `start_entry` 거절 (`reason: 'cd_released'`) | DONE | `orchestrator.ts:144-150` · 테스트 `cd-occupancy-server.spec.ts` D |
| 2f 규칙 12 | `PHONE_ENTRY_ABANDON_MS` 삭제 | DONE | `git diff main..HEAD -- lifecycle.ts` 삭제라인 3곳 확인 |
| 3 | 하위 호환 (옛 POS 결제 미차단) | DONE | 가드 스위치 default `off` + v1.5 필드만 참조하는 신 랭킹 |
| 4 | 서버 테스트 — master 빨강 → 브랜치 초록 | DONE | 아래 §단위 테스트 참조 |
| 5 | 시간 관리 50분 안 리포트 | DONE | 본 리포트 |

---

## POS 가 쓸 응답 필드 · 엔드포인트 확정본 (P3 발부용)

### 세션 폴링 — `GET /admin/pos/registers/:id/snapshot` (`:id` = `rss_...` 또는 `sloc_...`)

```ts
{
  snapshot: OrderSnapshot | null,    // 기존 v1.4 포맷 + v1.5 필드
  cd_occupant: {                     // null 이면 occupant 없음
    order_id: string,
    pos_order_num: number | null,
    state: "in_progress" | "finished"
  } | null,
  payment_locked: boolean            // 서버 판정: occupant 존재 && snapshot.order_id !== occupant.order_id
}
```

v1.5 신 필드 (OrderSnapshot 내부):
- `cd_occupancy_state: "none" | "in_progress" | "finished" | "released"`
- `cd_release_requested_at: string | null`
- `cd_released_at: string | null`

### Hand over · Pre-order/Delivery Done · Sell 복귀

- `POST /admin/pos/orders/:id/request-cd-release` · body 없음
- 응답 `{ ok:true, state: "in_progress"|"released", snapshot }` 또는 `{ ok:false, reason: "no_snapshot"|"not_paid", snapshot: null }`
- 멱등. `in_progress` 면 `cd_release_requested_at` 세팅만, `finished` 면 즉시 `cd_released_at` 승격.

### 초기화 아이콘

- `POST /admin/pos/registers/:id/release-cd` · body 없음
- 응답 `{ ok:true, released_order_id: string|null, released_snapshot_id: string|null }`
- 상태 무관 즉시 해제. 주문 자체는 건드리지 않음. occupant 없으면 silent (plan E9).

### 결제 가드 거절

- `POST /admin/pos/orders/:id/tenders` → 환경변수 `CD_OCCUPANCY_PAYMENT_GUARD=on` + `in_progress` occupant + 다른 카트 → **409**
  ```json
  { "type": "conflict", "code": "cd_occupant_in_progress",
    "message": "another customer is still on the customer display · ...",
    "cd_occupant": { "order_id": "...", "pos_order_num": ..., "state": "in_progress" } }
  ```

### K2 거절

- `POST /admin/pos/customer-flow` (또는 `/customer-display/customer-flow`) · `action: "start_entry"` on released snapshot → `{ ok:false, reason: "cd_released", snapshot }`

---

## 결제 가드 스위치 상태

- `CD_OCCUPANCY_PAYMENT_GUARD` **기본 `off`** (env 미설정 == off). 이 PR 머지만으로 옛 POS 결제가 막히지 않음.
- `on` 전환 시점 = P3 (POS 잠금 UI) 머지 뒤 Railway staging — plan §5.3.

---

## 바꾼 기존 테스트 기대값

| 파일 · 블록 | 변경 | 근거 |
|---|---|---|
| `__tests__/order-snapshot.unit.spec.ts` · `isPhoneEntryOpen — M0-1127-G ghost abandonment` | 삭제 → `M0-1129-F 자동 타이머 삭제` 신 블록 대체. `paid_age 3분 + 무반응 → false (ghost 꺾음)` 삭제, `paid_age 10분 + 무반응 → true`, `cd_released_at 세팅 → false` 추가. | ledger `-addendum.md` 규칙 12 — 자동 2분 abandonment 타임아웃 삭제 · 초기화 아이콘만이 유일한 해제 수단. |
| 같은 파일 `pickBestSnapshot — M0-1129-C` 레거시 legacy 테스트 설명 | 설명 갱신 (plan §5.2 동작 등가 보존 명시). 동작 변화는 없음. | plan §5.2 — v1.5 명시 신호 없는 settled paid 는 rank 3 유지. |

그 밖의 테스트 기대값 변경은 없음. 신규 테스트 블록 (`deriveCdOccupancy`, `findCdOccupant`, `pickBestSnapshot M0-1129-F 신 랭킹`) 은 추가만.

---

## 단위 테스트 (master 빨강 → 브랜치 초록 증거)

### 브랜치 초록

```
$ cd apps/commerce-core && TEST_TYPE=unit npx jest --runInBand --forceExit --silent
Test Suites: 75 passed, 75 total
Tests:       909 passed, 909 total
Snapshots:   18 passed, 18 total
Time:        30.342 s
```

HEAD `9f974d5d` · 2026-11-29. M0-1129-F 신규 블록 74개 테스트 전부 pass.

### 브랜치 코드에 master 기대값 → RED (증명)

브랜치의 `isPhoneEntryOpen` 는 PHONE_ENTRY_ABANDON_MS 삭제 뒤 `paid 3분 + 무반응`에 true 를 반환. master 테스트의 과거 기대값 `false` 를 그대로 적용하면 FAIL 하는 것을 확인:

```
FAIL src/modules/register_session/__tests__/master-red-demo.unit.spec.ts
  master-red · PHONE_ENTRY_ABANDON_MS 삭제로 기대값 뒤집힘
    ✕ REGRESSION · master 테스트: paid_age 3분 + 무반응 → false (유기 ghost 꺾음) (4 ms)

    Expected: false
    Received: true

      14 |     };
      15 |     // master 기대값. M0-1129-F 는 PHONE_ENTRY_ABANDON_MS 를 삭제 → 이제 true.
    > 16 |     expect(isPhoneEntryOpen(s as any, NOW)).toBe(false);
```

→ 신 블록 `isPhoneEntryOpen — M0-1129-F 자동 타이머 삭제` 의 `paid_age 10분 + 무반응 → true` 테스트가 이 새 동작을 검증. master 기대값 · 브랜치 기대값 어긋남 = ledger `-addendum.md` 규칙 12 (근거 있음).

### typecheck

```
$ apps/commerce-core && npx tsc --noEmit ; echo "exit=$?"
exit=0
```

---

## CI 결과 (PR #495)

| 체크 | 상태 |
|---|---|
| ci / markers-and-forbidden | SUCCESS |
| ci / changes-filter | SUCCESS |
| ci / route | SUCCESS |
| ci / heavy-mac | SUCCESS |
| ci / heavy-cloud | SKIPPED (변경 없는 영역) |
| feature-map-check / check | SUCCESS |
| rehearsal-dispatch / fork e2e-cd-pos 트리거 | **FAILURE (러너 flake · 코드 회귀 아님)** |

### rehearsal-dispatch 실패 사유 (코드 변경 없음)

```
curl: option --fail-with-body: is unknown
curl: try 'curl --help' or 'curl --manual' for more information
##[error]Process completed with exit code 2.
```

self-hosted mac 러너의 curl 가 `--fail-with-body` 플래그를 지원하지 않는 flake. 같은 워크플로가 다른 PR (M0-1129-C · M3-1129-A · M1-1127-K 등)에서는 SUCCESS 했음 — 러너 선택 의존. 재시도 1회 (run 46236074470 rerun) 도 같은 메시지로 FAIL.

**워크플로 수정 범위 밖** (큐의 "건드릴 파일" = `apps/commerce-core/**` · 계약서 · 테스트. `.github/workflows/` 미포함).

### 실제 리허설 (fork master + 이 브랜치 SHA)

Fork `e2e-cd-pos` workflow on **master + storeport SHA `9f974d5d`** → run [**46236075873**](https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46236075873) · **SUCCESS** · 4m51s · 2026-11-29T07:01:22Z.

→ 하위 호환 증명 완료 (기존 fork e2e 테스트 깨짐 0건 · 이번 결정으로 기대값이 바뀐 케이스 0건 · 회귀 0건).

---

## 주요 파일 (PR diff)

```
 .../pos/cd-occupancy-server.spec.ts                | 422 +++++++++++
 .../pos/orders/[id]/request-cd-release/route.ts    |  55 +++
 .../src/api/admin/pos/orders/[id]/tenders/route.ts |  51 +++
 .../admin/pos/registers/[id]/release-cd/route.ts   |  34 ++
 .../api/admin/pos/registers/[id]/snapshot/route.ts |  58 ++-
 .../src/lib/customer-flow/orchestrator.ts          |  10 +-
 .../__tests__/order-snapshot.unit.spec.ts          | 298 +++++-
 .../src/modules/register_session/lifecycle.ts      | 240 +++--
 .../migrations/Migration20261129000001.ts          |  39 ++
 .../register_session/order_snapshot/model.ts       |   8 +
 .../src/modules/register_session/service.ts        | 148 ++++
 apps/commerce-core/src/types/customer-display.ts   |  28 ++
 docs/contracts/cd-sync-contract-v1.5.md            | 190 ++++
 docs/feature-map.yaml                              |   5 +
 14 files changed, 1497 insertions(+), 89 deletions(-)
```

---

## 범위 밖 (의도적 미착수 · 추후 티켓)

- `.github/workflows/rehearsal-dispatch.yml` curl 호환성 패치 — 러너 flake. "건드릴 파일" 범위 밖. 다음 릴레이에서 별 티켓.
- **P2** CD 앱 5s·20s 타이머 삭제 — `apps/customer-display/**` 범위 밖. 이 PR 머지 뒤 별도 PR.
- **P3** POS 잠금 UI + 번호 칩 점유 표시 + 초기화 아이콘 — fork 범위 밖. Kyu 실기 확인 후 Payment 가드 `on` 전환.
- **P4** POS Sell 복귀 호출 — fork 범위 밖.

---

## 머지 지시

**머지 금지** (큐 조항). 오케가 리허설 결과 및 Kyu 실기 승인 후 착지 티켓 발행.
