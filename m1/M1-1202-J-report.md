#527 커밋 c4a5faf2 · 원인 Q3 cd_released_at 세팅 뒤 setCustomerFlow entering 이 초기화 안 함 · 둘 다 지킴 ✓ · 통합 (cd-pos-sync 3/3 · cd-occupancy 14/14 · unit 971/971) · CI 시작됨 (run 46932609786)

## 원인 판정

**파일**: `apps/commerce-core/src/modules/register_session/service.ts` `setCustomerFlow` (1368줄)

**경로**:
1. `skipSnapshot` 호출 후 `paid_at`/`skipped_at`을 60s 과거로 backdate
2. CD 폴링 → `getActiveSnapshotForRegister` → `finalizeReleaseRequestsForRegister`
3. `shouldAutoReleaseFinishedOccupantNoCart(s, now)`: `customer_flow_state='skipped'` + `skipped_at > 10s` → `deriveCdOccupancy` = `'finished'` → **`cd_released_at = now` 세팅** (Q3 발화)
4. POS "Ask again": `setCustomerFlow(id, { state: 'entering', skipped_at: null })` 호출
5. `isPhoneEntryOpen` 체크: `cd_released_at` 이 세팅된 상태 → `false` 반환 → `phone_entry_open = false` ← 버그

**Q3·Ask again 충돌 여부**: 충돌 아님. Q3 는 "10s 뒤 Welcome 복귀 보장"이고, Ask again 은 "캐셔 명시 재진입"이므로 auto-release 를 덮어쓰는 것이 올바른 의미론. 두 요구가 정면으로 부딪히지 않음.

## 수정 내용

**파일**: `apps/commerce-core/src/modules/register_session/service.ts`

```typescript
// M1-1202-J · Q3 호환 — 'entering' 전이는 POS 명시 재진입(Ask again 등)이므로
//   Q3 auto-release(cd_released_at) 를 초기화해 phone_entry_open 을 다시 연다.
if (patch.state === "entering") updates.cd_released_at = null;
```

`setCustomerFlow` 에서 `state='entering'` 전이 시 `cd_released_at=null` 추가 (3줄). 다른 파일 수정 없음.

## 테스트 결과 (로컬 · 로컬 Postgres)

| 스펙 | 결과 |
|---|---|
| `cd-pos-sync-v4-pos-chip-skipped` (실패 케이스 포함) | 3/3 ✓ |
| `cd-occupancy-server` (H·Q1, I·Q3 포함) | 14/14 ✓ |
| `cd-pos-sync-v4` | 20/20 ✓ |
| `cd-pos-sync-v3` | 3/3 ✓ |
| `cd-pos-sync-m0-1129-c-race` | 2/2 ✓ |
| unit (82 suites) | 971 passed · 1 skipped ✓ |

## CI

커밋 `c4a5faf2` → `origin/feat/M1-1202-E-thankyou-10s` push 완료.
GitHub Actions `workflow_dispatch` 로 CI 시작: https://github.com/CuriocityDevAi/storeport/actions/runs/46932609786
(`push` 이벤트 트리거 미발화 → 수동 dispatch)

## 손님 화면 앱(#528) 영향

없음. 수정이 서버 `setCustomerFlow` 에만 한정되어, CD 앱은 기존 폴링(`phone_entry_open=true` 수신 시 키패드 표시) 로직 그대로 작동.
