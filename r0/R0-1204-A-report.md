#539 · APPROVE · A1·F 기대값은 M1-1203-Y 즉시 해제 계약과 정확히 일치, 자동 해제 경로 미변경 확인

## 검토 대상
- PR #539 `feat/m1-1203-y-fork-cd-release`
- 파일: `apps/commerce-core/integration-tests/pos/cd-occupancy-server.spec.ts`
- 커밋: 2682d7e1 (M1-1204-A · 테스트 기대값 갱신)

## A1 기대값

| | 구 | 신 |
|---|---|---|
| state | `'in_progress'` | `'released'` |
| cd_release_requested_at | not null | (제거) |
| cd_released_at | null | not null |

서비스 변경(`requestCdReleaseForOrder`: `occ.state === 'finished'` 조건 제거 → 항상 즉시 `cd_released_at` 세팅)과 정확히 일치. 테스트 약화 없음.

## F 기대값

구 F 테스트: explicit request → `state='in_progress'` 확인 → 11s 시간 조작 → `finalizeReleaseRequestsForRegister` 폴링 → released.
신 F 테스트: explicit request → `state='released'` 즉시 확인 → 폴링 `occupant=null` 확인.

M1-1203-Y 로 explicit request가 즉시 해제되므로 "pending → 폴링 auto-promotion" 경로 자체가 사라졌다. 신 F는 올바른 대체이며 테스트 약화 아님.

## "결제 중 자동 해제 없음" 보존 여부

M2-1203-AC 실측이 가리키는 위험은 **explicit request 없이** `in_progress`를 auto-release하는 경로다.
PR에서 `shouldAutoReleaseFinishedOccupantNoCart`(M1-1202-E) · `shouldAutoReleaseFinishedOccupant`(M0-1129-H) 두 자동 해제 경로는 `finished` 상태 전용이며 변경 없음.
`in_progress`에서 explicit request 없이 `released`로 전환되는 코드 경로 없음 — 보존됨.

## 단위 테스트 보강

`m1-1203-y-request-cd-release-immediate.unit.spec.ts` 5개 케이스가 lifecycle 계약(in_progress + cd_released_at = now → released)을 고정함.

## 판정

지운 단언 중 여전히 지켜야 할 것 없음. GitHub PR 리뷰(COMMENT) 제출 완료.
→ **APPROVE. 오케가 머지해도 됨.**
