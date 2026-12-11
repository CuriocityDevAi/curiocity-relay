M1-1211-F · nvm node 탐색 · 테스트 6/6 · PR #236

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/236 (미머지)

## 한 일
- health.sh 에 `find_node` 추가: PATH → /opt/homebrew → /usr/local → nvm(가장 높은 버전)
- 못 찾을 때 로그에 "nvm 경로도 확인함" 포함
- REQ 2: health.sh 의 node 호출부는 peer_watch_air 하나. peer-watch-install.sh 는 Air 전용이고 plist 도 /opt/homebrew/bin/node 고정이라 수정하지 않음

## 미검증
- iMac 실기 동작 (SSH 금지)
- iMac 의 node 20 으로 peer-watch.mjs 실행 (이 머신 node 는 v26)
- iMac launchd 가 어느 경로의 health.sh 를 실행하는지. ~/.ci-box-relay 안의 것이면 머지 후 자동 반영, 다른 clone 이면 그 clone 갱신 필요

## 머지 후 확인 (iMac)
- `grep peer-watch ~/Library/Logs/ci-box-health.log | tail -2` → "node 없음" 대신 결과 줄
- 옛 문구가 계속 나오면: `grep health.sh ~/Library/LaunchAgents/dev.curiocity.ci-box-health.plist`

## 이연 순증감
- 0 (새 이연 없음 · 위 iMac 확인은 #233 설치 확인에 포함)

## 테스트 로그
`node --test scripts/__tests__/ci-box-find-node.test.mjs` · `bash -n scripts/ci-box/health.sh` 통과
```
✔ nvm 에만 node 가 있으면 선택 (10.082167ms)
✔ 두 버전이면 높은 쪽 (문자열이 아닌 숫자 비교) (17.6435ms)
✔ 기존 후보가 nvm 보다 우선 (6.146708ms)
✔ 어디에도 없으면 실패 (7.487959ms)
✔ peer_watch_air: nvm node 로 실행하고 결과 줄을 남김 (68.759083ms)
✔ peer_watch_air: 못 찾으면 nvm 확인 문구 로그 (9.281375ms)
ℹ tests 6
ℹ suites 0
ℹ pass 6
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 177.664958
```
