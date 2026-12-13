M2-1213-AC · 착지 · PR #277 · head 2a2648d5d79e093dd08e22cacd02af38f1bf8e79

**쉬운 말 결론**
1. 명령 이름을 "대상 + 동작"으로 통일했고, `cmds` 를 치면 그 자리에서 먹는 명령만 나옵니다. PR 은 올렸고 머지 전입니다.
2. `air status` 는 Air 상태를 한 번에 보여 주고 문제를 맨 위에 모읍니다. 지금 Air 는 "문제 없음"입니다.
3. 머지 뒤 기기마다 한 줄씩 설치해야 먹습니다. 맥북프로 · iMac · 텔레그램 실제 응답은 아직 확인하지 못했습니다.

**Kyu 결정 1개**: 허브 화면에 직접 글을 넣는 "끼어들기" 명령(Air `hvl`, 맥북프로 `hubview-live` · `hubs-live`)은 새 이름이 표에 없었습니다. 지우면 끼어들 방법이 없어져서 그대로 뒀고 `cmds` 에는 안 나옵니다. 추천 이름은 `hub live m1` 입니다.

## Kyu 가 할 설치 순서 (PR 머지 뒤)

1. **맥북프로** 터미널. 끝에 "맥북프로에서 먹는 명령" 목록이 나오면 정상. 이어서 `air status` 를 쳐서 "Air 상태" 가 나오는지 확인.
```
curl -fsSL https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/main/scripts/cmds/install.sh | bash -s mbp && exec zsh
```
2. **Air** (맥북프로에서 `ssh air` 로 들어가서). "Air에서 먹는 명령" 목록이 나오면 정상.
```
curl -fsSL https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/main/scripts/cmds/install.sh | bash -s air && exec zsh
```
3. **텔레그램 봇** (같은 Air 창에서 · 머지 10분 뒤). 봇 세션을 다시 띄워야 먹습니다. 1~2분 안에 "다시 시작됨" 문자가 오면 정상. 그다음 폰에서 `cmds`, `air status`. "No such file" 이 나오면 Air 사본이 아직 옛것이니 몇 분 뒤 다시.
```
ls ~/curiocity-live/sim-always-on/relay/scripts/cmds/cmds.sh && bash ~/curiocity-live/sim-always-on/relay/scripts/tg-session-install.sh && tmux kill-session -t tg
```
4. **iMac** (`ssh imac` 로 들어가서 · 급하지 않음). `cmds` · `tower` 두 줄이 나오면 정상.
```
curl -fsSL https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/main/scripts/cmds/install.sh | bash -s imac && exec zsh
```

- 설치는 옛 이름 줄만 주석 처리하고 원래 `~/.zshrc` 를 `~/.zshrc.bak-cmds-<시각>` 으로 보관합니다.
- 아이폰 Termius 에서 치던 `hv m1` 은 2번 뒤 `hub m1` 로 바뀝니다.
- **여행 중 주의**: 맥북프로에서 `air sleep` 을 치면, 뚜껑이 닫힌 Air 는 바로 잠들어 원격으로 다시 깨울 수 없습니다. 명령이 비밀번호를 묻기 전에 같은 경고를 보여 줍니다.

## 명령 대사표

| 옛 이름 | 새 이름 | 먹는 자리 |
|---|---|---|
| `airstat` (맥북프로 · 미설치였음) | `air status` | 맥북프로 · Air · 텔레그램 |
| `air-sleep` / `air-awake` | `air sleep` / `air awake` | 맥북프로 · Air |
| `mbp-sleep` / `mbp-awake` | `mbp sleep` / `mbp awake` | 맥북프로 |
| `hubs` | `hub all` | 맥북프로 · Air |
| `hubview m0`…`r0` · Air 의 `hv m0`…`r0` | `hub m0`…`hub r0` | 맥북프로 · Air |
| `tower` | 그대로 | 맥북프로 · Air · iMac |
| `ds on/off/status` | 그대로 | 텔레그램 · 맥북프로 · Air |
| (없음) | `cmds` | 전부 |
| `hubview-live` · `hubs-live` · `hvl` | 미정 (그대로 둠) | 맥북프로 · Air |

맥북프로의 옛 이름은 relay 문서에서 찾은 것입니다. 맥북프로 `~/.zshrc` 는 직접 보지 못했습니다.

## `cmds` 출력 (Air 에서 자리 값을 바꿔 실행)

