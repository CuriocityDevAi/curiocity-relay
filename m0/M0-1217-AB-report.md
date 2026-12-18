M0-1217-AB · relay #357 · head 878505f45 · 새 e2e 5/5 (×3) · popover ×3 (18 · 12 · 12 통과) · place main 회귀 2→0 · CI 3/3
1. 말풍선 창 기본 폭이 380px에서 320px로 줄었다. 머리줄 [접기]를 누르면 한 줄(대상 · 쓴 글 첫 줄 · [펼치기])로 줄고, 다시 열거나 새로고침해도 접힌 채다.
2. 창이 위쪽 머리줄('? 전체 안내' 포함)을 덮지 않는다. main에서 빨강이던 창 자리 시험 2건이 초록이 됐다.
3. 단, 좁은 화면(1024)에서 [화면 전체]를 고르면 펼친 창이 예전보다 레인을 조금 더 가린다. 머리줄을 피하느라 창이 아래로 내려오기 때문이다. 이때는 [접기]를 쓰면 가림이 0이다.

미검증: 마지막 `-c scripts/__tests__/sim-flow` 전체 1회. 첫 시도는 내 timeout(590초)에 걸려 끊겼는데, 그때까지 103건 중 71건 통과 · 실패 0이었다. 그 뒤 두 번 다시 돌렸지만 두 번 다 "sim-boot 허브 동시 상한(3) 초과"로 스택이 뜨지 않았다(다른 세션 몫 · 내가 남긴 프로세스 없음 · 확인함). 다시 돌릴 사람 = 오케 또는 R0 (허브 스택이 비었을 때).

## 바뀐 것 (PR #357 · 커밋 4개 · 9dc254761 중간 push → 7246e8896 → cf9b2b695 → 878505f45)
- `sim/core/shell/popover.css`: 폭은 CSS 변수 `--bubble-pop-w` 하나(기본 320px)로 정한다. 줄바꿈으로 받아서 창 안 가로 넘침이 0이다. 접힌 한 줄 모양도 여기에 넣었다.
- `sim/core/shell/flow.js`
  - 설정 `bubble_popover_width`가 있으면 그 폭을 쓴다.
  - [접기]/[펼치기]: 접힘 여부는 localStorage `sim.bubblePopover.folded`에 기억한다. Enter와 Space는 keydown에서 바로 처리한다(R0-1217-BB 교훈). 접힌 채로도 Esc와 ⌘Enter가 동작한다.
  - `shellHeadBand()`: 지도 칸 위의 칸 전부를 하나의 머리줄 영역으로 친다(단추 목록 하드코딩 없음). 가로는 화면 전체이고, 사이드바 [≡]처럼 머리줄 높이에 걸친 셸 단추도 포함한다.
  - `placePopover` 자리 고르기 순서: 고른 대상 · 바로 옆 대상 → 머리줄 → 먼 대상 → 셸 단추.
- 새 e2e `scripts/__tests__/sim-flow2-popover-size/**`: ① 폭 · 넘침 · 레인 가림 ② 접기 · 기억 · Space/Enter와 다시 그리기 겹침 · ⌘Enter ③ 머리줄 안 덮기. 설정의 모든 레인을 1440과 1024로 돌고, sample-toy로 1회 더 돈다.
- `sim-flow2-popover/stage2-popover.e2e.spec.mjs`: 창이 화면 왼쪽 끝 가까이 뜨면 끌기 시험이 오른쪽으로 끌게 했다. 확인 강도("100 넘게 옮겨짐")는 그대로다.
- `sim-flow2-popover-place`의 기대값은 바꾸지 않았다(코드 수정만으로 초록).
- 백로그 6번 줄 상태를 'PR #357'로 적었다.
- `sim-unit-floor.txt`는 바꾸지 않았다(돈 시험 502 그대로).

## 선택지 · 채택 · 이유
1. 머리줄 피하기는 세 안을 견줬다: (A) 머리줄 아래로 강제 (B) 감점 하나 (C) 단계 순서. **C를 채택했다.**
   - A는 1024에서 바로 옆 대상을 덮어 `-place` 1024가 빨강이었다(실측).
   - B는 감점 값 하나로 타임라인 경우와 1024 경우를 둘 다 맞출 수 없었다(실측).
