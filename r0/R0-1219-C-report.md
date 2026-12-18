R0-1219-C · relay #355 CHANGES · blocker 1 nit 4 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head b70c3896d4a6557cae2b680a762fce3323fc94a1

쉬운 말 결론
- 정말 되나: 지난번 구멍(이름만 같은 다른 프로그램)은 막혔다. 하지만 새로 더한 "가짜 토큰만" 안전줄에 구멍이 있다. 앱 폴더의 비밀 값 파일에 진짜 모양 토큰이 있어도, 설정 한 칸(`fake_runtimes`)을 빠뜨리거나 앱 시작 파일이 다른 폴더에 있으면 그대로 뜬다.
- 전과 똑같은가/안전한가: 정상 앱과 내 컴퓨터 안 요청은 그대로 된다. 구멍이 난 경우에도 판정은 빨강이지만, 앱이 뜬 뒤에야 나온다. 아직 어떤 앱에도 연결 안 된 폴더라 지금 새는 것은 없다.
- 머지해도 되나: 아직 안 된다. 고칠 곳은 값 파일을 찾는 부분이다. **네 번째 CHANGES 라 새로 발부하지 않고 오케가 Kyu 에게 보고할 차례다.**

Kyu 확인 항목: 이번엔 설계심 화면에 안 보임(기동 연결 뒤 확인).

## Kyu 가 정할 것
- (가) 한 번 더 고치고 머지 — 권장. 고칠 곳이 좁다(`hub.mjs:84` · `credentials.mjs:42-45` + 시험).
- (나) 지금 머지하고 기동 연결 일감의 필수 조건으로 넘김 — 아직 연결 안 돼 당장 위험은 없지만, 연결할 때 빠뜨리면 진짜 토큰으로 뜬다.
- 참고: 지금 CareAgent 폴더 모양은 `fake_runtimes` 를 적기만 하면 멈춘다(같은 모양 3/3).
- blocker 로 본 이유: 발부서 기준 "진짜처럼 보이는 토큰으로 띄워짐"에 그대로 해당하고, 설정을 맞게 적어도 생기는 경우가 있다.

## PR 리뷰 주소
- https://github.com/CuriocityDevAi/curiocity-relay/pull/355#pullrequestreview-6419334323
- `curiocity-relay/pull/355` 맞음 · 올리기 전 리포 · 번호 · 가지 · head 확인 · 같은 계정이라 COMMENT 리뷰

## 리뷰 전문

R0-1219-C · 네 번째 판정 · 본 head `b70c3896d4a6557cae2b680a762fce3323fc94a1` · blocker 1 · nit 4

지난 blocker(이름만 같은 다른 프로그램)는 **풀렸다**. 새 blocker 는 이번에 더한 **가짜 토큰 안전줄**에 있다.

## blocker 1 — 앱의 값 파일에 진짜 모양 토큰이 있는데 띄워지는 길이 둘 있다
진짜 `wrangler dev` 3.114.17 로 재현(지어낸 토큰 · `.invalid` 호스트). `wrangler.toml` 옆 `.dev.vars` 에 진짜 모양 토큰:

| 설정 | 띄우기 | 워커가 받은 토큰 | 나가는 요청 | 판정 |
|---|---|---|---|---|
| `fake_runtimes` 맞게 적음 · 시작 파일이 같은 폴더 | 멈춤(맞음) | - | - | - |
| `fake_runtimes` 안 적음(또는 `[]`) | **뜸** | 진짜 모양 | 안 막힘 | 빨강 |
| `fake_runtimes` 맞게 적음 · `main = "../../lib/index.js"` | **뜸** | 진짜 모양 | 안 막힘 | 빨강 |

- 원인 1: `sim/core/fakes/hub.mjs:84` 의 `if (runtimes && …)` — 선언이 없으면 값 파일을 아예 안 본다.
- 원인 2: `sim/core/fakes/credentials.mjs:42-45` — 선언한 **시작 파일**의 폴더에서 위로만 찾는다. wrangler 는 **설정 파일 옆**의 `.dev.vars` 를 읽는다.
- 왜 blocker 인가: 판정은 빨강이지만 앱이 뜬 **뒤**에 나온다. 이 안전줄은 막는 장치가 없을 때 지키라고 둔 것인데, 장치도 없고 토큰도 진짜인 채로 뜬다. 본문 "개발용 `.dev.vars` 에 진짜 토큰이 있으면 설계심은 뜨지 않는다"와도 다르다.
- 정도: 지금 CareAgent 자리(`apps/care-agent/src/index.ts` · 설정은 그 위 폴더)는 `fake_runtimes` 를 적으면 멈춘다(같은 모양 3/3). 아직 어떤 앱에도 연결되지 않아 지금 새는 것은 없다.
- 제안: `whatsapp_cloud` 처럼 토큰이 필요한 가짜가 있으면 `fake_runtimes` 없이는 띄우지 않는다 + 앱 폴더(설정 파일 자리)를 선언으로 받거나 리포 안 값 파일을 모두 본다 + 위 두 줄을 시험으로.

