R0-1219-FK · storeport #770 · main 합침

**쉬운 말 결론**
1. #770 에 main 을 합쳐 올렸다. 이제 부딪히는 곳이 없다.
2. "운영에서는 가짜 직원 폰이 안 열린다"를 서버째 보는 시험 29줄이 그대로 살아 있고, 운영 값 3가지 모두 서버가 안 뜨는 것을 확인했다.
3. 제품 코드는 리뷰한 것과 한 글자도 다르지 않다. 남은 것은 CI 초록과 R0 승인 뒤 머지다(CI 는 기다리지 않았다).

- PR: https://github.com/CuriocityDevAi/storeport/pull/770
- 커밋: `3af5d19c` (부모 `3a15394a` + main `24ef8148`) · 원격 `R0-1219-FD` 가 이 커밋인 것을 `git ls-remote` 로 확인
- 바뀐 PR 본문: 셋째 줄 하나. "#769 를 먼저 머지하면"이라는 지난 말을 합친 결과로 바꿨다.

## 내기 전에

- 제품 코드가 리뷰한 것과 다른지: 다르지 않다. `git diff 3a15394a HEAD` 에 나오는 파일은 넷뿐이다 — 시험 파일 셋과 main 에서 온 `docs/plans/knowledge-persist-20261225.md`. 나머지 #770 파일 11개는 `3a15394a` 와 blob 이 같다.
- 29줄이 모두 살아 있는지: 모두 있다. `serve-admin.test.ts` 는 main 대비 +29 / -0 이고, 그 줄들이 `3a15394a` 가 넣은 것과 `diff` 로 같다. `db-guard` 두 파일은 main 과 차이 0.
- 스스로 깨뜨려 봄: 시험 환경인지 보는 함수(`src/admin-api/auth.ts`)를 늘 참으로 바꾸니 운영 값 3가지 시험이 모두 빨강이 됐다(3 실패 · 1 통과). 바로 되돌렸고 커밋에는 없다.

## 돌린 것 (`VITEST_MAX_FORKS=2 VITEST_MIN_FORKS=1`)

| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `vitest run tests/serve-admin.test.ts tests/staff-phone.test.ts` | 0 | 49 통과 |
| `careagent-brain` typecheck | 0 | 오류 0 |
| 세 파일 `prettier --check` | 0 | 통과 |
| `git push origin HEAD:R0-1219-FD` (정상 훅) | 0 | contracts 410 · admin 152 · brain 2,057 통과 · 실패 0 |

운영 값 3가지 = `CAREAGENT_ENV=production` · `CAREAGENT_ENV` 안 적음 · `NODE_ENV=production`. 셋 다 폰 포트를 적어도 종료 코드 1 로 끝나고 "시험 환경에서만"이라고 말한다.

로그: `/private/tmp/claude-501/s/961185539829/scratchpad/` 의 `t.log` · `mut.log` · `push.log` (임시 폴더라 지워질 수 있다)

## 고른 것

- 선택지: 가. 새 가지로 새 PR / 나. #770 의 가지(`R0-1219-FD`)에 올림
- 채택: 나. 작업은 새 워크트리 `~/projects/storeport-wts/R0-1219-FK` 에서 했다.
- 이유: 고정 머리는 "새 가지 · PR 하나"지만 목적과 "#770 가지만"은 #770 을 합치라는 뜻이다. 새 PR 을 열면 #770 은 계속 부딪힌 채로 남는다.

## 미검증

- 합친 뒤의 GitHub CI 결과.
- Wing e2e `ask-staff-phone.spec.ts`: 합친 뒤 다시 돌리지 않았다. 지난 2 통과는 합치기 전 결과다.

알아 둘 것: 옛 워크트리 `~/projects/storeport-wts/R0-1219-FD` 는 아직 `3a15394a` 에 있다. 거기서 이어 일하려면 먼저 pull 해야 한다.

다음 일감으로: 없음

이연 순증감: **-1** (새로 미룬 것 0 · 끝낸 것 1 = FJ 가 미룬 #770 합치기)
