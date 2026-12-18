R0-1218-G · relay #355 CHANGES · blocker 1 nit 4 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 4fa11e6ca1adcd13f9f3b70b33e3febc1c51ba5d

쉬운 말 결론
- 정말 되나: 지난번 지적한 `wrangler dev` 띄우기는 진짜로 다시 돌려 보니 이제 모두 빨강으로 나온다. 하지만 이름만 같은 다른 프로그램에 막기 장치가 붙으면, 진짜 앱은 안 막혔는데 초록이 나온다(3번 중 3번).
- 전과 똑같은가/안전한가: 내 컴퓨터 안 주소로 가는 정상 요청은 그대로 된다. 아직 어떤 앱에도 연결 안 된 새 폴더라 지금 화면 · 서버에는 영향이 없다.
- 머지해도 되나: 아직 안 된다. 프로그램을 파일 이름 대신 파일 경로로 구분하게 고치고 시험을 넣으면 된다. **세 번째 CHANGES 라 오케가 Kyu 에게 보고할 차례다.**

Kyu 확인 항목: 이번엔 설계심 화면에 안 보임(기동 연결 뒤 확인).

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/355#pullrequestreview-6413020368 (`curiocity-relay/pull/355` 맞음 · 올리기 전 리포와 번호 확인 · commit_id 4fa11e6ca · 본문 첫 줄 "판정: CHANGES")
- 같은 계정이라 COMMENT 리뷰로 올림

## blocker
1. 이름이 같은 다른 프로세스에 붙은 장치로 초록. `sim/core/fakes/config.mjs` 의 `processName()` 이 폴더를 버리고 `server.mjs` 만 남기고, `hub.mjs:176` 은 그 글자만 비교한다.
   - 재현: 선언 `node(server.mjs)` · `other/server.mjs` 에만 장치 · 진짜 앱 `app/server.mjs` 는 장치 없음 → 앱 요청이 안 막히고 주소 찾기까지 감(ENOTFOUND) · 새는 길 기록 0 · 초록 3/3
   - 같은 이름 둘을 선언하면 "두 번 나온다"로 안 떠서 구분해 적을 방법도 없다.
   - 제안: 파일 경로로 알리고 비교 + 폴더만 다른 같은 이름 시험.

## 다시 실행한 결과
| 띄운 법 | 진짜로 막혔나 | 판정 |
|---|---|---|
| `wrangler dev` 그냥 | 안 막힘 | 빨강(맞음) |
| `NODE_OPTIONS=--import preload` + `wrangler dev` | 안 막힘 · node 장치 3 | 빨강(맞음) |
| `node --import preload wrangler.js dev` | 안 막힘 · node 장치 2 | 빨강(맞음) |
| node + Miniflare 둘 다 붙임 | 둘 다 막힘 | 빠진 장치 0 · 새는 길 2 로 빨강(맞음) |
| node + Miniflare 한쪽만 붙임(2가지) | 한쪽 안 막힘 | 빨강(맞음) |
| 이름 틀리게 선언(node · workerd) | 막힘 | 빨강(맞음) |
| 선언 없음 | 막힘 | 빨강(맞음) |
| 같은 이름 다른 프로세스 | 안 막힘 | **초록(틀림 · blocker 1)** |
| `.bin/wrangler` 를 node 앱으로 잘못 선언 | 안 막힘 | 초록(nit 1) |
| 부모 `--import` → `spawn` 자식 | 자식 안 막힘 | 초록(nit 2 · PR 범위 표에 적힌 한계) |
| 부모 `--import` → `fork` 자식 · `NODE_OPTIONS` → `spawn` 자식 | 막힘 | 빨강(맞음) |

## 지난 지적 대조
- blocker(개수로 셈): 지적한 띄우기는 풀림(`hub.mjs:176`) · 같은 종류가 이번 blocker 1 로 남음
- nit 1 eval Worker 풀림(범위 표 · `guard-node.mjs` 머리 주석) · nit 2 자식 프로세스와 UDP 풀림(같은 곳) · nit 3 http2 오류 이름 풀림(범위 표) · nit 4 http2 · undici · WebSocket 시험 풀림(`fixtures/leak-probe.mjs`) · nit 5 #356 바닥 파일 충돌 남음

## nit
1. `config.mjs:85` 의 도구 이름 거르기가 `.bin/wrangler` 를 놓친다. 잘못 선언해야 생겨 nit 으로 뒀지만 blocker 1 과 같이 고치길 권한다.
2. `--import` 로 띄운 앱이 `spawn` 한 자식은 안 막히는데 초록. 기동 연결 때 `NODE_OPTIONS` 로 걸면 막힌다.
3. `pull/356/head` 와 `sim-unit-floor.txt` 충돌. origin/main 과는 충돌 0.
4. `workerdOutbound()` 를 만들기만 하고 안 넘겨도 붙은 것으로 센다(PR 에 적힌 한계 · 코드로만 봄).

## 범용 5항
1 해당 없음(intake 안 씀) · 2 해당 없음(새 화면 없음) · 3 해당 없음(whereOf 안 건드림) · 4 통과(fakes 에 iframe/pos/cd 0) · 5 통과(헌장 36 = main 36 · 코어 코드에 앱 이름 0)

## 실제로 친 명령 · 종료 코드 · 합계
- `node --test sim/core/fakes/__tests__/` ×3 → exit 0/0/0 · 54/54 ×3 · 흔들림 0
- `cd sim && npm run test:unit` 1회 → exit 0 · 569/569 · 파일 49개 · 바닥 값 569 · 문제 0건 · 284초
- 프로브 `node run.mjs`(storeport 설치본 wrangler 3.114.17 · Miniflare 3.20250718.3 · 포트 19071~19074 · `.invalid` 호스트) → 위 표 · 각 1회
- `node re.mjs`(같은 이름 재현) → exit 0 · 3/3 초록
- `git merge-tree --write-tree origin/main HEAD` → 충돌 0 · #356 head 93f6b64d5 와는 바닥 파일 1개 충돌
- `bash scripts/sim-charter-check.sh --mode report` → head 36 · main 36
- CI(head 4fa11e6ca): charter · sim-unit · dup-gate 초록 3/3
- 프로브 로그: /private/tmp/claude-501/s/015446390670/scratchpad/w/run.log · 단위 로그: /private/tmp/claude-501/s/015446390670/scratchpad/w/unit.log (임시 폴더)
- 끝난 뒤 시험 포트 0 · 리뷰용 worktree 지움(커밋 없음)
- 실채널 · 상시 서버 쓰기 0. 러너 폴더는 `git fetch` 와 worktree 만들기/지우기만 함. 진짜 LLM · WhatsApp · 결제 호출 0

## 미검증
- 망가뜨리기 시험은 이번에 다시 안 돌림(작업자 기록 7/7 빨강만 읽음).
- workerd(Miniflare) 안의 WebSocket 나가기.

## 이연 순증감
+0 (새로 미룬 것 0 − 끝낸 것 0)
