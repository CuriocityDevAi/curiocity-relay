R0-1217-N · relay #322 CHANGES blocker 2 nit 4 · 본 head 631be1f6afa740ffe2ada3b9f9fe99c428fc1fb2

**쉬운 말 결론**
1. 오른쪽 칸이 없어졌나 — **네.** 1440 · 1024 둘 다 아무것도 안 골랐을 때 "말풍선 달기" 칸 폭이 0이고, 두 앱 화면이 그 폭을 씁니다.
2. 사이드바 여닫기에 화면이 맞나 — **1440 은 맞고 1024 는 안 맞습니다.** 1024 에서 사이드바를 열면 손님 화면 오른쪽이 12px 잘리고 가로 스크롤이 생깁니다(B1). 여닫기 · ⌘\ · 새로고침 기억 · 경로 줄 → 자세히 · Shift+클릭 말풍선 칸([좁히기] 안 덮임)은 됩니다.
3. 기존 흐름이 그대로인가 — **말풍선 보내기 · 제안 고르기 · [버리기](#314)는 그대로입니다.** 다만 M3 가 안 돌린 기존 시험 2벌(경로 목록 library 3건 · 응답 reply 1건)이 main 에선 초록인데 이 가지에선 빨강입니다(B2). 사이드바가 모달과 같은 줄을 통째로 그려 testid · 글자가 두 벌이 된 탓입니다.

## 리뷰
- 리포 `CuriocityDevAi/curiocity-relay` · PR #322 (가지 `M3-1217-B`) 두 번 확인 · head `631be1f6afa740ffe2ada3b9f9fe99c428fc1fb2` (발부 `631be1f6afa7` 와 같음)
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/322#pullrequestreview-6382783476 (COMMENT · 본문 첫 줄 `판정: CHANGES` · commit_id = 위 head)

## blocker
- **B1** 1024 · 사이드바 열림: `.frames` 732 · 프레임 합 748(+gap 12) · 오른쪽 끝 1036 > 창 1024 → 가로 넘침 12px · 손님 화면 오른쪽 잘림. 닫힘 · 1440 은 넘침 0. 원인 추정: `installShellFitWatcher` 가 프레임 겉(테두리 · 머리줄 최소 폭)을 셈에 넣지 않음 — 이 PR 이 1024 에서 764px 본문을 새로 만듦.
- **B2** 기존 e2e 회귀(main `773e32dd4` 초록 → PR 빨강):
  - library "탭 2개 …": `path-state` 2개 기대 · 8개(사이드바 `renderPathRow` 가 같은 testid)
  - library "폰: 주소로 …": `getByText('Rp 2.800')` 5개(사이드바 보낸 말풍선 `sb-meta`)
  - library "진짜 앱 한 바퀴 … 재생기 초록": `sim-replay.sh` 0 아님 · 2/2회 · 원인 미검증
  - reply "응답 1개 …": 응답이 오면 `#frame-pos` top 490→449 · 2/2회
  - 같은 뿌리: `sentBubbleNodes` 가 `underBubble(b,'sent')`(제안 `pp-try`/`pp-pick` · 답 `reply-card`)까지 사이드바에 그림. PR 본문 "CI 에 맡김" 이지만 이 PR CI 에 e2e 는 없음.

## nit
- N1 망가뜨리기 (a) ResizeObserver(`sbFramesObs.observe(el)`) 삭제 → `sim-flow` 2건 빨강 · `sim-flow2-sidebar` 는 5/5 초록(자기 시험이 못 지킴). (b) 사이드바 testid → `path-row` → sidebar e2e 1건 빨강(잡힘).
- N2 1440 · 열림 · 대상 고름: fit 0.56 · 손님 화면이 말풍선 칸 왼쪽을 7px 파고듦(칸이 위라 가리지 않음).
- N3 `sim-flow` "상태 표 · 틀림 있음 × 도구 말풍선" 첫 돌림 빨강 → 다시 3/3 초록(흔들림).
- N4 사이드바 보낸 말풍선 칸이 보낸 직후 바로 안 늘 수 있음(미검증).

## 실제로 친 명령 · 종료 · 합계 (worktree `~/projects/curiocity-relay-wts/R0-1217-N` · 가지 R0-1217-N · 커밋 없음 · push 없음)
| 명령 | 코드 | 종료 | 합계 |
|---|---|---|---|
| `cd sim && npm run test:unit` | PR | 0 | 파일 33 · 329 pass · 바닥 329 · 문제 0 |
| `node --test sim/core/shell/__tests__/sidebar.test.mjs` | PR | 0 | 6 pass |
| `npx playwright test -c scripts/__tests__/sim-flow2-sidebar` | PR | 0 | 5 passed |
| `… -c scripts/__tests__/sim-flow2-proposal-reset` | PR | 0 | 1 passed |
| `… -c scripts/__tests__/sim-flow2-fail-case` | PR | 0 | 12 passed |
| `… -c scripts/__tests__/sim-flow` | PR | 1 | 102 passed · 1 failed |
| `… sim-flow -g "틀림 있음(통과 비활성) × 도구 말풍선" --repeat-each 3` | PR | 0 | 3 passed |
| `… -c scripts/__tests__/sim-flow2-proposal` | PR | 0 | 9 passed · 1 skipped |
| `… -c scripts/__tests__/sim-flow2-reply` | PR | 1 | 11 passed · 1 failed · 2 skipped |
| `… -c scripts/__tests__/sim-flow2-library` | PR | 1 | 15 passed · 3 failed |
| `… sim-flow2-outbox` | PR | 1 | "No tests found" (빈 채널 clone 경고) — 미검증 |
| `… sim-flow2-reply -g "응답 1개"` | main 773e32dd4 | 0 | 1 passed |
| `… sim-flow2-library -g "탭 2개\|폰: 주소로\|진짜 앱 한 바퀴"` | main 773e32dd4 | 0 | 3 passed |
| 같은 두 줄 다시 | PR | 1 · 1 | 1 failed · 1 failed |
| 망가뜨리기 (a) → `sim-flow -g "안쪽 박스 선택\|좁히기"` / `sim-flow2-sidebar` | PR+변경 | 1 / 0 | 2 failed / 5 passed |
| 망가뜨리기 (b) → `sim-flow2-sidebar` | PR+변경 | 1 | 1 failed · 4 passed |
| 리뷰 탐침 `scripts/__tests__/r0-probe`(scratch · 커밋 안 함) 1440 · 1024 × (a)~(e) | PR | 1 | 1440 통과 · 1024 넘침(B1) |
| `gh pr checks 322` | — | — | charter · dup-gate · sim-unit pass (e2e 잡 없음) |
- grep(REQ 4): `sb-path-row` · `sb-sent-bubble` 은 sidebar.js · sidebar e2e 밖에 안 쓰임 · ci-watch · sim-replay 등 도구 선택자 부딪힘 없음. 부딪힘은 B2(바꾸지 않은 줄 안 testid · 글자).
- 망가뜨리기 변경은 매번 `git checkout` 으로 되돌림 · 최종 worktree 추적 파일 변경 0.
- 환경 메모: e2e 는 전부 own-stack(새 DB · 빈 채널 · 임시 포트). **HOME=임시는 못 씀** — own-stack 이 `~/projects/pos-m3` 등 거울 저장소를 HOME 에서 찾아 "pos 저장소가 없음" 으로 멈춤(1회 시도 후 실 HOME + own-stack 으로 돌림). 8094/8095 · 실채널에는 쓰지 않음.

## 스샷
`/Users/kyu.lee/.hub-runner/reports/r0/R0-1217-N/R0-1217-N-screenshots/` — `1440-a-open` · `1440-a-closed` · `1440-c-select-open` · `1440-c-select-closed` · `1440-e-path-detail` · `1024-a-open`(B1 잘림) · `1024-a-closed` · `1024-c-select-open` · `1024-c-select-closed` · `1024-e-path-detail` (.png)

## 이연 순증감
- 새로 미룬 것 2(library "진짜 앱 한 바퀴" 재생기 실패 원인 · outbox e2e 미검증) − 끝낸 미룬 것 1(M3 "나머지 sim-flow2-* 미검증" 중 library · reply · proposal 을 실측) = **순 +1**
