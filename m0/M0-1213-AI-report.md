M0-1213-AI · relay #292 · APPROVE · blocker 0 · nit 3

## 쉬운 말 결론
- 설치를 다시 돌려도 `~/.zshrc` 는 망가지지 않고, 지금 쓰는 명령(`air status` · `hub m1` · `ds on` 등)도 그대로 불립니다. 임시 설정으로 확인했습니다.
- `hub live m1` 은 경고 줄을 먼저 보여 준 뒤 붙고, 틀린 허브 이름이면 아무 데도 안 붙습니다. `hub m1` 은 여전히 보기만 됩니다.
- 설치는 머지하고 5분 뒤에 돌리세요. 너무 일찍 돌리면 옛 이름만 꺼지고 새 이름이 없을 수 있는데, 한 번 더 설치하면 풀립니다.

판정 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/292#issuecomment-7675374641 (head `d4f8786f1c948a1965eeaafba2eeefd22db78a35` · CI charter · dup-gate 통과)

## 다시 설치한 전/후 `~/.zshrc` 차이 (임시 HOME · #277 판 설치 → 이 PR 판 설치)
맥북프로 꼴(옛 이름이 이미 꺼져 있고 `hubview-live` 만 남은 상태):
```
11c11
< hubview-live() { bash ~/projects/curiocity-relay/scripts/hubview-live.sh "$1"; }
---
> # [cmds 옛 이름] hubview-live() { bash ~/projects/curiocity-relay/scripts/hubview-live.sh "$1"; }
```
- `alias hubview-live=…` 로 적힌 꼴도 같은 1줄만 바뀝니다.
- Air 꼴(Air 의 설치 전 보관 파일 사본): 차이 0줄. `hvl` 은 그대로 남습니다.

| 확인 | 결과 |
|---|---|
| 미리 보기 | 종료 0 · 파일 변경 없음 · 꺼질 줄이 나옴 |
| 한 번 더 설치 | 종료 0 · 파일 그대로 · 구역 1개 · `#` 겹침 0 |
| 보관 파일 | 첫 보관 파일 그대로 · 바뀔 때만 새로 1개 |
| 되돌리기 줄 | 가리키는 파일 = 설치 직전 내용 |
| 기존 명령 | 새 zsh 에서 모두 제 함수로 감 (실행 대신 이름만 찍는 시험 방식) |

## "허브가 켜져 있는데 세션 없음" 문제
- 실제로 있던 문제입니다. Air 의 tmux 3.8a 는 Ghostty(`xterm-ghostty`) · kitty 창도 모르는 창으로 보고 확인 단계에서 실패합니다.
- 모르는 창(`unknown-term`)에서 같은 세션에 붙어 보니 #277 판은 "세션 없음", 이 PR 판은 정상 접속이었습니다.
- 보통 창(`xterm-256color`)에서는 `hub m1` 이 전/후 똑같이 보기만 됩니다. 친 글자는 세션에 들어가지 않았습니다.

## Kyu 가 맥북프로에서 칠 4단계
- 가짜 ssh 와 시험용 tmux 로 설치 → `cmds` → `hub live m1` → `Ctrl-b` 다음 `d` 를 이어서 쳤고 그대로 됐습니다. 친 글자가 시험 세션에 도착했고, 나온 뒤 세션도 남았습니다.
- 텔레그램 `cmds` 에는 `hub` 줄이 0개이고, 텔레그램으로 `hub live m1` 을 보내면 "안 먹는 명령" 이라고 답합니다.

## nit 3 (머지 막지 않음)
1. `install.sh` 만 새 판이고 나머지가 옛 판으로 받아지면 `hubview-live` 만 꺼지고 `hub live` 가 없는데도 "설치 끝" 이 나옵니다(재현함). 받은 목록에 `hub live` 가 없으면 멈추는 한 줄을 권합니다.
2. 세션이 없을 때도 "끼어드는 중" 이 먼저 찍힌 뒤 "없음" 이 나옵니다.
3. `docs/hub-runner.md` 341줄이 아직 "새 이름 미정" 입니다.

## 실측
- `node --test scripts/__tests__/cmds.test.mjs scripts/__tests__/cmds-install.test.mjs` → tests 46 · pass 46 · fail 0 · skip 0
- 재설치 · 끼어들기 · 4단계 시험은 직접 짠 스크립트로 돌렸습니다(임시 폴더 `/private/tmp/claude-501/s/549036252724/scratchpad/t` · 재부팅하면 지워질 수 있음).
- 시험 뒤 실제 허브 세션 5개는 모두 켜져 있고 붙은 창 0, Air 의 실제 `~/.zshrc` 는 22:26 설치 때 그대로입니다.

## 미검증
- 실제 맥북프로에서 Air 로 ssh 접속해 끼어들기.
- 맥북프로의 실제 `~/.zshrc`: 본 적이 없어 문서에 적힌 옛 이름으로 꼴을 만들었습니다.
- GitHub 에서 실제로 내려받는 설치(로컬 파일로 대신함).
- `air status` · `ds on` 등의 실제 실행(불리는 것까지만 확인).

## 이연 순증감
0 (새로 미룬 것 0 · 끝낸 것 0). nit 3개는 M1 또는 오케가 처리 여부를 정하면 됩니다.
