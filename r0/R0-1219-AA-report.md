R0-1219-AA · relay #366 APPROVE · blocker 0 nit 3 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 6d524d7c967543f0826a5ebf3266775071712d4c

쉬운 말 결론
- 정말 되나: 된다. 점검 명령이 빈 설정 파일과 줄이 빠진 설정 파일을 모두 잡는다(지난 표 일곱 줄 + 새로 망가뜨린 14가지).
- 안전한가: 벽을 세우고 치우는 쪽은 전과 같이 멀쩡하다. 신호를 607번, 자리 251곳에서 보내도 설정 파일이 망가지지 않았다.
- 머지해도 되나: 된다. CI 초록이고 충돌이 없다. 진짜 방화벽은 관리자 암호가 필요해 아직 못 봤고, Air 에서 처음 세울 때 스크립트가 스스로 확인한다.

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/366#pullrequestreview-6426164402 (`curiocity-relay/pull/366` 맞음 · 올리기 전과 올린 뒤 확인)
- COMMENT 리뷰 · 본문 첫 줄 `판정: APPROVE`

## 지난 blocker 표 일곱 줄
| 망가뜨린 것 | 앞 판 `check` | 지금 `check` |
| --- | --- | --- |
| `pg_hba.conf` 빈 파일 · 주석만 · 우리 블록만 | 0 | 3 |
| `pg_ident.conf` 빈 파일 | 0 | 3 |
| 안내 글 섞임 · 중간에서 잘림 | 3 | 3 |
| ident 엉뚱한 글 · 틀린 정규식 | 3 | 3 |
| 파일 없음 · 읽기 권한 없음 | 2 | 2 |

새로 망가뜨린 꼴은 17가지다. 내용이 빠지거나 자리가 틀린 14가지는 모두 3 이다. 0 이 나온 3가지는 내용이 빠진 설정이 아니라서 nit 1 · 2 로 적었다.

## nit
1. 우리 블록의 끝 표시 줄만 손으로 지우면 `check` 는 0 이고, 그 상태의 `undo` 는 `pg_hba.conf` 를 빈 파일로 만든다. 종료 3 과 "빠진 줄" 로 알려 주고 바꾸기 전 사본도 남는다. 전부터 있던 것이다.
2. `check` 는 줄이 있는지와 막는 줄인지만 본다. 인증 방식이 바뀐 것과 다른 DB 전용 줄은 안 본다.
3. 이 시험 파일이 CI 에 안 걸려 있다(앞과 같음 · 범위 밖).

## 실측 (임시 Postgres · 가짜 `sudo` 또는 연습 모드)
| 명령 | 종료/결과 |
| --- | --- |
| `node --test scripts/__tests__/sim-e2e-db-wall.test.mjs` | 0 · 97/97 |
| 그중 아무 때나 신호 | 607번(되돌림 604 · 벽이 섬 3) · 어긋남 0 · 바꾸기 전에 끝난 43번은 셈에서 뺌 |
| `check.sh` · `check2.sh` (망가뜨린 설정) | 0 · 0 · 위 표 |
| `steps.py` · 명령 자리 251곳마다 신호 2개 | 0 · 되돌림 235 · 벽이 다 선 뒤 4 · 아직 안 바꾼 때 12(파일 그대로) · 망가짐 0 |
| `full.sh` · 디스크 가득 참 | 0 · `wall` 8 · `undo` 5 · 잘린 파일 0 · 지난 nit 1(`undo` 가 반쪽만 치움) 풀림 |
| `air.sh` · Air 설정 복사본으로 `wall` · `check` · `undo` | 0 · 0 · 0 · 원래대로 |
| 대조: 앞 판 스크립트로 새 시험 18개 | 15개 빨강(11개는 동작, 4개는 안내 글만 달라서) |
| `npm run test:unit` | 0 · 635/635 |
| `node scripts/sim-e2e-guard-check.mjs` | 5/5 |
| `bash scripts/sim-charter-check.sh --mode report` | 36 (main 36 · 직접 잼) |
| PR CI | charter · dup-gate · sim-unit 초록 · sim-e2e 건너뜀 |
| Air 의 설정 파일 2개 | 앞뒤 해시 같음 |

로그와 연습 파일: `/private/tmp/claude-501/s/911367911573/scratchpad/` 의 `full.log` · `check1.log` · `check2.log` · `stepsA.log` · `stepsB.log` · `diskfull.log` · `mut.log` · `unit.log` · `watch.log` · `p/`

## 오케가 볼 것 · 가끔 빨강이 되는 시험 (이 PR 탓 아님)
- 시험: `sim/core/build/__tests__/serve-approval-script.test.mjs` 의 "어긋나면 승인 자체가 실패하고 이유가 화면용 글(note)로 온다 · 아무것도 저장하지 않는다". #366 의 첫 실행과 #372 의 빨강이 둘 다 이것 하나다.
- 까닭: `sim/verify/approved` 의 파일 수를 앞뒤로 세는데, 나란히 도는 다른 시험이 그 폴더에 파일을 쓴다. `serve-approval-token.test.mjs` 를 혼자 돌리니 그 폴더에 파일 하나를 쓰고 남겼다. 전체를 돌릴 때는 두 개(`51fad48c3d` · `LINES`)가 더 남았는데 누가 쓰는지는 못 찾았다.
- 권고: 시험마다 자기 임시 폴더를 쓰게 하는 일감을 따로 발부.

## 미검증
- 방화벽이 실제로 `simci` 를 막는지 · 재부팅 뒤 남는지 · 창이 닫힌 뒤 진짜 `sudo`
- 화면 시험 103개(다시 안 돌림)

## 범용 5항
1~4 해당 없음(채널 쓰기 · 화면 · 레인 코드 없음) · 5 통과(합계 36 = main 36) · 빠짐 0

## Kyu 확인 항목
없음(머지 뒤 Air 사용자 만들기 안내는 오케가 따로).

## 이연 순증감
새로 미룬 것 0 − 끝낸 것 0 = **0** (가끔 빨강이 되는 시험은 M2-1219-K 가 이미 +1 로 셈)

## 안 한 것
PR 코드 수정 · 머지 · `wall --apply` 를 Air 에 실행 · 상시 Postgres 와 방화벽과 사용자 변경 · 실채널 쓰기 · 진짜 LLM/WhatsApp/결제 호출 0.
