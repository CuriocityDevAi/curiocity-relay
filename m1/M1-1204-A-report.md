PR #539 · 실패 원인 (a) #539 변경이 테스트 기대값 깨뜨림 · CI 전체 초록 ✓

## 실패 원인 분석

- **실패 잡**: `heavy-mac-pos` / 스텝: `pos-integration` / 파일: `integration-tests/pos/cd-occupancy-server.spec.ts`
- **실패 테스트 2개**:
  - `A1 · in_progress 중 request-cd-release → state='in_progress' + cd_release_requested_at 세팅`
  - `F · request-cd-release (in_progress) → 10초 경계 넘으면 폴링이 released 로 자동 승격`
- **판정 (a)**: #539 커밋(`M1-1203-Y`)이 `requestCdReleaseForOrder`를 `in_progress`여도 즉시 `cd_released_at = now` 세팅으로 변경했으나, 통합 테스트가 구 동작(`state: 'in_progress'` + `cd_released_at = null`)을 기대함.
- main 최근 CI 3회 모두 success → 원래 깨진 건 아님.

## 수정 내용

파일: `apps/commerce-core/integration-tests/pos/cd-occupancy-server.spec.ts`

- **A1**: `state='in_progress'` + `cd_released_at = null` → `state='released'` + `cd_released_at not null`
- **F**: `state='in_progress'` 기대 → `state='released'` + 폴링 occupant null 확인으로 단순화. `updateOrderSnapshots` 호출 제거(이미 released라 불필요).
- 상단 주석 `in_progress → 세팅만` → `in_progress · finished 모두 즉시 released (M1-1203-Y)` 갱신.

서비스/라우트 로직 변경 없음.

## 커밋

`2682d7e1` test(cd): M1-1204-A — cd-occupancy-server A1·F 케이스 즉시 released 동작으로 갱신

## CI 결과 (run 47261026795)

```
heavy-mac-pos   pass  16m13s
heavy-mac-cd    pass   1m40s
heavy-cloud     skipping
changes-filter  pass
check           pass
fork e2e-cd-pos pass
markers-and-forbidden pass
route           pass
```

## 실패 잡 마지막 30줄 (구 run 47147141228 · pos-integration)

```
FAIL integration-tests/pos/cd-occupancy-server.spec.ts (14.721 s)
  ✕ A1 · in_progress 중 request-cd-release → state='in_progress' + cd_release_requested_at 세팅 (593 ms)
  ✕ F · request-cd-release (in_progress) → 10초 경계 넘으면 폴링이 released 로 자동 승격 (354 ms)
Test Suites: 1 failed, 1 total
Tests:       2 failed, 13 passed, 15 total
[ "failure" = "failure" ] && FAILED="$FAILED pos-integration"
::error title=pos-integration::heavy step failed
Process completed with exit code 1.
```
