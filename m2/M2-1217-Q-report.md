M2-1217-Q · 착지 · relay PR #271 · main rebase + drain-gate preflight · 새 head 2f1873f

쉬운 말 결론
1. CI 기록 줄을 지키는 고침(#271)을 먼저 머지된 "비우고 다시 뜨기"(#320) 위에 다시 얹었다. 부딪힌 2곳은 두 고침을 모두 살려 합쳤고 버전은 v8.11.14+<sha7> 이다.
2. 러너가 새 코드로 갈아타기 전 검사에 "비우는 중엔 새 일감을 안 집는가" 셀프테스트를 넣었고, 리뷰가 남긴 nit 6·7(기록 실패 때 심링크 되돌리기, 네트워크 같은 일시 실패는 다음에 다시 검사)도 고쳤다.
3. 시험과 CI가 모두 초록이다. PR #271에 "재리뷰 준비됨" 코멘트를 남겼다. 머지는 하지 않았다(R0 재리뷰를 기다림).

## 한 일
- 워크트리 `~/projects/curiocity-relay-wts/M2-1217-Q` (origin/M1-1213-V 05b8d4f 에서 detach → 로컬 가지 M2-1217-Q) · `git rebase origin/main` (origin/main = 2de9992)
- 충돌 1커밋(996364a → da1145f)에서 2곳:
  1. `RUNNER_VERSION`: #320 방식 `RUNNER_VERSION_BASE='v8.11.14'` + `computeRunnerVersion(...)` 유지
  2. preflight 목록 끝: `--selftest-selfupdate-busy-wait` 와 `--selftest-m1213v-append-keep` 둘 다 남김
- 나머지 3커밋(M1-1213-X · M1-1213-AC ×2)은 충돌 없이 얹힘
- 새 커밋 2f1873f:
  - nit 5: `--selftest-selfupdate-drain-gate` 를 preflight 목록에 넣음
  - nit 6: `selfUpdateSwapAndRecord`. pending 기록이 실패하면 심링크를 되돌리고, 되돌리기도 실패하면 pending을 다시 쓴다. `selfUpdateApply` 가 이 함수를 쓴다
  - nit 7: `isTransientPreflightFailure`. 시간 초과(`status=?`)나 네트워크 오류 문구면 sha를 기억하지 않고 blocked event도 남기지 않는다
  - `docs/hub-runner.md` 버전 줄을 v8.11.14로 맞춤
  - 시험 4개 추가: `scripts/__tests__/hub-runner-drain-restart.test.mjs`
- push: `git push --force-with-lease=M1-1213-V:05b8d4f… origin HEAD:M1-1213-V` → `+ 05b8d4f40...2f1873fd3` (exit 0)
- PR #271 본문에 "main rebase (M2-1217-Q)" 절을 넣음(쉬운 말 3줄 · 충돌 표 · 시험 표). 맨 위 "옛 러너로 되돌리는 법"은 원래 버전 표기가 없어 그대로 둠
- 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/271#issuecomment-7791323734

## 선택지 · 채택 · 이유 (nit 7)
- 선택지: (가) `lib/self-update.mjs` 의 runPreflight가 일시 실패를 표시한다 (나) 러너 파일 안에서 로그와 stderr로 판정한다
- 채택: (나)
- 이유: 파일 주인 범위가 러너 파일 한 개라서

## 실측 (모두 `HOME=$(mktemp -d)`)
| 명령 | 종료 코드 · 합계 |
|---|---|
| `node --check scripts/hub-runner-v8.11.mjs` | 0 |
| `node --test scripts/__tests__/hub-runner-drain-restart.test.mjs …timeout-job-procs… …preflight-env…` | 0 · 18/18 pass |
| `--selftest-m1213v-append-keep` | 0 |
| `--selftest-selfupdate-preflight` | 0 |
| `--selftest-selfupdate-drain-gate` | 0 |
| `--selftest-selfupdate-busy-wait` | 0 |
| preflight 전체 목록(DEFAULT_SELF_UPDATE_PREFLIGHT 37개) 하나씩, 60초 상한 | 37/37 exit 0 |
| `git merge-tree --write-tree origin/main HEAD` | 0 (충돌 없음) |
| PR CI (`gh pr checks 271 --watch`) | charter · dup-gate · sim-unit 3/3 pass |

로그 경로(scratchpad, 임시): `/private/tmp/claude-501/s/512473449433/scratchpad/node-test.log` · `/private/tmp/claude-501/s/512473449433/scratchpad/preflight-all.log` · `/private/tmp/claude-501/s/512473449433/scratchpad/checks.log`

## 안 건드린 것
러너 폴더 `~/projects/curiocity-relay` · 심링크 · launchd · 실제 relay main/status/claims 에는 아무것도 쓰지 않았다. 옛 `M1-1213-V` 워크트리(996364a, 이제 원격보다 뒤)도 건드리지 않았다.

## 이연 순증감
- 이번에 새로 미룬 것: 0
- 이번에 끝낸 미룬 것: 3 (R0-1217-NA nit 5 · 6 · 7)
- 순증감: −3
