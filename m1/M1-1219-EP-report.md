M1-1219-EP · 폴더 치우기 켬 · 다음 도는 때 = 12-26(토) 04:40 자카르타 · 06:40 한국

## 쉬운 말 결론
1. **켰다.** 날마다 새벽 4시 40분(Air 시계)에 끝난 작업 폴더를 하루 100개까지 지운다. 승인 대본은 지우기 전에 따로 보관한다. 여유 15GB 아래 알림도 켜져 있다.
2. **아직 아무것도 지우지 않았다.** 켤 때 바로 돌지 않는 것을 확인했다. 첫 지우기는 내일 새벽이다.
3. **남은 일은 문서 PR 머지다.** "아직 꺼져 있다" 두 곳을 고쳤다. https://github.com/CuriocityDevAi/curiocity-relay/pull/427 (CI 초록)

## 끄는 법 (Kyu 가 터미널에)
```bash
bash ~/.peer-watch-relay/scripts/worktree-sweep-install.sh off
```
이 줄은 디스크 알림도 같이 끈다. 지우기만 멈추고 알림은 두려면 끝의 `off` 를 `count` 로 바꾼다(날마다 세기만 한다).

## REQ 결과
| REQ | 결과 |
| --- | --- |
| 0. 머지 · 받음 | #426 은 12-25 17:39 WIB 에 머지(`fc3dbeb0`). `~/.peer-watch-relay` 가 그 커밋을 포함하고, 스크립트 · 설치 · 등록 틀 3개가 머지본과 똑같다. 리뷰 뒤에 main 병합 커밋이 하나 붙었지만 이 파일들은 리뷰한 것과 같다 |
| 1. 켜기 | `apply` 종료 0. `status` = `com.curiocity.worktree-sweep: 켜짐 (지우기 · 승인 대본 보관)` · `com.curiocity.disk-watch: 켜짐 (지우지 않음)`. 등록 파일의 인자 셋 `--apply` `--keep-approved` `--report`, 시각 4시 40분 |
| 2. 바로 안 돎 | 켜기 전에 틀에 `RunAtLoad` 가 없는 것을 봤다. 손으로 지우기를 돌리지 않았다 |
| 3. 끄는 말 | 위 |
| 4. 문서 PR | #427. `docs/worktree-sweep.md` 두 줄만. 켠 날 2026-12-25 |

## 내기 전에
- **켜는 순간 바로 지움**: 아니다. 등록 20초 뒤 `runs = 0`, 도는 프로세스 없음, 지운 목록 파일 없음, 작업 폴더 403 → 403. CI 를 기다린 뒤 다시 봐도 `runs = 0`.
- **승인 대본 보관 없이 켜짐**: 아니다. 등록 파일과 launchd 가 읽은 값 둘 다에 `--keep-approved` 가 있다.

## 돌린 것
| 명령 | 종료 | 결과 |
| --- | --- | --- |
| `worktree-sweep-install.sh apply` | 0 | 켜짐 |
| `worktree-sweep-install.sh status` | 0 | 위 REQ 1 |
| `sim-charter-check.sh --mode report` | 0 | 합계 36 |
| `gh pr checks 427` | 종료 코드는 안 봄 | charter · dup-gate · sim-unit 통과 |
| `git ls-remote origin M1-1219-EP` | 종료 코드는 안 봄 | 내 HEAD 와 같음 `554ed7eaa33eec5746914648c03239ac9ca3a1c3` |

로그: `/private/tmp/claude-501/s/262571010697/scratchpad/enable.log` · `/private/tmp/claude-501/s/262571010697/scratchpad/charter.log` (임시 자리라 없어질 수 있음)

범용 5항: 1~4 해당 없음(문서와 등록만) · 5 통과(CI 헌장 검사 41 → 41, 증가 없음).
진짜 AI · WhatsApp · 결제 호출 0. 실채널 · 설계심 상시 서버는 안 건드림.

## 미검증
- 04:40 에 실제로 돌아 진짜 폴더를 지우는 것. 아직 그때가 안 됐다.
- `off` 와 `count` 는 이번에 진짜로 돌려 보지 않았다. 스크립트 내용으로 확인했다.

## 다음 일감으로
1. 12-26 04:40 WIB 뒤에 첫 결과 확인: `runner-status` 가지의 `worktree-sweep.json` 과 `~/.hub-runner/worktree-sweep.log`.

이연 순증감: 0 (새로 미룬 것 1: 첫 실행 결과 확인 − 끝낸 것 1: M1-1219-EN nit 3 문서 문구)
