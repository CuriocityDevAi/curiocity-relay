R0-1213-BD · relay #294 · CHANGES · blocker 1 · nit 3

## 쉬운 말 결론
1. 설계심 서버는 이제 정말 안 꺼집니다. 같은 이상한 요청 묶음에 지금 코드는 16번 꺼졌고, 고친 코드는 한 번도 안 꺼졌습니다.
2. 고칠 것이 하나 있습니다. 새로 남기는 오류 로그에 이 컴퓨터의 파일 경로가 통째로 찍힙니다(손님 번호는 안 찍힘). 몇 줄이면 고칩니다.
3. 경로 목록 · 응답 화면 · 케이스 링크 같은 평소 화면은 전과 같습니다.

막힌 것: 없음. 다음 손 = M1 이 blocker 1개 수정 → 재리뷰는 로그 부분만 보면 됨.

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/294 (head `78e7ca02fc20aad4749731d08b1bf24dcc0e295f`)
- 판정 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/294#issuecomment-7675996763
- 시험 대상: PR head + main `9516905c` 병합본. 비교 대상: 같은 main.

## blocker
**B1. `failRequest` 로그에 파일 경로 전체가 남음** (`sim/core/build/serve.mjs`)
- 발부서 [REQ] 2 의 "로그에 파일 경로 전체가 그대로 나간다"에 해당.
- 실측: `EACCES: permission denied, open '/var/folders/…전체…/out/##########.txt'`, `at handleRequest (file:///Users/…전체…/serve.mjs:1448:48)`
- 고칠 곳: 오류 글과 위치에서 폴더 부분만 `…/` 로 줄임. 파일 이름 · 줄 번호는 남아 고장 찾기는 그대로. 예시 정규식과 시험 한 줄을 코멘트에 적음.

## nit
1. 거절 화면이 꾸밈 없는 맨글자이고 링크 높이가 18px 라 폰에서 누르기 작음.
2. `/main/?q=%` 는 `Accept: text/html` 이 없으면 화면 대신 JSON. 브라우저는 이 헤더를 보내 영향 작음.
3. 새 시험이 CI 에 안 걸려 있음(PR 본문에도 적혀 있음).

## 넣어 본 것 (임시 포트 · 임시 폴더 · 매번 뒤이어 `GET /`)
| 입력 | main | PR |
|---|---|---|
| 깨진 `%` 14꼴 (쿼리 · 경로 · 백엔드로 가는 주소 · img-proxy) | 쿼리에 든 8꼴에서 꺼짐 | 모두 400 |
| 긴 주소 4꼴 (8천 자 3 · 6만 자 1) | 안 꺼짐 | 안 꺼짐 (404 · 400 · 200 · 연결 끊김) |
| `..` 가 든 경로 5꼴 · `%00` 2꼴 | 안 꺼짐 | 404 |
| 못 읽는 파일 (일반 2 · HEAD · 압축) | 4번 다 꺼짐 | 500 |
| 이름이 깨진 첨부 | 꺼짐 | 500 |
| 이상한 본문 7꼴(깨진 JSON · 빈 본문 · null 등) × 저장 주소 12곳 | 3번 꺼짐 | 꺼짐 0 · 그 3건은 500 · 나머지는 main 과 같은 답 |
| 동시 50개 × 3묶음 (깨진 주소 / 못 읽는 파일 / 섞음) | 안 해 봄 | 같은 PID · 다음 요청 200 |
| 받다가 끊기 50개 | 안 해 봄 | 같은 PID · 다음 요청 200 |
| 날것 요청 6꼴 (깨진 HTTP · CONNECT · Upgrade · 본문 중간에 끊기 등) | 안 해 봄 | 꺼짐 0 |

- 꺼진 횟수 합계: main 16 · PR 0.
- 오류를 삼키는가: 아님. 하나씩 보낸 요청에서 난 500 8건 모두 로그가 남음.
- 손님 번호: 로그와 오류 응답 어디에도 없음(시험용 가짜 번호로 확인).
- 거절 화면(폭 390): "주소가 잘못됐어요" + "처음으로 가기". 가로 넘침 없음, 링크를 누르면 설계심 첫 화면이 열림.
- 평소 주소 18개 × 압축 유무: main 과 상태 · 내용 같음(`/?case=` · `/sim/paths` · `/sim/bubbles` 포함).

## 실측
- `node --test 'sim/core/build/__tests__/*.test.mjs'` → 53 / 53
- 새 시험을 main 의 `serve.mjs` 로 → 10 중 10 실패(시험이 진짜로 잡음)
- `npx playwright test -c scripts/__tests__/sim-flow2-library` → 18 통과 · exit 0
- `npx playwright test -c scripts/__tests__/sim-flow2-reply` → 6 통과 · 1 건너뜀 · exit 0
- 로그(임시 폴더라 재부팅하면 사라질 수 있음):
  - `/private/tmp/claude-501/s/272764462130/scratchpad/pr.txt`
  - `/private/tmp/claude-501/s/272764462130/scratchpad/base.txt`
  - `/private/tmp/claude-501/s/272764462130/scratchpad/pr.log`
  - `/private/tmp/claude-501/s/272764462130/scratchpad/e2e-lib.txt`
  - `/private/tmp/claude-501/s/272764462130/scratchpad/e2e-reply.txt`
  - `/private/tmp/claude-501/s/272764462130/scratchpad/bad390.png`

## 머지 순서
#284 · #289 · #291 은 `serve.mjs` 를 건드리지 않고, 각각 병합 충돌도 없음. 순서 상관없음. #294 는 B1 을 고친 뒤 아무 때나.

## 이 PR 탓이 아닌 것 (main 도 같음 · 일감 권함)
1. **깨진 JSON 을 `POST /sim/expected/:id/bump` 에 보내면 200 이고 정답지가 빈 새 판으로 바뀜.** 시험 채널에서 main · PR 둘 다 재현. 옛 판은 `expected.v1.json` 에 남고, 셸 토큰이 있어야 함. [REQ] 2 의 "잘못된 저장이 200" 기준에 글자로는 걸리지만, 이 PR 이 만들거나 바꾼 동작이 아니라 blocker 로 세지 않음. 다르게 보면 오케가 올려 잡으면 됨.
2. 백엔드가 답을 보내다 끊기면 그 요청이 답 없이 매달림(4초까지 확인). 서버는 안 꺼짐.

## 안전
- 상시 서버 · 그 DB · 실제 채널 기록 안 건드림, `ds on/off` 안 부름. 상시 서버는 리뷰 시작 전(22:08 WIB)부터 `ds off` 로 꺼져 있었음.
- 시험 서버가 정답지 저장 요청 때 실제 채널 주소로 clone 을 7번 시도했고 모두 접속 단계에서 실패함(임시 HOME 이라 열쇠 없음). 읽거나 쓴 것 없음.
- 코드 수정 · 머지 없음. 리뷰용 worktree 2개는 지움.

## 미검증
- 폰 실물 · 메신저 링크 미리보기 · 켜져 있는 상시 서버에서의 동작.
- 걷기 화면은 playwright 두 묶음이 지나는 만큼만 확인. 다른 묶음(fail-case · parts 등)은 안 돌림.
- #284 · #289 · #291 과는 충돌 여부만 봄. 합친 상태로 시험을 돌리지는 않음.
- 제안한 정규식은 로그 두 꼴에만 돌려 봄.

이연 순증감: +2 (새로 미룬 것 2 = 위 "이 PR 탓이 아닌 것" 1 · 2 · 끝낸 것 0)
