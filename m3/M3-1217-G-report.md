M3-1217-G · 착지 · relay PR #322 새 head 5536818f0d07 · 1024 넘침 <전 12px → 후 0px> · 기존 시험 회귀 <4 → 0> (library "값 빼기" 1건은 main #318 에서 온 별개 회귀 · 이 PR 밖)

쉬운 말 결론
1. 1024 화면에서 사이드바를 열어도 이제 손님 화면 오른쪽이 안 잘린다 (넘침 12px → 0, 1440 · 대상 고를 때 말풍선 칸 파고듦 7px → 0).
2. 사이드바는 자기만의 짧은 줄만 그려서, 리뷰어가 찾은 기존 시험 빨강 4건(library 3 · reply 1)이 모두 초록이 됐다 (각 2회).
3. library "값 빼기" 1건은 main 코드로 돌려도 똑같이 빨강 — main 에 먼저 들어온 #318(M2-1217-G) 쪽 문제라 손대지 않았다. 머지 판단은 R0 · 오케.

## 막힘 / 넘길 것
- 막힘 없음. 단, `sim-flow2-library` "값 빼기: … 짝과 마지막 값은 거절" = main 회귀(이 가지 셸 코드를 origin/main 것으로 바꿔도 빨강 · 리뷰 때 main 773e32dd4 에선 초록). 원인 추정 #318 `sim/core/store/library.mjs` also_see 짝 규칙 — 파일 주인 밖. 푸는 사람: #318(M2-1217-G) 주인.

## 한 것
- B1: `framesFit`(sidebar.js) — 배율 셈에 프레임 CSS 최소 폭(300) · 테두리 · gap 을 넣음. `installShellFitWatcher`(app.js)가 그것을 씀.
- B2: 사이드바 경로 줄 · 보낸 말풍선 줄을 자기 testid(sb-*) · 요약 글자만으로 새로 그림. library.js `renderPathRow` · `pathRowNodes` 와 ui.js 모달 줄은 main 그대로로 되돌림(공통은 `sentWhen` 하나).
- reply "응답 1개" 원인 실측: 사이드바로 좁아진 머리줄(.hdr)이 119px(3줄) → 77px(2줄)로 바뀌며 #frame-pos 가 41px 올라감. sidebar.css 에서 머리줄 한 줄 고정(배지 말줄임).
- N1 · N2 어설션: sidebar e2e +3 (1024 · 1440 × 열림/닫힘/열림 넘침 0 + 머리줄 < 50px · 1440 열림 Shift+클릭 → 말풍선 칸 안 파고듦 + elementFromPoint).
- 단위 +3 (framesFit) · 바닥 329 → 335.
- PR #322 본문에 "리뷰 고침 (M3-1217-G)" 절 추가 (전후 표 · 돌린 것 · 선택지 · 남긴 것 · Kyu 실기 칸).

## 실제로 친 명령 · 종료 · 합계 (own-stack 새 DB · 빈 채널 · 8094/8095 · 실채널 안 씀 · worktree ~/projects/curiocity-relay-wts/M3-1217-G → push HEAD:M3-1217-B)
| 명령 | 종료 | 합계 |
|---|---|---|
| `cd sim && npm run test:unit` | 0 | 파일 33 · 돈 시험 335 · 바닥 335 |
| `node --test sim/core/shell/__tests__/sidebar.test.mjs` | 0 | 9 pass |
| 새 어설션 3개를 631be1f 셸 코드로 (먼저 빨강) | 1 | 3 failed (1024 page 12 · 1440 inFrames 6 · 대상 고름 intoPanel 7) |
| `npx playwright test -c scripts/__tests__/sim-flow2-sidebar` | 0 | 8 passed (2회) |
| 같은 것 · `sbFramesObs.observe` 지움 · `-g Shift` (N1) | 1 | 1 failed (intoPanel 380) → 되돌림 |
| `… sim-flow2-reply` | 0 | 12 passed · 2 skipped (2회) |
| `… sim-flow2-library` | 1 | 17 passed · 1 failed "값 빼기" (2회) — main 회귀 |
| `… sim-flow2-library -g "값 빼기"` (셸 = origin/main) | 1 | 1 failed — main 에서도 빨강 확인 |
| `… sim-flow2-proposal` | 0 | 9 passed · 1 skipped |
| `… sim-flow2-proposal-reset` | 0 | 1 passed |
| `… sim-flow2-fail-case` | 0 | 12 passed |
| `… sim-flow` | 0 | 103 passed |
- 스샷: relay `m3/M3-1217-G-screenshots/` impl-open-1024.png · impl-closed-1024.png · impl-open-1440.png · impl-closed-1440.png · open-1440-target.png
- 커밋: 78282e1c6 (고침) · 5536818f0 (framesFit 단위 시험) — 둘 다 origin/M3-1217-B 에 push · 새 PR 없음 · 머지 안 함

## 선택지 · 채택 · 이유
- B2: (A) 사이드바 안 testid 접두 바꾸기 / (B) 사이드바 자기 요약 줄 → B. 글자 겹침(`Rp 2.800` strict 위반)까지 막으려면 줄을 따로 그려야 함.
- B1: (A) 배율 뒤 scrollWidth 보고 한 번 더 줄이기 / (B) 셈에 최소 폭 · 테두리 · gap → B. 한 번에 맞고 깜빡임 없음 · 단위 시험 가능.
- reply 회귀: 사이드바 렌더가 아니라 좁아진 머리줄 줄 수 변화 → 머리줄 한 줄 고정.

## 이연 순증감: +3
- 새로 미룸 4: N3(sim-flow 흔들림 기록만 · 이번 103 초록) · N4(보낸 직후 사이드바 칸 갱신 · 미검증) · 좁은 프레임 머리줄 두 줄 접힘(앱 그림 작아짐 · 예전부터) · library "값 빼기" main 회귀(#318 주인에게)
- 끝낸 미룸 1: 원 PR 의 "나머지 sim-flow2-* 미검증" 중 library · reply · proposal · proposal-reset · fail-case 를 돌려 확인
- 미검증: merge · merge-send · outbox · parts · promote · fail-material e2e 는 이번에도 안 돌림.
