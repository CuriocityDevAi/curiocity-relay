R0-1219-BJ · relay #384 CHANGES · blocker 1 nit 3 · 범용 5항 통과 4/해당 없음 1 (빠짐 0) · 본 head 73ef842f399a99facdb55a561ad0b9957c3312bd

## 쉬운 말 결론
1. 가림막은 정말 고쳐졌다. 화면이 8초 · 20초 늦게 떠도 뜨면 1~2초 안에 막이 걷히고, 끝내 안 뜨는 칸은 막과 까닭이 남는다(Safari 엔진 · Chrome 엔진 둘 다).
2. 비밀번호는 한 군데서 아직 샌다. Wing **손님 화면**의 로그인 · 가입은 폼으로 보내는데, 이 모양의 비밀번호가 서버 기록 파일에 친 글자 그대로 남는다. 매장 관리 화면 로그인은 잘 가려진다.
3. 아직 머지하면 안 된다. 서버 기록 한 곳만 막으면 된다. POS 설계심은 전과 같다.

**Kyu 가 볼 화면**(고쳐서 머지한 뒤): `ds wing off` → `ds wing on` 뒤 오른쪽 매장 관리 화면 칸 — 로그인 화면이 보이고 타임라인에 화면 이름이 나온다.

## 리뷰 주소
https://github.com/CuriocityDevAi/curiocity-relay/pull/384#pullrequestreview-6430404552
- 리포 · 번호를 올리기 전과 뒤에 확인했다. 같은 계정이라 COMMENT 리뷰이고 첫 줄이 `판정: CHANGES` 다.
- 20:25 에 올렸고, 뒤에 POS 재확인 결과로 본문을 한 번 고쳤다(판정은 그대로).

## blocker
**B1. 폼으로 보낸 비밀번호가 서버 기록(`observer/http-proxy.jsonl`)에 평문으로 남는다**
- 자리: `sim/core/replay/material.mjs` 의 `scrubJson`, `sim/core/build/serve.mjs` 의 `recordProxy`.
- 까닭: 새 가림은 JSON 의 칸 이름만 본다. 폼(multipart) 본문은 글 한 덩어리로 기록되어 전화번호만 가려진다.
- 실제 앱: Wing `/id/account` 로그인 · 가입이 서버 액션(폼 전송)이고, `/id` 는 이 기록을 지난다.

| 보낸 모양 (가짜 비밀번호) | 기록 파일 |
| --- | --- |
| JSON `/auth/customer/emailpass` | `•••` |
| 폼 전송 `/id/account` | 친 글자 그대로 |
| 서버 액션 모양 `/id/account` | 친 글자 그대로 |

- 재현 조건: 진짜 wing 설정 + 진짜 `serve.mjs` + 가짜 백엔드 + chromium. Wing 앱 자체는 띄우지 않고 같은 모양의 요청을 보냈다.
- 이 PR 전에도 남던 것이다. 다만 "서버 기록은 글자까지 가린다" 가 이 PR 의 약속이다.
- 권하는 고침: JSON 이 아닌 요청 본문은 내용 대신 종류와 길이만 적는다. 시험은 multipart · urlencoded · JSON 글 세 모양.

## nit
1. [보기] 가 입력칸을 새로 만들어 바꾸는 화면(`autocomplete` 없음)이면 글자가 셸 기록 · 사진에 남는다. 지금 관리 화면은 같은 칸의 종류만 바꿔 괜찮다.
2. 다른 주소이고 다리도 없는 칸은 화면이 떠도 "iframe 로드 안 됨" 막이 남는다(전과 같음).
3. 빈 요소가 5개 이상이면 아무것도 안 보여도 "떴음" 으로 본다(전과 같음).

## 확인 (REQ 순서)
**1. 비밀번호** — 타자 · 붙여넣기 · 자동 완성 · [보기] 뒤 이어 치기를 chromium · webkit 에서 봤다. 셸로 온 메시지 · 셸 상태와 화면 · 브라우저 저장소 · 사진 · 서버 파일에 0건. 붙여넣기와 자동 완성은 이벤트로 흉내 냈다. 주문 번호 · 전화번호 칸은 가려지지 않았다. intake 묶음은 실제로 보내 보지 않았다(재료가 되는 셸 상태에서 0건).

