R0-1217-BB · relay #348 CHANGES · blocker 1 nit 3 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 9b1c38c217b7889da706afa440b80d31f01d9739

쉬운 말 결론
1. 고친 것이 정말 되나: 지난번 문제(진행 중 줄을 눌러도 가끔 안 반짝임)는 고쳐졌다. 20번 반복해 20번 다 반짝였다. 그런데 새로 한 가지가 드러났다. 칸 머리줄을 **스페이스 키**로 접을 때, 마침 사이드바가 다시 그려지면 눌린 게 사라진다. 사이드바 시험 3회 중 1회가 이것 때문에 빨강이었고, 일부러 같은 순서를 만들면 늘 재현된다(엔터 키는 괜찮다).
2. 다른 앱으로도 도나: 돈다. 견본 앱(sample-toy) 8/8, 건너뜀 0. 레인을 설정에서 읽고 가로 스크롤 0. 앱 이름 위반 합계는 main 과 같은 36.
3. 머지해도 되나: 아직 안 된다. 스페이스 키 문제 하나만 고치면 된다(키를 누르는 순간 바로 처리하도록). 나머지 시험은 모두 초록이다(sim-flow 103/103 포함). 이번이 두 번째 CHANGES 다.

막힘: 없음

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/348#pullrequestreview-6395224903 (`curiocity-relay/pull/348` 확인 · 리뷰 commit_id = 9b1c38c21…)
- 리포 · PR 번호를 올리기 전에 두 번 확인했다(`CuriocityDevAi/curiocity-relay` #348). head 는 시작(22:53 WIB)과 올리기 직전(23:18) 모두 9b1c38c217b7889da706afa440b80d31f01d9739.
- 같은 계정이라 request-changes 가 막혀서(`Can not request changes on your own pull request`) COMMENT 리뷰로 올렸다. 본문 첫 줄 `판정: CHANGES`.

## 첫 판정(M2-1217-AP) 지적 대조
- blocker 1 (④ 반짝임 흔들림) — 풀림. `sim/core/shell/sidebar.js:162-195` `sbFlash` 를 state 에 두고 `ui.js:147` · `proposal.js:246` 이 그릴 때 class 를 붙임. ④ 는 더 세졌고(다시 그린 직후 · 만료 · 제안 창) ④-2(저장소 2.5초 지연) 추가. 약하게 바꾼 시험 없음. ④ ×10 → 20/20.
- nit 1 (stage2-intake 기대 문구) — 풀림. `stage2-intake.e2e.spec.mjs:95` `toContainText('접수됨 · M1-1217-A')`.
- nit 2 (백로그 10 · 11 원장 닫기) — 코드 몫 아님 · 그대로.
- nit 3 (제안 칸 상한 60%) — 안 풀림 · `sidebar.css:42` · Kyu 실기 판단 몫이라 nit 유지.

## blocker 1 — Space 로 칸 접기가 다시 그리기와 겹치면 사라짐
- 실측: sim-flow2-sidebar ×3 → 16/16 · 16/16 · 15/16. 빨강 = `stage2-sidebar-reorg.e2e.spec.mjs:94` ② (Space 뒤 `aria-expanded` 기대 false · 받은 값 true).
- 원인: `sidebar.js:276` `body.replaceChildren(...)` 이 그릴 때마다 접기 단추를 새로 만들고 포커스만 옮겨 준다. `<button>` 은 Space 를 keyup 에, keydown 을 받은 그 노드에서만 click 으로 바꾼다. 그 사이 render() 가 돌면 click 이 사라진다. `sidebar.js:272` 주석("Enter/Space 가 다음 그리기에 끊기지 않게")이 Space 에는 맞지 않다.
- 결정적 재현(스크래치 · 커밋 안 함 · 워크트리에서 지움): keydown(' ') → `window.render()` → keyup → `aria-expanded=false`. Enter 로 같은 순서면 `true`. 재현 코드: `logs/space-probe.spec.mjs`.
- 고칠 방향: 사이드바 단추(접기 · 진행 중 줄 · 경로 줄 · 지난 제안)에서 Space/Enter 를 keydown 에서 바로 처리 + `preventDefault()`, 또는 다시 그릴 때 같은 id 단추 노드를 재사용. 위 재현을 ② 에 넣는다.

## nit
1. 제안 칸 상한 60%(AP nit 3 이어짐).
2. `sbStartFlash` 는 창이 뜨기 전에는 render() 를 부르지 않는다 — 지금은 창 쪽이 그리므로 문제 없음(기록만).
3. 로컬 sim-unit 이 e2e 와 동시에 돌 때 `core/build/serve-approval-script` 흔들림(head 7건 · main 2건 · PR 무관). 부하 없이 다시 돌리면 475개 문제 0.

## 다른 PR 과 겹침
- `git merge-tree --write-tree origin/main(e38a29783) <head>` → exit 0 · 충돌 0
- `git merge-tree --write-tree pull/349/head(5e715aa5c) <head>` → exit 1 · `.github/workflows/sim-unit-floor.txt` 한 줄만(nit) · `sim/core/shell/intake.js` 자동 합침
- `git merge-tree --write-tree pull/351/head(b90942788) <head>` → exit 0 · 충돌 0

## Kyu 원문 대조
- 보낸 말풍선 칸 없어짐 → '진행 중' 칸(답 안 온 것만 · 누르면 그 말풍선 창 + 반짝임) — 풀림(e2e ④ · ⑤)
- 제안이 맨 위 — 풀림(e2e ① 순서 proposals, active, paths, intake)
- 아래로 끝없이 길어지지 않음 — 풀림(칸 높이 상한 · 칸 안 스크롤 · 바닥 줄 늘 보임 · e2e ③)

## 범용 5항
1 intake app 필드 — 해당 없음(intake 읽기만) · 2 레인 수 무관 — 통과(⑥ 모든 레인 · 가로 스크롤 0 · sample-toy 8/8 skip 0) · 3 whereOf 레인 3개 — 해당 없음 · 4 단계 사진 — 해당 없음 · 5 앱 이름 · 경로 — 통과(charter head 36 = main 36 · e2e 레인은 /sim-config.json 에서 읽음)

## 실제로 친 명령 · 종료 코드 · 합계
워크트리 `~/projects/curiocity-relay-wts/R0-1217-BB`(head detach · node_modules 는 M3-1212-J 것 symlink). 시험은 own-stack(SIM_PORT · SIM_SP_PORT 비움). 상시 서버 8094/8095 · 실채널 · 러너 폴더 · Air 설치본에 쓰지 않음(러너 폴더에서는 `git fetch` · `git worktree add` 만).
- `npx playwright test -c scripts/__tests__/sim-flow2-sidebar` ×3 → exit 0/0/1 · 16/16 · 16/16 · 15/16
- `… -g "④" --repeat-each 10` → exit 0 · 20 passed
- `… -g "②" --repeat-each 10` → exit 0 · 10 passed (단독)
- `-c scripts/__tests__/sim-flow2-sidebar/playwright.sample-toy.config.mjs` → exit 0 · 8 passed · skip 0
- `-c scripts/__tests__/sim-flow2-intake` → exit 0 · 2 passed
- `-c scripts/__tests__/sim-flow` → exit 0 · 103 passed (13.8분 · 마지막 1회)
- `cd sim && npm run test:unit` → 1회차(부하) exit 1 · 문제 7 / `node --test core/build/__tests__/serve-approval-script.test.mjs` exit 0 · 8/8 / 2회차 exit 0 · 475개 · 문제 0
- 스페이스 재현 probe → exit 1 (Space false · Enter true)
- `bash scripts/sim-charter-check.sh --mode report` → head TOTAL 36 · main TOTAL 36
- `gh pr checks 348` → charter · dup-gate · sim-unit pass
- 시험 뒤 프로세스 · 포트: 이 리뷰가 남긴 것 0 (시작 전 LISTEN pid 목록과 비교 · 새 것 없음). main 비교용 임시 워크트리(R0-1217-BB-main)는 지움.

## 로그 · 스샷
- 로그: `~/.hub-runner/reports/r0/R0-1217-BB/logs/` (sb1~3 · r10 · r2 · toy · intake · flow · unit · unit2 · probe · space-probe.spec.mjs · review-body.md)
- 스샷: 없음(SHOT_DIR 미지정 · 화면 판정은 e2e 어설션으로 함)

## Kyu 확인 항목
설계심 사이드바 맨 위가 '제안' · 그 아래 '진행 중' · 맨 아래 '경로 목록'(+ 접수 상태 한 줄) · 칸 머리를 눌러 접으면 새로고침해도 접힌 채 · 진행 중 줄을 누르면 그 말풍선으로 이동해 반짝임. (+ 칸 머리에 포커스 두고 스페이스 키로 접기가 가끔 안 먹는 것은 이번 blocker — 고친 뒤 확인)

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0). blocker 는 이 PR 안에서 고칠 몫이라 미룬 것이 아니다.
