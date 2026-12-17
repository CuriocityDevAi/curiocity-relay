M1-1217-Y · storeport #612 CHANGES · blocker 1 nit 4 · route 시험 17/17 · 본 head 2a23c2e16c437f37c1ebbdfe0fa1f3d67984a833

쉬운 말 결론:
1. PR 시험이 빠지지 않나 → 안 빠진다. PR 실행에서는 건너뜀 표시가 늘 꺼져 있다. 필수 체크 5개는 그대로 돌고 #612 자신도 heavy 2개가 pass 다.
2. main 이 오래 검증 없이 남지 않나 → **남을 수 있다(blocker)**. 12시간 안전판은 다음 main push 가 와야만 확인된다. 그날 마지막 머지가 건너뛰어지면 그 main HEAD 는 밤 · 주말 내내 무거운 시험을 한 번도 받지 않고, 경보도 울리지 않는다.
3. 머지해도 되나 → 아직 아니다. 주기 잡이 "건너뛴 main HEAD 를 N시간 뒤 다시 띄움(force_main_heavy)"을 넣으면 APPROVE 할 수 있다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/612#pullrequestreview-6387629547 (리포 · PR 번호 두 번 확인 · `storeport/pull/612` 확인)
- 같은 계정이라 REQUEST_CHANGES 가 막혔다("Can not request changes on your own pull request") → COMMENT 리뷰로 올렸고, 첫 줄은 `판정: CHANGES` 다.
- 코드 수정 · Actions 취소 · 재실행 · 러너 · ruleset 변경: 없음.

## Blocker 1
- `MAIN_GREEN_MAX_AGE_H=12` 는 route(main push) 안에서만 확인된다. 시간이 지났다고 스스로 다시 도는 장치가 없다. 그래서 마지막 main 커밋이 건너뛰어지고 그 뒤 push 가 없으면, 그 HEAD 는 main heavy 를 기한 없이 받지 않는다.
- PR 본문 §2 (b) "양보받은 PR heavy 가 덮는다"는 이 경우에 맞지 않는다. 그 PR 실행은 건너뛴 커밋보다 먼저 생겨서 merge sha 에 그 커밋이 없다. ruleset strict=false 라서 커밋의 PR heavy 도 그때의 main 과만 합쳐 본 것이다.
- `computeMainCiAlerts` 는 실행 결론 success 만 보므로 경보도 없다.
- 권장: runner-watch(*/20) 나 light-cloud-fallback(매시)에 "main HEAD 에 heavy 두 잡 success 없음 · N h(≤12) 지남 → `gh workflow run ci.yml --ref main -f force_main_heavy=true`" 를 넣는다. route 는 force 일 때 양보하지 않는다. 시험 1건을 함께 넣는다.

## Nit 4
1. workflow_dispatch 에 `pr_number` 가 없으면 `IS_PR=false` 다. 그래서 main_skip 이 될 수 있다(REQ1 "dispatch 는 늘 거짓"과 어긋남). `_heavy_queue pr` 도 그런 dispatch 를 PR 로 센다. 지금 dispatch 하는 곳은 light-fallback 뿐이고 늘 pr_number 를 채우므로 nit 로 두었다. 양보 판단을 event==push && ref==main 일 때만 하도록 조이길 권한다.
2. main heavy 를 사람이 억지로 돌릴 방법이 없다(Re-run all 을 해도 다시 양보할 수 있다).
3. PR 본문 §2 (b) 문장을 고쳐야 한다.
4. Railway: railway.json 에 CI 를 기다리는 설정이 없다. 건너뛴 잡의 실행 결론은 success 라서 배포를 막지 않는다. 대시보드 "Wait for CI" 설정은 **미검증**이다.

## REQ 확인
1. route-heavy.sh: PR(`IS_PR=true`)이면 main_skip 은 늘 false 다. 12h 안전판은 push 때 맞게 동작한다(경계값 12h 는 iMac 으로 감 · 시험 있음). PR 줄 · 초록 · 전체 API 어느 쪽이 실패해도 iMac 으로 간다. 초록은 두 잡 결론으로 판정하므로 skip · 취소를 초록으로 세지 않는다. 예외 = nit1(pr_number 없는 dispatch).
2. ci.yml `if:` 한 줄: PR 실행에는 영향이 없다. PR #612 route 로그(run 50003977269)는 `→ iMac (앞에 1건)` 이고 heavy-mac-pos · cd 는 pass 다. ruleset 28342247 필수 5개(route · markers-and-forbidden · changes-filter · heavy-mac-pos · heavy-mac-cd)는 영향받지 않는다.
3. 건너뜀이 보이는 방식: tower `computeMainCiAlerts` = 실행 결론 success 라서 실패 경보 없음 · ci-summary.yml = skipped 를 ⏭ OK 로 봄 · Railway = 막힘 없음(대시보드 미검증). 대신 "건너뛴 채 오래 남음"도 아무도 알려주지 않는다 → blocker 1.

## 실제로 친 명령 · 종료 코드 · 합계
작업 위치: scratch 클론 /private/tmp/claude-501/s/626767033739/scratchpad/sp (pr612 = 2a23c2e16c43… · 커밋 없음)
| 명령 | 종료 | 합계 |
|---|---|---|
| `bash .github/scripts/route-heavy.sh --test` | 0 | 17/17 |
| `bash .github/scripts/route-heavy.test.sh` | 0 | 66/66 |
| 망가뜨리기: 배차 로직 앞에 `[ "$IS_PR" = "true" ] && MAIN_SKIP="true"` 넣고 --test / test.sh 실행 → `git checkout` 으로 원복 | 1 / 1 | 7/17 · 21/66 (PR 경우가 빨강) |
| `gh pr checks 612 -R CuriocityDevAi/storeport` | 0 | 7 pass · heavy-cloud skipping |
| `gh api repos/CuriocityDevAi/storeport/rulesets/28342247` (읽기) | 0 | 필수 5개 · strict=false |
| `gh pr review 612 -R CuriocityDevAi/storeport --request-changes` | 1 | 자기 PR 이라 거부 |
| `gh pr review 612 -R CuriocityDevAi/storeport --comment -F review.md` | 0 | 리뷰 6387629547 COMMENTED · 첫 줄 `판정: CHANGES` |
로그: scratchpad/t1.log · t2.log · b1.log · b2.log (세션 한정)

## 이연 순증감
0 (새로 미룸 0 − 끝냄 0). blocker 1 · nit 4 는 M0 에게 되돌린 리뷰 지적이고, 내가 미룬 일이 아니다.
