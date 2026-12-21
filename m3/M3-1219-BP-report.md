M3-1219-BP · relay #403 APPROVE · blocker 0 nit 3 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 8c1c012c5e8c9000ab0f3a3e94c68834e4484618

**쉬운 말 결론**
- 정말 되나: 가짜 앱으로는 된다. `ds wing on` 을 보내면 바로 "켜는 중", 다 뜨면 주소가 문자로 온다. Air 의 진짜 봇과 진짜 Wing 은 아직 안 켜 봤다.
- 안전한가: 열쇠는 거절하고, 허용 안 된 사람 · 이상한 글자로는 아무것도 안 켜진다. 기존 시험도 모두 초록이다.
- 머지해도 되나: 된다. 작은 고침 3개는 나중에 해도 된다.

**Kyu 확인 항목**: 설계심 켜기 — 머지 뒤 폰에서 `ds off` → `ds wing on` → 주소 문자가 오면 열어 보기.

## 리뷰 주소
- https://github.com/CuriocityDevAi/curiocity-relay/pull/403#pullrequestreview-6434230981
- 올리기 전후로 리포(`CuriocityDevAi/curiocity-relay`)와 번호(403)를 확인함. 같은 계정이라 approve 가 막혀 COMMENT 리뷰 · 첫 줄 `판정: APPROVE`.

## [REQ] 해 본 것 (임시 HOME · 임시 상태 폴더 · 문자는 파일로만)
| 보낸 글 | 결과 | 종료 코드 |
|---|---|---|
| `ds wing on` (가짜 sim-up) | "켜는 중…" → 주소 문자 1통 · 비밀번호 없음 | 0 |
| `ds care key` · 뒤에 가짜 열쇠 붙임 | "열쇠는 터미널에서만" 한 줄 · 값은 어디에도 안 남음 | 2 |
| `ds wing on` (허용 밖 번호) | 표준 출력 없음 · 안 켬 | 5 |
| `ds wing; touch …` · `ds wing on; rm -rf x` · 줄바꿈 · `ds * on` | 안내만 · 파일 안 생김 · 안 켬 | ds.sh 0 · cmds.sh 2 |
| `ds on` 기록이 있는 채 `ds wing on` (진짜 sim-up) | "먼저 끄세요: ds off" · 문자 없음 | 5 |

- 허브 정리: 기다리는 프로세스는 부모 1 · 자기 프로세스 그룹. sim-up 에 허브 표시(`HUB_RUNNER_HUB` · `HUB_RUNNER_SIM_PROCS_DIR`)가 안 넘어간다.

## 시험 합계: 125/125 · 실패 0
`node --test <파일>` · 모두 종료 0
- `scripts/__tests__/`: ds-app-tg 9 · cmds 23 · cmds-install 31 · ds-sync-tg 5 · ds 26 · tg-session 11
- `sim/core/boot/__tests__/sim-up.test.mjs`: 20
- `bash scripts/cmds/cmds.sh --check`: 29줄 1:1 · 종료 0
- `bash scripts/sim-charter-check.sh --mode report`: PR 36 = 갈라진 자리(6989e24b) 36
- PR 의 CI(charter · sim-unit · dup-gate): 시작할 때 모두 SUCCESS

## 범용 5항
- 1~4: 해당 없음(intake · 화면 · whereOf · 단계 사진을 안 건드림)
- 5: 통과(코어 · `scripts/sim-*` 에 앱 이름이 새로 늘지 않음)

## nit 3 (고칠 줄은 PR 리뷰에 있음)
1. `scripts/tg-session.sh:63` — 봇 지침이 `ds wing on` 에도 "켜는 중(2~3분)" 을 먼저 답할 수 있다. 그러면 답이 두 번 오거나, 거절인데 "켜는 중" 이 먼저 온다.
2. `docs/sim/ds.md:10` — 빈 줄 때문에 표의 새 네 줄이 표로 안 보인다.
3. `scripts/cmds/cmds.sh` — 앱 이름을 빠뜨린 `ds key <값>` 은 값을 되읊는다. 봇은 이 길로 ds 글을 보내지 않아 지금 폰에서는 닿지 않는다.

## 미검증
- Air 의 진짜 텔레그램 봇 대화
- 진짜 Wing · 가게 · 상담봇 부팅
- 상시 설계심이 실제로 떠 있는 상태의 `ds wing on` (켜 달라는 기록만 흉내 냄)

## 그 밖
- 진짜 AI · 결제 · 메시지 호출 0 · 실채널 쓰기 0 · 코드 수정 0 · PR 가지 push 0.
- `ds.test.mjs` 뒤에 임시 폴더용 `ds.sh off` 프로세스가 하나 남아 있어, 내 시험이 띄운 것임을 확인하고 껐다. 이 PR 이 바꾸지 않은 코드(`hand_over`)에서 나온 것이다.
- 리뷰용 워크트리 `~/projects/curiocity-relay-wts/M3-1219-BP` 는 남겨 둠(변경 없음).

이연 순증감: +3 (새로 미룬 nit 3 − 끝낸 것 0)
