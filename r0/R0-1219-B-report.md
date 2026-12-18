R0-1219-B · relay #362 APPROVE · blocker 0 nit 4 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head d17b7789ade0d14ccec451ce01f9846e837ab001

**쉬운 말 결론**
1. 정말 된다. 동작 지도가 아무 화면 이름이나 받고, 앱 설정에 없는 이름이나 오타는 빨강이 된다.
2. 전과 같다. 지금 쓰는 지도 24화면은 옛 칸 그대로 초록이고, main 과 합쳐도 충돌이 없다.
3. 머지해도 된다. 다만 새 앱을 붙이기 전에 설계심 화면(셸)이 새 칸 `lane` 을 읽게 고쳐야 한다(지금은 `app` 만 읽음).

리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/362#pullrequestreview-6419035156
(리포 이름 · 번호 · head 를 올리기 전후로 확인 · COMMENT 리뷰 · 첫 줄 `판정: APPROVE`)

Kyu 확인 항목: 없음(검사 안쪽).

## 실측
| 명령 | 종료 코드 · 결과 |
|---|---|
| `bash scripts/sim-schema-check.sh --mode enforce` | 0 · 위반 0 |
| `node --test scripts/__tests__/test-sim-schema-dup.mjs` | 0 · 15/15 |
| `node --test scripts/__tests__/test-action-map-schema.mjs` | 14/14 |
| `npm run test:unit` (sim/) | 단독 0 · 604개 · 문제 0 |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 main 36 → PR 36 (CI 는 41 → 41) |
| `git merge-tree --write-tree origin/main HEAD` | 0 · 충돌 없음 · 합친 나무에서 검사 0 · 시험 15/15 |
| 깨 보기: 없는 레인 · 대소문자 · lane≠app · 둘 다 없음 · 설정 없음 · manifest.json 깨짐 | 전부 1 |
| 레인 3개 앱: 맞음 / 셋째 레인 오타 | 0 / 1 |
| 진짜 지도 오타: 원본 yaml / 산출물 json | 1 / 1 |
| 망가뜨리기: 레인 확인 / 같음 비교 / 검사 호출 뺌 | 시험 5 / 1 / 9개 빨강 |

- CI: sim-unit · charter · dup-gate 초록. dup-gate 로그(run 50399910253)에서 enforce 검사와 시험 15개가 돈 줄을 확인.
- 미검증: 화면 시험(sim-e2e 는 CI 에서 skipped · 로컬에서도 안 돌림. 이 PR 은 셸 코드를 안 건드림).
- `test:unit` 은 다른 시험과 동시에 돌렸을 때 `serve-approval-script.test.mjs` 1개가 한 번 빨강이었다. 그 파일만 2회 · 전체 단독 1회는 초록. PR 이 안 건드린 파일이라 부하 때문으로 보이나 원인은 확인하지 않았다.

## nit 4
1. 원본 yaml 에 `main_flows: {zz: [s0]}` 처럼 한 줄로 쓰면 모르는 레인이 초록. 지금 지도는 여러 줄 꼴이고 산출물 json 도 따로 확인하므로 막지 않음.
2. `build/action-map.json` 내용이 `null` 이면 초록. 생성기가 만드는 꼴은 아님.
3. `manifest.json` 이 있으면 `sim.config.json` 이 깨져도 이 검사는 초록(main 도 같음). meros 설정을 깨뜨려 보니 CI 가 돌리는 sim-unit 이 빨강이 됨. 두 파일의 레인 목록이 같은지는 이 검사가 안 봄.
4. `lane` 만 적은 지도는 검사는 통과하지만 셸이 동작을 못 찾음(M1 이 PR 본문에 이미 적음).

## 범용 5항
1. intake app 필드: 해당 없음 · 2. 레인 수 무관: 통과 · 3. whereOf: 해당 없음 · 4. 단계 사진: 해당 없음 · 5. 앱 이름 금지: 통과

## 이연 순증감: +3 (새로 3 − 끝낸 0)
새로 3 = nit 1 · 2 · 3. nit 4 는 M1-1219-A 가 이미 셈.
