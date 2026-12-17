M0-1217-N · 착지 · relay PR #324 · 경로 목록 따로 올라간 정답지 구분 표시
- 경로 목록 → 정답지 탭에서, 조건이 달라 따로 올라간 정답지 줄에 "따로 올라감 · 손님: 다시 온 손님" 처럼 무엇이 다른지 한 줄이 보인다.
- 원래 정답지 줄에는 "같은 순서 정답지 1개 더 · 조건이 달라 따로 올라감" 이 보이고, 찾기에 차이 글을 치면 그 줄 하나만 걸린다.
- 차이가 안 적힌 옛 기록은 그대로다. 새 시험 · 기존 시험 · CI 모두 초록. 머지는 하지 않았다.

## 무엇이 문제였나
promote.mjs 는 따로 올릴 때 이름 끝에 " · <무엇>: <값>" 을 붙여 저장한다. 그런데 목록 줄은 화면 흐름(row.flow)만 그려서 그 차이가 안 보였다. 그래서 두 줄은 제목 · 시각이 같고 번호 끝만 달랐다.

## 고친 것
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/324 · 가지 M0-1217-N · 커밋 1625b0e7b
- sim/core/store/library.mjs (서버 쪽 1파일): listLibrary 정답지 줄에 apart { of, diffs } · 원래 줄에 same_order 를 실어 준다. 번호 끝 -c<8자> 와 이름 끝 "<무엇>: <값>" 을 읽는다. apartOf 를 내보낸다.
- sim/core/shell/library.js: 줄에 차이 한 줄(data-testid-path-apart=own|base) · rowMatches 에 차이 글 포함.
- 새 시험: sim/core/store/__tests__/library-apart.test.mjs (단위 2) · scripts/__tests__/sim-flow2-library-apart/ (playwright.config.mjs + e2e spec · 4건 · own-stack)
- 안 건드림: flow.js · app.js · popover.css · index.html · library.css · 기존 e2e · promote.mjs

## 선택지 / 채택 / 이유
- A) promote.mjs 에 구조로 저장하고 channel.mjs 가 실어 줌 (서버 2파일 · 옛 기록에는 여전히 없음) / B) 목록에서 조건 비교를 다시 돌림 (비교 함수를 복제해야 함) / C) 이미 저장된 번호와 이름에서 읽음.
- 채택 C. 이유: 서버 1파일 안에서 끝나고, 이미 올라간 정답지(29148e290b-c8ba219db)에도 바로 보인다. 이름 규칙은 promote.mjs 가 쓰는 그대로다.
- 원래 줄 표시("같은 순서 정답지 N개 더")도 권장안대로 넣었다. 지울 때 짝을 의식하게 하려는 것이다.

## 실측 (명령 · 종료 코드 · 합계)
| 명령 | 코드 | 종료 | 합계 |
|---|---|---|---|
| npx playwright test -c scripts/__tests__/sim-flow2-library-apart (고치기 전 = 재현) | origin/main 코드 | 1 | 2 failed · 2 passed |
| 같은 것 1회차 | 이 가지 | 0 | 4 passed |
| 같은 것 2회차 | 이 가지 | 0 | 4 passed |
| 망가뜨리기 (차이 줄 그리는 줄 삭제 · scratch · 커밋 안 함) | | 1 | 1 failed · 3 passed |
| cd sim && npm run test:unit | 이 가지 | 1 → 0 · 0 | 1회차 = 300초 상한에 끊김(0개). 내 파일을 뺀 판 = 초록 335. 내 파일을 넣고 다시 2회 = 초록 337 ≥ 바닥 335. 1회차는 바로 앞 e2e 의 잔여 부하로 보이며 재현되지 않았다 |
| npx playwright test -c scripts/__tests__/sim-flow2-library | 이 가지 | 0 | 18 passed (#323 머지 뒤라 "값 빼기" 도 초록) |
| node --test scripts/__tests__/sim-flow2-promote/promote.test.mjs | 이 가지 | 0 | 25 pass |
| node scripts/__tests__/sim-flow2-promote/promote-apart.e2e.mjs (실제 앱) | 이 가지 | 0 | 초록 2 · 이름 "pos.sell → cd.confirm · 손님: 다시 온 손님" = 새 e2e 고정값과 같은 모양 |
| npx playwright test -c scripts/__tests__/sim-flow2-sidebar | 이 가지 | 0 | 8 passed |
| bash scripts/sim-charter-check.sh --mode report | main / 이 가지 | 0 / 0 | 36 / 36 (같음) |
| git merge-tree --write-tree origin/main HEAD | | 0 | 충돌 없음 |
| PR CI (charter · dup-gate · sim-unit) | | | 3/3 pass |

- "sim-flow2-promote" 에는 playwright 설정이 없다. 그래서 그 폴더의 node 시험 2개를 대신 돌렸다(위 표).
- 1024 · 390 폭에서 줄 글이 넘치지 않는다. e2e 4번이 어설션으로 확인하고, 스샷도 남겼다.

## 스샷 · 로그 (Air 로컬)
- 고치기 전: /Users/kyu.lee/.hub-runner/sim-replay/M0-1217-N/before/apart-1-list-1440.png (및 apart-3-list-1024/390.png)
- 고친 뒤: /Users/kyu.lee/.hub-runner/sim-replay/M0-1217-N/after/apart-1-list-1440.png · apart-2-search.png · apart-3-list-1024.png · apart-3-list-390.png
- 로그: /Users/kyu.lee/.hub-runner/sim-replay/M0-1217-N/before.log · after-1.log · after-2.log · break.log · unit.log · unit-without.log · unit-2.log · unit-3.log · s-library.log · s-promote-unit.log · s-promote-apart.log · s-sidebar.log · charter.log · charter-main.log

## 확인(실기) 항목 — Kyu
- Air 설계심(설계심 재기동 뒤) 왼쪽 사이드바 → 경로 목록 → 정답지 탭에서 따로 올라간 정답지 줄에 "따로 올라감 · <무엇>: <값>" 이 보이는지 확인한다.

## 남은 것 · 이연
- sim/.github 의 sim-unit-floor.txt 는 아직 335 다. 지금 337 이라 경고만 뜬다. 주인 범위 밖이라 올리지 않았다.
- 왼쪽 사이드바의 경로 목록 미리보기(flow.js · 다른 허브가 쥠)에는 차이 글을 넣지 않았다.
- 이연 순증감 = +2 (새로 미룸 2: 바닥값 337 올리기 · 사이드바 미리보기 표시) − 0 (끝낸 미룬 것: M1-1214-D nit 1 은 이번에 끝냄 → −1) = **+1**
