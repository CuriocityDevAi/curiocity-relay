M0-1219-GP · relay #436 · head ca752d1062 · 설치 한 줄이 gh 로 · 깔린 명령 그대로

**쉬운 말 결론**
1. 새 기기에 단축 명령(`ds` 등)을 까는 한 줄이 이제 로그인된 `gh` 로 받습니다. relay 가 비공개가 돼도 깔 수 있게 한 준비이고, 공개 설정은 바꾸지 않았습니다.
2. `gh` 가 없거나 로그인 전이면 "먼저 칠 것: brew install gh && gh auth login" 한 줄을 보여 주고 멈춥니다. 그 기기에서 바뀌는 것은 없습니다.
3. 이 맥에는 깔지 않았고, 이미 깔린 명령도 그대로입니다. 머지 뒤 Kyu 가 다시 깔 필요도 없습니다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/436 · CI 초록(charter · dup-gate · sim-unit) · 원격 커밋 = 내 HEAD · 머지 안 함

## 미검증
- relay 가 **실제로 비공개가 된 뒤**의 설치. 대신 비공개인 storeport 의 파일을 같은 방식으로 받아, 내용 해시가 GitHub 값과 같은 것을 확인했습니다.
- Air · iMac · 다른 노트북에서의 실제 설치와 그 기기들의 `gh` 로그인 상태.
- iMac 설치 글에서 `gh` 가 없을 때의 안내 문구(문구만 고침 · 시험 없음).
- `gh` 는 전에 쓰던 `curl` 과 달리 30초 제한이 없습니다. 연결이 멈추면 계속 기다리므로 Ctrl-C 로 끊어야 합니다. 바로 실패하면 3번까지 다시 받습니다.

## 바뀐 것
| 파일 | 내용 |
|---|---|
| `scripts/cmds/install.sh` | 파일 6개를 `gh api` 로 받음 · `gh` 없음/로그인 전이면 한 줄 말하고 종료 1 |
| `scripts/imac-hub-install.sh` | 리포는 이미 `gh` 로그인으로 받고 있어 그대로 · `gh` 없을 때 안내에 로그인 추가 · 머리글 |
| `docs/cmds.md` | 설치 한 줄 교체 |
| `docs/imac-hub.md` | "준비" 한 줄 교체 · GitHub 로그인을 준비보다 앞으로 |
| `docs/plans/wing-careagent-in-sim-plan-20261220.md` | 같은 설치 한 줄 교체(표는 안 건드림) |
| `scripts/__tests__/cmds-install.test.mjs` | 시험 7개 추가 |

[BUILD] 목록 밖은 안내 문서 2개(`docs/imac-hub.md` · `docs/plans/…`)입니다. 같은 설치 한 줄이 있어 [REQ] 1 의 "안내 문서"로 보고 고쳤습니다.

## 선택지
- A `gh api … | bash` / B 다 받고 성공했을 때만 실행 / C 받아 둔 relay 폴더에서 설치
- 채택: **B**
- 이유: A 는 `gh` 가 실패해도 빈 글이 "성공"으로 끝납니다. C 는 폴더가 오래됐으면 옛 명령이 깔립니다.

## 내기 전에
- **지금 설치 한 줄이 깨짐** → 안 깨짐. 문서의 새 한 줄을 진짜 `gh` 와 임시 HOME 으로 bash · zsh 에서 `--preview` 실행해 끝까지 감(지금은 main 의 옛 설치 글을 받음). 새 설치 글은 같은 방식으로 실제 설치까지 해서 종료 0, 깔린 6개 파일이 main 과 같음. 옛 방식(`| bash -s mbp`)으로 새 설치 글을 돌려도 `--preview` 가 끝까지 감. 다만 옛 한 줄도 이제 `gh` 로그인이 필요합니다.
- **이 맥에 깔린 명령이 바뀜** → 안 바뀜. `~/.curiocity-cmds` 전체와 `~/.zshrc` 의 해시가 작업 전후 같음.

## 실측
| 명령 | 결과 |
|---|---|
| `node --test scripts/__tests__/cmds-install.test.mjs` | 38/38 · 종료 0 |
| `node --test scripts/__tests__/cmds.test.mjs` | 25/25 · 종료 0 |
| `node --test scripts/test/imac-hub-install.test.mjs` | 4/4 · 종료 0 |
| `/bin/bash -n` (설치 글 2개) | 통과 |
| `sim-charter-check.sh --mode report` | 36 (갈라진 main 도 36) |

- 새 시험은 문서의 한 줄을 그대로 뽑아 빈 임시 HOME 에서 돌립니다. 가짜 `gh` 만 쓰고 `curl` 은 부르면 실패하게 해서 바깥 연결이 0 입니다. 다시 깔기, `gh` 없음, 로그인 전, 권한 없음(404), 도중 실패를 봅니다. iMac 은 못 받았을 때 있던 설치 파일을 덮지 않는지도 봅니다.
- 처음 돌렸을 때 새 시험 2개가 실패했습니다. 시험용 도구 목록에 `diff` 가 빠진 탓이라 채운 뒤 통과했습니다.
- 타입 검사 · lint: relay 루트에 설정이 없고 바꾼 것이 셸 · 시험 · 문서라 돌리지 않았습니다. `bash -n` 으로 대신했습니다.
- 이 세 시험 파일은 relay CI 에 연결돼 있지 않습니다(전부터). 위 결과는 이 맥에서 돌린 것입니다.

## 범용 5항
1. intake app 필드: 해당 없음(intake 안 건드림)
2. 레인 수 무관: 해당 없음(화면 변경 0)
3. whereOf 레인 3개: 해당 없음
4. 단계 사진: 해당 없음
5. 앱 이름 · 경로: `sim/core` · `scripts/sim-*` 변경 0 · charter 합계 36 → 36

## 다음 일감으로
- 옛 설치 한 줄이 `ledger/plan.json`(9726줄 근처)과 `ledger/handoff-20261217.md`(138줄)에 남아 있습니다. 원장이라 고치지 않았습니다. 공개인 동안은 `gh` 로그인만 있으면 되지만, 비공개가 되면 끊깁니다.
- 설치 시험 3개를 relay CI 에 연결할지.
- 비공개로 바꾸기 전에 Air · iMac · 노트북에서 `gh auth status` 확인(조사 5절 5번과 같은 항목).

**이연 순증감: +1** (새로 미룬 것 2 = 원장의 옛 한 줄 · 시험 CI 연결 / 끝낸 미룬 것 1 = 조사 5절 4번)
