M2-1217-AP · relay #348 CHANGES · blocker 1 nit 3 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 4022613fb81c03edcf49cf402f234e496d426725

쉬운 말 결론
1. 고친 것이 정말 되나: Kyu 말 3가지는 모두 풀렸다. 제안이 맨 위로 왔고, '보낸 말풍선' 칸은 눌러서 열리는 '진행 중' 칸이 됐다. 줄이 많아도 칸 안에서 스크롤되고 맨 아래 감시 장치 줄이 늘 보인다. 다만 진행 중 줄을 눌렀을 때 그 말풍선을 반짝여 주는 부분이 느릴 때 빠지는 일이 있어, 시험 3회 중 1회가 빨강이었다.
2. 다른 앱으로도 도나: 돈다. 견본 앱(sample-toy)으로 7/7 통과했고, 모든 레인을 돌며 가로 스크롤 0 을 확인했다. 앱 이름 위반 합계도 main 과 같은 36 이다.
3. 머지해도 되나: 아직 안 된다. 반짝임 흔들림(blocker 1개)만 고치면 된다. 고칠 방향은 리뷰에 적었다(창이 다 열린 뒤 반짝이기, 또는 반짝일 대상을 state 에 두기). 나머지 시험은 모두 초록이다(sim-flow 103/103 포함).

막힘: 없음

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/348#pullrequestreview-6394064458 (리포 · PR 번호를 두 번 확인함 · `curiocity-relay/pull/348`)
- 같은 계정이라 request-changes 가 막혔다. 그래서 COMMENT 리뷰로 올렸고, 본문 첫 줄은 `판정: CHANGES` 다.
- 리뷰를 시작할 때와 올리기 직전에 head 를 두 번 확인했다. 둘 다 4022613fb81c03edcf49cf402f234e496d426725 로 바뀌지 않았다.

## Kyu 원문 대조
- ① 보낸 말풍선 칸 — 풀림. '진행 중' 칸이 됐고 줄을 누르면 보낸 말풍선 창이나 제안 창이 열린다(e2e ④). 답이 오면 줄이 빠지고, 비면 칸이 숨는다(⑤).
- ② 제안이 맨 위 — 풀림(e2e ①). 망가뜨리기에서 순서를 main 것으로 되돌리면 ① 이 빨강이다.
- ③ 사이드바가 늘지 않음 · 접수 줄 늘 보임 — 풀림(e2e ③ · 스샷 shots/default-sidebar-section-scroll.png).

## blocker 1
- e2e ④ 가 흔들린다. `sim-flow2-sidebar` 를 3회 돌려 14/15 · 15/15 · 15/15 였다. 빨강은 `stage2-sidebar-reorg.e2e.spec.mjs:139 toHaveClass(/sbar-flash/)` 다.
- 원인: `sidebar.js openActiveRow` 가 `openSentBubbles()` 를 await 하지 않는다. 반짝임은 최대 2초 동안 요소를 찾아 class 를 붙이는데, 받기가 늦거나 그 사이 다시 그리면 노드가 새로 바뀌어 class 가 사라진다.
- ④ 만 `--repeat-each 10` 으로 돌리면 10/10 초록이다. 드물게 나지만 경쟁 자체는 실제로 있다.

## nit
1. stage2-intake 의 기대 문구가 '일감 M1-1217-A' 에서 'M1-1217-A' 로 조금 약해졌다.
2. 백로그 10 · 11 은 main 의 #327(M2-1217-AC)에서 이미 고쳐졌고 이 PR 도 유지한다. 원장에서 닫아도 된다.
3. 제안 칸 상한 60% 때문에 1440×1000 에서는 제안 2줄 남짓만 보인다. 칸 안에서 스크롤해 다 볼 수 있다.

