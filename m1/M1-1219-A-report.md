M1-1219-A · relay #362 · head d17b7789a · 지도 전부 초록 · 모르는 레인 빨강 · CI 3/3 초록(sim-e2e 는 건너뜀)

**쉬운 말 결론**
1. 동작 지도가 이제 pos · cd 말고 아무 화면 이름이나 받는다. Wing · Todoboss · CareAgent 이름도 막히지 않는다.
2. 대신 그 이름이 앱 설정에 정말 있는지 검사가 확인한다. 오타면 앱 · 파일 · 화면 · 값 · 있는 레인 목록을 찍고 빨강이 되며, CI 에서 실제로 돈다.
3. 아직 남은 것: 설계심 화면(셸)은 옛 칸 이름 `app` 만 읽는다. 셸을 고치기 전까지 새 앱 지도에는 `lane` 과 `app` 을 같이 적어야 화면에서 동작을 찾는다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/362 (머지 안 함)

## 한 일
- `specs/sim/action-map.schema.json`: `app` enum 제거 → `lane` 글자 꼴. 옛 칸 `app` 도 받음(둘 중 하나 필수). 지도 11개 화면이 이미 쓰는데 스키마에 없던 `paths` 칸도 적음.
- `scripts/sim-schema-check.sh`: 원본 yaml 과 산출물 json 을 둘 다 보고 화면 레인 · `main_flows` 레인을 앱 설정과 맞춤. 둘 다 적었는데 다르면 빨강 · 화면을 못 읽어도 빨강.
- `scripts/__tests__/test-sim-schema-dup.mjs`: 시험 12개 추가(모르는 레인 · 오타 · 옛 칸 · 둘 다 · 견본 앱 ca/la · 레인 3개 앱 등).

## 실측
| 명령 | 결과 |
|---|---|
| `bash scripts/sim-schema-check.sh --mode enforce` | exit 0 · 위반 0 |
| `node --test scripts/__tests__/test-sim-schema-dup.mjs` | 15/15 |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36(고치기 전 36) |
| 망가뜨리기: 레인 확인 뺌 / 같음 비교 뺌 / 검사 호출 뺌 | 시험 5 / 1 / 9개 빨강 |
| 진짜 원본 yaml 오타 / 산출물 json 오타 | 둘 다 검사 exit 1 |
| 원본 화면 레인 전부 바꿈 | 24건(화면 24개를 전부 읽음) |

CI: sim-unit · charter · dup-gate 초록. sim-e2e 는 skipping 이라 화면 시험은 돌지 않음(미검증 · 이 PR 은 셸 코드를 안 건드림).
CI 로그: https://github.com/CuriocityDevAi/curiocity-relay/actions/runs/50399910253/job/155499390157 (새 검사와 시험이 도는 dup-gate)

## 선택지 3줄
- 레인 목록 출처: 설정 셋을 합치지 않고 먼저 있는 하나(`manifest.json` → `sim.config.json` → `manifest.yaml`). 합치면 옛 파일에 남은 이름이 오타를 통과시킨다.
- 시험 자리: 새 파일 대신 CI 가 이미 돌리는 파일. 워크플로는 범위 밖이고 새 파일만 두면 CI 에서 안 돈다.
- 빨강 방식: 기존 ④ 검사처럼 enforce 에서 exit 1 · report 에서는 세기만(기본 모드가 report).

## 범용 5항
1. intake app 필드: 해당 없음(채널에 쓰는 코드 안 건드림).
2. 레인 수 무관: 검사가 설정의 레인을 개수와 상관없이 읽음 · 레인 3개 시험 있음. 새 화면 없음.
3. whereOf: 해당 없음(안 건드림).
4. 단계 사진: 해당 없음(안 건드림).
5. 앱 이름 금지: 헌장 합계 36 → 36 · 새 검사 코드에 앱 이름 없음.

## 이연 순증감: +2 (새로 3 − 끝낸 1)
- 끝냄 1: U6 의 enum 제거.
- 새로 3: ① 셸이 `lane` 을 읽게 하기(`sim/core/shell/app.js:612` 등 · 셸 파일 주인 M0-1219-A · M2-1219-A 뒤) ② `scripts/build-action-map.mjs` 에 원본 이름 `pos-cd.yaml` 이 박혀 있어 다른 앱 지도를 못 만듦 ③ `test-action-map-schema.mjs`(중복 번호 · 깊이 검사)가 CI 에서 안 돎.
- ② ③ 은 전부터 있던 것을 이번에 찾아 적은 것.
