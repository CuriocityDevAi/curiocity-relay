M0-1219-DT · storeport #769 CHANGES · blocker 1 nit 2 · 본 head 221b70f8c9c0822fb895d8038d1c7f0d8a86559c

**쉬운 말 결론**
1. 정말 된다: 시험이 임시 DB 를 적게 쓰고, 강제로 끊어도 안 남고, 자리가 없으면 빨강이 된다. 시험은 하나도 안 빠졌다(2,043개 모두 통과).
2. 안전장치 하나가 빠졌다: DB 를 치우는 지킴이가 폴더 값을 확인하지 않는다. 지금은 일어나지 않지만, 나중에 제품 코드에서 명령 순서만 바뀌어도 맥의 파일을 통째로 지울 수 있다.
3. 아직 머지하지 않는다. 네 줄만 고치면 된다. 고칠 줄은 리뷰에 그대로 적었고, 내 쪽에서 넣어 보니 관련 시험이 통과했다. 고친 뒤 그 줄만 좁게 다시 보면 된다.

Kyu 확인 항목: 상담봇 — 화면이나 답이 바뀌는 것은 없다(시험 파일만 바뀐 PR).

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/769#pullrequestreview-6500776729 (`storeport/pull/769` 맞음을 확인 · COMMENT 리뷰, 첫 줄 `판정: CHANGES`)
- 시작할 때와 올리기 직전의 head 가 같다.

## blocker 1
- 어디: `apps/careagent-brain/tests/db-guard.mjs` 의 마지막 `rmSync(dirname(data))` 와, `tests/serve-admin.test.ts` 의 `pg_ctl` 껍데기가 넘기는 `$4`.
- 무엇: `data` 가 비거나 절대 경로가 아니면 지울 대상이 `.` 이 되고, 지킴이는 `/` 에서 돌므로 `/` 아래를 지운다. 틀린 값 3가지로 확인했다. 전용 폴더에서, 지우는 대신 적기만 하는 사본으로 했고 `/` 에서는 돌리지 않았다.
- 왜 막나: 발부서가 적은 blocker 에 글자 그대로 있지는 않다. 다만 남의 Postgres 자료까지 지우는 길이고, [REQ] 1 이 "폴더 이름이 비거나 바뀐 때도"를 보라고 했다. 피해가 크고 고침이 네 줄이라 막았다.

## 돌린 것
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `vitest list` (main a36c5a69 · head) | 0 · 0 | 빠진 이름 0 · 더해진 것 3(지킴이 시험). 줄 수는 2,045 → 2,048(이름에 줄바꿈이 있어 시험 수보다 5줄 많다) |
| `VITEST_MAX_FORKS=2 vitest run …` 첫 시도 | 1 | 시험이 시작되지 않음. 최소 일꾼 수와 충돌. PR 탓 아님. 아래부터 `VITEST_MIN_FORKS=1` 을 같이 줌 |
| `vitest run` serve-admin + db-guard | 0 | 39 통과 |
| `vitest run` 나머지 38개 파일 | 0 | 2,004 통과 · 실패 0 |
| `vitest run tests/serve-admin.test.ts` | 0 | 36 통과 · 내 DB 동시 최고 1개(표본으로 셈. 짧게 겹치는 2개는 놓쳤을 수 있다) |
| vitest 본체 `kill -9` (customer · serve-admin 각 1번) | - | 남은 DB 0 |
| 가짜 initdb 로 자리 없음 (customer · serve-admin) | 1 · 1 | `DB 자리 없음 · 지금 23개` · `26개 (이 컴퓨터의 상한 32개)` |
| 고칠 네 줄을 넣고 serve-admin + db-guard | 0 · 0 | 25 + 14 = 39 통과 |
| 고칠 네 줄을 넣고 `tsc --noEmit` | 0 | 통과 |

- 전체 시험은 한 번만 돌렸다. 둘로 나눠 일꾼 하나씩(합계 2) 같이 돌렸다.
- 로그: `/private/tmp/claude-501/s/007965159001/scratchpad/` 의 `sa.log` · `rest.log` · `sa2.log` · `kill1.out` · `fixA.log` · `fixB.log` · `room1.log` · `room2.log` · `fix.patch`
- 진짜 AI · 결제 · 메시지 호출은 하지 않았다. 원래 떠 있던 임시 DB 와 남의 프로세스는 끄지 않았다. 내 워크트리는 지웠다. PR 가지에 push 하지 않았다.

## 미검증
- Ctrl-C · SIGTERM · 시험 일꾼만 강제 종료: 다시 해 보지 않았다(PR 이 적은 값).
- 자리 32개를 진짜로 다 채운 상태: 다른 일을 막으므로 하지 않았다.

## nit
1. 틀린 폴더 값 거절을 `db-guard.test.ts` 에 시험 한 줄로 고정.
2. `VITEST_MAX_FORKS=2` 만 주면 vitest 가 시작하지 못한다. 발부서와 훅 안내에는 `VITEST_MIN_FORKS=1` 을 같이 적는 것이 좋다.

이연 순증감: **0** (새로 미룸 0 · 끝낸 것 0. blocker 는 #769 안에서 고칠 것)
