M3-1218-G · relay #361 · head 6fba74284 · 시험 34/34 · CI 3/3 초록

**쉬운 말 결론**
1. 이제 iMac 은 시험이 도는 동안 임시 파일 청소를 미룬다. 시험이 쓰던 폴더가 지워져 생기던 헛빨강을 막는 수정이다.
2. 72시간 넘게 못 치웠거나 남은 자리가 15GB 아래면 시험 중에도 청소하되, 시험이 쓰는 폴더는 남긴다.
3. **머지만으로는 iMac 에 안 들어갈 가능성이 높다.** 머지 뒤 iMac 에서 아래 한 줄을 실행해야 한다. 그 전까지는 같은 헛빨강이 또 날 수 있다.

막힌 것: PR 은 없음. iMac 반영은 이 티켓에서 손대지 않기로 해서 남겼다. 오케 또는 Kyu 가 머지 뒤 풀 수 있다.

```
ssh imac 'git -C ~/projects/curiocity-relay-heartbeat pull --ff-only; grep health.sh ~/Library/LaunchAgents/dev.curiocity.ci-box-health.plist'
```
plist 에 찍힌 경로가 이 폴더가 아니면, 찍힌 폴더를 pull 해야 한다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/361

## 바뀐 것
- `scripts/ci-box/cleanup-tmp.sh`
  - 도는 잡이 하나라도 있으면 건너뛰고 완료 도장을 안 찍는다(`skip_reason=job_running`). 다음 회차(5분 뒤)가 다시 시도한다. `--force` 는 날짜 제한만 무시한다.
  - 항목을 지우기 직전마다 다시 확인한다. 그 사이 잡이 시작됐으면 멈추고 도장을 안 찍는다.
  - 72시간 초과 또는 15GB 미만이면 잡이 돌아도 청소한다. 남기는 것: 시험 도구 캐시(`jest_*` 등 이름으로) · 잡 시작 뒤(최소 최근 24시간) 읽거나 쓴 파일이 든 폴더 · 열린 파일이 있는 폴더.
  - 잡 확인은 Worker 로그에 `Runner.Worker` 프로세스를 더했다. 확인에 실패하면 "잡이 있다"로 본다.
  - 문턱은 이 스크립트에 없어서 `health.sh` 의 디스크 bad 기준(15GB)과 같게 정했다.
  - 청소 기록이 없는 기기는 처음 미룬 시각을 `~/.ci-box-cleanup-tmp-deferred` 에 적고 거기서 72시간을 센다.
- `scripts/test/ci-box-cleanup-tmp.test.sh` (새 파일)

## iMac 이 새 판을 받는 길
- `health.sh` 가 매 회차 main 으로 맞추는 `~/.ci-box-relay` 는 상태를 push 하는 폴더다.
- `docs/ci-box-heartbeat.md:104-120` 의 설치 경로는 `~/projects/curiocity-relay-heartbeat` 이고, 손으로 pull 하게 되어 있다.
- 실측: 청소 기능을 처음 넣은 #72 는 11-27 11:52Z 에 머지됐는데 12:57Z heartbeat 에도 없었고 13:57Z heartbeat 에 나타났다. 5분마다 스스로 받았다면 바로 나왔어야 한다.
- 11-28 인계 기록에도 "git pull 했는지 미확인 · `tmp.current_gb` 아직 0.0(옛 코드)"라고 적혀 있고, 오늘 heartbeat 도 0.0 이다. #75 도 아직 안 들어갔을 수 있다.
- 미검증: iMac plist 의 실제 경로(iMac 에 접속하지 않음).

## 시험 (로컬 · macOS 기본 bash 3.2.57)
| 명령 | 결과 |
|---|---|
| `/bin/bash scripts/test/ci-box-cleanup-tmp.test.sh` | PASS 34 · FAIL 0 · 종료 코드 0 |
| 같은 시험을 고치기 전 판에 | PASS 13 · FAIL 21 (시험이 문제를 잡는다) |
| `/bin/bash scripts/test/ci-box-health.test.sh` (임시 HOME · 임시 청소 폴더) | PASS 47 · FAIL 0 · 종료 코드 0 |
| `node --test scripts/__tests__/ci-box-find-node.test.mjs` | 6/6 |
| `/bin/bash -n` 두 파일 | 통과 |

- 요구된 네 경우: 도는 잡 + 25시간 → 안 지움(1-1~1-5) · 잡 없음 → 지움(2-1) · 72시간 → 안전한 것만(3-1~3-6) · 사이에 시작한 잡(5-1~5-4).
- CI: charter · dup-gate · sim-unit 초록. relay CI 는 위 bash 시험들을 돌리지 않으므로 그 결과는 로컬 실행뿐이다.
- 로그: `/private/tmp/claude-501/s/573404657537/scratchpad/` 의 `new.log` · `old.log` · `health.log` (임시 위치)
- 미검증: iMac 실기 동작.

## 알아 둘 것
- 기존 `ci-box-health.test.sh` 는 그냥 돌리면 그 기기의 진짜 임시 폴더를 청소한다(`health.sh --dry-run` 도 청소는 실제로 한다). 처음에 격리 없이 시작했다가 청소 단계 전에 멈췄다. 청소 로그 0줄 · 도장 없음으로 지워진 것이 없음을 확인했고, 이후 격리해서 돌렸다. `health.sh` 와 그 시험은 이번 파일 범위 밖이라 고치지 않았다.

## 선택지
- A 쓰는 폴더만 골라 늘 청소 / B 잡이 있으면 통째로 미루고 72시간 · 15GB 때만 골라서 청소 / C 청소 시각을 새벽으로 옮김
- 채택: B
- 이유: A 는 시험 끝에 한 번만 쓰는 캐시를 놓칠 수 있고, C 는 그 시각에 잡이 돌면 재발한다.

## 이연 순증감
- **+1** = 새로 미룬 것 2 (iMac 에서 pull · `health.sh --dry-run` 이 실제로 청소하는 문제) − 끝낸 미룬 것 1 (M1-1218-F 의 `cleanup-tmp.sh` 수정)
