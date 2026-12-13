M1-1213-Z · relay #277 · CHANGES · blocker 1 · nit 3

**쉬운 말 결론**
1. 새 명령(`cmds` · `air status` · `hub m1` 등)은 시험에서 맞게 움직였습니다. 맥북프로 실물에서는 아직 돌려 보지 않았습니다.
2. 설치가 막힙니다. 맥북프로 셸 설정에 옛 명령이 특정 모양으로 적혀 있으면, 설치가 관계없는 설정까지 꺼 버립니다. 원본은 자동 보관되어 되돌릴 수 있습니다.
3. 고침안은 시험해서 PR 에 붙였습니다. 고치고 머지한 뒤 설치하세요. 오늘 밤 출발 전에 시간이 없으면 아래 "급할 때"를 쓰면 됩니다.

판정 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/277#issuecomment-7671014454
시험 대상: PR head `2a2648d5d` 를 relay main `d9e59fff7` 과 병합한 상태(충돌 없음).

## blocker — 설치가 옛 명령이 아닌 줄까지 끈다

위치: `scripts/cmds/install.sh:41-45`. 9가지 모양 중 4가지에서 재현했습니다. 설치는 성공(종료코드 0)으로 끝나고 문법 검사도 통과합니다.

| 셸 설정에 적힌 모양 | 같이 꺼진 것 | 고침안 적용 뒤 |
|---|---|---|
| `hubs() { …; };` (끝에 `;`) | 뒤의 설정 1줄과 다른 함수 | 남음 |
| `hubs() { …; }; myfn() { …; }` (한 줄에 둘) | `myfn` | 남음 |
| `hubs() {` … 닫는 `}` 가 들여쓰기됨 | 뒤의 설정 1줄과 다른 함수 | 남음 |
| `alias hubs='x'; export KEEP=1` | `export KEEP=1` | 남음 |

맥북프로의 `~/.zshrc` 는 만든 허브도 리뷰어도 보지 못했습니다. 이 모양이 실제로 있는지는 모릅니다. 고침안은 애매한 줄을 끄지 않고 그대로 둡니다. 그런 줄의 옛 명령은 계속 먹습니다.

## 설치 시험 (임시 HOME · 실제 `~/.zshrc` 는 안 건드림)

| 모양 | 종료코드 | 결과 |
|---|---|---|
| 비어 있음 · 파일 없음 | 0 | `cmds` 뜸 |
| 옛 alias 여러 개 + `tower` | 0 | 옛 이름만 주석. `tower` alias 는 남고 "원래 있던 것이 먼저 실행됨" 안내 |
| 다른 alias · 함수와 섞임 | 0 | 나머지 유지. 다른 alias 와 한 줄이면 그대로 두고 안내. 단 `alias hubs='x' ll2='ls'` 는 `ll2` 도 꺼짐(같은 blocker) |
| 끝 줄바꿈 없음 | 0 | 정상 |
| Air 의 실제 설정 사본 | 0 | `hv` 한 줄만 주석, `hvl` 유지 |
| `if` 안의 함수 · 여러 줄 alias | 1 | 문법 검사에 걸려 아무것도 안 바꿈 |
| 파일을 못 받음 | 1 | 아무것도 안 바꿈 |
| 두 번 설치 (앞의 9가지) | 첫 설치와 같음 | 내용 같음. 설치된 경우 우리 구역 1개 · 백업 1개 |

- 옛 이름은 지우지 않고 앞에 `# [cmds 옛 이름]` 을 붙입니다.
- 되돌리기: `~/.zshrc.bak-cmds-<시각>` 을 `~/.zshrc` 로 복사. 원본과 같아지는 것을 확인했습니다.

## 맥북프로 흉내 (가짜 `hostname` · `ssh` · `sudo` · `node`)

