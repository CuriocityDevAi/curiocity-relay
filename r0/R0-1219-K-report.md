R0-1219-K · relay #366 CHANGES · blocker 1 nit 2 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head e79ff21584de064eaa2bea66eeca6a8eda9c08ee

쉬운 말 결론
- 정말 되나: 지난번에 놓친 신호는 이제 다 되돌린다(20가지 모두). 그런데 설정 파일을 쓰는 아주 짧은 순간에 Ctrl-C 를 누르면, 되돌렸다는 안내 글이 DB 설정 파일 안에 적혀 버린다.
- 안전한가: 그 순간에는 멀쩡해 보이지만, 다음에 Postgres 가 다시 켜질 때(재부팅 등) 안 켜져서 허브 쪽 접속이 모두 끊긴다. 드물지만(아무 때나 멈춘 연습 약 710번 중 1번) 결과가 크다.
- 머지해도 되나: 아직 안 된다. 고칠 곳은 네 줄쯤이고, 복사본에서 되는 것을 확인했다.

**멈춤 · Kyu 보고**: 세 번째 CHANGES 라 발부대로 여기서 멈춘다. 고침을 한 번 더 맡길지는 Kyu 가 정한다(권고: 맡긴다 · 고침과 시험 방법이 리뷰에 있다). 그때까지 `wall --apply` 는 돌리지 않는다.

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/366#pullrequestreview-6424423088 (`curiocity-relay/pull/366` 맞음 · 올리기 전과 올린 뒤 확인)
- COMMENT 리뷰 · 본문 첫 줄 `판정: CHANGES`

## blocker
1. 설정 파일을 쓰는 순간의 신호(`scripts/sim-e2e-db-wall.sh:66` · `:173-186`)
   - 파일을 쓰는 동안 스크립트의 화면 출력이 임시 파일로 돌려져 있는데, 되돌리기가 그 상태로 돈다. 그래서 안내 글 7줄이 `pg_hba.conf` 에 들어간다.
   - `check` 와 `undo --apply` 는 둘 다 0(정상)으로 끝나고, 그 7줄은 남는다. 다시 켜면 `could not load pg_hba.conf` · 접속 0/6.
   - 같은 자리의 두 번째 틈: 되돌리기를 막 시작한 순간에 신호가 하나 더 오면 벽이 선 채 말없이 끝난다(같은 연습에서 1번).
   - 고침: 화면 출력을 따로 잡아 두었다가 되돌릴 때 되찾기 · 신호를 받자마자 나머지 신호 무시. 코드는 리뷰에 있다.

## nit
1. 고장 신호(SEGV 등)와 다른 신호가 거의 동시에 오면 가끔 안 되돌린다. 일부러 보내야 나오므로 안내 한 줄이면 된다.
2. `check` 가 설정 파일의 오류 줄을 안 본다. 보게 하면 이번 같은 일을 바로 안다.

## 지난 지적 대조 (R0-1219-H)
| 지적 | 결과 |
| --- | --- |
| blocker 1 · QUIT | 풀림 · 네 자리와 진짜 터미널 모두 종료 3 · 원래대로 |
| nit 1 · `WALL_PGDATA` | 풀림 |
| nit 2 · 되돌린 뒤 확인 | 풀림(위 blocker 의 경우만 글이 설정 파일로 감) |

## 실측 (임시 Postgres · 가짜 `sudo`)
| 명령 | 종료/결과 |
| --- | --- |
| `node --test scripts/__tests__/sim-e2e-db-wall.test.mjs` | 0 · 55/55 · 그중 끝내는 신호 20/20 |
| 시험 망가뜨리기 3가지(고른 6개 시험) | QUIT 빼기 → 3개 빨강 · PROF 빼기 → 1개 빨강 · 파일 되돌리기를 빈 동작으로 → 6개 모두 빨강 |
| `burst.test.mjs` · `burst2.test.mjs` 아무 때나 신호 1~4개 · 160번 + 600번 | 설정 파일 망가짐 1번 · 말없이 끝남 1번. 망가진 서버를 계속 쓴 뒤의 46번은 셈에서 뺌(유효 약 710번) |
| `awk.test.mjs` 파일을 쓰는 순간의 신호 하나 · 지금 head | INT · QUIT · TERM 6/6 파일 망가짐, 그중 `pg_hba.conf` 3/3 은 다시 켜기 실패 · HUP 2/2 정상 |
| `awk.test.mjs` · 고친 복사본 | 8/8 원래대로 · 다시 켜짐 |
| `pty.test.mjs` 진짜 터미널 Ctrl-C · Ctrl-\ | 지금 head 2/2 망가짐 · 고친 복사본 2/2 원래대로 |
| 고친 복사본에서 시험 전체 | 55/55 |
| `node scripts/sim-e2e-guard-check.mjs` | 0 · 5/5 |
| `bash scripts/sim-charter-check.sh --mode report` | 0 · 36 (main 36) |
| `bash scripts/sim-e2e-db-wall.sh wall` · `undo` (Air · 미리 보기) | 0 · 0 · 설정 파일 2개 앞뒤 해시 같음 |
| PR CI | charter · dup-gate · sim-unit 초록 · sim-e2e 건너뜀 |

- `awk` · `pty` 시험은 짧은 순간을 일부러 늘리거나 맞춘 것이다. 두 번째 틈의 고침은 같은 모양의 작은 스크립트에서만 확인했다.
- 로그와 시험 파일(Air 임시 폴더 `/private/tmp/claude-501/s/050797006751/scratchpad/` 안): `t1.log` · `burst.log` · `burst2.log` · `awk-rep.log` · `awk-fix.log` · `pty-rep.log` · `pty-fix.log` · `fixall.log` · `m1.log` · `m2.log` · `m3.log`

## 미검증
- 방화벽이 실제로 `simci` 를 막는지 · 재부팅 뒤 남는지 · 창이 닫힌 뒤 진짜 `sudo`
- 연습 중 1번은 파일이 원래대로였지만 종료 코드가 3 이 아니라 SIGTERM 이었다. 다시 600번에서는 안 나와 까닭을 못 찾았다.
- 화면 시험 103개(다시 안 돌림)

## 범용 5항
1~4 해당 없음(채널 쓰기 · 화면 · 레인 코드 없음) · 5 통과(합계 36 = main 36) · 빠짐 0

## Kyu 확인 항목
없음(위 "멈춤" 의 결정 하나만).

## 이연 순증감
새로 미룬 것 0 − 끝낸 것 0 = **0**

## 안 한 것
코드 수정 · 머지 · 상시 Postgres와 방화벽과 사용자 변경 · 실채널 쓰기 · 진짜 LLM/WhatsApp/결제 호출 0.
