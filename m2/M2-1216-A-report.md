M2-1216-A · relay #306 · APPROVE · blocker 0 · nit 4 · 본 head 6b62a271da276a91ea23a9f789c3c28f41e11829

쉬운 말 결론:
1. 타임라인 QRIS 카드가 아래로 13px 잘리던 것은 고쳐졌다(main 13px → PR 0px). 다른 카드와 레인 높이(104)는 그대로다.
2. 시안이 다음 화면으로 넘어간 뒤 Shift+클릭 말풍선이 다시 달린다. 새 시험은 main 에서 빨강, 이 PR 에서 초록이다.
3. 이 PR 때문에 새로 깨진 것은 없다: 단위 288/288 · node 105/105 · 화면 시험 sim-flow 103 · proposal 9 · timeline 12 모두 초록.

막힌 것: GitHub 가 같은 계정이 만든 PR 은 APPROVE 를 받지 않는다("Can not approve your own pull request"). 그래서 판정 APPROVE 를 COMMENT 리뷰 본문에 적었다. 정식 승인은 다른 계정(Kyu 또는 R0)이 해야 한다.

## 주소
- PR 리뷰(판정 본문): https://github.com/CuriocityDevAi/curiocity-relay/pull/306#pullrequestreview-6371588412 (COMMENTED · commit 6b62a271d)
- 중간 결과 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/306#issuecomment-7770697776

## 1. 카드 잘림 — 사진 · 측정
사진 경로(PR): ~/projects/curiocity-relay-wts/M2-1216-A-shots/card-{1440,390}-{2,42,888}.png
사진 경로(main): ~/projects/curiocity-relay-wts/M2-1216-A-shots/main/card-{1440,390}-{2,42,888}.png

| | QRIS 카드 폭 | 안쪽 숨은 높이 | 레인 높이 | 바뀐 값 한 줄 | 390 가로 넘침 |
|---|---|---|---|---|---|
| main ddc873c | 320 | 13px | 104·104 | 예 | 242px |
| PR #2 | 414 | 0 | 104·104 | 예 | 242px |
| PR #42 · #888 | 420(상한) | 0 | 104·104 | 예 | 242px |

- 다른 카드 크기는 같다(판매 177 · 결제 수단 129 · 번호 입력 190 · 첫 방문 120).
- 폭 390 에서 화면 전체가 242px 옆으로 넘친다. main 도 똑같다(이 PR 이 만든 것 아님). QRIS 카드는 레인 안에서 옆으로 스크롤되고 겹치지 않는다.

## 2. 시안 주소 표
| 곳 | 하는 일 | 주소 꼴 |
|---|---|---|
| sim/core/shell/proposal.js:77 | 만든다(바깥 틀) | /sim/proposals/<b>/<n>/?app=<레인>&at= (바뀌지 않음) |
| sim/core/build/routes/proposal.mjs:49-51 | 만든다(안쪽 시안 · 틀 CSP) | /sim/proposals/<b>/<n>/<레인>/page (예전: /<n>/page?app=) |
| sim/core/build/routes/proposal.mjs:44 정규식 | 읽는다 | 레인은 경로에서, 틀은 ?app 에서 |
| sim/core/bridge/bridge.js:305·451·490 | 읽는다(screen: location.pathname) | 값으로만 전달 · 주소를 해석하지 않음 |
| 저장된 말풍선(proposal.js tagPicked) | 저장 | proposal:{bubble,n} 만 저장 · 주소 없음 → 옛 말풍선 안 깨짐 |
| #305 routes/merge.mjs(D10/D11) | 자기 주소 | /sim/merges/<id>/page?app= · 이 파일에서는 withBridge 만 가져옴(꼴 그대로) → 안 깨짐 |

- 옛 안쪽 주소 /<n>/page?app= 는 이제 없는 경로다. 어디에도 저장되지 않아 배포 순간 열려 있던 창만 새로고침하면 된다(nit 3).

## 3. state.changeView
main 전체에서 읽는 곳은 proposal.js:43 하나, 값을 넣는 곳은 0 → 늘 undefined. ppTab 비교(:30 · :150) 결과는 같다.

