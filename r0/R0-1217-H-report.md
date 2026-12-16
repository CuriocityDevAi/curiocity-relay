R0-1217-H · relay #317 · APPROVE · blocker 0 · nit 6 · 본 head d1bb312d71b46f26c9897d151c5f5ec1d62ddc26

쉬운 말 결론
1. 측정기: 이제 맞는 기록을 남깁니다. 이 기기가 집은 일감만 세고, 허브 로그가 없는 기기(맥북프로 등)에서는 아무 파일도 쓰지 않습니다. 기존 Air 파일 `<날짜>.jsonl` 은 모의 실행에서 한 바이트도 바뀌지 않았습니다.
2. 감시: 이제 맞는 러너(iMac ci-box 4대)를 보고, Air 에서는 헛재시작을 멈춥니다. 다만 감시는 허브 러너 안에서만 도는데 iMac 에는 허브 러너가 없습니다. 그래서 머지 뒤에는 실제로 감시가 도는 곳이 없습니다(nit 1 · 후속 결정 필요).
3. 머지 뒤 할 일: Air 에 token-meter 설치 · 맥북프로 token-meter 내리기 · 12-11~16 소급 실행 · watchdog 을 iMac 에서 어떻게 돌릴지 결정.

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/317#pullrequestreview-6381239478 (리포 `CuriocityDevAi/curiocity-relay` · #317 을 올리기 전과 올린 뒤 두 번 확인했습니다. commit_id = d1bb312d7)
- 같은 계정이라 APPROVE 가 막혀서(`Can not approve your own pull request`) COMMENT 리뷰로 올렸습니다. 본문 첫 줄은 `판정: APPROVE` 입니다.
- 중간 PR 코멘트와 리포트 뼈대 push 는 하지 않았습니다. 세션 지시("리포트는 마지막에 한 번 · 리포에 쓰지 않음")가 큐 문서보다 우선하기 때문입니다.

## 1. 러너 이름 대조
| kind | svc.sh 경로 (PR) | ci-box 폴더 규칙 | GitHub 실제 이름 | launchd 레이블 |
|---|---|---|---|---|
| mac-heavy | ~/actions-runner-ci-box-sp-heavy | sp-heavy ✓ | ci-box-storeport-heavy-imac online ✓ | actions.runner.CuriocityDevAi-storeport.ci-box-storeport-heavy-imac ✓ |
| mac-light | ~/actions-runner-ci-box-sp-light | sp-light ✓ | ci-box-storeport-light-imac online ✓ | …storeport.ci-box-storeport-light-imac ✓ |
| fork-heavy | ~/actions-runner-ci-box-fork-heavy | fork-heavy ✓ | ci-box-fork-heavy-imac online ✓ | actions.runner.CuriocityDevAi-agilo-medusa-pos-fork.ci-box-fork-heavy-imac ✓ |
| fork-light | ~/actions-runner-ci-box-fork-light | fork-light ✓ | ci-box-fork-light-imac online ✓ | …pos-fork.ci-box-fork-light-imac ✓ |
- 근거: `scripts/ci-box/lib/runner.sh` 의 `_runner_dir` 와 `_plist_label` · `health.sh:259-264` · `gh api repos/CuriocityDevAi/{storeport,agilo-medusa-pos-fork}/actions/runners`
- iMac 디스크의 실제 폴더 · plist 는 **미검증**입니다(`ssh imac` = Could not resolve hostname).

## 2. 모의 실행 (임시 사본 · 실제 launchd 와 러너는 건드리지 않음)
- watchdog `runOnce` (stuck 60분 · sleep-wake): air(설정 없음) · mbp → `skip:not-ci-device` · 호출 0 / imac + 폴더 없음 → `skip:runner-not-installed` · alert null. 스크립트 = /private/tmp/claude-501/s/068013711723/scratchpad/wd-mock.mjs (exit 0)
- token-meter:
  - 설정 없음 · 로그 없음 → 쓰지 않음
  - imac · 로그 없음 → 쓰지 않음
  - 깨진 설정 → 쓰지 않음 · exit 0
  - imac · 로그 있음 → `2026-01-15.imac.jsonl` 에 1건
  - air 파일 shasum 은 네 경우 모두 그대로(60769a80…)

