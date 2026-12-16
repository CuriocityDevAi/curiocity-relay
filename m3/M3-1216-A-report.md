M3-1216-A · relay #305 · 시안 위 말풍선 합치기 창 표시 · 새 head f40b6370a35186fab9ff13e509e9e70b90a7b883 · 단위 322/322 · 화면 시험 8/8 (+1 건너뜀)

쉬운 말 결론
1. Kyu 가 고른 시안 위에 단 말(글 · 사진)이 이제 합치기 창의 ① 카드에 원문 그대로 보이고, 카드에 "시안 위 말 N" 개수가 붙습니다.
2. 합본을 그린 뒤에 단 말은 "합본 뒤에 단 말 — 이 합본에 안 실림"으로 따로 보이고, 서버가 막는 것과 같은 잣대라 보내기 단추도 같이 막힙니다.
3. 화면 시험이 실제로 보낸 묶음(sent.json)의 remarks 와 화면의 글이 같은지 견주고 초록입니다 (폭 1440 · 390). 서버 · 묶음 꼴은 안 바꿨습니다.

## 한 일
- relay PR #305 브랜치 `M3-1214-K` 에 이어서 커밋 1개 · push (시작 head `9c7044922d0212984d06b05b06ffcfa37217e1d5` 확인 → 새 head `f40b637`). 새 PR 안 염.
- 작업 위치: 기존 worktree `~/projects/curiocity-relay-wts/M3-1214-K` (이 브랜치가 이미 체크아웃된 곳 · 러너 폴더는 안 건드림).
- 고친 파일 (허용 범위 안): `sim/core/shell/merge.js` · `sim/core/shell/merge.css` · `scripts/__tests__/sim-flow2-merge-send/merge-send.e2e.spec.mjs`. 서버 · `renderer.js` · `proposal.js` · 계약 문서 · i18n 안 건드림.
- [REQ1] ① 카드에 시안 위 말마다: 원문 글(pre-wrap · 줄이지 않음 · 160자 또는 4줄 넘으면 3줄로 접고 "펼치기/접기") · `expected` 있으면 "바라는 것" · 📎 붙인 파일 이름. 값 = 서버가 이미 주는 `items[].remarks`.
- [REQ2] ① 카드 머리에 "시안 위 말 N" 칩 (nit 6).
- [REQ3] `(edited_at ?? at) > merge.at` 이고 그 합본에 든 말풍선이면 "합본 뒤에 단 말 / 합본 뒤에 고친 말 — 이 합본에 안 실림" (store/merges.mjs `blockersOf` 'edited' 와 같은 식). 보낸 뒤에 단 말은 "보낸 뒤에 단 말 — 보낸 합본에 없음". ③ "클로드 코드에 가는 것"에 실리는 개수 "시안 위에 단 말 N개"(늦은 말은 뺌).
- [REQ5] 색은 기존 변수만 (`--color-border` · `--flow-sub` · `--flow-want` · `.mg-chip.stale`). 색 값 직접 적은 것 없음.
- [REQ6] `sim-unit-floor.txt` 안 바꿈 (단위 시험 추가 없음) → #306 과 충돌 없음.
- [DOC] PR #305 본문 "남은 것"의 첫 줄을 닫음 표시로 고침. 계약 문서 그대로.
- PR #305 재리뷰 요청 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/305#issuecomment-7770762403

## 선택지 · 채택 · 이유
- 말을 보일 자리: A ① 카드 안 / B ③ 합본 칸 / C 둘 다 → A 채택(+③에는 개수만). 말은 시안마다 달리므로 그 시안 카드 곁이 "무엇 위에 단 말인지" 가장 분명하고, ③ 은 보내는 것의 합계를 보이는 자리.
- 긴 글: A 잘라서 "…" / B CSS 로 접고 DOM 에는 원문 전체 → B. "줄이지 않음"을 지키고 시험이 원문 전체를 견줄 수 있다.

## 실측 (로그 `~/.hub-runner/sim-replay/M3-1216-A/logs/`)
| 명령 | 종료 | 합계 |
|---|---|---|
| 고치기 전: `playwright test -c scripts/__tests__/sim-flow2-merge-send -g M3-1216-A` | 1 | 1 실패 — "시안 위 말 2" 없음 (빨강 확인) · `before.log` |
| 고친 뒤 같은 것 | 0 | 1 통과 · `after-one.log` |
| `cd sim && npm run test:unit` | 0 | 322/322 · 바닥 값 322 · `unit.log` |
| `playwright -c scripts/__tests__/sim-flow2-merge-send` (SHOT_DIR 줌) | 0 | 4 통과 (새 시험 1 포함) · `send.log` |
| `playwright -c scripts/__tests__/sim-flow2-merge` | 0 | 4 통과 · 1 건너뜀(시안 사진) · `merge.log` |
- 화면 시험은 own-stack(임시 포트 · 새 DB · 시험 채널)으로 한 번씩만 돌림. Air 상시 서버(8093~8098) · `ds on/off` 안 건드림. 손님 전화번호 없음.

## 사진
- 1440: `~/.hub-runner/sim-replay/M3-1216-A/shots/M3-1216-A-remarks-1440.png`
- 390: `~/.hub-runner/sim-replay/M3-1216-A/shots/M3-1216-A-remarks-390.png`
- 합본 뒤에 단 말: `~/.hub-runner/sim-replay/M3-1216-A/shots/M3-1216-A-late-1440.png`

## 띄운 프로세스
- 화면 서버 · 재생기는 playwright globalSetup(own-stack)이 띄우고 끝에 스스로 끔. 끝난 뒤 `ps` 확인: `sim-own-` · 이 worktree 의 프로세스 0개. 남은 `serve.mjs` 는 pid 39569 (curiocity-live 상시 슬롯 A — 내 것 아님, 안 건드림).
- 시험용으로 잠깐 둔 `node_modules` 심볼릭 링크 · `test-results/` 는 지움.

## 미검증
- 아이패드에서 눈으로 보기 · 실제 채널의 진짜 합본 · `sim-flow2-reply` 등 다른 화면 시험.

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 1 (#305 "남은 것" 첫 줄 · M2-1214-N blocker 2 / nit 6) = **−1**
