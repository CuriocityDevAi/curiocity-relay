PR #152 · 원인 scripts/tower.mjs:renderDiff (`\x1b[i+1;1H` 초과 클램프) · 머리줄·범례 보존 ✓ · 중복 0 ✓ · 테스트 12/12

## 원인

`renderDiff` 에서 `\x1b[${i+1};1H` 절대 위치 쓰기 시 줄 수가 `process.stdout.rows`(42) 초과하면
터미널이 행 42+ 를 모두 마지막 줄(row 42)에 클램프 → 겹쳐 씀.

- 범례·구역 머리줄이 행 42+ 에 오면 → 보이지 않음
- 카운트다운 `\x1b[1A` 트릭: 커서 위치 오류로 엉뚱한 줄 덮어씀
- 스피너 틱마다 행 42 위치에 다른 내용이 쓰여 진행 중 항목 중복

## 수정 (`scripts/tower.mjs`)

`fitLinesToHeight(lines, maxRows)` 추가, `buildFinalLines` 에서 `maxRows = process.stdout.rows - 1` 로 호출.

**앵커 줄 (절대 보존):**
- 첫 줄 (tower 헤더)
- `─` 시작 구역 머리줄 (요구 · 허브 큐 · CI 큐 · 진행 중 · 오늘 완료 · 주의)
- `범례:` 포함 줄
- 마지막 줄 (카운트다운)

**넘칠 때:** 각 구역 목록 끝부터 삭제 + `… +n` 표시, 총 줄 수 ≤ maxRows 보장.

`maxRows = rows - 1` 선택 이유: 카운트다운 `\x1b[1A` 트릭이 `cursor = rows+1` 위치를 필요로 하므로 rows-1 개 줄로 제한해 cursor 가 clamped 범위 밖에 머물게 함.

## 테스트

`scripts/test/tower-m0-1203-j.test.mjs` 신규 (12개):
- REQ2: 초과 없으면 그대로 · 첫줄/머리줄/범례/마지막 줄 보존 · 줄 수 ≤ maxRows · ellipsis 포함 ≤ maxRows · 중복 0
- REQ3: 130×42 / 112×42 / 130×30 스냅샷 · 머리줄 보존 · 진행 중 ID 중복 없음

기존 테스트 (tower-m2-1203-f, tower-m2-1203-e, ci-watch-w126): 무변경 통과.
