M1-1219-AX · storeport #673 · head 057a22c4 · 문 2개 · 직원은 목록만 · 옛 판은 관리자만 · 다른 앱 0 · CI 초록(6개 통과 · 2개 건너뜀)

**쉬운 말 결론**
1. 상담봇 설정을 누가 언제 왜 바꿨는지 보는 문과, 옛 설정의 내용을 보는 문을 서버에 만들었다.
2. 직원은 바뀐 기록과 봇이 켜졌는지만 본다. 담당자 연락처가 든 옛 설정은 관리자만 본다.
3. 멈춰 있던 "봇 끄기 · 기록 · 되돌리기" 화면(M2-1219-BA)을 다시 낼 수 있다. 그 전에 #666 이 main 에 들어가야 한다.

PR: https://github.com/CuriocityDevAi/storeport/pull/673 (머지 안 함 · 충돌 없음)

## 만든 문

| 문 | 답 | 관리자 | 직원 |
| --- | --- | --- | --- |
| `GET /admin-api/apps/<앱>/config/history` | `{ bot_enabled, changes: [{ revision, by, why, at, restored_from }] }` 새것부터 50줄 | 200 | 200 |
| 위 주소에 `?before=<판>` | 그 판보다 앞의 50줄 | 200 | 200 |
| `GET /admin-api/apps/<앱>/config/revisions/<판>` | `{ config }` | 200 | 403 |

로그인 없음 401 · 맡지 않은 앱과 없는 앱은 똑같이 404 · 없는 판 404 · 틀린 `before` 422 · 망가진 옛 판 422 와 까닭.

## 오케와 다음 화면이 알 것

- 지시서의 답 모양에 `bot_enabled` 한 칸을 더했다. 직원이 봇이 켜졌는지 알 수 있는 다른 문이 없어서다.
- 직원은 까닭 글을 그대로 본다. 관리자가 까닭에 연락처를 적으면 직원에게도 보인다.
- `by` 는 로그인 id 이고 이름은 주지 않는다.
- 다음 쪽은 마지막 줄의 `revision` 을 `before` 로 보낸다. 1판이 나오면 끝이다.
- #666 · #670 도 `admin-api/index.ts` 의 같은 자리를 고쳐 충돌이 날 수 있다. `GET me` 줄과 `STAFF_DOORS` 검사를 둘 다 남기면 된다.

## 선택 3줄

- 선택지: `before` 를 (A) `PostgresConfigBook.history` 에 조건으로 더함 (B) 있는 `history` 로 넉넉히 읽고 앞을 버림
- 채택: B
- 이유: `config/` 는 읽기만 하라는 지시다. 판 번호가 빠짐없이 이어져 결과는 같다. 판이 수천 개가 되면 A 로 바꾸는 것이 낫다

## 실측

| 명령 | 결과 |
| --- | --- |
| `pnpm run check:pr` | 종료 코드 0 · PASS 5 · FAIL 0 · 두뇌 시험 904개 통과 |
| `pnpm exec vitest run tests/admin-api.test.ts` | 91개 통과(이번에 23개 늘어남) |
| 코드 8곳을 하나씩 망가뜨림 | 8곳 모두 시험이 빨강 |
| push 때 도는 전체 시험(pre-push) | 통과 |
| PR CI | `heavy-mac-cd` · `heavy-mac-pos` · `check` · `route` · `changes-filter` · `markers-and-forbidden` 통과. `heavy-cloud` 2개는 건너뜀 |

- 시험한 것: 판 3개의 순서와 내용 · 103판을 세 쪽으로 이어 읽기 · 옛 판 내용 · 직원이 받는 칸 · 다른 앱 · 망가진 판.
- **미검증**: 진짜 포트에 curl 로 묻기. 시험은 메모리 안의 줄로 HTTP 를 주고받는다.
- 진짜 LLM · WhatsApp · 결제 호출 0 · 새 의존성 0 · `config/` · contracts · admin 화면 변경 0.

이연 순증감: **−1** (새로 미룬 것 0 − 끝낸 것 1 = M2-1219-BA 가 미룬 "서버 문 일감")
