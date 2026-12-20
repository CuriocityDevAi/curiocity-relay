M1-1219-BK · relay #395 APPROVE · blocker 0 nit 4 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 21827f52cf9112756466c5c18b2dc35222fa9f07

## 쉬운 말 결론
1. 정말 되나: 된다. 칸이 넷 · 다섯이면 타임라인이 칸마다 28px 한 줄이 되고, 누른 칸만 펼친다. 1280 · 1440 노트북 폭에서 크롬과 Safari 엔진(webkit) 모두 단추가 다 눌렸고 가로 스크롤은 0 이다.
2. 전과 같은가 · 안전한가: 칸 둘 · 셋은 main 과 똑같다(타임라인 HTML과 재어 본 크기 · 위치가 모두 같다). 단위 시험 791 초록, charter 36 으로 main 과 같다.
3. 머지해도 되나: 된다. 다만 main 이 앞서 나가서 `sim-unit-floor.txt` 한 줄이 충돌한다. main 을 합친 뒤 바닥 값을 798 로 적으면 된다(합쳐서 돌려 보니 798 초록).

Kyu 확인 항목: 없음.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/395#pullrequestreview-6432302546. 리포와 PR 번호는 올리기 전에 두 번 확인했다(`CuriocityDevAi/curiocity-relay` #395). 올린 뒤에도 `curiocity-relay/pull/395` 인지 다시 확인했다.
- 같은 계정이라 `--approve` 가 거절됐다("Can not approve your own pull request"). 그래서 COMMENT 리뷰로 올렸고 본문 첫 줄을 `판정: APPROVE` 로 했다. 리뷰 상태는 COMMENTED, commit_id 는 21827f52c 이다.
- head 는 시작할 때와 올릴 때 모두 21827f52cf9112756466c5c18b2dc35222fa9f07 로 같았다.

## 실제로 친 명령 (worktree ~/projects/curiocity-relay-wts/M1-1219-BK · 빈 포트 own-stack · 상시 서버 · 실채널 · 러너 폴더에 쓰지 않음)
| 명령 | 종료 | 합계 |
| --- | --- | --- |
| `cd sim && npm run test:unit` (PR head) | 0 | 791 통과 · 바닥 791 · 문제 0 |
| `bash scripts/sim-charter-check.sh --mode report` (PR head / origin/main f366eb100) | 0 / 0 | 36 / 36 |
| `npx playwright test -c sim/core/shell/__tests__/lane-host.playwright.config.mjs review-bk lane-wrap --project chromium` | 0 | 14 통과 |
| 같은 것 `--project webkit` | 0 | 13 통과 + flaky 1. 칸 1개 시험이 첫 빈 화면에서 30초 멈췄다가 재시도로 통과했다. 설정 파일에 적힌 기존 증상이다 |
| main(8b504b552) 에서 탐침, 칸 2 · 3만 (`BK_MAIN=1`) | 0 | 1 통과 · 값이 PR 과 모두 같다 |
| PR 에 origin/main 을 로컬에서만 합친 뒤(push 안 함) `npm run test:unit` | 0 | 798 통과 · 바닥 796 |

- 리뷰용 탐침 `sim/core/shell/__tests__/review-bk-lane-wrap.e2e.spec.mjs` 는 worktree 에만 두었고 커밋하지 않았다. 칸 2 · 3 · 4 · 5 × 폭 1280 · 1440 에서 다음을 잰다: 레인 높이, 접는 단추와 [버리기] · [통과로 종료] 가 실제로 눌리는 자리인지(elementFromPoint), 가로 스크롤. 칸 4 · 5 는 한 칸을 펼친 뒤 다시 잰다.
- 결과: 칸 2 · 3 은 레인 높이 104 로 main 과 같다. 칸 4 · 5 는 28 이고, 한 칸을 펼치면 104 + 28 들이다. 단추는 모두 눌렸고 가로 스크롤은 0 이다. 크롬과 webkit 값이 같다.
- 사진(로컬 scratchpad · 커밋 안 함): /private/tmp/claude-501/s/855405229456/scratchpad/shots/ (main-chromium-{2,3}-{1280,1440}.png · pr-*.png · pr-webkit-5-1280.png)
- 칸 2 · 1440 사진 1장은 바이트만 달랐다. 눈으로 보면 같은 그림이고 재어 본 값도 모두 같다. 그림 압축 흔들림으로 본다.
- CI(PR head): charter · sim-unit · toy/replay · dup-gate · result 는 SUCCESS 다. sim-e2e 는 꺼져 있어 SKIPPED 다.

## 범용 5항
1. intake app: 해당 없음
2. 레인 수 무관: 통과
3. whereOf 3레인: 해당 없음
4. 단계 사진: 해당 없음
5. 앱 이름 · 경로: 통과(charter 36 = main 36 · e2e 라벨은 설정에서 읽음)

## nit
1. 머지 전에 `sim-unit-floor.txt` 충돌을 풀고 바닥 값을 798 로 적어야 한다.
2. `lanesWrap()` 이 꺼진 칸까지 센다. 그래서 칸 넷 중 하나를 끄면 보이는 칸은 셋이어도 얇은 줄이 된다. 칸 배치(#388)와 같은 기준이긴 하다.
3. 펼친 칸을 기억하는 값(`sim.timeline.open.<id>`)에 설정에서 빠진 칸이 남아도 지우지 않는다.
4. 대화 칸은 대화 글이 있어도 접힌 줄에 "아직 안 걸음 · 0걸음" 으로 보인다.

## 선택 3줄
- 선택지: A. main 을 합쳐 충돌이 있다는 이유로 CHANGES · B. 충돌을 nit 로 적고 APPROVE
- 채택: B
- 이유: blocker 기준(CI 빨강 등)에 들지 않고, 충돌은 숫자 한 줄이며, 합쳐서 798 초록인 것을 확인했다.

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0 · nit 4 는 #395 작성자 몫)
