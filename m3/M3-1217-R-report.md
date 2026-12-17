M3-1217-R · relay #341 · nit 3/3 고침 · sample-toy e2e 타임라인 3/3 · 실패 창 4/4 · 망가뜨리기 빨강 1/1 · head de1bf951eee73db6dacdd78fd97ff994d826a562

## 쉬운 말 결론
1. **다른 앱 설정으로도 도나**: 돕니다. 타임라인 고르기 · 실패 창 바로 쓰기 시험이 이제 견본 앱(sample-toy · 레인 이름이 전혀 다름)으로도 돌고 모두 초록입니다. 시험 안에 앱 · 레인 이름을 박으면 견본 앱 쪽이 빨강이 되는 것도 확인했습니다.
2. **기존 시험**: POS 앱 쪽도 그대로 초록입니다(타임라인 3/3 · 실패 창 4/4 · 기존 sim-flow 103/103 · 헌장 36 = main).
3. **남은 것**: 견본 앱은 누른 것이 단계로 안 잡혀서 시험이 단계를 만들어 넣습니다. 진짜로 눌러 걷는 시험과, 셸 머리 배지가 다른 앱 빌드 번호를 보이는 일은 코어 쪽 일감으로 2개 미뤘습니다.

## 한 일 (파일: scripts/__tests__/sim-flow2-timeline-select/** · sim-flow2-fail-direct/** 만)
- AS nit 1: 시험 제목 · 주석 · 입력 글의 "POS" · "손님" → 첫 레인 · 둘째 레인. 단언은 laneLabel(설정).
- AS nit 3: playwright config 에 앱 설정별 project 2개(meros-pos-cd · sample-toy). 새 globalSetup `app-stacks.mjs` 가 고른 project 의 앱만 띄움 — build_sources 앱은 기존 own-stack, 그 밖은 매니페스트 boot.cmd(포트 = forwards.port 8099) + 빈 포트(8197~) 설계심 셸 + 빈 채널. 끝나면 치움(8099 · 8197 남은 프로세스 0 확인).
- X nit 1: 실패 창 · 단계 고르기 · 팝업을 연 뒤에도 everyLaneOnScreen.
- REQ 4: 실패 창 바로 쓰기 e2e 도 sample-toy 로 돎(4/4).
- `lanes.mjs`: 레인 읽기 · 뜨기 대기 · 지도에 화면이 없는 레인은 프레임 testid 로 화면 하나 만들어 넣기. 앱마다 다른 것(ready · walk)은 project metadata 데이터로만.

## 선택지 · 채택 · 이유
- A) project 별 globalSetup(playwright 미지원) / B) setup project 의존 / C) globalSetup 하나가 argv --project 를 읽어 고른 앱만 띄움 → **C 채택**. 기존 명령 그대로 두 project 모두 돌고, `--project sample-toy` 만이면 POS 백엔드를 안 띄워 20초 안에 끝남.

## 실제로 친 명령 · 종료 코드 · 합계 (worktree ~/projects/curiocity-relay-wts/M3-1217-R · own-stack · 실채널 · 8094/8095 · 러너 폴더 · Air 쓰기 없음)
| 명령 | exit | 결과 |
|---|---|---|
| npx playwright test -c scripts/__tests__/sim-flow2-timeline-select | 0 | 6 passed (meros-pos-cd 3 · sample-toy 3) · 앞 2회는 허브 storeport 동시 상한(3) 환경 오류 |
| npx playwright test -c scripts/__tests__/sim-flow2-fail-direct | 0 | 8 passed (meros-pos-cd 4 · sample-toy 4) |
| … -c sim-flow2-timeline-select --project sample-toy | 0 | 3 passed |
| … -c sim-flow2-fail-direct --project sample-toy | 0 | 4 passed |
| 망가뜨리기 `[A, B] = ['pos', lanes[1]]` · --project sample-toy (scratch · 커밋 안 함 · 되돌림) | 1 | 3 failed = 빨강 1/1 |
| npx playwright test -c scripts/__tests__/sim-flow | 0 | 103 passed (14.1m) · 첫 회 동시 상한 환경 오류 |
| bash scripts/sim-charter-check.sh --mode report | 0 | TOTAL:36 (검사 대상 sim/core 등 변경 0 = main 36) |

- 로그 · 스샷: `~/curiocity-live/M3-1217-R/` — tl-all.log · fd-all.log · tl-toy.log · fd-toy.log · break.log · flow.log · shots-tl-toy/ · shots-fd-toy/ · shots-fd/ (shots-tl 은 두 project 가 같은 이름이라 마지막 sample-toy 것)
- playwright 패키지는 worktree 에 node_modules 를 잠깐 링크했다가 지웠습니다(R0 리뷰와 같은 방식).

## 이연 순증감: −1 (새로 미룬 것 2 − 끝낸 것 3)
- 끝낸 것 3: AS nit 1 · AS nit 3(sample-toy e2e — R0-1217-AS 가 미룬 것) · X nit 1
- 새로 미룬 것 2 (sim/core · sim/apps 라 범위 밖 · 계획만):
  1. 견본 앱 레인은 바깥 주소 · bridge 없음이라 누른 것이 단계로 안 잡힘 → 실제 걷기 e2e 는 견본 앱에 bridge 를 넣거나 셸이 바깥 레인 클릭을 받게(sim/apps/sample-toy 또는 sim/core).
  2. 셸 머리 배지가 `~/.hub-runner/sim-build/p<포트>-fork.json` 을 포트만으로 읽어 견본 앱 셸에 다른 앱 빌드("POS fork@…")가 보임 → 사이드카에 앱 id 를 적고 맞을 때만 쓰기(sim/core/build/serve.mjs).
