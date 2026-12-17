M3-1217-O · 착지 · relay PR #337 · ⌘A 흔들림 고치기 전 0/20 → 고친 뒤 0/30 · 원인 재현 못 함(추정 시험) · n2 권장 B · head 841b1f3c5

쉬운 말 결론
1. 흔들림 원인: 설계심이 단계 값이 들어올 때마다 타임라인을 통째로 새로 그리는데, 시험이 꺼진 [통과로 종료]를 force 로 누르는 그 짧은 사이에 버튼이 바뀌면 Playwright 가 "안 보인다"며 다시 해 보지 않고 멈춘다(지난 실패 메시지와 같음). 다만 이번에는 20번 · 부하 20번 · 강제 다시 그리기 5번 모두 초록이라 실제 실패를 다시 보지는 못했다.
2. 고쳤나: 시험이 막힘 확인을 "새로 그려진 버튼으로 다시 확인"하게 바꿨다(고정 대기 없음). 고친 뒤 30번 연속 초록 · sim-flow 전체 103개 초록 · PR CI 초록.
3. CI 에 화면 시험을 넣으려면: 앱 두 개(POS · 손님 화면)가 비공개라서 Kyu 가 이 Mac 에 relay 용 self-hosted 러너 등록을 허락하는 것이 가장 빠르다(권장 B). 클라우드로 가려면 비공개 리포 읽기 토큰 + 시험 환경 이식이 필요하다(A).

## 실제로 친 명령 · 종료 코드 · 합계 (worktree ~/projects/curiocity-relay-wts/M3-1217-O · own-stack 새 DB · 빈 채널 · 1 worker · 8094/8095 · 실채널 안 씀)
| 명령 | 대상 | 종료 | 합계 |
|---|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-flow -g "⌘A 로 승인을 걸어 둔 뒤" --repeat-each 20` | main 5ce04966b | 0 | 20 passed · 실패 0/20 (4.2m) |
| 같은 명령 + `yes` ×8 CPU 부하 | main | 0 | 20 passed · 0/20 (5.4m) ※ 이 돌림 도중 1~2분 고친 파일이 디스크에 있었다가 되돌렸다 — worker 가 어느 판을 읽었는지 확실치 않음 |
| 탐침(scratch `scripts/__tests__/probe-o` · 커밋 안 함 · 지움): 클릭 직전 2ms 마다 `renderTimelineOnly()` 4초 · 고치기 전 코드 `--repeat-each 5` | main | 0 | 5 passed → 강제로도 재현 못 함 |
| 고친 뒤 `--repeat-each 30` | 841b1f3c5 | 0 | 30 passed · 0/30 (6.0m) |
| 고친 뒤 `npx playwright test -c scripts/__tests__/sim-flow` 전체 | 841b1f3c5 | 0 | 103 passed (14.9m · ×30 과 동시) |
| `git merge-tree --write-tree origin/main HEAD` | — | 0 | 충돌 없음 |
| `gh pr checks 337` | — | 0 | charter · dup-gate · sim-unit pass |
- 로그: /private/tmp/claude-501/s/876033114338/scratchpad/o/{before20,load20,probe-nofix,after30,full}.log (세션 scratch). 실패가 없어 실패 trace 는 없음.

## 원인 근거 (한 줄 + 경로)
- 앱: `sim/core/shell/app.js:588` onStepSample → `:621` renderTimelineOnly → `:628` `shellSlots.map.replaceChildren(renderMap())` — 시험과 무관한 때에 종료 버튼이 새 노드로 바뀐다.
- Playwright 1.66: force 클릭에서 `getContentQuads` 가 실패하면(노드가 바뀜) `error:notvisible` → `coreBundle.js:22084` force 이면 NonRecoverable "Element is not visible".
- 고침(시험 쪽): `flow.e2e.spec.mjs` ⌘A 시험에서 `await expect(() => expectBlocked(page)).toPass({ timeout: 30_000 })`. expectBlocked 는 몇 번 해도 같은 결과라 회귀를 가리지 않음.
- 앱 쪽으로 고친다면(범위 밖 · 고치지 않음): `sim/core/shell/renderer.js:1464` 종료 버튼을 다시 그릴 때마다 새로 만들지 말고 재사용 — C #333 · D #332 · E #331 · U1 #334 몫.

## 선택지 · 채택 · 이유
- A expectBlocked 안 force 클릭만 toPass / B ⌘A 시험의 expectBlocked 호출을 toPass / C 앱이 버튼 재사용.
- B 채택: 파일 주인 범위가 ⌘A 시험 한 개 — 공용 expectBlocked(3 시험이 더 씀)는 안 건드림.
- A 를 남김: 같은 겹침이 다른 3 시험에도 있음.

## n2 권장
- B(Mac self-hosted · `sim/**` PR 만 · 같은 리포 PR 만) + C(작은 묶음 필수 · 전체는 라벨). Kyu 결정: ① self-hosted 러너 등록 허락 ② (A 라면) 비공개 리포 읽기 토큰. 상세는 PR #337 본문 "n2 조사".

## 이연 순증감: −1
- 끝낸 미룸 2: n1(⌘A 흔들림 원인 — 경로 짚고 시험 고침 · 자연 재현은 못 함) · n2(조사 · 권장안 · 결정 항목 정리. CI 잡 자체는 Kyu 결정 대기)
- 새로 미룸 1: expectBlocked 를 쓰는 다른 3 시험의 같은 force 클릭 겹침(A안 한 줄)
- 미검증: 실제 실패 trace(재현 못 함) · A/C 안 · n2 의 클라우드 걸리는 시간.
