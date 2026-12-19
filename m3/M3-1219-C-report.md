M3-1219-C · relay #361 · head 2dce6b7de3cbdb10c686abc9d3faf03a12c71efa · 비상 청소 없앰 · 도는 잡 중 지움 0 · CI 3/3 초록

**쉬운 말 결론**
1. iMac 은 이제 시험이 하나라도 돌고 있으면 임시 파일을 절대 안 지운다. 오래 밀려도, 자리가 모자라도 마찬가지다.
2. 대신 72시간 넘게 못 치웠거나 남은 자리가 15GB 아래면 iMac 상태 보고가 "정상"이 아니게 바뀐다. 다만 **tower 화면에는 아직 안 보인다**. tower 가 그 칸을 읽지 않기 때문이다.
3. 머지만으로는 iMac 에 안 들어간다. 머지 뒤 iMac 에서 pull 을 한 번 해야 한다.

막힌 것: 없음. 다시 리뷰받으면 된다(R0).

## 오케가 정할 것
- **tower 에 경고 띄우기**: 티켓은 "tower 가 이미 읽는 칸"을 전제로 했지만 사실과 다르다. tower 는 `imac.json` 에서 `ts` · `listener_count` · `runners.current` 만 읽는다(`scripts/watch/gh-truth.mjs` `judgeImacCi` · `scripts/tower.mjs` `computeImacHbAlerts`). 지금 경고가 보이는 곳은 `status/ci-box/imac.json` 과 heartbeat 커밋 제목(`health=warn`)뿐이다.
- 권장: `computeImacHbAlerts` 에 "health 가 ok 가 아니면 reasons 를 경보로" 를 더하는 작은 티켓. 범위(`scripts/ci-box/**`) 밖이라 이번에 고치지 않았다.

## 바뀐 것
| 파일 | 내용 |
|---|---|
| `scripts/ci-box/cleanup-tmp.sh` | 비상 청소와 골라내기(`in_use` · `lsof` · 72시간/15GB 예외) 삭제. `ps` 빈 출력 · Worker 로그 읽기 실패도 "잡 있음"으로 봄 |
| `scripts/ci-box/health.sh` | 72시간 넘게 못 치우면 `warn` · `tmp_cleanup_overdue_<시간>h_gt_72` |
| `scripts/test/ci-box-cleanup-tmp.test.sh` | 시험 34 → 55개 |

- 15GB 미만은 `health.sh` 에 원래 있던 판정(`bad` · `root_disk_<GB>gb_lt_15`)을 그대로 쓰고 시험만 더했다.
- `health.sh` 는 #361 에 없던 파일이다. health 값을 정하는 곳이 여기뿐이라 더했고, `scripts/ci-box/**` 안이다.
- origin/main 을 합쳤다. 충돌 없음 · 헌장 합계 41 = main 41 (CI 로그).
- 리뷰 blocker 1 해결 · nit 1(`lsof` 이름) · nit 2(`ps` 빈 출력) 해결. nit 3 은 리포트 근거에 대한 지적이라 코드 변경 없음. nit 4(relay CI 가 이 bash 시험을 안 돌림)는 그대로다.

## 선택지
- A `cleanup-tmp.sh` 출력에 경고 칸을 더함 / B `health.sh` 가 청소 도장 파일을 직접 읽어 판정
- 채택: B
- 이유: 청소 스크립트가 중간에 죽거나 폴더를 못 찾아도 경고가 나온다.

## 실행한 명령 (로컬 · macOS bash 3.2)
| 명령 | 결과 |
|---|---|
| `/bin/bash -n` (세 파일) | 종료 0 |
| `/bin/bash scripts/test/ci-box-cleanup-tmp.test.sh` | PASS 55 · FAIL 0 · 종료 0 |
| 같은 시험을 #361 첫 판에 (가짜 `df` 단위만 맞춤) | PASS 27 · FAIL 28 · 종료 1 |
| 같은 시험을 main 판에 (같은 조건) | PASS 12 · FAIL 43 · 종료 1 |
| `ci-box-health.test.sh` (임시 HOME · 가짜 `getconf` 로 격리) | PASS 47 · FAIL 0 · 종료 0 |
| `node --test scripts/__tests__/ci-box-find-node.test.mjs` | 6/6 · 종료 0 |
| `gh pr checks 361` (head 2dce6b7de) | charter · dup-gate · sim-unit 초록 |

- 도는 잡 + 5가지 조건(73시간 · 14GB · 500시간+1GB · 기록 없음+14GB · 첫 시도 뒤 73시간) × `--force` 유무 → 지운 것 0
- 청소 중 잡 시작 → 거기서 멈춤 · 도장 그대로
- 잡 없음 → 지움 · 잡 없음 + 73시간 → 치우고 다시 `ok`

## iMac 에 들어가는 길 (코드로만 확인 · 접속 안 함)
- plist `~/Library/LaunchAgents/dev.curiocity.ci-box-health.plist` → 5분마다 `<폴더>/health.sh` → 옆의 `cleanup-tmp.sh`
- `<폴더>` 는 설치할 때 자리로 굳는다. 문서대로면 `~/projects/curiocity-relay-heartbeat/scripts/ci-box`
- 스스로 최신으로 맞추지 않는다. 매번 main 으로 맞추는 것은 상태 push 용 `~/.ci-box-relay` 뿐이다.
- **미검증**: iMac 의 실제 plist 경로 · 현재 커밋 · 실기 동작

머지 뒤 iMac 에서 한 번:
```
grep health.sh ~/Library/LaunchAgents/dev.curiocity.ci-box-health.plist
git -C ~/projects/curiocity-relay-heartbeat pull --ff-only
```

## 이연 순증감
- **+1** = 새로 미룬 것 1 (tower 에 health 경고 표시) − 끝낸 미룬 것 0
- 이미 있던 이연 유지: iMac plist 경로 · 커밋 확인 (R0-1219-A)
- 새 PR 0 · 실채널 쓰기 0 · iMac 접속 0
