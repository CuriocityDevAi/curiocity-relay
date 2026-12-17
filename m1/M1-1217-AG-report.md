M1-1217-AG · relay #348 · head 8756f0083 · sidebar ×3 16/16·16/16·16/16 · ④ ×10 20/20 · CI 3/3 초록

쉬운 말 결론
1. 사이드바 칸 머리줄을 스페이스(또는 엔터)로 접을 때, 마침 사이드바가 다시 그려져도 이제 늘 먹는다. 키를 누르는 순간(keydown) 바로 처리하도록 바꿨다.
2. 같은 순서(키 누름 → 다시 그리기 → 키 뗌)를 시험에 넣었고, 고친 줄을 끄면 그 시험이 빨강이 되는 것도 확인했다. 그러다 다른 시험(④-2)이 20번 중 1번 흔들리는 것을 찾아 시험 쪽 기다림 한 줄로 고쳤다.
3. 사이드바 · 견본 앱 · 접수 · 단위 · 전체 흐름(103/103) · CI 모두 초록이다. 세 번째 리뷰를 받으면 된다.

막힘: 없음

## 한 일
- 리포 curiocity-relay · 가지 `M1-1217-AD`(PR #348) · 시작 head `9b1c38c21` 확인 · 워크트리 `~/projects/curiocity-relay-wts/M1-1217-AG`(브랜치 M1-1217-AG · push 는 `HEAD:M1-1217-AD`) · 새 PR 안 염 · 머지 안 함.
- 커밋
  - `0463bfe3a` fix(sim-sidebar): 칸 접기 · 줄 단추의 Space/Enter 를 keydown 에서 바로 누른다 — `sim/core/shell/sidebar.js` · e2e ② 어설션
  - `5f614441d` merge: origin/main → M1-1217-AD (충돌 0 · `sim-unit-floor.txt` 475 그대로 · CI 실측 475)
  - `8756f0083` test(sim-sidebar): ④-2 는 첫 읽기로 줄이 선 뒤에 느린 저장소로 바꾼다
- 중간 push: 0463bfe3a (시작 약 15분 뒤).
- PR #348 본문에 '고침 2차 — BB blocker 1 고침' 절 · 선택지 · 시험 합계 · 범용 5항 · Kyu 확인 항목 추가.

## 선택지 · 채택 · 이유
- 선택지: (A) Space/Enter 를 keydown 에서 바로 click + preventDefault (B) 다시 그릴 때 같은 id 단추 노드 재사용.
- 채택: A — 한 번만 만드는 `.sbar-body` 에 위임 keydown 하나(`SB_KEY_BUTTONS` = 접기 · 진행 중 줄 · 경로 줄 · 지난 제안). repeat 무시 · 수식키 무시.
- 이유: B 는 칸 · 줄 · 제안 창(proposal.js)의 그리기 방식을 diff 로 바꿔야 해 범위가 크고 onClick 클로저가 낡는 새 문제가 생긴다. A 는 한 곳 몇 줄이고 다시 그리기 횟수와 무관. proposal.js 는 안 건드림(지난 제안 단추도 body 안이라 위임으로 덮임).

## 실제로 친 명령 · 종료 코드 · 합계 (own-stack · SIM_PORT/SIM_SP_PORT 비움)
- 망가뜨리기(scratch · 커밋 안 함): keydown 리스너 첫 줄을 `return;` 로 → `-g "②"` exit 1 · `" " + 다시 그리기 → true` Received "false". 되돌린 뒤 `-g "②"` exit 0 · 1/1.
- `npx playwright test -c scripts/__tests__/sim-flow2-sidebar`
  - 1차 묶음: sb1 exit 0 16/16 · sb2 exit 0 16/16 · sb3 exit 1 — own-stack 준비 단계 `pos 의 master 를 찾을 수 없음`(공유 미러 · 시험 0개 실행 · 환경)
  - ④-2 고친 뒤: sb4 · sb5 · sb6 exit 0/0/0 → 16/16 · 16/16 · 16/16 (흔들림 0)
- `-c scripts/__tests__/sim-flow2-sidebar/playwright.sample-toy.config.mjs` → exit 0 · 8/8 (×2 · skip 0)
- `-g "④" --repeat-each 10` → 고치기 전 exit 1 · 19/20(④-2 1번: 줄이 120초 안 섬 — 시험이 첫 읽기 전에 느린 route 로 바꿈) → 고친 뒤 exit 0 · 20/20
- `-c scripts/__tests__/sim-flow2-intake` → exit 0 · 2/2
- `cd sim && npm run test:unit` → exit 0 · 파일 43개 · 돈 시험 475개 · 바닥 값 475 · 문제 0
- `bash scripts/sim-charter-check.sh --mode report` → head TOTAL 36 · main TOTAL 36 (임시 워크트리 M1-1217-AG-main 에서 재고 지움)
- `-c scripts/__tests__/sim-flow` (마지막 1회) → exit 0 · 103/103 (14.5분)
- CI `gh pr checks 348` (5f614441d · 8756f0083) → charter · dup-gate · sim-unit pass · sim-unit 로그 '돈 시험 475개 · 바닥 값 475 · 문제 0건'
- 시험 뒤 LISTEN 포트: 이 작업이 남긴 프로세스 0 (시작 전후 pid 비교)
- 로그: `~/.hub-runner/reports/m1/M1-1217-AG/logs/` (r2-fixed · r2-sabotage · sb1~6 · toy · toy2 · r10 · r10b · intake · unit · charter · flow · summary*.txt)
- 스샷: 없음(SHOT_DIR 미지정 · 판정은 e2e 어설션)

## 범용 5항
1. intake app 필드 — 해당 없음(intake 를 쓰지 않음)
2. 레인 수 무관 — 통과(사이드바는 레인을 모름 · ⑥ 이 설정의 모든 레인 · 가로 스크롤 0 · sample-toy 8/8)
3. whereOf 레인 3개 — 해당 없음(whereOf · targetLabel 안 고침)
4. 단계 사진 레인 무관 — 해당 없음
5. 앱 이름 · 경로 — 통과(새 코어 줄에 앱 이름 · 경로 · 업무 용어 없음 · charter 36 = main 36 · 새 어설션은 레인 라벨 문자열을 안 씀)

## 겹치지 않기
- `flow.js` · `intake.js` · `renderer.js` · `proposal.js` 안 건드림. 실채널 · 상시 서버 8094/8095 · 러너 폴더(fetch · worktree add/remove 만) · Air 설치본 안 씀.

## Kyu 확인 항목
- 사이드바가 위에서부터 제안 → 진행 중 → 경로 목록 순서다
- 칸 머리줄을 누르면(또는 포커스 두고 스페이스 · 엔터) 접히고, 새로고침해도 접힌 채다
- 진행 중 줄을 누르면 그 말풍선으로 이동해 반짝인다

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0). BB nit 1(제안 칸 상한 60% · Kyu 실기 판단 몫)은 그대로 이어짐 · 새로 미룬 것 아님.
