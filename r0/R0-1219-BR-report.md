R0-1219-BR · storeport #673 APPROVE · blocker 0 nit 2 · 본 head 057a22c4ee8c2f17acb21c4a3ac61941e685884d

**쉬운 말 결론**
1. 정말 된다. 설정을 누가 언제 왜 바꿨는지와 옛 설정의 내용을 읽을 수 있고, 101판까지 이어 읽어도 빠지거나 겹치는 줄이 없다.
2. 안전하다. 직원에게는 옛 설정의 내용도 연락처도 나가지 않았고, 맡지 않은 앱의 기록도 보이지 않았다. 기존 시험도 모두 통과했다.
3. 코드는 머지해도 되지만 **지금 그대로는 머지가 안 된다**. #674(상담봇 묶음 3)가 먼저 main 에 들어가 파일 2개가 충돌한다. 푸는 법은 아래에 있다.

**Kyu 가 볼 것**: 없음(서버 문).

리뷰: https://github.com/CuriocityDevAi/storeport/pull/673#pullrequestreview-6431020426 (리포 `CuriocityDevAi/storeport` · 번호 673 확인함. 같은 계정이라 COMMENT 로 올렸고 첫 줄이 `판정: APPROVE`)

## 다음 묶음이 할 일: 충돌 풀기

`git merge-tree` 로 본 충돌은 파일 2개 · 5곳이다(`apps/careagent-brain/`). #674 의 head 와 지금 main(`006fa919`) 둘 다 같은 두 파일에서 충돌한다.

| 파일 | 곳 | 푸는 법 |
| --- | --- | --- |
| `src/admin-api/index.ts` | import | 둘 다 남기고, 쓰지 않게 된 `type Asked` 는 뺀다 |
| `src/admin-api/index.ts` | 직원 403 줄 | `GET me` 를 먼저, 그 아래에 `STAFF_DOORS` 검사. main 의 `if (staff.role !== "admin")` 한 줄은 **지운다**. 남기면 직원의 기록 목록이 403 이 된다 |
| `tests/admin-api.test.ts` | import · 사람 목록 | main 쪽에 `HISTORY_PAGE` import 와 `shop-staff`(`name` 포함)를 더한다 |
| `tests/admin-api.test.ts` | `DOORS` | 두 줄 다 남긴다 |
| `tests/admin-api.test.ts` | "기록 읽기" · "시험해 보기" | 둘 다 남기고 그 사이에 `});` 를 하나 더한다 |

이대로 따로 풀어 보니 typecheck 오류 0 · `admin-api.test.ts` 101개 통과 · 아래 권한 표와 다음 쪽 결과가 같았다. push 하지 않았다.

## 권한 표 (진짜 포트에 curl)

| 누가 | `config/history` | `config/revisions/1` |
| --- | --- | --- |
| 관리자 | 200 | 200 |
| 직원 | 200 | 403 |
| 로그인 없음 | 401 | 401 |
| 관리자 · 맡지 않은 앱 / 없는 앱 | 404 / 404 | 404 / 404 |
| 직원 · 맡지 않은 앱 / 없는 앱 | 404 / 404 | 403 / 403 |

- 맡지 않은 앱과 없는 앱은 답의 글자까지 같다.
- 직원으로 17가지 주소를 불러 설정 안의 글자 294개를 찾았다. 나온 것 0.
- 50 · 51 · 100 · 101판: 빠짐 0 · 겹침 0. 읽는 사이에 새 판이 저장돼도 빠짐 0.
- 틀린 `before`(`0` `-1` `01` `1.5` `x` `1e1` `+5` `%ff` · 빈 값)는 모두 422.

## nit 2

1. 쪽을 읽는 사이에 새 판이 저장되면 중간 쪽이 50줄보다 적을 수 있다(실측 49줄). 화면 일감(M2-1219-BA)은 "50줄보다 적으면 끝"이 아니라 1판이 나올 때 끝내야 한다.
2. 합친 뒤에는 `STAFF_DOORS` 의 "직원에게도 여는 문은 이것뿐이다" 주석이 `GET me` 때문에 틀린다.

## 실측

| 명령 (`apps/careagent-brain` 에서) | 종료 코드 | 결과 |
| --- | --- | --- |
| `pnpm exec vitest run tests/zz-r0-probe.test.ts` (리뷰용 임시 시험) | 0 | 8개 통과 |
| `pnpm exec vitest run` (PR head + PR 이전 `admin-api.test.ts` 를 그대로 더함) | 0 | 972개 통과 = PR 904 + 옛 시험 68 |
| main 과 합친 것: `pnpm exec vitest run` | 1 | 875개 통과 · `admin-api.test.ts` 는 내가 충돌을 풀며 `});` 를 빠뜨려 읽히지 않음 |
| 위를 고친 뒤: `admin-api.test.ts` + 리뷰용 시험 | 파이프로 받아 따로 못 적음 | 109개 통과(101 + 8) · 실패 0 |
| PR CI | - | 6개 통과 · 2개 건너뜀 |

- 시험은 가짜 AI 와 임시 Postgres 로만 돌았다. 진짜 AI · 결제 · 메시지 호출 0.
- 코드 수정 · PR 가지 push 0. 임시 시험과 워크트리는 지웠다.
- **미검증**: 충돌을 푼 뒤의 `check:pr` 과 CI. 다음 묶음에서 한 번 돌리면 된다.

이연 순증감: **0** (새로 미룬 것 0 − 끝낸 것 0)