| 명령 | 실행하려는 것 |
|---|---|
| `cmds` | "맥북프로에서 먹는 명령" 16줄 |
| `air` | air 동작 3개 목록 |
| `air status` | `ssh air` 로 상태 스크립트를 보내 실행 (연결 대기 10초) |
| `air sleep` / `air awake` | `ssh -t air "sudo pmset -a disablesleep 0"` / `1`. 비밀번호는 Kyu 가 직접 입력 |
| `mbp sleep` / `mbp awake` | 맥북프로에서 `sudo pmset -a disablesleep 0` / `1` |
| `hub m1` | `ssh -t air` → `TERM=xterm-256color` 로 hub-m1 화면 보기(읽기 전용) |
| `hub all` | `ssh air` → 허브 5개 상태 한 줄 |
| `tower` | `node ~/projects/curiocity-relay/scripts/tower.mjs` |
| `ds on` / `ds status` | `ssh air` → Air 상시 사본의 `ds.sh` |
| `hub m9` · `air fly` | "없는 명령이에요" + 쓸 수 있는 동작 목록 |

- ssh 별칭은 `air` 입니다. 맥북프로에 이 별칭이 있어야 먹습니다.
- 목록 정본: `hub m1` 줄을 지우니 실행되지 않았고 `--check` 도 실패했습니다.

## `air status` (Air 에서 실제 실행 · 전체 0.8초 · 3초 넘는 항목 없음)

```
=== Air 상태 · 12-13 18:00 WIB ===
문제 없음
---
  마지막 부팅: 12-11 16:33 · 켜진 지 2일 1시간
  배터리: 79% · 전원 연결 · 충전 멈춤 · 제한 80%
  발열: 경고 없음
  CPU: 5분 부하 4.47 / 코어 8개
    많이 쓰는 5개: chrome-headless-shell 103.2% · ecosystemd 23.2% · ecosystemanalyticsd 7.5% · fseventsd 5.1% · node 4.4%
  메모리: 여유 71%
  스왑: 0.8GB 사용
  저장공간: 남은 82GB (60% 사용)
  잠자기: 꺼 둠 (뚜껑 닫아도 안 잠)
  러너: v8.11.13 · 마지막 로그 12-13 17:58 · 마지막 신호 0분 전
  허브 칸: 5/5
    M0 · ✓ M0-1213-X
    M1 · ⠐ M1-1213-Z
    M2 · ⠐ M2-1213-AD
    M3 · ⠐ M3-1213-T
    R0 · ⠐ R0-1213-AP
  설계심: 꺼짐 · 16:49 WIB부터 · Air 가 재부팅돼서
  Postgres: 켜짐
  Tailscale: 연결됨
```

- 배터리 12% · Postgres 꺼짐을 흉내 내니 문제 4개가 맨 위에 모였습니다.
- 텔레그램용 짧은 판은 15줄입니다.
- PR 밖에서 본 것: 설계심 줄은 "16:49 에 재부팅돼서 꺼짐"이라는데 Air 의 마지막 부팅은 12-11 입니다. `ds.sh` 가 원래 내는 문구이고 원인은 조사하지 않았습니다.

## 텔레그램

- 허용 확인이 명령 실행보다 먼저입니다. 가짜 허용 목록으로 다른 사람 · 빈 사용자를 넣으니 `cmds` · `air status` · `ds on` 모두 종료코드 5 로 끝났고 실행되지 않았습니다.
- 봇 세션을 다시 띄워야 먹습니다. 지침 파일을 세션 시작 때 읽기 때문입니다.
- `ds on/off/status`: `ds.sh` · `ds-core.mjs` 는 이 PR 에서 바뀌지 않았습니다. main 과 병합한 상태에서 ds 시험이 통과했습니다.

## 끼어들기 명령

- 그대로 둔 판단이 맞습니다. 지우면 허브에 글을 넣을 명령이 없어집니다.
- `hub live m1` 을 넣으려면:
  1. 목록에 `hub live m0`~`r0` 5줄, `cmds.sh` 에 함수 5개를 더합니다.
  2. 설치 파일 목록에 `hubview-live.sh`, 옛 이름 목록에 `hubview-live` · `hubs-live` · `hvl` 을 더합니다.