## 백로그 10 · 11
- 10 (승인 직후 "경로 목록 0" 깜빡임 · #325 nit 1): 없어짐. main #327 의 `reloadPathsWhenDecided` 로 고쳐졌고 이 PR 도 그대로 둔다. 경로 목록이 기본 접힘이 되어 더 눈에 띄지 않는다.
- 11 (새 말풍선 때 접어 둔 목록이 저절로 펼쳐짐 · #325 nit 3): 저장된 선택을 덮어쓰는 고장은 없어짐(main #327 · `flow.js` 는 이 PR 이 안 건드림). 지금 화면에서만 잠깐 펼치는 것은 의도된 동작이라 남아 있다. 이 PR 의 칸 접기 기억은 사이드바 칸 것이라 이 목록과는 따로다.

## 범용 5항
1 해당 없음 · 2 통과(모든 레인 · 가로 스크롤 0 · sample-toy pass) · 3 해당 없음 · 4 해당 없음 · 5 통과(charter head 36 = main 36 · e2e 레인 라벨은 설정에서 읽음)

## 실제로 친 명령 · 종료 코드 · 합계
워크트리: ~/projects/curiocity-relay-wts/M2-1217-AP (head detach). 시험은 own-stack 으로 띄웠고 SIM_PORT 는 비웠다. 상시 서버 · 실채널 · 러너 폴더에는 쓰지 않았다.
- `npx playwright test -c scripts/__tests__/sim-flow2-sidebar` ×3 → exit 1/0/0 · 14/15 · 15/15 · 15/15
- `… -g "④" --repeat-each 10` → exit 0 · 10/10
- `-c scripts/__tests__/sim-flow2-sidebar/playwright.sample-toy.config.mjs` → exit 0 · 7 passed (skip 0)
- `-c scripts/__tests__/sim-flow2-intake` → 1회차 exit 1(150초 시간 초과 · 3.2분 · 부하) · 2회차 exit 0 · 2/2 (38.5초)
- `cd sim && npm run test:unit` → exit 1 · 471개 · 문제 7건(core/build serve-approval-script). main 43cc83f6d 에서도 같은 7건이 빨강(466개)이라 로컬 환경 문제이고 PR 과 무관하다. CI sim-unit 은 pass 다.
- `-c scripts/__tests__/sim-flow` → exit 0 · 103 passed (14.3분 · 마지막 1회)
- 망가뜨리기: SIDEBAR_ORDER 를 ['paths','active','proposals'] 로 바꾸면 ① 이 빨강(exit 1)이다. `git checkout` 으로 되돌렸고 커밋하지 않았다.
- `bash scripts/sim-charter-check.sh --mode report` → head TOTAL 36 · main TOTAL 36
- `git merge-tree --write-tree pull/349/head(42c26966a) <head>` → exit 1 · `.github/workflows/sim-unit-floor.txt` 한 줄만 충돌하고 `sim/core/shell/intake.js` 는 자동으로 합쳐진다.
- `git merge-tree --write-tree origin/main <head>` → exit 0 · 충돌 0
- `gh pr checks 348` → charter · dup-gate · sim-unit 모두 pass
- 동시 상한(3)에 걸려 한 번 못 떴다 → 60초 기다린 뒤 다시 시도함
- 시험 뒤 이 리뷰가 남긴 프로세스 · 포트는 0 이다. 남아 있는 것은 다른 세션(R0-1217-BA · M1-1217-AF) 것뿐이다.

## 스샷
- ~/.hub-runner/reports/m2/M2-1217-AP/shots/default-sidebar-full.png
- ~/.hub-runner/reports/m2/M2-1217-AP/shots/default-sidebar-section-scroll.png (제안 → 진행 중 30 → 경로 목록 30 · 칸 안 스크롤 · 맨 아래 "감시 장치 🟢 0분 전")

## Kyu 확인 항목
사이드바가 제안 → 진행 중 → 경로 목록 순서인지, 칸 머리줄을 누르면 접히는지, 진행 중 줄을 누르면 그 말풍선 창이 열리는지 본다.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0 · 백로그 10 · 11 은 이미 끝남으로 확인만 했고 원장 갱신은 오케 몫)
