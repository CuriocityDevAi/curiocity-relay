M1-1213-AK · 착지 · PR #294 · head 78e7ca02fc20aad4749731d08b1bf24dcc0e295f

## 쉬운 말 결론
1. 주소에 깨진 `%` 글자가 들어도 이제 설계심 서버는 꺼지지 않고, 그 요청만 "주소가 잘못됐어요"(처음으로 가기 링크)로 거절합니다.
2. 같은 식으로 서버를 끌 수 있던 입구 두 가지(이상한 저장 요청, 못 읽는 파일)도 찾아 같이 막았습니다.
3. 아직 머지 전이라 지금 켜져 있는 설계심에는 반영되지 않았습니다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/294 (머지 안 함 · CI charter · dup-gate 초록)

## 까닭 (REQ 1)
- `sim/core/build/serve.mjs:718`(고치기 전) `decodeURIComponent` → `URIError` 를 받는 곳이 없어 프로세스 종료.
- 같은 종류: `:1014`(captures) · `:1438`(bubble-shots) `TypeError`, 파일 읽기 `error` 이벤트(`EACCES`).

## 넣어 본 주소 (전 → 후) · 입력마다 임시 포트 새 서버, 뒤이어 `GET /`
| 입력 | 전 | 후 |
|---|---|---|
| `/?x=%E0%A4%A` | 꺼짐 | 400 |
| `/?case=%` | 꺼짐 | 400 |
| `/?%=1` | 꺼짐 | 400 |
| `/main/?q=%ED%A0%80` | 꺼짐 | 400 |
| `/sim/bubbles?ids=%C0%AF` | 꺼짐 | 400 |
| `/%E0%A4%A` | 안 꺼짐 (404) | 400 |
| `/sim/bubble-files/%E0/%A` | 안 꺼짐 (404) | 400 |
| `POST /captures` 이상한 객체 | 꺼짐 | 500 |
| `POST /sim/bubble-shots` 이상한 객체 | 꺼짐 | 500 |
| 읽기 권한 없는 파일 | 꺼짐 | 500 |
| 깨진 JSON 본문 (`/sim/path-status` · `/sim/inbox`) | 안 꺼짐 (200) | 그대로 |
| `POST /captures` 본문 `null` | 안 꺼짐 (400) | 그대로 |
| 긴 주소 8천 자 / 4만 자 | 안 꺼짐 (404 / 431) | 그대로 |
| 없는 파일 경로 | 안 꺼짐 (404) | 그대로 |
| `..` 가 든 경로 2종 | 안 꺼짐 (404) | 그대로 |

마지막 그물(REQ 3): 없었음 → 요청 단위 `catch` 로 넣음. 그 로그는 쿼리 · 본문을 안 적고 주소와 오류 글의 숫자를 가림.

## 선택
- 선택지: (A) 요청 단위 catch (B) `uncaughtException` (C) 둘 다
- 채택: A + 파일 스트림 `error` 처리
- 이유: 그 요청만 500 을 줄 수 있고, B 는 망가진 상태로 계속 돌 수 있음.

## 실측
- `node --test sim/core/build/__tests__/serve-bad-url.test.mjs` → 10/10 · exit 0 (고치기 전 serve.mjs 로는 fail 10)
- `node --test 'sim/core/build/__tests__/*.test.mjs'` → 53/53 · exit 0
- 전/후 표: 임시 스크립트 `/private/tmp/claude-501/s/686946932517/scratchpad/probe.mjs`, 로그 `/private/tmp/claude-501/s/686946932517/scratchpad/before.txt` · `/private/tmp/claude-501/s/686946932517/scratchpad/after.txt`
- 상시 서버(8093~8098) · DB · 채널 기록 · `ds on/off` 안 건드림.

## 미검증
- 브라우저 e2e(playwright) · 폰/메신저에서 링크 누르기 · Air 상시 서버 반영.
- `sim/core/build/__tests__` 는 CI 워크플로에 걸려 있지 않아 위 결과는 이 컴퓨터에서 돌린 것뿐.
- `serve.mjs` 는 열려 있는 다른 PR 과 겹치는 파일이 없었음(#287 · #289 · #284 · #291 의 파일 목록 기준) · 합친 상태로 돌려 보진 않음.

이연 순증감: -1 (끝낸 것 1 = M1-1213-AI 가 미룬 깨진 `%` 주소 · 새로 미룬 것 0)
