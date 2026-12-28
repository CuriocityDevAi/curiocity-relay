# 단축 명령 — 어디서든 `cmds` (M2-1213-AC)

이름은 "대상 + 동작" 두 단어. `cmds` 를 치면 **지금 그 자리에서 먹는 명령만** 나온다. 대상만 치면(`air`) 그 대상의 동작이 나온다.
명령 목록은 여기 적지 않는다 — 정본은 [`scripts/cmds/commands.txt`](../scripts/cmds/commands.txt) 하나다.

## 설치 · 업데이트 (기기마다 한 줄 · 다시 돌려도 됨)

```bash
if S=$(gh api -H 'Accept: application/vnd.github.raw' repos/CuriocityDevAi/curiocity-relay/contents/scripts/cmds/install.sh); then bash -c "$S" cmds mbp && exec zsh; else echo '✗ 못 받았습니다. 먼저 칠 것: brew install gh && gh auth login'; fi
```

로그인된 `gh` 로 받는다(relay 가 비공개여도 됨). `gh` 가 없거나 로그인 전이면 먼저 칠 것을 한 줄로 알려 주고 멈춘다.
Air 는 `cmds mbp` 를 `cmds air` 로, iMac 은 `cmds imac` 으로 바꾼다. 마지막에 그 기기의 명령 목록이 나오면 정상.
바뀔 줄만 먼저 보려면 `cmds mbp --preview` (아무것도 안 바꿈).
`~/.zshrc` 에서는 **문장 전체가 옛 이름 정의뿐인 줄만** 주석 처리하고 `# >>> curiocity cmds >>>` 구역만 넣는다. 애매한 줄은 건드리지 않고 "직접 확인하세요" 로 보여 준다. 원본은 `~/.zshrc.bak-cmds-<시각>`.

텔레그램은 봇 세션을 다시 띄워야 먹는다 (Air 에서 한 줄):

```bash
bash ~/curiocity-live/sim-always-on/relay/scripts/tg-session-install.sh && tmux kill-session -t tg
```

되돌리기: 설치가 출력한 "되돌리기:" 한 줄(`cp ~/.zshrc.bak-cmds-<시각> ~/.zshrc`)을 친다.

## 구조

- `scripts/cmds/commands.txt` 목록 정본 → `scripts/cmds/cmds.sh` 가 읽어 분기(없는 명령 · 자리가 안 맞는 명령은 실행 안 함) → `scripts/cmds/install.sh`
- 자리 판단 = 기기 이름(`AIR…` `IMAC…` `MBP…`) → 모르면 설치 때 적은 값 → 그것도 없으면 전부 보여 줌
- `air status` 본체 = `scripts/air-status.sh` (읽기 전용 · MBP 에서는 ssh 로 흘려보내 실행)
- 명령을 더할 때: 목록에 한 줄 + `cmds.sh` 에 `do_<대상>_<동작>` 함수. 어긋나면 `cmds.sh --check` 와 시험이 실패한다

## 원장 자동 동기화 끄고 켜기 — `ds sync` (M2-1217-AI)

- `ds sync off` — 원장 자동 동기화 끄기 (다음 10분 회차부터 아무것도 안 함 · 재부팅 뒤에도 꺼진 채) · Air · 텔레그램
- `ds sync on` — 다시 켜기 (launchd 에 안 올라가 있으면 `--load` 하라고 알려 줌) · Air · 텔레그램
- `ds sync status` — 켜짐/꺼짐 · 마지막 결과 · Air · 텔레그램

본체는 Air 의 `~/.peer-watch-relay/scripts/ds.sh sync <on|off|status>` (→ `ledger-sync-install.sh`). 그 사본이 없는 기기에서는 설치 안내 한 줄만 찍고 끝난다(종료 1).

## 시험 Wing 의 회원 가입 · 로그인 — `ds wing on` (M2-1219-GT)

- `ds wing on` 으로 켜는 시험 Wing 에서만 회원 가입 · 로그인이 열려 있다. 기본을 켬으로 한 까닭: 가게 자료가 끌 때마다 사라지는 지어낸 것이고 메일 · WhatsApp 이 나갈 길이 없어, 켜 두어도 손님에게 닿지 않는다. `ds on`(가게 한 벌)과 손님이 쓰는 곳은 그대로 꺼져 있다.
- 켜기 글에 `회원 로그인 켜짐(시험)` 줄과 주소가 나온다. 로그인 화면이 안 열리면 그 줄은 빠진다.
- 번호 확인: 진짜 WhatsApp 은 안 간다. 번호 칸에 `0812-0000-0001` 을 넣고, 켜기 글의 `확인 코드(가짜)` 주소를 열면 6자리 코드가 보인다(코드를 보내기 전에는 빈 화면).
- 바로 로그인(R0-1219-JZ): 켤 때마다 자료가 새것이라 가입해 둔 계정은 사라진다. 대신 시험 회원 하나를 미리 만들어 둔다. 켜기 글의 `시험 회원 이메일` · `시험 회원 비밀번호` 로 로그인하면 가짜 결제로 끝난 주문 한 건이 내 주문에 있다. 비밀번호는 켤 때마다 바뀐다. 번호는 적기만 해 두어 번호 확인 화면도 볼 수 있다. 못 만들면 그 두 줄만 빠지고 Wing 은 그대로 켜진다.
- 끄기: `sim/apps/wing/boot.json` 의 `login_open` 을 `false` 로 바꾸고 다시 켠다.

## 켜는 동안 보이는 것 — 모든 `ds … on` (R0-1219-JP)

- 줄마다 `[서버명] 11:45:38 설명` 꼴이다. 서버명 = 켜지는 맥이 스스로 알려 준 짧은 이름(치고 있는 맥이 아니다 · 못 닿으면 `[?]`), 시각 = 치고 있는 맥의 시각.
- 터미널이면 맨 아랫줄에 `[서버명] ⠹ 켜는 중 · 1분 20초 ━━━━━━` 처럼 초록 스피너 · 지난 시간 · 초록 막대가 보인다. `NO_COLOR` 가 있으면 색 없이 나온다.
- 막대는 시계가 아니라 움직임으로 쌓인다 — 움직임이 이어지면 어림 5초에 하나, 움직임이 없으면 그대로 선다. 창보다 길어지면 왼쪽을 접어 `…━━━━━` 로 한 줄을 지킨다. 터미널 언어 설정이 UTF-8 이 아니면 `=` 로 나온다.
- 스피너는 켜지는 쪽이 정말 일할 때만 돈다. 60초 동안 새 움직임이 없으면 `■ 멈춤 · 75초째 새 움직임 없음` 으로 바뀌고, 다시 움직이면 다시 돈다. 멈춤이라고 나와도 켜기를 끊지는 않는다.
- 움직임 = 켜기 기록에 글이 늘었거나, 켜지는 쪽 프로세스가 최근 10초에 CPU 를 5% 넘게 썼다. 재는 곳은 설계심이 도는 Air(`scripts/cmds/on-pulse.mjs`), 보여 주는 곳은 치는 맥(`scripts/cmds/on-show.pl`).
- 파이프 · 허브 안에서는 스피너 · 막대 · 색 없이 `[서버명] 시각` 줄만. 텔레그램 답은 그대로다.
- 기기마다 위 설치 한 줄을 다시 쳐야 보인다.