2. 레인 가림은 같은 자리에서 예전 폭(380)과 견줬다.
   - 1440은 펼친 창도 덜 가린다: pos 2.3% vs 3.3% · cd 3.4% vs 4.2%.
   - 1024의 [화면 전체]는 펼친 창이 더 가린다: pos 9.6% vs 6.1% · cd 16.8% vs 15.8%. 접으면 0.0%다.
   - 그래서 1024는 "접은 창의 가림 < 예전 폭"으로 확인한다. 이 내용은 PR 본문에 그대로 적었다.
3. 폭 값은 320px로 정했다. 창 안 단추 · 글칸 잘림 0을 실측했다. 300px 같은 더 좁은 값은 미검증이다.

## 실측 (로그: ~/.hub-runner/reports/m0/M0-1217-AB/logs/)
- main 그대로 `-c sim-flow2-popover-place` → exit 1 · 2 failed. 실패 메시지는 "? 전체 안내"를 덮었다는 것이다(place-main.log).
- `-c sim-flow2-popover-size`를 따로 3회 → 3회 모두 exit 0 · 5/5 (size-r1~3.log).
- `-c sim-flow2-popover --repeat-each=3` → exit 0 · 18 passed (x3-popover-2.log).
  - 끌기 시험을 고치기 전에는 3 failed였다. 창이 왼쪽에 떠서 왼쪽으로 끌 자리가 없었다.
- `-c sim-flow2-popover-place --repeat-each=3` → exit 0 · 12 passed.
- `-c sim-flow2-popover-follow --repeat-each=3` → exit 0 · 12 passed.
- `cd sim && npm run test:unit` → 초록 · 502 · 문제 0건.
  - 한 번은 빨강이었다: `serve-approval-script` 7건, 내가 안 건드린 파일이다. 바로 다시 돌리니 초록이었다. 흔들림으로 본다.
- `sim-charter-check --mode report` → 합계 36 (main도 36).
- CI: charter · dup-gate · sim-unit 모두 pass.
- 망가뜨리기 (scratch · 되돌림 · 커밋 안 함):
  - 창을 닫을 때 접힘 기억을 지우게 하면 → ② 빨강 "다시 열면 접힌 채".
  - `shellHeadBand`가 null을 돌려주게 하면 → ③ 빨강 "app 1024 펼침 화면 전체 pos: 창이 머리줄 단추를 덮으면 안 된다".
- 스샷: logs/shots/.
  - folded.png · sample-toy.png · size-pos-1440.png는 이번 코드로 찍은 것이다.
  - size-pos-1024.png는 예전 코드로 찍은 것이다. 지금 코드의 1024 시험은 그 스샷 줄에 닿기 전에 끝나서 다시 찍히지 않았다.

## 범용 5항
1. intake app 필드: 해당 없음.
2. 레인 수 무관: 새 코드는 레인 이름 · 수를 보지 않는다. 새 시험은 설정의 모든 레인을 돌고 가로 넘침 0을 확인하며, sample-toy로도 돈다. 통과.
3. whereOf 레인 3개: 해당 없음.
4. 단계 사진 레인 무관: 해당 없음.
5. 앱 이름 · 경로: charter 합계가 36으로 main과 같다. 새 e2e의 레인 라벨은 설정에서 읽는다. 통과.

## 이연 순증감: 0
- 새로 미룬 것 1: 1024 [화면 전체]에서 펼친 창의 가림을 줄이기(창 안 설명 줄을 줄이는 등). Kyu 판단 몫이다.
- 끝낸 미룬 것 1: M0-1217-Z가 미뤘던 ③ "? 전체 안내" 덮음.
- 0 = 1 − 1.

워크트리: ~/projects/curiocity-relay-wts/M0-1217-AB. node_modules는 M3-1212-J 것을 symlink했고 커밋하지 않았다. 실채널 · 8094/8095 · 러너 폴더 · Air 설치본에는 쓰지 않았다.
