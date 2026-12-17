R0-1217-BE · relay #348 APPROVE · blocker 0 nit 2 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 8756f0083730e6d2304a2cb98714350d29793b75

쉬운 말 결론
1. 고친 것이 정말 되나: 된다. 칸 머리줄을 스페이스나 엔터로 접는 순간 사이드바가 다시 그려져도, 이제 한 번만 정확히 접힌다. 일부러 그 순서를 10번 만들어도 10번 다 맞았다. 지난번 반짝임 문제도 다시 생기지 않았다(20번 중 20번 반짝임).
2. 다른 앱으로도 도나: 돈다. 견본 앱(sample-toy) 8/8, 건너뜀 0. 앱 이름 위반 합계는 main 과 같은 36이다.
3. 머지해도 되나: 된다. 시험이 모두 초록이다(사이드바 3회 16/16, 전체 흐름 103/103, 단위 475개, CI 3/3). 머지 전에 main 을 합치면서 숫자 한 줄(`sim-unit-floor.txt`) 충돌만 풀면 된다.

막힘: 없음

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/348#pullrequestreview-6401238566 (`curiocity-relay/pull/348` 확인 · commit_id 8756f0083…)
- 올리기 전 리포 · PR 번호 두 번 확인(`gh api repos/CuriocityDevAi/curiocity-relay` → full_name · `gh pr view 348` → 348 + head). head 는 시작 · 올리기 직전 모두 8756f0083730e6d2304a2cb98714350d29793b75.
- APPROVE 가 같은 계정이라 막힘(`Can not approve your own pull request` · 422) → COMMENT 리뷰 · 본문 첫 줄 `판정: APPROVE`.

## BB · AP 지적 대조
- BB blocker 1 (Space × 다시 그리기 → 접힘 안 먹음/두 번 뒤집힘) — 풀림. `sim/core/shell/sidebar.js:258-268` 한 번만 만드는 `.sbar-body` 에 위임 keydown(Space/Enter · 수식키 무시 · preventDefault 로 keyup click 차단 · repeat 무시). `:285-286` 주석 실제 동작대로. e2e ② `stage2-sidebar-reorg.e2e.spec.mjs:96-105` 가 keydown → render() → keyup 을 Space ×2 · Enter ×2 로 true/false 번갈아 기대(안 먹음 · 두 번 뒤집힘 둘 다 잡음) + 포커스 유지. `-g "②" --repeat-each 10` → 10/10.
- BB nit 1 (제안 칸 상한 60%) — 안 풀림 · Kyu 실기 몫 · nit 유지. nit 2(sbStartFlash 기록) · nit 3(로컬 sim-unit 흔들림) — 기록 몫 · 이번 sim-unit 문제 0.
- AP blocker (④ 반짝임 흔들림) — 되살아나지 않음. `-g "④" --repeat-each 10` → 20/20. ④-2 변경(`:164-165`)은 느린 route 전에 줄이 선 것을 기다리는 것 — 기다림 추가 · 반짝임 어설션 그대로(약화 아님).
- 시험을 약하게 바꿔 초록이 된 곳: 없음(intake · stage2-sidebar 기대 변경은 칸 이동에 따른 것 · AP/BB 에서 이미 판정).

## 실제로 친 명령 · 종료 코드 · 합계
워크트리 `~/projects/curiocity-relay-wts/R0-1217-BE`(head detach · node_modules 는 M3-1212-J 것 symlink · 끝나고 지움). own-stack(SIM_PORT · SIM_SP_PORT unset). 상시 서버 8094/8095 · 실채널 · Air 설치본에 쓰지 않음 · 러너 폴더는 fetch · worktree add/remove 만.
- `npx playwright test -c scripts/__tests__/sim-flow2-sidebar` ×3 → exit 0/0/0 · 16/16 · 16/16 · 16/16
- `-c scripts/__tests__/sim-flow2-sidebar/playwright.sample-toy.config.mjs` → exit 0 · 8 passed · skip 0
- `… -g "④" --repeat-each 10` → exit 0 · 20 passed
- `… -g "②" --repeat-each 10` (Space · Enter × 다시 그리기) → exit 0 · 10 passed
- `-c scripts/__tests__/sim-flow2-intake` → exit 0 · 2 passed
- `cd sim && npm run test:unit` → exit 0 · 파일 43 · 돈 시험 475 · 바닥 475 · 문제 0
- `-c scripts/__tests__/sim-flow` → exit 0 · 103 passed (13.7분 · 마지막 1회)
- `bash scripts/sim-charter-check.sh --mode report` → head TOTAL 36 · main(bd17c376f · 임시 워크트리 R0-1217-BE-main · 지움) TOTAL 36
- `gh pr checks 348` → charter · dup-gate · sim-unit pass
- `git merge-tree --write-tree origin/main(bd17c376f) <head>` → exit 1 · `.github/workflows/sim-unit-floor.txt` 만 충돌(nit · main 35커밋 앞섬)
- `git merge-tree --write-tree pull/353/head(a96ca6ba0) <head>` → exit 1 · `.github/workflows/sim-unit-floor.txt` 만 충돌(nit)
- 시험 뒤 프로세스 · 포트: 시작 전후 LISTEN 비교 · 새로 보인 것은 모두 다른 세션(M1-1218-A · M0-1217-AB · storeport-sim 등) 것 · 이 리뷰가 남긴 것 0.
- 망가뜨리기: 이번엔 안 함(M1-1217-AG 가 같은 리스너 `return;` 로 ② 빨강 확인 · 코드 읽기로 대조).

## 로그 · 스샷
- 로그: `~/.hub-runner/reports/r0/R0-1217-BE/logs/` (summary.txt · sb1~3 · toy · r4x10 · r2x10 · intake · unit · flow · ports-before/after · review-body.md)
- 스샷: 없음(SHOT_DIR 미지정 · 판정은 e2e 어설션)

## Kyu 원문 대조
- 보낸 말풍선 칸 → '진행 중' 칸(답 안 온 것만 · 누르면 그 말풍선 + 반짝임 · e2e ④ ⑤) — 풀림
- 제안이 맨 위(e2e ① 순서) — 풀림
- 아래로 끝없이 안 길어짐(칸 높이 상한 · 칸 안 스크롤 · 바닥 줄 늘 보임 · e2e ③) — 풀림

## 범용 5항
1 intake app 필드 — 해당 없음(intake 를 쓰지 않음) · 2 레인 수 무관 — 통과(⑥ 설정의 모든 레인 · 가로 스크롤 0 · sample-toy 8/8 skip 0) · 3 whereOf 레인 3개 — 해당 없음 · 4 단계 사진 — 해당 없음 · 5 앱 이름 · 경로 — 통과(charter 36 = 36 · 새 코어 줄에 앱 이름 · 경로 · 업무 용어 없음)

## nit
1. main 이 35커밋 앞서 `sim-unit-floor.txt` 한 줄 충돌(#353 과도 같음) — 머지 전 합치고 CI 실측 값으로.
2. 제안 칸 상한 60% — Kyu 실기 판단(AP nit 3 · BB nit 1 이어짐).

## Kyu 확인 항목
설계심 사이드바 맨 위가 '제안' · 그 아래 '진행 중' · 맨 아래 '경로 목록'(+ 접수 상태 한 줄) · 칸 머리를 눌러(또는 스페이스 · 엔터) 접으면 새로고침해도 접힌 채 · 진행 중 줄을 누르면 그 말풍선으로 이동해 반짝임.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0). 제안 칸 상한 60% nit 은 이어지는 것이지 새로 미룬 것 아님.
