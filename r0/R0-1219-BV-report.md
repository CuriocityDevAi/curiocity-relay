R0-1219-BV · storeport #678 APPROVE · blocker 0 nit 3 · 본 head 86b8786b771067cf9d4a7b0d06c890558c684a05

**쉬운 말 결론**
1. 정말 된다. 명령 하나로 서버가 뜨고, 직접 쓴 인니어 · 영어 · 한국어 · 2,000자 글에 답, 까닭, 비용이 화면에 나온다. 아직 가짜 AI 라 한국어는 못 알아듣고 사람에게 넘긴다.
2. 전과 같고, 지금은 안전하다. 서버 없이 구운 화면은 main 과 바이트까지 같다. 열쇠는 찾아본 모든 곳에서 0건이고, 손님과 매니저에게 나간 것도 0이다.
3. CI `heavy-mac-pos` 가 초록이 되면 머지해도 된다(23:31 WIB 에 아직 도는 중). 단, **설계심에 붙이기(S2) 전에 nit 1 한 줄을 고쳐야 한다.** 안 고치고 평문 http 주소로 열면 다른 사이트가 설정을 바꿀 수 있다.

**Kyu 확인 항목**: [시험해 보기] 에서 쿠키 가게(Toko Kue Zuvelo)를 고르고 `Nastar berapa kak?` 를 직접 써서 가격 답이 나오는지. 처음 열리는 자전거 앱은 가격 질문도 사람에게 넘긴다.

리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/678#pullrequestreview-6431276228 (리포 storeport · PR 678 확인 · 같은 계정이라 COMMENT, 첫 줄 `판정: APPROVE`)

## nit
1. **평문 http 주소에서는 다른 사이트의 부름에도 로그인 표가 붙는다 (S2 · L8 전에 고칠 것).** `apps/careagent-admin/vite.config.ts` 는 `sec-fetch-site` 머리글이 없으면 표를 붙인다. 브라우저는 https 와 localhost 가 아닌 주소에는 이 머리글을 보내지 않는다.
   - 실제 크롬으로 재현: `http://100.64.1.2` 로 연 화면을 `http://evil.example` 에서 불러 설정이 판 1 → 2 로 바뀌었다. 답을 읽는 것은 브라우저가 막았다. 주소는 크롬 안에서만 이 컴퓨터로 돌려 흉내 냈다.
   - `http://127.0.0.1` 에서는 읽기와 쓰기 모두 401 이다. 이 PR 은 127.0.0.1 에만 열리므로 blocker 가 아니다.
   - 고칠 줄: `if (from ? from === "same-origin" : !req.headers.origin)`. 내 복사본에서 curl 과 `server.test.ts` 6/6 으로 확인했다. 고친 뒤 평문 http 주소에서는 [시험해 보기] 도 401 이므로 S2 는 https 주소로 연다.
2. **설계심 프록시 뒤에서는 Host 검사가 듣지 않는다.** vite 는 모르는 Host 를 403 으로 막지만, 설계심 프록시가 Host 를 떼고 넘긴다(코드로만 확인). S2 앞단이 Host 를 확인해야 한다.
3. **DB 가 죽어도 서버는 살아 있다.** `me` · `apps` 는 200, `config` · `flow` 는 500 이고 다시 붙지 않는다.

**S2 에 모자란 것 한 줄**: `READY` 신호와 환경 값은 충분하다. https 주소로 열기, Host 확인, `apps/<앱>/config` 로 하는 살아 있음 확인을 더한다.

## 해 본 것
| 항목 | 결과 |
| --- | --- |
| 직접 쓴 글(서버) | 인니어 · 영어 = 봇이 가격 답 · 한국어 · 2,000자 = 사람에게 · 빈 글 · 2,001자 = 422 |
| 실 브라우저(폭 375) | 답 · 까닭 · 비용 보임 · 빈 글은 단추 잠김 · 바깥 요청 0 · 화면 오류 0 |
| 열쇠 표시 글자 | 응답 · 로그 · DB 덤프 · DB 폴더 · 구운 파일 · DB 프로세스 환경 = 0건. DB 를 끊은 뒤 로그도 0건 |
| 망가진 요청 | 400 · 413 · 422. 보낸 글을 되돌려 주지 않음 |
| 다른 사이트 · Host | 위 nit 1 · 2. 서버 포트를 표 없이 바로 부르면 401 |
| 운영 모드 | `NODE_ENV=production` 두 가지 · `CAREAGENT_ENV` 없음 = 모두 종료 1 |
| 끄기 | INT 0 · TERM 0 · HUP 0 · KILL 137 · 뜨는 도중 INT 0. 모두 임시 폴더 0 · Postgres 0. 앞의 넷은 포트도 0 |
| 나간 것 | 대화 0줄 · 글 0줄 · 매니저 알림 0줄 · 비용 장부 7줄 |

## 친 명령과 시험 합계
- `node node_modules/vite-node/vite-node.mjs src/serve-admin.ts` (포트 4771, 4781~4787)
- `vite build` 를 PR 과 main 으로 각각 → 둘 다 종료 0, `diff -r` 차이 0(파일 19개)
- 화면 `npx vitest run` → 종료 0, 87/87
- 화면 `pnpm run e2e` (서버 없이) → 종료 0, 18/18
- 두뇌 `npx vitest run` → 956개(16파일) 모두 초록으로 끝난 것을 봤다. **한 번에 돈 것은 아니다.**
  - 첫 실행: 내가 건 110초 제한에 걸려 끊겼다. 그때까지 15파일 949개가 초록이었다.
  - 셋으로 나눈 실행: 1번 종료 1(624/625), 2번 종료 124(180초 안쪽의 내 시간 제한), 3번 종료 0(96/96).
  - 1번의 빨강은 `admin-api.test.ts` 의 "판정과 글과 비용을 주고…" 가 5초 제한에 걸린 것이다. 그 파일만 두 번 다시 돌려 78/78 이었다. 이 PR 이 안 건드린 파일이고 컴퓨터 부하가 20~40 이었다.
  - `staff-call.test.ts` 는 따로 돌려 종료 0, 7/7(192초).
- CI: check · changes-filter · markers-and-forbidden · route · docker-build-commerce-core · heavy-mac-cd 초록. heavy-mac-pos 도는 중.

**미검증**: heavy-mac-pos 결과 · 진짜 설계심과 진짜 Tailscale 주소 뒤에서 열기 · Safari · Linux.

정리: 시험 서버, 임시 DB, 리뷰용 워크트리 모두 지움. 코드 수정과 push 0. 진짜 AI · 결제 · 메시지 호출 0.

**이연 순증감: +3** (새로 미룬 것 3 = nit 1 · 2 · 3, 끝낸 것 0)
