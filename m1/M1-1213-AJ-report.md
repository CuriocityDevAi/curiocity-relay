M1-1213-AJ · 착지 · PR #292 · head d4f8786f1c948a1965eeaafba2eeefd22db78a35

## 쉬운 말 결론
- 이제 `hub live m1` 로 허브에 끼어들어 타이핑할 수 있고, 옛 `hubview-live` 는 설치를 다시 돌리면 꺼집니다(머지 뒤부터).
- 낯선 터미널 창에서 허브가 켜져 있는데도 "세션 없음" 이라고 나올 수 있던 문제를 찾아 `hub m1` 까지 같이 고쳤습니다.
- 시험 46개는 모두 통과했지만, 진짜 맥북프로에서 Air 로 붙어 보는 것은 아직 안 해 봤습니다.

## Kyu 가 맥북프로에서 칠 줄 (PR #292 머지 뒤 5분쯤 지나서 · 한 줄씩)
1. 설치를 다시 돌립니다.
   ```
   curl -fsSL https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/main/scripts/cmds/install.sh | bash -s mbp && exec zsh
   ```
2. 목록에 `hub live` 줄이 있는지 봅니다.
   ```
   cmds
   ```
3. M1 허브에 끼어듭니다. 이때부터 치는 글자는 허브로 들어갑니다(일을 넣는 중이면 치지 마세요).
   ```
   hub live m1
   ```
4. 나올 때는 `Ctrl` 과 `b` 를 같이 눌렀다 떼고, 그다음 `d` 를 누릅니다. 허브는 계속 돌아갑니다.

Air 도 설치를 한 번 더 돌립니다(`bash -s mbp` 대신 `bash -s air`).

## 미검증
- 실제 맥북프로 → Air ssh 끼어들기 (가짜 ssh → `zsh -c` → 시험용 tmux 로만 확인).
- 실제 맥북프로 · Air · iMac 의 `~/.zshrc` 재설치 (임시 HOME 으로만 확인).
- 화면 아래 5초 안내 줄이 Kyu 눈에 어떻게 보이는지 (시험 화면 출력에 글자가 나온 것만 확인).
- PR 의 CI: 올린 직후 `gh pr checks` = "no checks reported".

## 기기별
| 기기 | `hub live m1` | 설치를 다시 돌리면 |
|---|---|---|
| 맥북프로 | ssh 로 Air 에 붙음 | `hubview-live` 줄을 `#` 으로 끔 · 이미 꺼진 9줄과 옛 보관 파일은 그대로 |
| Air | ssh 없이 바로 붙음 | `hub live` 추가 · 옛 `hvl` 은 그대로 |
| iMac | 없음 (`hub m1` 도 원래 없음) | 옛 `hubview-live` 줄이 있으면 끔 |

## 바꾼 것
- `scripts/cmds/commands.txt` · `cmds.sh`: `hub live <허브>` 1줄 (텔레그램 목록에는 없음). 틀린 이름 = 쓸 수 있는 이름 한 줄, 접속 안 함.
- `scripts/hubview-live.sh`: 시작 안내 줄 · `TERM` 지정 · 한글 유지(`tmux -u`) · 접속 대기 10초.
- `scripts/cmds/install.sh`: `hubview-live.sh` 를 받고, `hubview-live` 를 옛 이름에 추가.
- `scripts/hubview.sh`: `TERM` 지정을 세션 확인 앞으로(한 줄).
- 시험 2개 파일. 러너 · tower · 설계심은 안 건드림.

## 선택
- A `hubview-live` 만 끔 / B `hvl` · `hubs-live` 도 끔.
- 채택 A.
- 이유: 발부와 Kyu 결정이 `hubview-live` 만 지목. 나머지는 설치 끝에 새 이름을 알려 줌.

## 실측
- `node --test scripts/__tests__/cmds.test.mjs scripts/__tests__/cmds-install.test.mjs` (Air) → 종료 0 · tests 46 · pass 46 · fail 0 · skip 0.
- 따로 띄운 tmux 서버의 시험 세션: 친 글자 도착, `Ctrl-b d` 뒤 세션 유지. 맥북프로 경로도 `got=via-fake-ssh` · `detached`.
- 설치 미리 보기(임시 HOME): `1줄: alias hubview-live=…` 가 "앞에 # 을 붙여 끕니다" 아래에 나옴.
- 시험을 만들던 중 1번, 잘못 짠 시험 줄이 진짜 `hub-m2` 에 화면 없이 붙기를 시도했습니다. 화면이 없어 붙지 못하는 호출이고 친 글자는 없습니다. 시험은 고쳤고, 그 뒤 `tmux ls` 에서 허브 5개 모두 붙은 창 0.

## 남김
- `docs/hub-runner.md` 341줄이 아직 "새 이름 미정" 이라고 적혀 있음 (이번 파일 범위 밖).
- 이연 순증감 0 (새로 미룸 1 = 위 문서 한 줄 · 끝낸 것 1 = 끼어들기 새 이름).
