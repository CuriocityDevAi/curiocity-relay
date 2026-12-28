M1-1228-A · 허브 카드 판정 = 일감 상한 ✓ · 새 시험 8/8 ✓ · 기존 시험 새 실패 0 ✓ · tower v1.67 · PR #442
허브 카드가 일감마다 적힌 예상을 넘기면 노랑, 상한을 넘기면 빨강이 됩니다. 29분째인 45분짜리 일감은 이제 초록이고 이유 글도 없습니다.
"상한 초과"는 빨강일 때만 나옵니다. 머지하고 tower 가 새 버전으로 다시 떠야 화면에 보입니다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/442 (가지 M1-1228-A · 커밋 787ad2ad73 · base main)

## 바뀐 것
- 노랑 = `expected_min` 넘김 → "허브작업 50분 (예상 45분 넘김)" · 빨강 = `budget_s/60` 넘김 → "허브작업 61분 (상한 초과)". 딱 45분 · 딱 60분은 아직 넘긴 것이 아님.
- all.json 에 값이 없으면 큐 파일의 예상 · 상한. 둘 다 모를 때만 기존 28/40(이때 노랑 글은 "허브작업 29분"). 한쪽만 알면 모르는 쪽 색은 내지 않음.
- stuck 글은 그대로 먼저.
- 파일: `scripts/watch/thresholds.mjs` · `scripts/watch/pipeline-view.mjs` · `scripts/tower.mjs`(버전 줄) · 새 시험 1개.

이연 순증감: -1 (해소 1 = tower-audit-20261228 대조표 3 · 새로 0)

## 실행 로그
새 시험 (종료 0):
```
✔ 29분 · 예상 45 · 상한 60 → 초록 · 이유 없음 (7.41025ms)
✔ 46분 · 50분 → 노랑 "예상 45분 넘김" (빨강 아님) (5.919583ms)
✔ 61분 → 빨강 "상한 초과" (1.978041ms)
✔ 경계 — 딱 예상 · 딱 상한은 아직 넘긴 것이 아니다 (4.718834ms)
✔ 예상도 상한도 없음 → 기존 28/40 (6.851791ms)
✔ all.json 에 없으면 큐 파일의 예상 · 상한 (8.089125ms)
✔ 한쪽만 알면 모르는 쪽 색은 내지 않는다 (4.142666ms)
✔ stuck 글이 그대로 먼저 (2.435666ms)
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
```
실제 스냅샷(05:00:42Z) 재생:
```
main M3-1219-CV 48분 red    "허브작업 48분 (상한 초과)"
head M3-1219-CV 48분 yellow "허브작업 48분 (예상 45분 넘김)"
```
tower/ci-watch 를 언급하는 시험 파일, 파일마다 임시 HOME, main 과 비교:
```
main files 70 red 5 pass 1130 fail 18
head files 71 red 5 pass 1138 fail 18
scripts/test/ci-watch-m2-1129-k.test.mjs exit=1 pass=0 fail=1
scripts/test/ci-watch-v2.test.mjs exit=1 pass=69 fail=14
scripts/test/tower-m2-1203-e.test.mjs exit=1 pass=0 fail=1
scripts/test/ci-watch-restart-loop.test.mjs exit=1 pass=2 fail=1
scripts/__tests__/tower-v4.test.mjs exit=1 pass=55 fail=1
```
- 빨강 5개는 main 과 실패 수가 같음. 4개는 #432 목록에 있는 것.
- 나머지 `ci-watch-restart-loop` 는 6개씩 함께 돌릴 때 두 쪽 다 1건 실패, 따로 돌리면 두 쪽 다 3/3.

## 미검증
- 04:41Z 스냅샷 원본 재생: 가지에 최신 1개만 남아 받지 못함. 적어 준 값(29분/45/3600)으로 시험에 넣음.
- 웹 tower 화면 시험(`scripts/ci-watch-web/tests` · Playwright): 돌리지 못함.
- tower 를 언급하지 않는 러너 시험은 돌리지 않음. 떠 있는 tower 화면에서도 확인하지 않음.
- PR 에 붙은 CI 검사 없음("no checks reported").

## 다른 문제 (고치지 않음)
- `scripts/watch/tower-v4.mjs` `elapsedLevel`: "지금" 줄의 시간은 예상의 2배에서 빨강이라 상한을 보지 않음. 예상 45 · 상한 60 이면 61분에 카드는 빨강, 이 줄은 90분까지 노랑.
- `scripts/watch/export-category.mjs` `toneOf`: 내보내기는 상한의 85%(60분이면 51분)부터 "over". 카드와 기준이 다름.
- 시험을 돌리며 내가 띄운 시험용 서버(`test-server.mjs` · 7701 포트)가 남아 내가 껐음. 7700 은 건드리지 않음.
