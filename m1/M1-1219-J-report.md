M1-1219-J · relay #366 · head e79ff21584de · blocker 풀림 1/1 · 신호 20/20 되돌림 · CI 3/3 초록

쉬운 말 결론
- 이제 Ctrl-\ 로 멈춰도 DB 설정이 스스로 원래대로 돌아오고, 화면에 알려 준다.
- 신호를 하나씩 더하지 않고 "프로그램을 끝내는 신호" 20가지를 전부 보내 보게 했다. 같은 구멍이 하나 더(PROF) 나와서 같이 막았다.
- 강제 종료(`kill -9`)만은 어떤 프로그램도 알아챌 수 없다. 그때 돌릴 되돌리기 한 줄을 안내에 적었다.

막힘: 없음. 머지 안 함(R0 재리뷰 대기 · squash 부탁).

## PR
https://github.com/CuriocityDevAi/curiocity-relay/pull/366 · 가지 `M1-1219-C` 에 이어서 push · origin/main 합침(충돌 없음) · 본문에 "고침 2차" 절 추가

## 리뷰 대조 (R0-1219-H)
| 지적 | 결과 |
| --- | --- |
| blocker 1 · QUIT | 풀림. 신호 목록을 한 곳에 적고 trap 네 자리가 같이 쓴다. 리뷰의 네 자리(reload 전 · reload 때 · 뒤 · 방화벽) 모두 시험에 있음 |
| nit 1 · `WALL_PGDATA` | 안내의 되돌리기 한 줄에 "세울 때 붙였으면 똑같이 붙인다" 추가 |
| nit 2 · 되돌린 뒤 확인 | 스스로 되돌린 뒤 본 계정 접속 6가지를 다시 보여 준다. 하나라도 안 되면 종료 4 |

같이 고친 것: Ctrl-Z 는 끝내지는 않지만 바뀐 채 멈춰 있게 하므로, 바꾸는 동안 무시한다.

## 선택 (3줄)
- 선택지: A = `QUIT` 만 더하기 · B = 끝내는 신호 전부를 목록으로.
- 채택: B.
- 이유: A 였으면 PROF 를 또 놓쳤다. 고장 신호 4가지(ILL · FPE · BUS · SEGV)는 trap 을 따로 걸지 않았다. 걸면 bash 가 진짜 고장 났을 때 끝없이 되풀이할 수 있고, 지금도 EXIT trap 으로 되돌아간다.

## 실측 (임시 Postgres · 가짜 `sudo`)
| 명령 | 종료/결과 |
| --- | --- |
| `node --test scripts/__tests__/sim-e2e-db-wall.test.mjs` | 0 · 55/55 (전 27) |
| 그중 끝내는 신호 전부(이 Mac 의 `kill -l` 기준) | 20/20 원래대로 · 본 계정 접속 6/6. 16가지는 종료 3, 고장 신호 4가지는 되돌린 뒤 그 신호로 끝남 |
| 그중 진짜 터미널(pty)에서 Ctrl-\ · Ctrl-C | 둘 다 종료 3 · 원래대로 · 화면에 알림 |
| 그중 되돌리는 중에 신호 20가지 | 종료 3 · 원래대로 |
| EXIT trap 만 건 bash 에 20가지를 하나씩 | trap 이 안 도는 것은 QUIT · PROF 둘뿐 |
| `node scripts/sim-e2e-guard-check.mjs` | 5/5 |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36 (리뷰 때 main 36) |
| Air 미리 보기 `wall` · `undo` | 0 · 0 · 설정 파일 2개 앞뒤 해시 같음 |
| PR CI (head e79ff2158) | dup-gate · charter · sim-unit 초록 · sim-e2e 건너뜀 |

- 시험은 마지막으로 main 을 합치기 전에 돌렸다. 합친 뒤에는 CI 만 돌았고, 이 시험은 CI 에 안 걸려 있다.
- 바닥 값은 main 의 620 그대로다(이 시험은 sim-unit 에 안 들어감 · 증가분 0).
- 로그: `/private/tmp/claude-501/s/369683515753/scratchpad/c.log`(55개 전체) · `/private/tmp/claude-501/s/369683515753/scratchpad/a.log`(신호 20) · `/private/tmp/claude-501/s/369683515753/scratchpad/old.log`(고치기 전 스크립트)

## 미검증
- 방화벽이 실제로 `simci` 를 막는지 · 재부팅 뒤 남는지(관리자 암호와 `simci` 필요)
- 창이 닫힌 뒤 진짜 `sudo` 가 암호 없이 방화벽까지 치우는지
- 화면 시험 103개(다시 안 돌림)

## 범용 5항
1~4 해당 없음(채널 쓰기 · 화면 · 레인 코드 없음) · 5 통과(합계 36) · 빠짐 0

## 이연 순증감
새로 미룬 것 0 − 끝낸 것 0 = **0**

## 안 한 것
머지 · 러너 등록 · Air 의 실제 Postgres/방화벽/사용자 변경 · 실채널 쓰기 · 진짜 LLM/WhatsApp/결제 호출 0.