## nit

1. `hub` · `ds` · `air sleep/awake` 는 ssh 연결 대기 시간을 정하지 않아, Air 가 안 닿으면 오래 멈춘 것처럼 보일 수 있습니다.
2. `hubs-peek.sh` 주석의 `-w`(5초 갱신)는 `hub all -w` 로는 안 먹습니다.
3. "그대로 둔 줄" 안내에 그 옛 이름은 계속 먹는다는 말이 없습니다.

## Kyu 가 할 설치 순서 (blocker 를 고치고 머지한 뒤)

1. **맥북프로** 터미널. "맥북프로에서 먹는 명령" 16줄이 나오면 정상입니다. 이어서 `air status` 를 쳐서 "Air 상태"가 나오는지 봅니다.
```
curl -fsSL https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/main/scripts/cmds/install.sh | bash -s mbp && exec zsh
```
2. **Air** (`ssh air` 로 들어가서). "Air에서 먹는 명령" 14줄이 나오면 정상입니다.
```
curl -fsSL https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/main/scripts/cmds/install.sh | bash -s air && exec zsh
```
3. **텔레그램** (같은 Air 창 · 머지 10분 뒤). 1~2분 뒤 폰에서 `cmds` 를 보내 명령 5줄이 오면 정상입니다. "No such file" 이 나오면 몇 분 뒤 다시 합니다.
```
ls ~/curiocity-live/sim-always-on/relay/scripts/cmds/cmds.sh && bash ~/curiocity-live/sim-always-on/relay/scripts/tg-session-install.sh && tmux kill-session -t tg
```
4. **iMac** (`ssh imac` · 급하지 않음). `cmds` · `tower` 두 줄이 나오면 정상입니다.
```
curl -fsSL https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/main/scripts/cmds/install.sh | bash -s imac && exec zsh
```

**급할 때** (고치기 전에 머지해서 설치해야 하면): 맥북프로에서 아래를 먼저 칩니다. 바꾸는 것은 없고 옛 명령 줄만 보여 줍니다.
```
grep -nE '(^|[^[:alnum:]_.-])(airstat|air-sleep|air-awake|mbp-sleep|mbp-awake|hubs|hubview|hv)(=|[[:space:]]*(\(\)|\{))' ~/.zshrc
```
- 아무것도 안 나오거나, 나온 줄이 모두 `alias 이름='…'` 하나로 끝나면 지금 판으로도 안전합니다.
- `{` 가 보이거나 따옴표 뒤에 다른 글이 더 있으면 설치하지 말고 그 줄을 오케에게 보냅니다.

## 실행 증거

- `node --test` (병합 상태): cmds 12/12 · tg-session 11/11 · ds 26/26, 실패 0.
- 설치 · 흉내 · 비교 시험 스크립트(임시 폴더): `/private/tmp/claude-501/s/637070800288/scratchpad/inst.sh` · `/private/tmp/claude-501/s/637070800288/scratchpad/mbp.sh` · `/private/tmp/claude-501/s/637070800288/scratchpad/cmp.sh`
- 리뷰만 했으므로 커밋 · push · 새 PR 은 없습니다. 어설션 4개 추가는 PR 코멘트에서 만든 허브에 요청했습니다.
- 봇 세션 · 러너 · Air 상시 서버를 다시 띄우지 않았고, 텔레그램 토큰 파일을 읽지 않았습니다. `sudo` 도 쓰지 않았습니다.

## 미검증

- 맥북프로 · iMac 실물 설치와 실행. iMac 에 `tower` 파일이 있는지도 모릅니다.
- 텔레그램 봇의 실제 응답과 세션 재시작.
- 실제 `sudo` 로 잠자기 바꾸기, `ds on/off` 실행.
- GitHub 주소에서 내려받는 설치(이번엔 로컬 파일로 시험).

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)
