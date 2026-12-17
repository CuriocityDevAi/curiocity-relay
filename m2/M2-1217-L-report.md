M2-1217-L · 착지 · relay PR #320 새 head 2dfb399 · apply 예외 고착 고침 · 시험 11/11 (러너 관련 합계 49/49)

쉬운 말 결론
1. 러너가 재기동 직전 파일 쓰기에 실패하면 "멈춤"에 영원히 갇혀 모든 허브가 일감을 안 집던 구멍을 막았다 — 이제 그 경우 멈춤을 풀고 옛 코드로 계속 일한다.
2. 리뷰어가 지적한 "가드를 꺼도 초록인 시험"을 실제 동작 시험으로 바꿨고, 가드를 일부러 꺼 보니 빨강이 됐다(원복 후 초록).
3. PR #320 에 이어 커밋 · CI 3개 초록 · 머지는 안 함 — R0 재리뷰 뒤 오케가 머지하면 #311 → #271 · Fable 재시험이 이어진다.

## 한 것
- 작업 위치: `~/projects/curiocity-relay-wts/M2-1217-L` (origin/M2-1217-I df8ef56 에서 분기한 로컬 가지 M2-1217-L) → `git push origin M2-1217-L:M2-1217-I` (PR #320 가지에 이어 붙임 · 새 PR 없음).
- 커밋 `2dfb399` — 파일 2개만: `scripts/hub-runner-v8.11.mjs` · `scripts/__tests__/hub-runner-drain-restart.test.mjs`.
- blocker 1: `createSelfUpdateDrainer.settle()` 에서 `deps.apply` try/catch → `{applied:false, reason:'apply-throw'}` 와 같게 (drain=null · applied=false · publish · 로그 1줄).
- nit 1: tick 가드를 `selfUpdateDrainGate(hub)` 로 묶고 러너 셀프테스트 `--selftest-selfupdate-drain-gate` (실제 전역 판정기 · isSelfUpdateDraining) 추가 · 시험 파일에서 spawn.
- nit 2: preflight 실패 sha 는 같은 sha 동안 preflight 재실행 안 함 (판정기 메모리 · `preflight-blocked-sha`).
  - 선택지 A 판정기 메모리 / B blocked-sha 파일 / C 둘 다 → A 채택: 단위 시험으로 판정 가능 · 롤백 루프가드 파일 뜻을 섞지 않음 · preflight 실패는 재기동을 안 일으켜 B 이득 작음.
- PR #320 본문에 "리뷰 고침 (M2-1217-L)" 절 추가 (맨 위 "옛 러너로 되돌리는 법" 그대로).
- 실제 러너 재기동 · launchctl 없음. 모든 실행 HOME=mktemp.

## 실측 (명령 · 종료 코드 · 합계)
| 명령 | exit | 합계 |
|---|---|---|
| (고치기 전) `node --test scripts/__tests__/hub-runner-drain-restart.test.mjs` | 1 | 9 중 8 pass · 1 fail (`Got unwanted exception: EACCES writePending`) |
| (고치기 전) 재현 스크립트 `HOME=<임시> node repro.mjs` | 0 | `tick threw: EACCES` · `1h {"action":"applied"} isDraining= true` · `2h` 동일 |
| (망가뜨리기 a2 · scratch · 원복) 같은 시험 | 1 | 10 중 9 pass · 1 fail (`FAIL · 비우는 중 pickNext 도달 · picked=m2,m3`) |
| `node --test scripts/__tests__/hub-runner-drain-restart.test.mjs` | 0 | 11/11 |
| `node --test scripts/__tests__/hub-runner-guards.test.mjs` | 0 | 29/29 |
| `node --test scripts/__tests__/hub-runner-preflight-env.test.mjs` | 0 | 1/1 |
| `node --test scripts/__tests__/hub-runner-sim-procs-cleanup.test.mjs` | 0 | 5/5 |
| `node --test scripts/__tests__/hub-runner-symlink-main.test.mjs` | 0 | 3/3 |
| `node --check scripts/hub-runner-v8.11.mjs` | 0 | — |
| `HOME=<임시> node scripts/hub-runner-v8.11.mjs --selftest-selfupdate-preflight` | 0 | OK |
| `HOME=<임시> node scripts/hub-runner-v8.11.mjs --selftest-selfupdate-drain-gate` | 0 | OK |
| `HOME=<임시> node scripts/hub-runner-v8.11.mjs --selftest-selfupdate-busy-wait` | 0 | OK |
| PR CI (head 2dfb399 · run 49931379561/49931379545) | — | charter pass · dup-gate pass · sim-unit pass |

## 겹침 표 (새 head 2dfb399 · `git merge-tree --write-tree`)
| 짝 | 상대 head | rc | 충돌 |
|---|---|---|---|
| #320 + #311 (M2-1217-A-b) | 091ec53 | 0 | 없음 |
| #320 + #271 (M1-1213-V) | 05b8d4f | 1 | 2곳 그대로 (`RUNNER_VERSION` 줄 · `--selftest-selfupdate-busy-wait` 목록 끝) — 이번 고침으로 안 늘어남 |
| #311 + #271 | — | 0 | 없음 |

## 남긴 것 (PR 본문에 1줄씩)
- nit 3 runTimeoutMs 첫 생성 값 고정 · nit 4 강제 timeout 경로 sim-procs 정리 미호출(#311 뒤) · nit 5 강제 timeout 뒤 같은 id claim 중복 가능(창 짧음).
- 관찰: apply 가 계속 실패하는 환경이면 10분마다 감지 → 비우기 → apply 실패 → 해제 반복 (멈추진 않음).

## 이연 순증감
- 새로 미룸 4 (nit 3 · nit 4 · nit 5 · apply 반복 실패 관찰) − 끝낸 미룸 0 (blocker 1 · nit 1 · nit 2 는 리뷰에서 새로 나와 이번에 끝냄 · 기존 이연 항목 아님) = **+4**.
