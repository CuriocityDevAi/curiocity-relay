R0-1219-KR · relay #443 APPROVE · blocker 0 nit 1 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head d33959910554b257ab9fe79eac3660cb30b1825e

**쉬운 말 결론**
1. 정말 된다: 켜는 동안 막대가 `||||` 대신 이어진 줄 `━━━━` 로 나오고, UTF-8 이 아닌 설정에서는 `====` 로 나온다.
2. 전과 똑같다: 쌓이고 서는 규칙 · 색 · 너비 처리가 main 과 같다. 바뀐 코드는 글자를 고르는 곳뿐이다.
3. 머지해도 된다. 머지 뒤 맥북프로에서 설치 한 줄을 다시 쳐야 보인다.

**Kyu 확인 항목**: 도구 — 설치 한 줄을 다시 친 뒤 `ds … on` 의 막대가 `━━━━` 로 이어져 보이는지.

## 리뷰
- https://github.com/CuriocityDevAi/curiocity-relay/pull/443#pullrequestreview-6537389767 (`curiocity-relay/pull/443` 확인 · 본 commit 도 위 head 와 같음)
- 같은 계정이라 `--approve` 는 막혔고, COMMENT 리뷰 첫 줄에 `판정: APPROVE` 로 올렸다.

## 찍어 본 한 줄 (가짜 신호 · 가짜 터미널 · 막대는 0.1초에 하나로 빠르게)
```
UTF-8 80칸      [AIR-M1] ⠏ 켜는 중 · 3초 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
UTF-8 40칸      [AIR-M1] ⠏ 켜는 중 · 3초 …━━━━━━━━━━━━━
UTF-8 32칸      [AIR-M1] ⠏ 켜는 중 · 3초 …━━━━━
UTF-8 20칸      [AIR-M1] ⠏ 켜는 중 · 3초
LC_ALL=C 80칸   [AIR-M1] ⠏ 켜는 중 · 3초 =============================
LC_ALL=C 40칸   [AIR-M1] ⠏ 켜는 중 · 3초 …=============
```

## 막는 것 세 가지
- 쌓이는 규칙: main 과 PR 의 `on-show.pl` 에 같은 신호(움직임 → 2.5초 멈춤 → 움직임)를 넣었더니 막대 개수가 같다. 멈춤 동안 9에서 서고, 다시 움직이면 10부터 하나씩. 멈춤 기준은 시험용 1초로 줄여 쟀다(기본 60초 코드는 안 바뀜).
- 너비: 신호가 온 뒤 가장 긴 줄이 40칸에서 39, 32칸에서 31. 20칸은 글만으로 24칸이라 넘치지만 main 도 같고, 줄바꿈을 끄는 처리가 그대로 있다. 첫 신호 전의 안내 줄은 55칸이며 이것도 main 과 같다.
- UTF-8 아님: `LC_ALL=C` · 셋 다 없음 · `ko_KR.eucKR` → `=`. `LANG=ko_KR.UTF-8` · `en_US.utf8` · `LC_CTYPE=UTF-8` → `━`.

## nit 1 (안 고쳐도 됨)
- 터미널에서 너비가 "애매한" 글자를 두 칸으로 보이게 켜 둔 경우에만 `━` 막대의 오른쪽이 창 끝에서 잘릴 수 있다. 기본 설정에서는 해당 없다.

## 친 명령 · 종료 코드 (시험 합계 76/76)
- `node --test scripts/__tests__/ds-on-show.test.mjs` → 13/13 · 종료 0
- `node --test scripts/__tests__/cmds.test.mjs` → 25/25 · 종료 0
- `node --test scripts/__tests__/cmds-install.test.mjs` → 38/38 · 종료 0
- `perl -wc scripts/cmds/on-show.pl` · `node --check scripts/__tests__/ds-on-show.test.mjs` · `git diff --check origin/main...HEAD` → 통과
- 이 head 의 CI: charter · sim-unit · dup-gate 초록
- 시험 묶음은 한 번에 하나만 돌렸다. `cmds` 묶음 옆에서 가벼운 막대 측정 스크립트를 같이 돌렸다.
- 로그: `/private/tmp/claude-501/s/119785670343/scratchpad/t1.log` · `/private/tmp/claude-501/s/119785670343/scratchpad/t2.log` · `/private/tmp/claude-501/s/119785670343/scratchpad/t3.log` · `/private/tmp/claude-501/s/119785670343/scratchpad/drive.log`

## 안전
- 진짜 `ds` 명령은 치지 않았다. 시험은 임시 HOME 의 가짜 켜기라 Kyu 가 켜 둔 `ds wing on` 은 건드리지 않았다. 진짜 AI · 결제 · 메시지 0.
- 코드 수정 · PR 가지 push 없음. 리뷰용 worktree 는 지웠다.

## 미검증 · 해당 없음
- 미검증: Kyu 맥북프로의 실제 터미널 앱에서 보이는 모양.
- 범용 5항 해당 없음: intake · 레인 · whereOf · 단계 사진 · `sim/core` 를 고치지 않은 PR.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0)
