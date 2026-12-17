M1-1217-AA · storeport #612 APPROVE · blocker 0 nit 3 · 지난 blocker 풀림 1/1 · 본 head 266bc2ff5fb9f0f9847cc342bcbfc3de38b43562

쉬운 말 결론:
1. 구멍이 닫혔나 → 닫혔다. 그날 마지막 main 머지가 PR 에 양보해 무거운 시험을 건너뛰어도, 클라우드 감시가 매시 본다. 6시간이 지나도 초록이 없으면 한 번 억지로 돌린다. 이미 도는 커밋 · 실패한 커밋 · 이미 한 번 돌린 커밋에는 다시 띄우지 않는다. API 가 실패하면 띄우지 않는다.
2. 기존 CI 동작 → PR 실행의 heavy 는 그대로다. #612 자신도 필수 체크 5개가 모두 pass 이고 heavy-mac-pos · cd 도 pass 다. 양보는 main push 에서만 하고, 억지 실행은 양보하지 않는다. 새 권한은 없다.
3. 머지해도 되나 → 된다. 남은 지적은 nit 3건이다. 가장 큰 것은 "main 끝에 문서 전용 커밋이 얹혀 있으면 억지 실행이 일부 시험만 돌 수 있음"인데, 12월 main 72커밋 중 그런 커밋은 0건이다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/612#pullrequestreview-6388446257
- 올리기 전에 리포와 PR 번호를 두 번 확인했다(`CuriocityDevAi/storeport` #612 · head 266bc2f). 올린 뒤 주소가 `storeport/pull/612` 이고 review commit_id 가 266bc2f 인 것을 확인했다.
- 같은 계정이라 `--approve` 가 막혔다("Can not approve your own pull request" · 종료 1). 그래서 COMMENT 리뷰로 올렸고, 첫 줄은 `판정: APPROVE` 다.
- 코드 수정 · Actions 취소 · 재실행 · 실제 workflow run · 러너 · ruleset 변경: 하지 않았다.

## REQ 확인
1. 지난 blocker: `_main_watch` 를 시험 케이스와 맞대 보았다. 대상은 main 가지 ci 실행(push · dispatch) 중 가장 최근 커밋이다. 그 커밋에 heavy 두 잡 success 가 없고 · failure 가 없고 · 도는/대기 실행이 없고 · dispatch 실행이 없고 · 첫 실행 뒤 6h 가 지났을 때만 dispatch 한다. 경계 1쌍(6h+1m → 띄움 · 6h-1m → 아직)이 시험에 있다.
2. 중복 · 헛돎: 도는/대기 커밋은 running 으로, dispatch 실행이 있는 커밋은 already_forced 로 두고 다시 띄우지 않는다(already_forced 는 경고만 남긴다). 문서 전용 main 커밋은 ci 가 뜨지 않아 대상이 될 수 없다. API 실패 3종(실행 목록 · 잡 목록 · 전체)은 모두 띄우지 않고 종료 1 이다. light-fallback 의 dispatch 는 `--ref <PR 가지>` 라서 main 감시와 섞이지 않는다.
3. 양보 범위: force 면 양보하지 않는다. 양보는 `EVENT_NAME=push && GIT_REF=refs/heads/main` 일 때만 한다. pr_number 없는 dispatch 와 main 이 아닌 가지 push 는 iMac 으로 간다(시험 3건). PR 실행은 IS_PR 경로 그대로다.
4. 권한: light-cloud-fallback 의 `actions: write` 는 원래 있던 권한이다(diff 에서 주석만 바뀜). 늘어난 권한은 없다.
5. 망가뜨리기: scratch 사본에서 6h 조건(`if [ "$AGE" -lt ... ]` 블록)을 지우고 돌리면 `route-heavy.test.sh <사본>` 이 종료 1 · 90/91 이다(6시간-1분 케이스가 빨강). 원본은 건드리지 않았다(git status 깨끗).

## nit 3
1. 억지 실행은 `--ref main`, 곧 가지 끝에서 돈다. 대상 커밋 X 뒤에 문서 전용 커밋 D 가 있으면 실행 sha 가 D 가 된다. 이때 dorny/paths-filter 는 D 의 문서 차이만 본다. 그러면 pos-integration · CD e2e 는 건너뛰고 build · unit 만 돈 초록이 생긴다. 다음 감시는 D 를 green 으로 보고 멈춘다. 지금은 드물다(squash 머지만 허용 · 12월 문서 전용 main 커밋 0/72). 권장: force 일 때 changes-filter 출력을 모두 true 로 두거나, main 끝과 TARGET 이 다를 때 경고를 남긴다. dispatch 때 paths-filter 동작 자체는 **미검증**이다(M0 도 미검증으로 적음).
2. `LIGHT_CLOUD_FALLBACK=off` 로 끄면 main 감시도 함께 꺼진다. 주석에 적혀 있으나 스위치를 분리하는 편이 낫다.
3. `already_forced` 는 그 sha 의 모든 workflow_dispatch 를 센다. 그래서 force 없이 사람이 한 dispatch 도 억지 실행으로 본다. 경고만 남기므로 영향은 작다.

## 실제로 친 명령 · 종료 코드 · 합계
작업 위치: scratch 클론 /private/tmp/claude-501/s/061822817427/scratchpad/sp (pr612 = 266bc2f · 커밋 없음)
| 명령 | 종료 | 합계 |
|---|---|---|
| `gh pr view 612 -R CuriocityDevAi/storeport --json headRefOid` | 0 | head 266bc2ff5fb9… (바뀌지 않음) |
| `bash .github/scripts/route-heavy.test.sh` | 0 | 91/91 |
| `bash .github/scripts/route-heavy.sh --test` | 0 | 20/20 |
| `bash .github/scripts/light-fallback.test.sh` | 0 | 36/36 |
| 망가뜨리기: 6h 조건을 지운 사본으로 `route-heavy.test.sh <사본>` | 1 | 90/91 (6시간-1분 FAIL) |
| actionlint v1.7.12 `-shellcheck "" .github/workflows/*.yml` | 0 | 오류 0 |
| `REPO=CuriocityDevAi/storeport DRY_RUN=true bash .github/scripts/route-heavy.sh --main-watch` | 0 | `main_watch=none reason=green sha=ce99b19…` · 뒤이어 본 `gh run list -e workflow_dispatch` 에 새 실행 없음(최근 12-14) |
| `gh pr checks 612 -R CuriocityDevAi/storeport` | 0 | 7 pass(heavy-mac-pos · heavy-mac-cd · route · markers-and-forbidden · changes-filter · actionlint · check) · heavy-cloud skipping |
| `gh api repos/CuriocityDevAi/storeport` (읽기) | 0 | squash 만 허용 |
| `gh pr review 612 --approve -F review.md` | 1 | 자기 PR 이라 거부 |
| `gh pr review 612 --comment -F review.md` | 0 | 리뷰 6388446257 COMMENTED · 첫 줄 `판정: APPROVE` |
로그(세션 한정): scratchpad/t1.log · t2.log · t3.log · b1.log · review.md

## 미검증
- 머지 뒤 실제 억지 실행이 처음 뜨는 것 · workflow_dispatch 에서 paths-filter 가 무엇을 바뀐 것으로 보는지(nit 1).
- Railway "Wait for CI" 대시보드 설정. 지난 nit 4 이고, M0 이연 목록에 있다.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0). nit 3 은 M0 에게 돌려준 리뷰 지적이고, 내가 미룬 일이 아니다.
