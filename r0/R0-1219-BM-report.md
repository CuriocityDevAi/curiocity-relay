R0-1219-BM · relay #384 APPROVE · blocker 0 nit 4 · 범용 5항 통과 4/해당 없음 1 (빠짐 0) · 본 head c07be7d06a53c7a2d1a8aee154eb917a3b6492b0

## 쉬운 말 결론
1. 정말 막혔다. 손님 화면 로그인 · 가입처럼 폼으로 보낸 가짜 비밀번호가 설계심 서버 기록에 한 글자도 남지 않는다. "폼 · 몇 바이트" 만 적힌다.
2. 전과 똑같다. 앱은 보낸 로그인 내용을 그대로 받고, 가림막도 화면이 뜨면 1초 남짓 안에 걷힌다(Chrome 엔진 · Safari 엔진 둘 다).
3. 머지해도 된다. 진짜 Wing 을 띄운 로그인은 안 해 봤으니 Kyu 실기에서 처음 확인된다.

**Kyu 가 볼 화면**(머지 뒤): `ds wing off` → `ds wing on` 의 매장 관리 화면 칸 — 막 없이 로그인 화면이 보이면 정상. 느리면 막이 잠깐 보였다가 저절로 걷힌다.

## 리뷰 주소
https://github.com/CuriocityDevAi/curiocity-relay/pull/384#pullrequestreview-6430647214
- 올리기 전에 리포 · 번호 · head 를 확인했고, 올린 뒤 주소가 `curiocity-relay/pull/384` 인 것을 확인했다. 같은 계정이라 COMMENT 리뷰이고 첫 줄이 `판정: APPROVE` 다.

## REQ 1 — 기록 파일에 비밀번호 0건
첫 리뷰의 재현 스크립트를 그대로 쓰고, 고치기 전(`73ef842f3`)과 나란히 돌렸다. 진짜 wing 설정 + 진짜 `serve.mjs` + 가짜 백엔드 + chromium.

| 보낸 모양 | 고치기 전 | 이 head |
| --- | --- | --- |
| JSON `/auth/customer/emailpass` | `•••` | `•••` |
| 폼 전송 `/id/account` | 글자 그대로 | 종류와 길이만 |
| 서버 액션 모양 `/id/account` | 글자 그대로 | 종류와 길이만 |

- 더 보낸 모양(urlencoded · 값 목록 text/plain · JSON 글 text/plain · 깨진 JSON · 종류 없는 폼)도 기록에 0건.
- 위 표의 세 비밀번호는 서버가 쓴 다른 파일과 서버 콘솔에도 0건.

## REQ 2 — 앱이 받는 본문
- 폼과 서버 액션 요청은 비밀번호가 든 채, 길이가 맞게 가짜 백엔드에 도착했다. urlencoded · 글 모양은 보낸 글자와 똑같았다.
- JSON 은 줄바꿈 · 빈칸만 정리되어 간다. 고치기 전에도 같았다.

## REQ 3 — 전에 통과한 것
앞 head 와 비교해 셸 · 브리지 · 앱 설정 · `scripts` 는 바뀐 줄이 0 이다.

| 늦춘 시간 | chromium 에서 막이 걷힌 때 | webkit |
| --- | --- | --- |
| 2초 | 막 안 뜸 | 막 안 뜸 |
| 8초 | 9.2초 | 9.1초 |
| 20초 | 20.2초 | 20.0초 |
| 끝내 안 뜸 | 막과 까닭이 남음 | 막과 까닭이 남음 |

## 친 명령

| 명령 | 결과 | 종료 코드 |
| --- | --- | --- |
| `node record2.mjs <워크트리>` (이 head · 고치기 전) | 위 REQ 1 표 | 0 · 0 |
| `node probe.mjs <워크트리> chromium` · `webkit` | 위 REQ 3 표 | 0 · 0 |
| `cd sim && npm run test:unit` | 766 통과 · 문제 0 · 바닥 766 | 0 |
| `bash scripts/sim-charter-check.sh --mode report` | TOTAL 36(고치기 전도 36) | 0 |
| `playwright test -c sim/core/shell/__tests__/lane-host.playwright.config.mjs` | chromium 10 통과 · webkit 은 브라우저가 없어 못 돎 | 1 |
| 같은 명령 `--project=webkit` (맞는 버전을 받은 뒤) | webkit 1 통과 | 0 |
| `vitest run --root sim/tests/meros-pos-cd` | 화면 이름 103 통과. Playwright 용 파일 1개를 vitest 가 잘못 집어 "파일 실패" 1(첫 리뷰 때와 같음) | 1 |

CI(이 head): sim-unit · toy/replay · charter · dup-gate · result 초록, sim-e2e 건너뜀. 지금의 origin/main 과 합쳐도 충돌 없음(`git merge-tree`).

## nit 4 (새로 1 · 첫 리뷰 것 3)
1. **새로**: `application/json` 으로 보낸 이름 없는 값 목록(`["메일","비밀번호"]`)은 내용이 그대로 남는다. 자리는 `sim/core/replay/material.mjs` 의 `bodyForLog`. 고치기 전에도 같았다. 코드로 본 Wing 로그인 · 가입은 폼이라 지금은 해당 없다. 목록이면 종류와 길이만 적으면 된다.
2. [보기] 가 입력칸을 새로 만들어 바꾸는 화면이면 글자가 셸 기록 · 사진에 남는다(이번에도 재현됨 · 지금 관리 화면은 해당 없음).
3. 다른 주소이고 다리도 없는 칸은 떠도 막이 남는다.
4. 빈 요소가 5개 이상이면 안 보여도 "떴음" 으로 본다.

## 범용 5항
1. intake app 필드: 해당 없음(안 건드림). 2. 레인 수 무관: 통과. 3. whereOf 레인 3개: 통과(단위 시험). 4. 단계 사진 레인 무관: 통과. 5. 앱 이름 금지: 통과(charter 36).

## 미검증
- 진짜 Wing 한 벌을 띄운 로그인 · 가입.
- 진짜 Tailscale 주소 · Kyu 맥북 Safari.
- POS 화면 시험(`sim-flow` · `sim-timeline` · `sim-replay`)은 이번에 다시 돌리지 않았다.
- 서버가 돌려준 **답** 을 적는 방식은 전과 같다(M0 가 이미 미룬 것으로 셈). Wing 로그인 · 가입 코드의 돌려주는 값에서 비밀번호를 되돌려 주는 곳은 못 찾았다(코드만 읽음).

## 뒷정리
- 워크트리 2개 · 시험 서버 · 임시로 받은 webkit 을 치웠다. 시험 스크립트가 webkit 실행에 실패하며 남긴 서버 2개도 껐다.
- 실채널 · 8094/8095 · Air 설치본에 쓰지 않았고 러너 폴더의 파일을 고치지 않았다. PR 가지에 push 하지 않았다. 진짜 LLM · WhatsApp · 결제 호출 0.
- 로그(임시 폴더라 지워질 수 있음): `/private/tmp/claude-501/s/751179862118/scratchpad/` 의 `rec-head.out` · `rec-base.out` · `chromium.out` · `webkit.out` · `unit.log` · `charter.log` · `lanehost.log` · `lh-wk.log` · `vitest.log`.

이연 순증감: **+1** (새로 미룬 것 1: 새 nit 1 − 끝낸 미룬 것 0 · 나머지 nit 3개는 첫 리뷰에서 이미 셈)
