M3-1217-RA · relay #340 APPROVE · blocker 0 nit 3 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 394dcd0c1d3999d9f59abf56badf630245de748e

## 쉬운 말 결론
- 진단이 맞다: main 에서 늘 빨갛던 Shift+클릭 시험은 앱 고장이 아니다. #325 이후 말풍선 창이 고른 카드 바로 옆에 뜨고(계획서 3-3 대로), 옆 카드를 가려서 시험이 그 창을 눌렀다. 옛 시험을 두 시점에 직접 돌려 재현했다(#324 초록 · #325 빨강).
- 시험은 느슨해지지 않았다: 원래 약속(단계 0 · 앱 이벤트 0 · 대상 2개 · Esc 로 풀림)이 모두 남았고 단언이 5개 더 붙었다. Esc 가 대상을 안 비우게 한 줄 망가뜨리면 빨강이 된다.
- 머지해도 된다: 3회 연속 12/12 · sim-flow 103/103 · CI 초록 · main 과 충돌 없음.

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/340#pullrequestreview-6388828789 (COMMENTED · 같은 계정이라 COMMENT · 본문 첫 줄 `판정: APPROVE` · commit_id 394dcd0c1d3999d9f59abf56badf630245de748e)
- 리포 · PR 번호를 올리기 전에 두 번, 올린 뒤에 한 번 확인함(`CuriocityDevAi/curiocity-relay` #340).
- head 는 시작할 때와 올릴 때 모두 394dcd0c1d3999d9f59abf56badf630245de748e 로 그대로였다.

## 실측 (worktree ~/projects/curiocity-relay-wts/M3-1217-RA · head detach · own-stack 임시 포트 · SIM_PORT 비움 · 상시 8094/8095 · 실채널 · 러너 폴더 안 씀)
| 명령 | 종료 | 결과 |
|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-timeline` ×3 | 0/0/0 | 12 passed ×3 (1.4m · 1.3m · 1.3m) |
| main 의 옛 #5 + `sim/core/shell`@a53055679 · `-g "Shift\+클릭 → 단계 0"` | 0 | 1 passed |
| 같은 것 @accc13c2e (#325) | 1 | 1 failed · `Received length: 1` — 진단 재현 (a53055679..accc13c2e 사이 sim 코드 변경은 #325 뿐) |
| 망가뜨리기(scratch worktree · 커밋 안 함): `app.js` Esc 분기 `clearSel()` → `render()` | 1 | #5 ✘ `:129` Expected length 0 / Received 2 · 원복 후 scratch worktree 삭제 |
| `npx playwright test -c scripts/__tests__/sim-flow` | 0 | 103 passed (14.2m) |
| `bash scripts/sim-charter-check.sh --mode report` | 0 | head TOTAL:36 · origin/main(bc3741172) TOTAL:36 |
| `gh pr checks 340` | 0 | charter · dup-gate · sim-unit pass |
| `git merge-tree --write-tree origin/main 394dcd0c1` | 0 | 충돌 없음 |
- 로그: /private/tmp/claude-501/s/593065429262/scratchpad/logs/ (tl1-3.log · bis-*.log · break.log · flow.log)

## 약속 유지 (diff 대조)
- 그대로 남은 단언: 단계 0 · 앱 이벤트 0 · 대상 2개 · 장바구니 화면 안 열림 · 프레임 top 불변 · 팝업 입력칸 포커스 · Esc 뒤 대상 0 · 단계 0 · 다시 누르면 앱 조작이 된다.
- 새로 붙은 단언: 첫 클릭 직후 앱 이벤트 0 · 창이 보임 · 다음 대상이 창에 가리지 않음 · 대상 순서 · 창에 "대상: <설정 label>" · Esc 뒤 창 닫힘 · Esc 뒤 앱 이벤트 0.
- 바뀐 것은 고르는 순서(왼쪽→오른쪽 대신 오른쪽→왼쪽)뿐이다.

## 범용 5항
1. intake app 필드 — 해당 없음 (intake 를 쓰지 않음)
2. 레인 수 무관 — 통과 (레인 id · label 을 /sim-config.json 에서 읽음 · 레인 2개를 가정하지 않음)
3. whereOf 레인 3개 — 해당 없음
4. 단계 사진 레인 무관 — 해당 없음
5. 앱 이름 · 경로 금지 — 통과 (charter 36 = main 36 · label 비교는 설정 값으로 함)

## nit (막지 않음)
1. 사용성: 계획서 3-3 은 "바깥 클릭으로 안 닫힘 — Shift+클릭으로 더 고르기 때문"이라고 하는데, 창이 오른쪽 이웃을 가려 그 "더 고르기"가 막힌다. 시험은 순서를 바꿔 피했을 뿐이다. `placePopover` 후속 일감 후보(C 쪽 주인).
2. `coveredBy` 는 맨 위 요소가 IFRAME 이면 null 이라, 다른 레인 iframe 이 덮어도 통과한다.
3. 같은 파일의 `/cd → /cd/ · /pos → /pos/` 시험과 "POS 로 새지 않는다" 주석은 아직 앱 이름이 박혀 있다(이 PR 이전부터 · diff 밖).

## 이연
- 새로 미룸 0 · 끝낸 미룸 0 → 순증감 0 (nit 1 은 판단거리로만 남김 · M1 이 남긴 sim-flow #31 흔들림은 이번 1회에서 안 나와 판정 못 함 · 그대로 둠).
