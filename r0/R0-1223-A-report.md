R0-1223-A · storeport #754 APPROVE · blocker 0 nit 3 · 본 head 48829454419108e250ec9064f0a241345f5ae4ac

- **진짜 원인을 고쳤나**: 직접 원인(기본 5초를 조금 넘김)은 고쳤습니다. 맥북이 왜 느린지는 확인하지 못했습니다.
- **버그를 숨기지 않나**: 시험은 빠지지 않고, 실패하면 잡이 여전히 빨강이 됩니다. 타이머를 기다리며 멈춘 시험은 5초 대신 30초 뒤에 잡힙니다.
- **머지해도 되나**: 됩니다. 다만 맥북 러너에서 초록이 되는지는 머지 뒤 main run 에서 봐야 합니다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/754#pullrequestreview-6476942065 (`storeport/pull/754` 확인)
- 상태: COMMENTED · 첫 줄 `판정: APPROVE` (PR 작성자와 같은 계정이라 COMMENT 로 올림)
- head: 시작할 때와 끝날 때 같음 · PR OPEN · 머지 안 함

## [REQ] 확인
1. **바뀐 파일**: `.github/actions/heavy-steps/action.yml` 하나(+3 −1). 제품 코드 0줄.
2. **시험 집합**: `test` 스크립트는 `vitest run` 이고 설정은 같은 `vitest.config.ts`(setupFiles `tests/no-network.ts`).

   | 방식 | 파일 | 시험 | 통과 | 종료 |
   |---|---|---|---|---|
   | `pnpm --filter @storeport/careagent-brain test` | 36 | 1911 | 1911 | 0 |
   | `… exec vitest run --testTimeout=30000` | 36 | 1911 | 1911 | 0 |

   JSON 결과의 파일 · 시험 이름 · 상태 목록이 일치합니다. 이 비교의 원래 방식 쪽은 `exec vitest run`(`test` 스크립트와 같은 명령)으로 뽑았습니다.
3. **소요 시간**: 대상 시험("가짜로 시작한 묶음은…")은 로컬 1542~1641ms, PR CI 4718ms.

   로컬 상위 5개(30000 쪽):

   | 시간 | 파일 | 시험 |
   |---|---|---|
   | 63.9초 | handoff.test.ts | 번호표 손님 25명 (자기 제한 60초로 보임) |
   | 23.0초 | wrong-ai.test.ts | 쉬운 질문 두 가지라고 우겨도 (자기 제한 없음) |
   | 16.1초 | staff-call.test.ts | [ 'menu' ] 라고 우겨도 |
   | 15.5초 | manager-watch.test.ts | Postgres 무작위 대화 200건 |
   | 11.7초 | staff-call.test.ts | [ 'menu', 'price' ] 라고 우겨도 |

   - 30초에 가깝거나 넘는 시험이 있지만 이번 수정으로 새로 생긴 것은 아닙니다.
   - 자기 제한이 없는 `wrong-ai` 시험은 `--testTimeout=1000` 에서 14.1초 걸리고도 통과했습니다(종료 0). 타이머에 차례를 넘기지 않는 시험에는 시간 제한이 걸리지 않습니다.
   - CI 에서는 번호표 시험이 75.1초 걸리고도 통과했습니다.
4. **왜 빨강이 됐나**: 단계는 `continue-on-error: true` 지만 마지막 `Check step results` 가 `careagent_brain.outcome == failure` 를 모아 `heavy-verdict.sh` 가 종료 1 을 냅니다. 수정 뒤에도 같습니다(`--testTimeout=1` 종료 1 · 집계 모의 실행 종료 1).
5. **blocker**: 0.

## nit
1. PR 본문의 "멈춘 시험은 30초 뒤에 빨강" 은 타이머 · I/O 를 기다리는 경우에만 맞습니다. 동기 · 마이크로태스크 무한 반복은 잡 `timeout-minutes` 에서 걸립니다(수정 전에도 같음).
2. CI 에서 시간 미지정 시험이 5~30초로 느려지는 것은 이제 걸리지 않습니다.
3. 로컬 `pnpm test` 는 5초 그대로라 느린 맥북에서는 로컬 실패가 날 수 있습니다.

## 명령과 종료 코드 (로컬 node v26.15.0 · CI 는 node 20)

| 명령 | 종료 |
|---|---|
| `git worktree add --detach ~/projects/storeport-wts/R0-1223-A 48829454…` | 성공 |
| `pnpm install --frozen-lockfile --prefer-offline` | 성공 |
| `pnpm --filter @storeport/careagent-brain test --reporter=json --outputFile=…` | 1 (`Unknown option`, 옵션 없이 다시 돌림) |
| `pnpm --filter @storeport/careagent-brain test` | 0 |
| `… exec vitest run --testTimeout=30000` (일반 · JSON 각 1번) | 0 |
| `… exec vitest run --reporter=json --outputFile=…` | 0 |
| `… exec vitest run --testTimeout=1 tests/trial-batch.test.ts` | 1 (의도한 실패) |
| `… exec vitest run --testTimeout=1000 tests/wrong-ai.test.ts` | 0 (119 통과) |
| `pnpm --filter @storeport/careagent-brain typecheck` | 0 |
| `FAILED=" careagent-brain" bash .github/scripts/heavy-verdict.sh` | 1 (의도한 실패) |
| `gh run view -R CuriocityDevAi/storeport --job 158310391597 --log` | 0 (1911 통과 · verdict=passed) |
| `gh pr review 754 -R CuriocityDevAi/storeport --comment --body-file …` | 0 |

## 미검증
- 수정 뒤 `Youngkyus-MacBook-Pro-M1` 러너에서의 초록. PR 의 heavy-mac-cd 는 `curiocity-mac-light` 에서 돌았습니다.
- 맥북이 느린 원인.
- 리뷰 시점의 main 최신 ci run(51207114396)은 여전히 빨강입니다.

이연 순증감: 0
