M2-1216-B · 착지 · relay #310 · 일감 7개로 쪼갬 (A~G · 그중 F·G' 는 M1 scripts 쪽)

**쉬운 말 결론**
1. 설계심 2단계 다섯 요구(타임라인 말풍선 · 떠 있는 팝업 · 사이드바 · 진짜 상태 · 제안 위 말풍선)를 화면 구획 · 파일 주인 · 일감 순서 · 시험 계획까지 담은 계획서와 시안 1장으로 만들었다. 코드는 안 고쳤다.
2. 가장 큰 결정: 말풍선 입력칸을 떠 있는 팝업 하나로 통일하고, 보낸 뒤 상태는 감시 장치가 채널에 남기는 `intake/` 파일만 보고 보여준다(없으면 6분 뒤 "아직 아무도 안 봄"). 지금 뜨는 "오케 작업 중"은 근거가 없어 지운다.
3. Kyu 에게 물을 것: 사이드바를 열 때 본문을 밀기(권장) vs 덮기 · "아직 아무도 안 봄" 6분이 괜찮은지 · 여러 화면 묶은 말풍선 = 일감 1개가 맞는지.

## 결과물
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/310 (가지 `M2-1216-B` · 커밋 `7b18d4f2b` · 머지 안 함)
- 계획서: `docs/plans/sim-stage2-plan-20261217.md`
- 시안: `docs/plans/sim-stage2-wire-20261217.html` (사이드바 열림 · 닫힘 · 떠 있는 팝업 · 타임라인 선택 4장면 · 정적)

## 일감 표
| 일감 | 내용 | 크기 | 주인 허브 | 의존 |
|---|---|---|---|---|
| A | 사이드바 껍데기 · 슬롯 재배치 · 경로 목록/보낸 말풍선 이사 (app.js · index.html · sidebar.js/css 신규 · ui.js · library.js) | 45분 | M3 | #305 머지 |
| B | 떠 있는 팝업 · 끌기 · Esc · 접히는 말풍선 줄 (flow.js) | 40분 | M3 | A |
| C | 타임라인 Shift+클릭/드래그 · 레인 걸침 · 박스 💬N (renderer.js) | 45분 | M2 | B |
| D | 실패 창에서 말풍선 없이 바로 쓰기 (flow.js) | 30분 | M2 | B · C 뒤 머지 |
| E | 진짜 상태 (`routes/intake.mjs` · channel.mjs `readIntake` · 상태 사다리 · 폴링 교체) | 45분 | M1 | A |
| F | (scripts · M1) 감시 장치가 채널 `intake/` · `_watch.json` 쓰기 | 45분 | M1 | #309 머지·설치 |
| G / G' | 제안 위 말풍선 → 다시 제안 (화면 `on_proposal`·`chain_from_bubble_id` / 감시 장치 `re-proposal` 종류) | 35+25분 | M2 / M1 | A·E / F |

## #305 겹침
- 겹치는 파일 = `sim/core/build/serve.mjs` 하나(E·G). shell 쪽은 안 겹침.
- 제안: #305 머지 뒤 A 시작 · E/G 는 #305 의 `routes/` 방식으로 `routes/intake.mjs` 새 파일 + serve.mjs 등록 1줄.

## (e) 멈춤 원인 한 줄
감시 장치가 없었고(#309 OPEN·미설치 · `acks/` 도 없음), 화면이 "제안 2 위의 말"을 `testid[0].proposal` 에만 묻고 머리 `chain_from_bubble_id` 를 null 로 보냈고(serve.mjs 1013·1210 고정 null), #309 분류에는 "다시 제안" 종류가 없다. → 권장: ae3d 는 오케가 지금 손으로 1건 발부.

## 실제로 친 명령 · 종료 코드
| 명령 | 결과 |
|---|---|
| `git worktree add --detach ~/projects/curiocity-relay-wts/M2-1216-B origin/main` · `git switch -c M2-1216-B` | 0 |
| `git -C ~/curiocity-live/sim-always-on/channel log --all` · `show 93a285e` (읽기만) | 0 · ae3d json 확인 |
| `gh pr view 309` · `gh pr view 305 --json files` · `gh pr list` (sim/core 겹침) | 0 · #305 만 sim/core 건드림 |
| `grep -ciE "\bmeros\b" docs/plans/sim-stage2-*` | 0건 |
| python `html.parser` 로 시안 파싱 | 0 |
| `git commit` · `git push -u origin M2-1216-B` | 0 |
| `gh pr create` | 0 · #310 |

## 미검증
- 시안 HTML 브라우저 스샷(파싱만 확인)
- 계획의 시험들 — 계획만 했고 돌리지 않음(코드 없음)

## 지시와 다르게 한 것
- 큐 파일의 "리포트 뼈대를 relay 에 단계마다 push / `m2/M2-1216-B-report.md`" 는 러너 지시(리포트는 `~/.hub-runner/reports/...` 한 번만 · 리포에 쓰지 않음)가 우선이라 따르지 않음.

## 이연 순증감: +1
- 새로 미룸 1: (a)-다 지난 화면 사진 위에 말풍선 달기 → 3단계
- 이번에 끝낸 미룬 것 0