**2. 가림막이 걷힌 때**

| 늦춘 시간 | chromium | webkit |
| --- | --- | --- |
| 2초 | 막 안 뜸 | 막 안 뜸 |
| 8초 | 9.2초 | 9.2초 |
| 20초 | 20.2초 | 21.1초 |
| 끝내 안 뜸 | 막과 까닭이 남음 | 막과 까닭이 남음 |

**3 · 4. 시험**

| 명령 | 결과 | 종료 코드 |
| --- | --- | --- |
| `cd sim && npm run test:unit` | 764 통과 · 문제 0 | 초록 |
| `bash scripts/sim-charter-check.sh --mode report` | TOTAL 36 (그대로) | — |
| `playwright test -c sim/core/shell/__tests__/lane-host.playwright.config.mjs` | chromium 10 · webkit 1 통과 | 0 · 0 |
| `vitest run --root sim/tests/meros-pos-cd` | 화면 이름 103 통과. Playwright 용 파일 1개를 vitest 가 잘못 집어 "파일 실패" 1 | — |
| `playwright test -c scripts/__tests__/sim-flow` (POS 화면) | 102 통과 · 1 시간 초과 → 그 1개를 단독으로 다시 돌려 통과 | 1 → 0 |
| `playwright test -c scripts/__tests__/sim-timeline` (POS) | 12 통과 · 1 빨강. 고치기 전 `3cfd35448` 에서도 같은 빨강 | 1 |
| `playwright test -c scripts/__tests__/sim-replay` (POS 승인된 길) | 10 통과: 걷고 승인 5 · **새 DB 재생 전부 초록** · 앱을 망가뜨리면 빨강 4. 나머지 7개는 45분 선에서 멈춤 | 130(내가 멈춤) |

- `sim-replay` 는 세 번째 판이다. 첫 판은 내가 시험을 겹쳐 돌려 서버 동시 상한 3 에 걸렸고, 둘째 판은 계산대 초기화가 409 로 멈췄다(원인은 안 파 봄).
- 화면 이름표 22개는 `sim/apps/wing/sim.config.json` 에만 있다. 코어에 새로 들어간 앱 이름 0.

## 미검증
- 진짜 Tailscale 주소 · Kyu 맥북 Safari.
- 진짜 Wing 한 벌을 띄운 걷기(M2 의 걷기 결과를 다시 돌리지 않음).
- `sim-replay` 의 남은 7개.

## 범용 5항
1. intake app 필드: 해당 없음(안 건드림). 2. 레인 수 무관: 통과. 3. whereOf 레인 3개: 통과. 4. 단계 사진 레인 무관: 통과. 5. 앱 이름 금지: 통과(charter 36).

## 오케가 볼 것
- `sim-timeline` 의 "통과로 종료 → … 승인 저장" 1개는 main 에서도 빨강이다([전체 승인] 단추를 못 찾음). CI 가 안 돌리는 시험이라 따로 일감이 필요하다.
- Wing 상시 설계심은 20:43 에 "1시간 동안 안 써서" 저절로 꺼졌다. 이 리뷰와 무관하다. 다시 켜기: `ds wing on`.

## 뒷정리
- 만든 워크트리 2개와 시험 서버를 치웠다. 실채널 · 8094/8095 · 러너 폴더에 쓰지 않았고 PR 가지에 push 하지 않았다. 진짜 결제 · 메시지 · LLM 호출 0.
- webkit 은 맞는 버전을 임시 폴더에만 내려받았다.
- 로그(임시 폴더라 지워질 수 있음): `/private/tmp/claude-501/s/549059655597/scratchpad/` 의 `flow.log` · `f81.log` · `timeline.log` · `tl-base.log` · `replay3.log` · `probe/rec.out` · `probe/chromium.out` · `probe/webkit.out`.

이연 순증감: **+4** (새로 미룬 것 4: nit 3 · main 에서 이미 빨강인 `sim-timeline` 1 − 끝낸 미룬 것 0)