```
맥북프로에서 먹는 명령
  cmds        지금 이 자리에서 먹는 명령 보기
  air status  Air 상태 전부 (배터리·메모리·러너 등)
  air sleep   Air 뚜껑 닫으면 잠자게 (가방에 넣기 전)
  air awake   Air 뚜껑 닫아도 계속 켜 두기
  mbp sleep   맥북프로 뚜껑 닫으면 잠자게
  mbp awake   맥북프로 뚜껑 닫아도 계속 켜 두기
  hub all     허브 5개가 지금 뭐 하는지 한 줄로
  hub m0      M0 화면 보기 (보기만 · 나가기 Ctrl-b 다음 d)
  hub m1      M1 화면 보기
  hub m2      M2 화면 보기
  hub m3      M3 화면 보기
  hub r0      R0 화면 보기
  tower       전체 작업 현황판
  ds on       설계심 켜기 (보통 2~3분)
  ds off      설계심 끄기
  ds status   설계심이 켜져 있는지 보기
```
Air = 위에서 `mbp sleep` · `mbp awake` 두 줄만 빠진 14줄 (첫 줄 "Air에서 먹는 명령").
```
텔레그램에서 먹는 명령
cmds — 지금 이 자리에서 먹는 명령 보기
air status — Air 상태 전부 (배터리·메모리·러너 등)
ds on — 설계심 켜기 (보통 2~3분)
ds off — 설계심 끄기
ds status — 설계심이 켜져 있는지 보기
```

## `air status` 출력 (Air 실측 17:46)

```
=== Air 상태 · 12-13 17:46 WIB ===
문제 없음
---
  마지막 부팅: 12-11 16:33 · 켜진 지 2일 1시간
  배터리: 79% · 전원 연결 · 충전 멈춤 · 제한 80%
  발열: 경고 없음
  CPU: 5분 부하 5.67 / 코어 8개
    많이 쓰는 5개: node 124.9% · chrome-headless-shell 99.5% · ecosystemd 25.9% · node 18.5% · node 12.1%
  메모리: 여유 70%
  스왑: 0.8GB 사용
  저장공간: 남은 83GB (59% 사용)
  잠자기: 꺼 둠 (뚜껑 닫아도 안 잠)
  러너: v8.11.13 · 마지막 로그 12-13 17:46 · 마지막 신호 0분 전
  허브 칸: 5/5
    M0 · ⠐ M0-1213-X  (이하 M1 · M2 · M3 · R0)
  설계심: 꺼짐 · 16:49 WIB부터 · Air 가 재부팅돼서
  Postgres: 켜짐
  Tailscale: 연결됨
```
- 폰용은 같은 내용 15줄이고, 문제가 있으면 그 줄이 먼저 나옵니다.
- 문제로 보는 기준은 제가 정했습니다: 배터리 30% 미만 · 메모리 여유 15% 미만 · 스왑 6GB 초과 · 저장공간 20GB 미만 · 5분 부하가 코어 수의 2배 이상 · 러너 신호 15분 없음.
- 온도 숫자는 뺐습니다. 배터리 온도로 보이는 값(4100)은 찾았지만 단위를 확인하지 못했습니다. 발열은 macOS 경고 유무만 보여 줍니다.

## 실측 증거

| 확인 | 결과 |
|---|---|
| `node --test scripts/__tests__/cmds.test.mjs` | 12개 통과 · 실패 0 |
| `node --test scripts/__tests__/tg-session.test.mjs` | 11개 통과 · 실패 0 |
| `node --test scripts/__tests__/ds.test.mjs` | 22개 통과 · 실패 0 |
| PR CI (charter · dup-gate) | 초록 |
| 작업 브랜치의 실제 GitHub 주소로 `bash -s air` 설치 (임시 홈 폴더) | 종료코드 0 · `hv` 한 줄만 주석 · 나머지 그대로 |
| 텔레그램 허용 목록에 없는 번호로 `air status` | 종료코드 5 · 답 없음 |

- 시험에는 "목록의 모든 줄 = 실제 동작, 그 반대도"와 "16개 명령 × 4자리"가 들어 있습니다.

## 선택지 · 채택 · 이유

1. 끼어들기 명령: 새로 작명 / 지움 / **그대로 둠** — 이름은 Kyu 결정.
2. 설치: 기기마다 저장소 복제 / **파일 5개만 내려받기** — 기기마다 폴더 위치가 달라 한 줄로 통일.
3. `ds` 를 터미널에서도: 텔레그램만 / **맥북프로 · Air 도** — 텔레그램이 안 될 때 대비. 켜고 끄는 로직은 안 고침.

## 미검증

- 맥북프로 · iMac 실기 전부. 맥북프로→Air 연결은 가짜 ssh 로만 시험했습니다. iMac 의 `tower` 도 먹는지 모릅니다.
- `air/mbp sleep · awake` (비밀번호 필요), 새 이름으로 부른 `tower` · `ds on` · `ds off`.
- 텔레그램 봇이 새 지침대로 답하는지 (봇은 다시 띄우지 않았습니다).

## 이연 순증감

**0** = 새로 미룸 1(끼어들기 명령 이름) − 끝냄 1(`docs/sim/always-on.md` 에 미구현으로 남아 있던 "airstat 설계심 한 줄")
