R0-1219-H · relay #366 CHANGES · blocker 1 nit 2 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head a091d714de9750f5f819578864a87540ac73af70

쉬운 말 결론
- 정말 되나: 지난번에 안 되던 두 경우(설정 다시 읽기 실패 · 창 닫힘)는 이제 스스로 원래대로 돌아온다. 그런데 Ctrl-\ 를 누르면 DB 설정이 바뀐 채 아무 말 없이 끝난다.
- 안전한가: 우리가 일부러 DB 를 끈 경우 하나를 빼면, 연습 내내 허브 쪽 DB 접속 6가지는 끊기지 않았다. 시험 사용자를 실제로 막는지는 Kyu 가 관리자 암호로 돌릴 때 처음 확인된다.
- 머지해도 되나: 아직 안 된다. 신호 이름 하나(QUIT)를 네 줄에 더하면 되고, 복사본에서 되는 것을 확인했다.

막힘: 없음.

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/366#pullrequestreview-6424143885 (`curiocity-relay/pull/366` 맞음 · 올리기 전과 올린 뒤 확인)
- COMMENT 리뷰 · 본문 첫 줄 `판정: CHANGES`

## blocker
1. Ctrl-\ (QUIT)로 멈추면 되돌리지 않고 알려 주지도 않는다(`scripts/sim-e2e-db-wall.sh:209`). 진짜 터미널(pty)에서 두 번 다 그랬다. 나중에 `undo --apply` 를 돌리면 원래대로 된다. 드문 경우지만 발부의 blocker 기준("어떤 실패에서든 바뀐 채 남고 알려 주지 않음")에 맞는다.
   고침: `:209` · `:170` · `:227` · `:243` 에 `QUIT` 추가 · 시험의 신호 목록에도 추가.

## nit
1. 다른 자료 폴더(`WALL_PGDATA`)로 세웠을 때 안내의 되돌리기 한 줄에도 그것을 붙이라는 말이 없음
2. 스스로 되돌린 뒤에는 본 계정 접속 6가지를 다시 보여 주지 않음

## 지난 지적 대조
blocker 3/3 풀림 · nit 6/6 풀림. 항목별 근거는 PR 리뷰의 표에 있다. blocker 3 의 자세한 내용은 Air 로컬 기록에만 있다(머지는 squash).

## 실측
| 명령 | 종료/결과 |
| --- | --- |
| 지난 연습 23가지 `drill.sh`(임시 Postgres · 가짜 `sudo`) | 되돌려야 하는데 안 한 것 0 · 본 계정 접속 모두 6/6 · `kill -9` 3가지는 `undo` 로 원래대로 |
| 새로 만든 실패 11가지 | 8가지 원래대로 · 2가지(폴더에 못 씀 · Postgres 꺼짐)는 종료 4 로 남은 것을 알려 줌 · **QUIT 1가지는 종료 131 · 바뀐 채 · 안내 없음** |
| `drillpty.py` 진짜 터미널 · 지금 head | Ctrl-\ 2번 모두 바뀐 채 · Ctrl-C 종료 3 · 원래대로 |
| `drillpty.py` 진짜 터미널 · QUIT 를 더한 복사본 | Ctrl-\ · Ctrl-C 모두 종료 3 · 원래대로 |
| `node --test scripts/__tests__/sim-e2e-db-wall.test.mjs` | 0 · 27/27 |
| `node scripts/sim-e2e-guard-check.mjs` | 0 · 5/5 |
| `bash scripts/sim-e2e-db-wall.sh wall` · `undo` (Air · 미리 보기) | 0 · 0 · 설정 파일 2개 앞뒤 해시 같음 |
| `bash scripts/sim-charter-check.sh --mode report` | 0 · 36 (main 36) |
| PR CI | dup-gate · charter · sim-unit 초록 · sim-e2e 건너뜀 |

- 안내 ③-나 는 끝까지 글로만 읽었다. 순서와 되돌리기가 이어진다(nit 1 만 빠짐).
- 로그(Air 임시 폴더): `/private/tmp/claude-501/s/732745618116/scratchpad/old.txt` · `/private/tmp/claude-501/s/732745618116/scratchpad/new.txt` · `/private/tmp/claude-501/s/732745618116/scratchpad/pty.txt` · `/private/tmp/claude-501/s/732745618116/scratchpad/t.log`

## 미검증
- 방화벽이 실제로 `simci` 를 막는지 · 재부팅 뒤 남는지
- 창이 닫힌 뒤 진짜 `sudo` 가 암호 없이 방화벽까지 치우는지
- 화면 시험 103개(다시 안 돌림)

## 범용 5항
1~4 해당 없음(채널 쓰기 · 화면 · 레인 코드 없음) · 5 통과(합계 36 = main 36) · 빠짐 0

## Kyu 확인 항목
없음(머지 뒤 오케가 쉬운 말로 안내).

## 이연 순증감
새로 미룬 것 0 − 끝낸 것 0 = **0**

## 안 한 것
코드 수정 · 머지 · 상시 Postgres와 방화벽과 사용자 변경 · 실채널 쓰기 · 진짜 LLM/WhatsApp/결제 호출 0.
