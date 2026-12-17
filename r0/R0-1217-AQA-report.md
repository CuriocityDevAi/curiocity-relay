R0-1217-AQA · relay #331 APPROVE · blocker 0 nit 4 · 지난 blocker 풀림 1/1 · 범용 5항 통과 1/해당 없음 3 (빠짐 0 · 1항 nit) · 본 head b77b44b26d8a0833a36b8b4dfe37cfd16c27fa5b

**쉬운 말 결론**
1. 거짓 빨강이 사라졌다. 감시 장치는 30분마다 "살아 있음"을 남기고(`WATCH_EVERY = 30분`), 화면은 35분이 넘어야 "멈춤"을 띄운다. 그래서 멀쩡히 돌 때는 0~31분 어디서도 빨강이 안 뜨고, 이것을 시험으로 고정했다.
2. 진짜 멈춤은 알린다. 35분에서 1ms만 넘어도, 그리고 36분에서도 🔴 멈춤이 뜬다. 문턱을 10분으로 되돌리면 시험 3건이 빨강이 되는 것도 확인했다.
3. 머지해도 된다. main과 충돌 없고, CI 3개 초록, sim-flow 103/103 초록이다. 단, 감시 장치는 이미 새 자리 `intake/<app>/`에 쓰는데 화면은 아직 옛 자리만 읽는다. 그래서 U1(#334)이 바로 뒤따라야 실채널에서 "접수됨"이 보인다.

- PR 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/331#pullrequestreview-6387399171
  - 리포 `CuriocityDevAi/curiocity-relay`와 PR 331을 올리기 전에 두 번 확인했다(`gh pr view` → nameWithOwner · number · head).
  - 올린 뒤 API로 주소 · commit_id(b77b44b26) · 첫 줄 `판정: APPROVE`를 다시 확인했다.
  - 같은 계정이라 `--approve`가 거절돼(exit 1 "Can not approve your own pull request") COMMENT 리뷰로 올렸다.
- 워크트리: `~/projects/curiocity-relay-wts/R0-1217-AQA`(head detach · 코드 수정 없음 · 잠깐 둔 node_modules 심볼릭 링크와 test-results는 지움)

## REQ 확인
1. **지난 blocker**: 풀림.
   - `sim/core/shell/intake.js:11`의 `INTAKE_WATCH_STALE_MS = 35 * 60_000`, 비교는 `>`(50 · 63줄)다.
   - 경계 시험이 모두 있다: 34분 정상 · 35분 정상 · 35분+1ms 멈춤 · 36분 멈춤 · 0/10/20/29/30/31분 빨강 없음 · watchLabel 34분 🟢 / 36분 🔴.
   - 망가뜨리기(scratch · 커밋 안 함): 문턱을 10분으로 바꾸면 exit 1 · pass 14 fail 3이 나왔고, `git checkout`으로 되돌린 뒤 exit 0이었다.
2. **문구**: 통과.
   - 토스트 "접수되면"은 보내기 두 길에 모두 들어갔다(`app.js` sendToOke · _sendHistoryBubblesForApprove).
   - "오케 작업 중"은 0곳이다.
   - "오케 확인"은 주석 4곳과 `renderer.js:1983` 배지뿐이다. 배지는 `ackBubbleIds`를 채우는 코드가 없어 화면에 나오지 않는다(지난 nit 2).
3. **main 맞춤**: 통과.
   - F(#330 · 19d20c82e)는 가지에 들어 있다.
   - G'(#336 · a26971b)는 가지에 없지만 `git merge-tree --write-tree origin/main HEAD`(main ab0bf4772)가 exit 0으로 충돌이 없다. 합친 트리의 `sim/`과 바닥 파일은 head와 같다(G'는 scripts/sim-channel-watch*와 템플릿만 바꿈).
   - 바닥 370은 `npm run test:unit`의 370과 같다.
4. **범용 5항**:
   - 1항 intake app 필드: nit. 읽는 쪽은 U1 몫이고 본문에 적혀 있다.
   - 2항 레인 수 무관: 해당 없음. 문턱과 문구만 바꿨다.
   - 3항 whereOf 레인 3개: 해당 없음.
   - 4항 단계 사진 레인 무관: 해당 없음.
   - 5항 앱 이름 · 경로 금지: 통과. charter 합계가 PR 36 = main 36이다.
5. **시험**: 아래 표.

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 종료 | 합계 |
|---|---|---|
| `cd sim && npm run test:unit` | 0 | 파일 37 · 돈 시험 370 · 바닥 370 · 문제 0 |
| `node --test sim/core/shell/__tests__/intake-status.test.mjs sim/core/store/__tests__/intake.test.mjs sim/core/build/__tests__/serve-intake.test.mjs` | 0 | 27/27 |
| 망가뜨리기(문턱 10분) `node --test …/intake-status.test.mjs` | 1 | pass 14 fail 3 · 되돌린 뒤 0 |
| `npx playwright test -c scripts/__tests__/sim-flow2-intake` | 0 | 2 passed |
| `npx playwright test -c scripts/__tests__/sim-flow2-sidebar` | 0 | 8 passed |
| `npx playwright test -c scripts/__tests__/sim-flow` 전체 | 0 | **103/103 passed** (14.3분 · "⌘A 승인" 흔들림 없어 재돌림 안 함) |
| `bash scripts/sim-charter-check.sh --mode report` PR / main(임시 워크트리 ab0bf4772 · 쓴 뒤 지움) | 0 / 0 | TOTAL 36 / 36 |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 |
| `gh pr checks 331` | 0 | charter · dup-gate · sim-unit pass |
| `gh pr review 331 --approve` | 1 | 자기 PR이라 거절 → `--comment` exit 0 |

로그 폴더는 `/private/tmp/claude-501/s/305310756640/scratchpad/`이다(unit.log · new3.log · break.log · e2e-intake.log · e2e-sidebar.log · simflow1.log · charter-pr.log · charter-main.log · review.md).
실채널 · 8094/8095 · 러너 relay 폴더 · Air 설치본에는 쓰지 않았다(e2e는 own-stack 포트 8196 등).

## Nit (머지 막지 않음 · 모두 PR 본문 "따라와야 할 것"에 있음)
1. `sim/core/store/channel.mjs:269`가 옛 `intake/<id>.json`만 읽는다. 감시 장치(`scripts/sim-channel-watch.mjs:200`)는 새 자리 `intake/<app>/<id>.json`에만 쓴다. 그래서 E만 머지되고 U1(#334)이 아직이면 실채널 접수 상태가 "기다림 → 못 봄"에 머문다. 지어낸 상태는 아니지만 Kyu 실기 전에 U1이 필요하다.
2. "오케 확인 ✓" 배지 죽은 길(`renderer.js:1983`): 이연.
3. 새로고침하면 상태 줄이 사라짐(`intakeStore.tracked`가 메모리에만 있음): 이연.
4. 새 e2e가 `#frame-pos`와 `#frame-cd`를 직접 씀: U5.

## 이연 순증감
**+0**. 새로 미룬 것 0, 끝낸 미룬 것 0이다. nit 4건은 모두 PR 본문에 이미 이연 · U1 · U5로 적혀 있어 새로 미룬 것이 아니다. 지난 blocker B1은 M0가 고쳤고 이번에 확인했다.
