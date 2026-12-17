M2-1217-AJA · relay #333 고침 1 · blocker 풀림 1/1 · 단위 376 · e2e 3/3 · 새 head d4f91e446f8f8d4f817698d68eb388730bc6f651

쉬운 말 결론
1. 레인(화면 줄)이 3개인 앱에서도 타임라인 고르기가 맞는지 시험을 더했다. 이름 없는 레인 3개, 그리고 sim/apps 의 앱 설정 2개(견본 앱 포함)마다 레인 2개 + 셋째 레인으로 돈다. 리뷰어가 막았던 것(blocker)은 풀렸다.
2. e2e 시험은 이제 레인 이름을 직접 적지 않고 설정에서 읽는다. 숫자 키 묶음 칩을 고르면 묶음의 모든 단계가 대상이 된다(전엔 첫 단계만).
3. 같은 PR #333 에 올렸다. CI 3개(charter · dup-gate · sim-unit)는 초록이다. 다음은 다른 허브의 재판정이다.

- 막힘: 없음
- 시작 head 확인: origin/M2-1217-AE = 9dd22d4f94d75c36e53327a1d6c8b30281df62b9 (지시와 같음)
- 작업 worktree: ~/projects/curiocity-relay-wts/M2-1217-AJA. 로컬 가지는 M2-1217-AJA 이고, 같은 PR 이라서 `git push origin HEAD:M2-1217-AE` 로 올렸다(새 PR 없음 · main push 없음 · 머지 없음).
- 커밋: a3343707f(origin/main 병합 · 충돌 0) · d4f91e446(고침)
- PR 본문 끝에 "고침 1 (M0-1217-PBA)" 절을 넣었다(쉬운 말 3줄 · 선택지 · 실측 표).

## 선택지 · 채택 · 이유
- A: 견본 앱 설정을 이름으로 읽기. B: sim/apps/*/sim.config.json 을 전부 돌기.
- B 를 채택했다. A 로 처음 해 보니 헌장 A4(코어에 앱 이름)가 +3 건(TOTAL 39) 늘었다.
- B 는 앱 이름을 쓰지 않고, 앞으로 붙일 앱(CareAgent · Wing · Todoboss)도 설정만 넣으면 자동으로 시험한다. 헌장 TOTAL 은 36 으로 main 과 같다.

## 바뀐 파일
- sim/core/shell/__tests__/target-kinds.test.mjs: 12 → 33 시험. laneLabel 은 진짜 state.js 함수를 떼어 써서 설정의 label 을 읽는다.
- scripts/__tests__/sim-flow2-timeline-select/stage2-timeline-select.e2e.spec.mjs: 'pos' · 'cd' 를 config.apps 의 A · B 로 바꿨다.
- sim/core/shell/renderer.js: tlActionTarget(batch → steps) · tlActionSteps · boxBubbleCount 의 tl-action 비교 · 숫자 키 칩 호출부. 모두 타임라인 대상 함수다. renderSendStateBar 는 건드리지 않았다.
- sim/core/shell/flow.js: timelineStepShot 1줄(tl-action 이 steps 를 가지면 그것을 쓴다). renderFailPanel 은 건드리지 않았다.
- .github/workflows/sim-unit-floor.txt: 355 → 376
- index.html · 실채널 · 8094/8095 · 러너 폴더: 손대지 않았다.

## 실제로 친 명령 · 종료 코드 · 합계 (worktree ~/projects/curiocity-relay-wts/M2-1217-AJA · own-stack 임시 DB/포트)
| 명령 | exit | 결과 |
|---|---|---|
| node --test sim/core/shell/__tests__/target-kinds.test.mjs | 0 | 33/33 |
| 망가뜨리기(scratch · 커밋 안 함: whereOf 를 apps.slice(0,2) 로 바꿔 셋째 레인을 버리게 함) 같은 명령 | 1 | 30 pass · 3 fail(레인 3개 whereOf 3종). 되돌린 뒤 cmp 로 같음을 확인했고 33/33 |
| cd sim && npm run test:unit | 0 | 파일 35 · 돈 시험 376 · 바닥 376 · 문제 0 |
| npx playwright test -c scripts/__tests__/sim-flow2-timeline-select | 0 | 3 passed (36.8s) |
| npx playwright test -c scripts/__tests__/sim-flow2-popover | 0 | 6 passed (1.2m) |
| bash scripts/sim-charter-check.sh --mode report | - | TOTAL 36 (main 36 · PBA 리포트 값과 같음) |
| git merge origin/main | 0 | 충돌 0 |
| gh pr checks 333 | 0 | charter · dup-gate · sim-unit pass |
- 미검증: sim-flow 103개 전체는 이번에 다시 돌리지 않았다(nit 3 은 숫자 키 칩 대상에 steps 필드만 더했다). sim-flow2-fail-case · library · reply · sidebar 도 다시 돌리지 않았다.
- 로그(로컬 scratch): /private/tmp/claude-501/s/585120903217/scratchpad/{e2e,popover,unit,break}.log

## 이연
- 이번에 새로 미룬 것: 1. main 의 sim-timeline #5 빨강(nit 4 · 이 PR 무관 · M0-1217-PBA 가 이미 이연으로 올린 그 건이라 겹치게 셈하지 않으면 0)
- 이번에 끝낸 미룬 것: 0
- nit 2(#331 · #332 와 sim-unit-floor.txt · index.html 1줄 충돌): 지시대로 손대지 않았다. 늦게 머지되는 쪽이 main 에 맞춘다. 이번에 floor 값이 376 으로 바뀌었으니 #331 · #332 도 그 값에 맞춰야 한다.
- 이연 순증감: 0 (새로 미룬 것 0 · 끝낸 것 0. sim-timeline #5 는 PBA 의 +1 로 이미 셈했다)