## 4. 시험 표(main 과 견줌)
| 명령 | PR head 6b62a27 | main ddc873c |
|---|---|---|
| cd sim && npm run test:unit | exit 0 · 288개 · 바닥 288 · 문제 0 | 미실행(바닥 287 · CI 초록) |
| node --test scripts/__tests__/sim-*.test.mjs | exit 0 · 105/105 | 미실행 |
| playwright sim-flow(own-stack) | exit 0 · 103 passed · 빨강 0 | 전체는 미실행. PR 쪽 빨강이 0 이라 견줄 빨강 없음(PR 본문의 :662 빨강과 옛 빨강 2개는 새 DB 에서 재현 안 됨) |
| playwright sim-flow2-proposal | exit 0 · 9 passed · 1 skipped(사진용) | "시안 안에서 누르고" + PR 의 새 시험 → exit 1 · bubble-target 없음(고친 것을 시험이 잡는다는 증거) |
| playwright sim-timeline(+own-stack 임시 config · 커밋 안 함) | exit 0 · 12 passed | 미실행 |
| 카드 측정(임시 spec · 커밋 안 함) | exit 0 · 2 passed | exit 0 · 2 passed |

- sim-timeline 의 기본 config 에는 globalSetup 이 없어, 허브 창의 SIM_PORT(남의 서버)를 쓰려다 연결 거부 12건이 났다. 그래서 own-stack 을 붙인 임시 config 로 다시 돌렸다. 임시 파일은 지웠다.
- 로그: ~/projects/curiocity-relay-wts/M2-1216-A.{unit,simnode,sim-flow.pr,sim-flow2-proposal.pr,sim-timeline.pr,card,card.main,prop.main}.log

## 5. CI · 충돌
- charter · dup-gate · sim-unit 세 체크 모두 success 이고, 셋 다 head 6b62a271d 에서 돌았다.
- #305 와 겹치는 파일은 .github/workflows/sim-unit-floor.txt 하나다. #305 쪽 값은 지금 322 다(발부 때 예상한 307 아님). 나중에 들어가는 쪽이 main 을 받은 뒤 `cd sim && npm run test:unit` 이 낸 수를 그대로 적는다(둘 다 들어가면 323 예상).
- #305 가 고치는 merge.js · merges.mjs · routes/merge.mjs 와 겹치는 파일은 없다.

## nit
1. #305 의 합본 화면도 같은 ?app 쿼리 방식이라, 합본이 ?screen=2 로 옮겨 가면 같은 고장이 남는다 → 후속 필요.
2. 주문 #42 부터 QRIS 카드 폭이 정확히 상한 420px 에 닿는다. 값이 더 길어지면(#88888 · 큰 금액) 다시 넘칠 수 있다 → 시험 한 줄 추가를 권한다.
3. 옛 안쪽 주소는 이제 없는 경로다(실해 없음).
4. 새 화면 시험은 말풍선 대상이 붙는 것까지만 보고, 저장까지는 보지 않는다.

## 띄운 프로세스 정리
- 화면 시험 여섯 번(sim-flow2-proposal · sim-timeline · sim-flow · 카드 PR/main · main proposal)은 모두 playwright globalSetup(own-stack)이 임시 DB 와 포트로 띄웠고, 끝날 때 스스로 내렸다. 이 작업의 pid 를 따로 띄우지 않았다.
- 종료 확인: `pgrep -fl "playwright test|sim-own-"` → 내 것 0. 남은 listen 은 Air 상시 서버(39424 :8094 · 39569 :8095)뿐이고 손대지 않았다. ds on/off 는 부르지 않았다.
- 재생기 순서: M3-1216-A 의 playwright(pid 71197)가 끝난 것을 확인한 뒤(19:33) 시작했다.
- worktree: M2-1216-A-main 은 지웠다. M2-1216-A 는 PR head 그대로 두었다(코드 변경 없음 · node_modules 링크와 test-results 만 추적 안 됨).

## 이연 순증감
새로 미룬 것 2(nit1 합본 ?app 고장 · nit2 카드 상한 시험) − 끝낸 것 0 = +2
