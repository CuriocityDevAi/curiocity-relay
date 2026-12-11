M2-1212-A · N1 해소 · 권고1 · 테스트 50/50 · PR #238

- 커밋 6ee8da344 → origin M2-1211-F 푸시(PR #238 갱신) · PR 본문 차단표에 N1 행 추가
- N1-①: recover_failed.at 기준 30분(RECOVER_RETRY_MS) 지나면 횟수 리셋 후 재시도. 30분 전엔 포기 유지, 재실패 시 count 1부터(폭주 없음). --deploy-now 는 기존대로.
- N1-②: slot_checkout — fetch 실패해도 sha 가 로컬에 있으면 경고 로그 후 진행, 없으면 실패.
- 권고1: commit 에서 recover 성공은 failed(다른 sha)를 지우지 않음 → 실패 sha 재배포 안 함. deploy 성공·같은 key 만 삭제.
- 테스트: 단위 5건(R0 시나리오 · 시간 경계 · at 없음 · 권고1 2건) + 실 git 통합 2건. 전체 node --test 50/50 pass, bash -n OK.
- 로그: 마지막 실행 "tests 50 / pass 50 / fail 0"
- 참고: 통합 테스트의 "origin 제거"는 로컬 sha 가 있어 ②로 즉시 복구되므로, 30분 대기 경로(①)는 단위 테스트의 시간 주입으로 검증.
- 이연 순증감: 0 (신규 이연 없음)
- 수정 파일: scripts/sim-always-on-decide.mjs · scripts/sim-always-on.sh · scripts/__tests__/sim-always-on.test.mjs
