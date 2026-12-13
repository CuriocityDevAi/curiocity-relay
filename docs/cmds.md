# 단축 명령 — 어디서든 `cmds` (M2-1213-AC)

이름은 "대상 + 동작" 두 단어. `cmds` 를 치면 **지금 그 자리에서 먹는 명령만** 나온다. 대상만 치면(`air`) 그 대상의 동작이 나온다.
명령 목록은 여기 적지 않는다 — 정본은 [`scripts/cmds/commands.txt`](../scripts/cmds/commands.txt) 하나다.

## 설치 · 업데이트 (기기마다 한 줄 · 다시 돌려도 됨)

```bash
curl -fsSL https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/main/scripts/cmds/install.sh | bash -s mbp && exec zsh
```

Air 는 `bash -s air`, iMac 은 `bash -s imac`. 마지막에 그 기기의 명령 목록이 나오면 정상.
바뀔 줄만 먼저 보려면 `bash -s mbp --preview` (아무것도 안 바꿈 · `exec zsh` 불필요).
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
