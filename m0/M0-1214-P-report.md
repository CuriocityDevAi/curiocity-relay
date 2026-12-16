M0-1214-P · storeport #590 · heavy-cloud 시간 초과 고침 · 채택 (나) · CI 초록

쉬운 말 결론
1. 빨강의 원인은 시험 실패가 아니라 시간이었다. 시험 파일 83개를 하나씩 돌려 클라우드에서 35분을 넘긴다.
2. 클라우드 제한을 55분으로 올렸고, 시험이 110개를 넘으면 클라우드 대신 iMac 으로 가게 했다. 한 건 최악 비용은 $0.21 → $0.33.
3. 아직 확인 안 된 것 하나: 클라우드 전체 실행이 55분 안에 끝나는지는 진행 중이라 미검증이다. 머지 전에 아래 실행 49216154261 의 heavy-cloud 결과를 봐야 한다.

## 원인 (Actions 로그 실측)
- 잡 151338706556(#588): 설치·빌드·단위시험 185초 뒤 pos-integration 시작, 2112초에 취소(80개째 시작).
- 잡 151285023835 · 151130024874: 같은 모양으로 74개째 · 71개째에서 취소.
- 잡 151260162153: 취소 없이 끝난 실행 1963초(81개 · 통합 시험 1개 실패).
- 마지막 긴 성공: 잡 139908541794 · 1443초(11-26).
- 추정: 지금 전체(pos+화면 시험)는 약 40~43분.

## 선택지 · 채택 · 이유
- (가) pos/display 분리 · (나) 제한 상향 · (다) 초과 시 iMac 재실행
- 채택 (나) 35→55분 + route-heavy.sh CLOUD_MAX_SPECS=110
- 이유: pos 만으로 32~35분이라 (가)는 효과가 없고, (다)는 클라우드 요금을 버리고 iMac 39분을 또 쓴다

## 바뀐 것
- .github/workflows/ci.yml: heavy-cloud timeout-minutes 와 주석만
- .github/scripts/route-heavy.sh: 시험 파일 수가 110 초과면 iMac 대기
- .github/scripts/route-heavy.test.sh: 시험 8개 추가
- heavy-mac-pos/cd 조건 · 문서 전용 · draft · iMac 경로 · CLOUD_DAILY_LIMIT(8)은 그대로

## 실제로 돌린 것
- bash .github/scripts/route-heavy.test.sh → 종료 0 · 43/43
- bash .github/scripts/route-heavy.sh --test → 10/10
- bash scripts/precheck.sh → PASS 5 · FAIL 0 (앱 변경이 없어 lint·typecheck·단위시험은 스킵)
- bash scripts/naming-check.sh → PASS
- PR #590 checks(12:27): heavy-mac-pos 통과 2m37s · heavy-mac-cd 통과 1m36s · actionlint 통과 · markers·route·changes-filter·check 통과. heavy-cloud 는 skip(iMac 배차)
- 클라우드 실측: gh workflow run ci.yml --ref M0-1214-P → 실행 49216154261 (임시 커밋 ae6bd20: 전 단계 강제 · 되돌림, 최종 diff 에 없음)
  - heavy-cloud 잡 151407470293 · 12:01:15 WIB 시작 · 12:27 현재 진행 중 → **미검증**
  - 확인 명령: gh run view 49216154261 --json jobs (끝나는 시각 추정 12:45 전후)
  - 이 실행의 heavy-mac-* 는 임시 커밋 때문에 skip 이다(PR 체크와 무관)
  - 통합 시험 실패가 나오면 main 쪽 시험 문제일 수 있다. 여기서 볼 것은 55분 안에 끝나는지다
  - 시간 초과(cancelled)면 이 PR 은 머지하지 말고 제한을 다시 봐야 한다

## 알아 둘 것
- 오늘 클라우드 사용: 배차 7건(WIB 0시 이후 집계) + 이번 실측 1건 = 8건. 실측은 workflow_dispatch 라 배차 집계에 안 잡혀 오늘 최대 9건이 될 수 있다.
- 지금 83개 · 상한 110개. 넘으면 클라우드 넘김이 멈추고 로그에 too_many_specs 가 남는다. 그때는 잡을 조각내야 한다.
- 상한 110 은 파일당 약 23초 실측에 기댄 어림값이다. 파일이 느려지면 상한 전에도 초과할 수 있다.
- 작업 worktree: ~/curiocity-live/storeport-wts/M0-1214-P

## 이연 순증감: +2
- 새로 미룸 2: docs/ci-heavy-job.md 비용 표(35분 · $0.21 기준) 갱신(수정 범위 밖) · 클라우드 실측 결과 확인
- 끝낸 이연 0
