R0-1219-JY · relay #439 · head 54a4eb276e113740712594eec3dae60c12beff5c · 서버명 머리 · 초록 · 막대(살아 있을 때만) · 파이프에 색 0 · 설치 줄 그대로

**쉬운 말 결론**
1. `ds … on` 의 줄이 `[서버명] 11:45:38 설명` 꼴로 나온다. 서버명은 켜지는 맥이 스스로 알려 준 이름이다.
2. 스피너와 막대가 초록이다. 막대는 정말 움직일 때만 5초쯤에 하나씩 쌓이고, 멈추면 그 자리에 선다.
3. 가짜 켜기로만 확인했다. 진짜 `ds wing on` 은 아직 안 해 봤다. 머지 뒤 맥마다 설치 한 줄을 다시 쳐야 보인다.

보이는 꼴:
```
[서버명] 11:45:38 떴음 · …
[서버명] ⠇ 켜는 중 · 2분 15초 ||||||
[서버명] ■ 멈춤 · 60초째 새 움직임 없음 · 켜기 시작한 지 3분 10초 ||||||
```

**Kyu 확인 항목**: 도구 — 설치 한 줄을 다시 친 뒤 다음 `ds wing on` 에서 서버명 · 초록 스피너 · 막대가 보이는지.

## 머지 뒤 맥마다 칠 한 줄 (그대로 · 안 바뀜)
맥북프로:
```bash
if S=$(gh api -H 'Accept: application/vnd.github.raw' repos/CuriocityDevAi/curiocity-relay/contents/scripts/cmds/install.sh); then bash -c "$S" cmds mbp && exec zsh; else echo '✗ 못 받았습니다. 먼저 칠 것: brew install gh && gh auth login'; fi
```
Air 는 `cmds mbp` 를 `cmds air` 로, iMac 은 `cmds imac` 으로 바꾼다.

## 내기 전에 — 스스로 깨뜨려 본 것
- 멈췄는데 막대가 계속 쌓임: 안 쌓임. 막대 5초 간격은 진짜 값 그대로, 멈춤 기준만 10초로 줄이고 신호를 약 20초 끊음 → 막대 4개에서 섬, 초록 꺼짐 → 신호가 다시 오자 5개, 6개로 하나씩. 시계로 나오는 "굽는 중 · 3분 지남" 글에도 안 속음.
- 러너 로그에 색 글자: 0. 파이프로 받은 켜기 7개에서 제어 글자 0, 허브 표시가 있으면 터미널이어도 0, `NO_COLOR` 면 색 글자 0.
- 켜기 글의 주소 줄이 바뀜: 안 바뀜. main 과 나란히 돌려 켜기 7개 + `ds wing off` 모두 머리를 빼면 글 · stderr · 종료 코드 같음(일부러 4 로 끝나는 가짜).

## 알아 둘 것
- CPU 는 최근 10초로 재므로, 글 없이 CPU 만 쓰던 켜기가 멈추면 막대가 두 개쯤 더 쌓인 뒤 설 수 있다. 코드를 읽어 안 것이고 따로 재지 않았다.
- 켜지는 맥에 이어지기 전에 나온 줄("켜는 중… (보통 2~3분)")은 이름이 올 때까지 잠깐 기다렸다가 나온다. 찍히는 시각은 원래 나온 시각이다. 끝까지 못 닿으면 `[?]` 로 나온다.
- `ds watch on` · `ds sync on` 은 움직임을 재는 것이 원래 없어 막대도 안 쌓인다(전과 같음).

## 선택지 · 채택 · 이유
- 이름 얻기: A) 켜기 전에 ssh 로 따로 묻기 · B) 켜기와 같은 연결에서 신호로 받기 · C) 설정에 적기
- 채택 B. 연결이 늘지 않고 공개 저장소에 이름을 안 적어도 된다.
- 스피너 줄 머리는 `[서버명]` 만 붙였다. Kyu 가 적은 꼴에 시각이 없고, 지난 시간이 이미 보인다.

## 바꾼 파일
`scripts/cmds/on-show.pl` · `scripts/cmds/cmds.sh` · `docs/cmds.md` · 시험 `ds-on-show.test.mjs` · `cmds.test.mjs`
- 일감의 [BUILD] 에 없던 것: `cmds.sh`(이름을 켜지는 맥에서 받아 오는 자리) · `docs/cmds.md`(설명) · `cmds.test.mjs`(옛 줄 꼴을 기대하던 4건이 빨강이 되어 새 꼴로 고침). `on-pulse.mjs` 는 고칠 것이 없었다.

## 돌린 것 (한 번에 하나씩)
| 명령 | 종료 코드 | 합계 |
|---|---|---|
| `node --test --test-concurrency=1 scripts/__tests__/ds-on-show.test.mjs` | 요약만 읽음 | 12/12 (새 4) |
| `node --test --test-concurrency=1 scripts/__tests__/cmds.test.mjs` | 0 | 25/25 |
| `node --test --test-concurrency=1 scripts/__tests__/cmds-install.test.mjs` | 0 | 38/38 |
| `cmds.sh --check` · `node --check on-pulse.mjs` | 0 | 목록 35 = 함수 |
| `perl -c on-show.pl` · `bash -n cmds.sh` | 통과 | - |
| `sim-charter-check.sh --mode report` | 요약만 읽음 | 합계 36 (#438 리뷰가 적은 main 값 36 과 같음) |

- CI(#439): charter · sim-unit · dup-gate 초록. 원격 가지 커밋 = 내 HEAD 확인. 머지 가능 여부는 GitHub 이 아직 UNKNOWN 으로 답했다.
- 이 시험 파일들은 CI 가 돌리지 않는다(#438 때와 같음). 이 저장소에는 `package.json` 이 없어 따로 돌릴 타입 검사 · lint 가 없다.
- 진짜 AI · WhatsApp · 결제 0. 상시 설계심과 켜져 있는 것은 켜고 끄지 않았다.

## 미검증
- 진짜 `ds wing on` · 진짜 ssh 로 다른 맥에서 켜기(가짜 ssh 시험만).
- 켜는 도중 창 크기를 바꿀 때(그릴 때마다 너비를 다시 읽게 했지만 해 보지 않음).

## 범용 5항
1~4 해당 없음(채널 · 레인 · 단계 사진을 안 건드림) · 5 통과(`sim/` 변경 0 · 헌장 합계 36).

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)