## 3. 시험 합계 (실측)
| 명령 | PR head | origin/main 4c88a932d |
|---|---|---|
| `node --test scripts/test/hub-runner-gh-watchdog.test.mjs` | 37 · pass 37 · fail 0 · exit 0 | — |
| `node scripts/token-meter/extract.test.mjs` | 34 passed 0 failed · exit 0 | — |
| `node --test scripts/test/*.test.mjs` | 903 · 891 · 12 · exit 1 | 897 · 885 · 12 · exit 1 |
| `node --test scripts/__tests__/*.test.mjs` | 718 · 717 · 1 · exit 1 | 718 · 717 · 1 · exit 1 |
- 실패한 시험 이름 목록을 diff 하면 두 묶음 모두 main 과 같습니다(SAME). 리포트가 주장한 "12 · 1 main 과 동일"이 맞습니다.
- 로그: /private/tmp/claude-501/s/068013711723/scratchpad/{wd.log, tm.log, R0-1217-H-test.log, R0-1217-H-tt.log, R0-1217-H-base-test.log, R0-1217-H-base-tt.log}

## 4. hub-runner 미변경
- `git diff --quiet origin/main...HEAD -- scripts/hub-runner-v8.11.mjs` → 변경 없음
- 바뀐 파일은 7개로 리포트 목록과 같습니다.
- hub-runner 는 `runOnce` 를 부를 때 device 와 execFn 을 넘기지 않습니다(5277-5292). 그래서 device-config 판정과 폴더 존재 확인이 실제로 작동합니다.
- runner-config 에서 runner_paths 를 덮어쓰는 설정은 없습니다. diff 에서 토큰 · 키 검색 결과도 없습니다.

## nit (리뷰 본문과 같음)
1. 감시가 hub-runner tick 안에서만 도는데, iMac 에는 hub-runner 가 없습니다(`runner-status-imac` 가지가 없음). device=imac 이려면 `hubs_only` 가 필요하므로, 머지 뒤 감시는 사실상 꺼집니다. 옛 코드도 이름이 틀려 무용이었으니 후퇴는 아닙니다.
2. setup.sh 는 heavy2 까지 6대를 만들지만 감시는 4대만 봅니다(지금 등록은 4대).
3. setup.sh 의 이름 끝은 `hostname -s` 를 소문자로 바꾼 값이라, 다시 설치하면 `-imac-m1` 이 될 수 있어 `'imac'` 하드코딩과 어긋날 수 있습니다.
4. 일감이 전부 oke-cloud 인 날은 설정 없는 MBP 도 `<날짜>.jsonl` 을 씁니다(내용은 거의 같음).
5. (기존 결함) 로그에 `cwd:` 줄이 없으면 extract.mjs:64 에서 TypeError 가 납니다. 모의 실행에서 재현했습니다.
6. 리포트의 후속 1~6 에 동의합니다.

## 미검증
- iMac 실제 러너 폴더 · plist · hostname (ssh 불가)
- 맥북프로에서 token-meter 가 실제로 도는지

## 실제로 친 명령 요약
- `gh pr view 317 -R CuriocityDevAi/curiocity-relay` (head d1bb312d7 · 파일 7)
- relay worktree 2개(`~/projects/curiocity-relay-wts/R0-1217-H` = PR head, `-base` = origin/main)에서 위 시험 4종을 돌렸습니다. 끝난 뒤 worktree 는 지웠습니다.
- `gh api …/actions/runners` · `git ls-remote origin 'refs/heads/runner-status*'` · `ssh imac` (실패)
- `gh pr review 317 --approve` (거부됨) → `gh pr review 317 --comment -F review.md` (exit 0)

## 이연 순증감
- 새로 미룬 것 1 (nit 1: watchdog 을 iMac 에서 돌릴 경로 결정) − 끝낸 미룬 것 0 = **+1**
