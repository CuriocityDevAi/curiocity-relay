M0-1223-A · 판정 (가) · 재실행 빨강 · PR #754

- **무엇이 실패했나**: careagent-brain `trial-batch.test.ts` 의 "가짜로 시작한 묶음은 도중에 스위치를 켜도 가짜로 끝난다" 한 건. 1911개 중 1910개는 통과했습니다.
- **왜**: 이 시험은 시간을 따로 적지 않아 기본 5초를 씁니다. 맥북에서 이번에 5.06초와 5.02초가 걸렸습니다.
- **무엇을 했나**: CI 에서만 기본 시간 제한을 30초로 늘린 PR #754 를 열었습니다(머지 안 함). 재실행이 빨강인 것은 main 에 아직 이 수정이 없어서입니다. **#754 를 머지하기 전까지 main 은 다시 빨강이 될 수 있습니다.**

## 비교

| run | 러너 | 시작(WIB) | 결과 | 실패 단계 · 첫 줄 |
|---|---|---|---|---|
| 51207114396 1차 | Youngkyus-MacBook-Pro-M1 | 12-23 07:21 | 빨강 | careagent-brain · `Test timed out in 5000ms` (5057ms) |
| 51207114396 2차(재실행) | Youngkyus-MacBook-Pro-M1 | 12-23 11:51 | 빨강 | 같은 시험 (5019ms) |
| 51044217454 (같은 커밋 584ba69) | ci-box-storeport-heavy-imac | 12-22 18:21 | 초록 | 같은 시험 2207ms |
| 50859381339 (job 156981126376) | Youngkyus-MacBook-Pro-M1 | 12-22 00:41 | 실패(run 은 cancelled) | `The self-hosted runner lost communication with the server` |
| PR #754 (job 158310391597) | curiocity-mac-light | 12-23 11:53 | 초록 | 같은 시험 4718ms · 1911 통과 |

**원장 정정**: 12-21 밤 맥북 실패는 이번과 같은 증상이 아닙니다. 러너와 서버의 연결이 끊긴 것입니다. 로그는 `log not found` 라 더 확인하지 못했습니다.

## 판정 근거
같은 시험의 최근 CI 소요 시간입니다.
- iMac(heavy · light): 1765~2810ms
- curiocity-mac-light: 3423~4718ms
- 맥북: 3681ms(통과) · 5019ms · 5057ms

느린 러너일수록 5초에 가깝습니다. 그래서 (가)로 판정했습니다. 시험에 시간 지정이 없는 것도 한 원인이지만, 시험 본문은 고치지 않았습니다. 맥북이 왜 더 느린지(부하 · 남은 프로세스 · 디스크)는 **미검증**입니다. 이번 작업을 한 기계(AIR-M1)는 그 러너가 아닙니다.

## 무엇이 run 을 띄웠나
`light-cloud-fallback` 의 schedule 실행(00:20:28Z)이 `route-heavy.sh --main-watch` 로 ci.yml 을 `workflow_dispatch` 했습니다.

로그: `main heavy 억지 실행 (M0-1217-QA): main ef13b6e 에 heavy 초록 없음 · 4324m 지남 (> 6시간)`

**별도 문제(고치지 않음)**: `ef13b6e` 는 12-20 커밋입니다. 당시 main 최신은 heavy 초록이 있는 584ba69 였으므로 이 억지 실행은 필요 없었던 것으로 보입니다. 감시가 `ci.yml` run 목록의 첫 항목을 최신으로 보는데, 왜 옛 커밋이 첫 항목이었는지는 **미검증**입니다. 따로 티켓을 낼 만합니다.

## 수정
`.github/actions/heavy-steps/action.yml` 한 곳:
`pnpm --filter @storeport/careagent-brain exec vitest run --testTimeout=30000`
- 선택지: CI 시간 제한 / iMac 전용 배차 / 시험에 시간 적기
- 채택: CI 시간 제한. 배차를 줄이지 않고 제품 시험을 건드리지 않습니다.
- 시험에 직접 적은 시간은 그대로 적용되고, 로컬 `pnpm test` 는 5초 그대로입니다.

## 명령과 종료 코드

| 명령 | 결과 |
|---|---|
| `gh run view 51207114396 --log-failed` | 로그 959줄 받음 |
| `gh run view 50859381339 --job 156981126376 --log` | 1 (`log not found`) |
| `gh run rerun 51207114396 --failed` | 0 (결과는 빨강) |
| `pnpm --filter @storeport/careagent-brain test --testTimeout=30000` | 실패 (`Unknown option`). 그래서 `exec vitest run` 으로 씀 |
| 로컬 `exec vitest run --testTimeout=30000 tests/trial-batch.test.ts` | 18 통과 |
| 같은 명령 `--testTimeout=1` | 9 실패 (값이 적용되는 것 확인) |
| `node --test .github/scripts/careagent-filter.test.mjs` | 4 통과 · 0 |
| `pnpm run check:pr` | PASS=5 FAIL=0 |
| `git commit` · `git push -u origin M0-1223-A` · `gh pr create` | 성공 |

## 남은 확인
- PR #754: `heavy-mac-cd` 초록. 리포트 작성 시점에 `heavy-mac-pos-shard (1)·(2)` 는 진행 중입니다.
- **미검증**: 수정 후 맥북에서의 초록. PR 의 heavy-mac-cd 는 curiocity-mac-light 에서 돌았습니다. 머지 뒤 맥북에서 도는 main run 을 확인해야 하며 PR 본문에 적었습니다.

이연 순증감: 0 (원장에 추가·삭제 없음)
