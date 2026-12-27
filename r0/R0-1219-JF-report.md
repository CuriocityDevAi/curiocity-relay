R0-1219-JF · relay #436 APPROVE · blocker 0 nit 3 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head ca752d10628044918461b07665ea3862f64eab26

**쉬운 말 결론**
1. 정말 됩니다. 빈 기기에서 새 설치 한 줄로 명령이 깔리고, `gh` 가 없거나 로그인 전이면 먼저 칠 것을 한 줄로 말하고 멈춥니다(가짜 `gh` 로 확인).
2. 전과 똑같습니다. 옛 설치로 깐 결과와 새 설치로 덮어 깐 결과가 맥북 · Air · iMac 자리 모두 같고, 이 맥에 깔린 명령은 건드리지 않았습니다.
3. 머지해도 됩니다. 다만 relay 가 실제로 비공개가 된 뒤의 설치는 아직 아무도 해 보지 못했습니다.

- Kyu 확인 항목: relay — 비공개로 바꾸기 전에 Air · iMac · 노트북에서 `gh auth status` 가 로그인으로 나오는지.
- 리뷰 주소(리포 · 번호 확인함): https://github.com/CuriocityDevAi/curiocity-relay/pull/436#pullrequestreview-6523173839
- 리뷰는 COMMENT 로 올리고 첫 줄에 `판정: APPROVE` 를 적었습니다. GitHub 의 정식 승인 버튼은 시도하지 않았습니다.

## 실측
| 명령 | 결과 |
|---|---|
| `node --test --test-concurrency=1 scripts/__tests__/cmds-install.test.mjs` | 38/38 · 종료 0 |
| `node --test --test-concurrency=1 scripts/__tests__/cmds.test.mjs` | 25/25 · 종료 0 |
| `node --test --test-concurrency=1 scripts/test/imac-hub-install.test.mjs` | 4/4 · 종료 0 |
| `bash -n` (설치 글 2개) | 통과 |
| 시험 합계 | 67/67 |
| PR CI (charter · sim-unit · dup-gate) | 초록 |

직접 만든 비교(임시 HOME · mbp/air/imac):
- main 판 설치 = 그 위에 PR 판 설치 = 빈 기기에 PR 판 설치 = 두 번째 설치. 파일 해시와 실행 권한이 같고 모두 종료 0.
- 옛 파이프 방식으로 새 설치 글 실행: 종료 0 · 결과 같음. `--preview`: 아무것도 안 만듦.
- `gh` 없음 · 로그인 전: 안내 한 줄 뒤 멈춤. 설치 글을 직접 돌리면 `gh` 없음에서 종료 1.
- 처음 비교에서는 main 판이 종료 1 이었습니다. 제 가짜 `curl` 이 로컬 파일 읽기까지 막은 탓이라 스크립트를 고쳐 다시 돌렸습니다.
- 이 맥의 `~/.curiocity-cmds` · `~/.zshrc` · launchd 파일 해시: 시험 전후 같음(b055b0ce…).
- 시험 중 진짜 AI · 결제 · 메시지 · 바깥 호출 0. GitHub 연결은 PR 읽기와 리뷰 올리기뿐.

## nit
1. 문서의 한 줄은 못 받아도 종료 코드가 0. 사람이 치는 줄이라 막지 않음.
2. 연결 끊김 · 저장소 권한 없음이어도 "gh 설치 · 로그인"을 권함. `gh` 의 진짜 오류는 바로 위에 보임.
3. `gh api` 에 시간 제한이 없어 연결이 멈추면 기다림(작성자도 적음).

## 미검증
- relay 가 실제로 비공개가 된 뒤의 설치 · Air/iMac 실기기.
- 진짜 `gh` 로 받기: 이 리뷰에서는 안 돌림. 작성자 실측만 있음.
- 타입 검사 · lint: 작성자에 따르면 relay 루트에 설정이 없음. 돌리지 않음.

## 범용 5항
1~4 해당 없음(intake · 화면 · whereOf · 단계 사진 변경 0). 5 통과: `sim/core` · `scripts/sim-*` 변경 0, charter CI 초록.

**이연 순증감: 0** (새로 미룬 것 0 / 끝낸 것 0)
