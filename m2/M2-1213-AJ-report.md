M2-1213-AJ · 착지 · PR #288 · head 6908076132c8e546aa5789eb5f37be6dd0894fbc

**쉬운 말 결론**
1. tower 가 내보내는 파일에 설계심 케이스, 보유가 기다리는 까닭, 오늘 바뀐 순서의 집계가 들어갔다. 폰 화면은 이 칸들을 짐작하지 않고 그대로 쓰면 된다.
2. 지난 리뷰(#274)의 작은 지적 7개를 모두 고쳤다. 컴퓨터의 tower 와 파일을 같은 순간에 뽑아 대조한 숫자는 모두 같았다.
3. 아직 머지 전이다(다른 허브의 리뷰 필요). 파일을 GitHub 에 올리는 일은 이 일감에 없다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/288 · CI `charter` · `dup-gate` 초록 · main 과 #275 각각에 합쳐도 충돌 0

## 새 칸 (tower-export.json · 판 번호는 tower-export/2 그대로)

| 칸 | 예시 (12-13 20:29 실제 값) | 모를 때 |
|---|---|---|
| `hubs[].running.sim_case` · `hubs[].issued[].sim_case` · `held.*[].sim_case` · `prs.open[].sim_case` | `"TC-12"` (시험 자료 — 실제 큐에는 아직 이 줄이 없음) | `null` |
| `held.released / waiting / human[].wait_kind` | `"task"` (`kyu` `task` `oke` `free` `later`) | `"unknown"` |
| 같은 줄의 `after` | `"relay #282 머지(D5 응답 화면)"` | `null` |
| `held_waits.kinds` | `{"kyu":"Kyu","task":"앞 일감","oke":"오케","free":"바로 가능","later":"나중","unknown":"모름"}` | - |
| `held_waits.by_kind` | `{"kyu":6,"task":12,"oke":3,"free":6,"later":3,"unknown":0}` | 손 기록을 숨긴 때 `null` + `held_waits.unknown` 에 이유 |
| `held_waits.by_after[]` | `{"after":"빈 허브가 생기면","count":6,"wait_kinds":["free"]}` | 위와 같음. `after` 없는 줄은 `after: null` 한 묶음(맨 뒤) |
| `changes.by_kind` | `{"new":2,"up":3,"down":0,"dispatch":197,"reorder":0}` | - |
| `changes.by_quote[]` (10개) · `changes.more_quotes` | `{"kyu_quote":"순서를 바꿀수 있으면 설계심 먼저 진행해줘.","items":12,"moved":2,"last_at":"2026-12-13T13:22:59.000Z"}` | - |
| `changes.no_quote` | `52` (Kyu 원문이 없는 일감 수) | - |
| `hubs[].running.trace` · `issued[].trace` · `held.*[].trace` | `{"mark":"+","at":"2026-12-13T13:22:35.000Z"}` | `null` |
| `head.plan_updated_at` | `"2026-12-13T13:22:59.000Z"` | `null` |

- 둘째 파일(`tower-export-detail.json`): `tasks[번호].sim_case` · `changes.by_quote`(전부).
- `items` = 그 원문으로 생기거나 움직인 서로 다른 일감 수. `moved` = 그중 순서가 움직인(up · down · reorder) 일감 수.
- 오케가 적을 때: 큐 파일 첫 12줄 안에 `설계심 케이스: <ID>`. `after` 는 글자가 똑같아야 한 묶음이 된다.
- 폰이 알아둘 것: `trace` 는 `at` 에서 1시간이 지나면 감춘다(해시에 안 들어가서, 사라져도 새 파일이 안 올라온다). `kind` 에 `reorder` 가 나올 수 있다.
- tower 화면: 허브 상세의 도는 일 · 발부 줄 아래와 일감 상세에 케이스 한 줄.

## #274 nit 7개

| # | 지적 | 처리 |
|---|---|---|
| 1 | `+20:05` · `↑` 표시가 파일에 없음 | 고침 — `trace` |
| 2 | "오케 계획 갱신" 줄이 파일에 없고 화면은 미래 시각 | 고침 — 둘 다 커밋 시각 |
| 3 | `설계심 케이스:` 줄을 안 읽음 | 고침 — `sim_case` |
| 4 | "번호 · 제목" 으로 적으면 같은 발부가 두 줄 | 고침 — 번호로 맞춤 |
| 5 | 미래 시각 줄 때문에 해시가 계속 바뀜 | 고침 — 계획 커밋 시각으로 당김 |
| 6 | PR `updated_at` 이 해시에 들어감 | 고침 — 해시에서 뺌(칸은 남음) |
| 7 | "r 로 새로" 가 폰에 보임 | 고침 — 파일에서만 뺌 |

## 40줄 넘는 changes
tower 의 읽기와 검증에는 줄 수 제한이 없다. 125줄로 읽기 · 검증 · 화면 · 두 파일을 시험해 모두 125. 숫자 없이 적은 `reorder` 는 무조건 "밀림" 으로 읽고 있어서, 방향을 짐작하지 않고 `reorder` 로 두게 고쳤다.

## 화면 ↔ 파일 대조 (같은 모델 하나 · 실제 데이터)

| 항목 | 화면 | 파일 |
|---|---|---|
| 진행 · 보유 · 할 일 · 조건 대기 · 문제 | 5 · 30 · 4 · 19 · 6 | 5 · 30 · 4 · 19 · 6 |
| 보유 상세 줄 · `by_after` 합 | 30 | 30 · 30 |
| 바뀐 순서 건수 · 상세 줄 · `by_kind` 합 | 202 · 202 | 202 · 202 · 202 |
| 보관함 · 다음 후보 | 12 · R045 | 12 · R045 |
| CI 큐 SH · SL · FH · FL | 0 · 0 · 0 · 0 | 0 · 0 · 0 · 0 |
| 계획 갱신 | 12-13 20:22 | 2026-12-13T13:22:59Z (= 20:22 WIB) |
| 보유 제목 · 할 일 제목 중 화면에 없는 것(앞 60자 비교) | - | 0 · 0 |

## 실측
- `node --test scripts/__tests__/*.test.mjs` → 종료 0 · 624 중 624 통과. 새 시험 파일 `scripts/__tests__/tower-export-waits.test.mjs`.
- `node scripts/tower.mjs --export …` → 첫 파일 110,823바이트 · 잘린 글 0 · 둘째 파일 886,234바이트.
- 연달아 두 번 내보냄 → 해시 같음(`4a2920cc2a045187` · `6f5e67bd2a6ec5e5`).
- 토큰 · 이메일 · 전화번호 꼴 0건. 결과 파일은 리포에 올리지 않음.
- `scripts/test/*tower*.test.mjs` → 39 중 1 실패(`tower-m2-1203-e`). 고치기 전 main 에서도 실패한다.

## 선택지
1. 첫 파일 상한: 새 칸을 넣자 100KB 에 맞추느라 글이 80자로 잘림 → 130KB 로 올림. Kyu "가감하지 않고 그대로" 에 맞춤.
2. Kyu 원문 목록(61개 · 약 10KB): 첫 파일에는 많은 순 10개 + 나머지 수, 전부는 둘째 파일.
3. 판 번호: 칸을 더하기만 해서 `/2` 유지. tower 버전도 1.54 그대로.

## 미검증
- 실제 큐 파일의 `설계심 케이스:` 줄(아직 하나도 없음 — 시험 자료로만 확인) · 설계심에서 그 케이스를 여는 링크(M3-1213-Y).
- 폰 화면이 새 칸을 그리는 것 · 파일을 올리는 코드 · 켜 둔 tower 화면에서 키로 상세를 여는 것(그리기 함수만 확인).

## 이연
순증감 = +1 − 7 = **−6**. 새로 미룬 것: `scripts/watch/plan-drift-core.mjs`(파일 범위 밖)는 아직 "번호 · 제목" 줄을 번호로 안 맞춘다 → "바뀐 순서에 줄이 없음" 이라고 잘못 알릴 수 있다.
