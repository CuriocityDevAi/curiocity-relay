M3-1218-E · relay #355 · head 4fa11e6ca1adcd13f9f3b70b33e3febc1c51ba5d · blocker 1/1 풀림 · wrangler dev 2가지 빨강 · CI 3/3 초록

쉬운 말 결론
- 막는 장치가 엉뚱한 프로그램에 붙었는데 "안전하다(초록)"고 나오던 구멍을 막았다. 리뷰가 찾은 두 가지 띄우기를 진짜로 다시 돌렸고, 둘 다 이제 빨강이다.
- 이제 앱마다 "무엇을 막아야 하는지"를 설정에 적어야 하고, 적은 것 모두에 장치가 붙어야 초록이다. 안 적으면 빨강이다.
- 아직 어떤 앱에도 연결하지 않은 새 폴더라 지금 화면 · 서버에는 영향이 없다. 다음은 R0 재리뷰다. 머지는 하지 않았다.

## 바뀐 것
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/355 (가지 `M3-1218-A` 이어서 · origin/main 합침 · 충돌 0 · MERGEABLE)
- 설정 `fake_runtimes: [{ runtime: node|workerd, process: 이름 }]` 새로. 선언한 칸마다 실행기와 프로세스 이름이 같은 장치가 붙어야 초록. 개수 판정은 없앴다.
- 장치 알림에 실행기 · 프로세스 이름 · pid 를 담는다. wrangler CLI 에 붙은 것은 `node(wrangler/...)` 로 남고 workerd 로 세지 않는다.
- http2 · undici · WebSocket 시험 추가. PR 본문에 "고침 2차" 절 · 범위 표 줄 추가(nit 1 · 2 · 3).
- 건드린 파일: `sim/core/fakes/**` + `.github/workflows/sim-unit-floor.txt`(553 → 569)

## 선택지 · 채택 · 이유
- (가) 실행기 이름만 선언: 다른 node 프로세스에 붙은 장치가 앱 것으로 세어져 같은 구멍이 남음 → 버림
- (나) 실행기 + 프로세스 이름 선언 → 채택
- (다) 앱 명령 줄에서 실행기를 추측: 틀리면 조용히 초록 → 버림

## 실측
진짜 `wrangler dev` 3.114.17(storeport 설치본 · 포트 18971~18974 · 워커가 `.invalid` 호스트로 fetch · exit 0)

| 띄운 법 | 붙은 장치 | 판정 |
|---|---|---|
| 그냥 | 0 | 빨강 |
| `NODE_OPTIONS=--import guard-preload.mjs` | node ×3 | 빨강(전: 초록) |
| `node --import guard-preload.mjs wrangler.js dev` | node ×2 | 빨강(전: 초록) |
| `NODE_OPTIONS` + node 앱도 같이 선언 | node ×3 | 빨강(workerd · node 앱 둘 다 빠짐) |

- 진짜 Miniflare 3.20250718.3 + node 앱: workerd 만 붙음 → 빨강 · 둘 다 붙음 → 초록 · 워커 fetch 599 · leaks 1
- npm undici 7.28.0 의 fetch · request · Pool → 모두 막힘(손 확인)
- `node --test sim/core/fakes/__tests__/` ×3 → exit 0/0/0 · 54/54 ×3
- `cd sim && npm run test:unit` → exit 0 · 569/569 · "파일 49개 · 바닥 값 569 · 문제 0건"
- 망가뜨리기 7가지 → 7/7 빨강(각 exit 1) · 안 망가뜨린 사본 exit 0 · 38/38
- `bash scripts/sim-charter-check.sh --mode report` → head 36 = main 36(같은 방식 git archive 사본 비교)
- CI(head 4fa11e6ca): charter · sim-unit · dup-gate 초록 · run 50320846240 · 50320846260
- 끝난 뒤 이 작업이 띄운 프로세스 · 시험 포트 0
- 실채널 · 상시 서버 쓰기 0 · 진짜 LLM · WhatsApp · 결제 호출 0

작업 중 고친 것: 처음에 쓴 시험 하나가 망가뜨린 코드에서 빨강 대신 멈췄다(잘못 뜬 허브를 닫지 않음). 닫도록 고쳐 push 했고, 위 숫자는 모두 고친 뒤 값이다.

## 범용 5항
1 해당 없음(intake 안 씀) · 2 해당 없음(새 화면 없음) · 3 해당 없음(whereOf 안 건드림) · 4 통과(fakes 에 iframe/pos/cd 0) · 5 통과(코어 코드에 앱 이름 0 · 헌장 증가 0)

## 남는 한계 · 미검증
- workerd 장치는 `workerdOutbound()` 를 만든 때 붙은 것으로 센다. 만들고 Miniflare 에 넘기지 않으면 못 잡는다.
- 못 막는 길(범위 표에 적음): `new Worker(코드, { eval: true })` 안 · preload 없이 띄운 자식 프로세스 · UDP · IP 직접/별칭 호스트.
- 미검증: workerd(Miniflare) 안의 WebSocket 나가기.

## 이연 순증감
+1 (새로 미룬 것 1 − 끝낸 것 0)
- 새로 미룸: 기동 연결 일감에서 각 앱 설정에 `fake_runtimes` 를 적기 · 설정 스키마에 칸 추가(파일 범위 밖).
