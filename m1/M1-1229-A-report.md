M1-1229-A · main 잡 이름 ✓ · 대기 숫자 하나 ✓ · 새 시험 4/4 ✓ · 기존 시험 새 실패 0 ✓ · tower v1.68 · PR #445
main 머지 뒤 도는 CI 잡은 이제 경보에 "(-)" 대신 "storeport:main" 으로 적힙니다.
같은 대기 잡의 분 숫자는 두 경보 줄이 GitHub 대기열 값 하나를 같이 씁니다(실제 tower 화면 확인은 미검증).

## 바꾼 것
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/445 · 가지 `M1-1229-A` · 커밋 45604d845c · 머지 안 함
- `scripts/tower.mjs`: `imacJobDisplay` 추가(PR 잡 `storeport#1002` · push 잡 `storeport:main` / `fork:master` / 모르면 `<이름>:push`) · `computeCiSummaryAlerts` 가 `runState` 를 먼저 읽음 · 버전 1.68
- 새 시험 `scripts/test/tower-ci-alert-label-m1-1229-a.test.mjs`

## 실행 로그
- 새 시험 단독: tests 4 · pass 4 · fail 0
- `tower.mjs`·`ci-watch` 를 참조하는 시험 파일, 순차 실행(`--test-concurrency=1`)
  - main: tests 835 · pass 826 · fail 9
  - 가지: tests 839 · pass 830 · fail 9 · 실패 목록 main 과 동일
- 병렬 실행: main fail 9 · 가지 fail 10. 늘어난 1개는 `ci-watch-restart-loop.test.mjs` S2 의 10초 시간 초과이며 단독 3회 · 순차 실행에서는 통과
- 04:41Z `state.json` 원본은 `ci-watch-state` 브랜치에서 찾지 못함(04:46Z 스냅샷만 있음). 시험 값(39분 · 91 · 82)은 지시서와 `ledger/tower-audit-20261229.md` 의 값
- 실제 tower 화면: 미검증

## 다른 문제 (고치지 않음)
- 시험 실패 9개가 main 에 이미 있음. 지시서에 적힌 1개(`tower-m2-1203-e`)보다 많음: `ci-watch-v2` 6 · `ci-watch-m2-1129-k` 1 · `tower-v4` 1 · `tower-m2-1203-e` 1 (실패 위치 수 기준)
- push 잡의 `pr` 칸은 여전히 `-` 라서, `pr` 을 읽는 화면(러너 줄 등 `scripts/watch/ci-watch-render.mjs`)에는 `-` 가 남을 수 있음(화면 확인 미검증)
- GitHub 대기열 조회가 성공해 비어 있어도 `all.json` 에 대기가 남아 있으면 그 값이 쓰임(지시의 "없을 때만" 그대로)

## 이연
- 순증감 0