## nit
1. `wrangler.toml` 의 `[vars]` 에 적은 진짜 모양 토큰도 뜬다(워커가 받음 · 판정 빨강). 값 파일과 같이 보거나 "못 막는 것" 표에 적을 것.
2. 값 파일에 선언 안 한 이름으로 적힌 `EAA` 모양이 아닌 값은 안 걸린다(모양을 알 수 없음). 표에 한 줄.
3. 못 막는 것 표의 자식 프로세스 · UDP · eval worker · Miniflare 에 안 넘김은 적힌 한계 그대로(코드로만 봄).
4. 바닥 파일 충돌: #364 · #365 와 겹친다(origin/main 과는 0). 먼저 머지되는 쪽 뒤에 풀면 된다.

## 지난 지적 대조
- blocker(이름만 같은 프로그램) 풀림 — `processes.mjs:132-146` · `config.mjs:117`. `other/server.mjs` 에만 장치 → 3/3 빨강
- nit 1 `.bin/wrangler` 풀림 — `config.mjs:97,121` · nit 2 자식 프로세스: 본문 표에 적힘 · nit 3 바닥 파일 충돌 남음(위 nit 4) · nit 4 장치만 만들고 안 띄움 풀림(`processes.mjs:165-182` · 빨강) · 안 넘긴 경우는 표에 적힘

## 다시 실행
- 빨강이 맞게 나옴: 같은 이름 둘 선언 중 하나 빠짐 · 일꾼 둘 중 하나 · cluster 일꾼 하나만 · 링크로 띄움/선언 · 죽은 뒤 · 장치 없이 다시 시작 · 안 띄움 · 목록 모름 · `node -e` 로 앱 부름
- 정상 앱: 장치 붙고 로컬 요청 `ok` · 초록 5/5 · 장치 있게 다시 시작하면 빠진 장치 0
- `wrangler dev` 그냥 / `NODE_OPTIONS` / `node --import`: 모두 빨강 · Miniflare + 장치 599 · 옆에 wrangler 하나 더 → 빨강
- 토큰: 설정의 진짜 모양 · 빈 값 · 없음 → 멈춤 · 환경 변수의 진짜 모양 · 빈 값 → 앱 코드 전 종료 코드 78 · 선언한 파일 쪽 `.env*` · `.dev.vars*` 8가지 → 멈춤 · 오류 글에 값 안 샘
- `node --test sim/core/fakes/__tests__/` ×3 → exit 0/0/0 · 55/55 ×3
- `cd sim && npm run test:unit` 1회 → exit 0 · 파일 53개 · 659/659 · 바닥 값 659 · 문제 0건
- CI charter · sim-unit · dup-gate 초록(sim-e2e 건너뜀) · 끝난 뒤 시험 포트 0

## 범용 5항
1 해당 없음 · 2 해당 없음 · 3 해당 없음 · 4 통과 · 5 통과(헌장 로컬 실측 head 36 = main 36 · fakes 코어 코드에 앱 이름 0)

## 실제로 친 명령 · 종료 코드
- `node --test sim/core/fakes/__tests__/` ×3 → 0/0/0 · 55/55 ×3
- `cd sim && npm run test:unit` 1회 → 0 · 659/659 · 문제 0건
- `node node.mjs`(프로세스 · 토큰 재현) → 0 · `node q.mjs token` / `green` → 0/0
- `node wr.mjs <6가지>`(wrangler 3.114.17 · Miniflare 3.20250718.3 · 포트 19371~) → 모두 0 · 각 1회
- `node dv.mjs`(`.dev.vars` 재현 · 진짜 wrangler dev 5가지) → 0 · 각 1회 · 띄우기 판단만 따로 3/3
- `git merge-tree --write-tree origin/main HEAD` → 0 · 충돌 0 · #364 · #365 와는 바닥 파일 1개 충돌
- `bash scripts/sim-charter-check.sh --mode report` → head 36 · main 36 (PR 본문의 41 과 수는 다르지만 늘지 않은 것은 같음)
- 로그(임시 폴더): /private/tmp/claude-501/s/364084441519/scratchpad/unit.log · /private/tmp/claude-501/s/364084441519/scratchpad/f1.log
- 끝난 뒤 시험 포트 0 · 리뷰용 worktree 지움(커밋 없음) · 실채널 · 상시 서버 쓰기 0 · 진짜 LLM · WhatsApp · 결제 호출 0. 러너 폴더는 fetch 와 worktree 만들기/지우기만 함

## 미검증
- 망가뜨리기 시험은 다시 안 돌림(작업자 기록 17/17 만 읽음).
- 자식 프로세스 · UDP · eval worker 가 새는 것은 다시 재현 안 함(PR 표에 적힌 한계).
- linux 에서의 프로세스 읽기는 CI 시험까지만.
- 제안한 고침은 만들어 돌려 보지 않음.

## 이연 순증감
+0 (새로 미룬 것 0 − 끝낸 것 0)
