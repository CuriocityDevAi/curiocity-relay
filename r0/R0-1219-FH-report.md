R0-1219-FH · relay #419 APPROVE · blocker 0 nit 3 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head da8938050a35210b617e038de645b595af9bd0a4

**쉬운 말 결론**
1. 정말 된다. Wing 에서 묻고 가짜 직원 폰에서 답하니 20초 뒤 Wing 에 가게 말풍선이 떴다(허브에서 시험용으로 띄움 · 가짜 AI).
2. 안전하다. 인터넷에 열리지 않고, 끄면 직원 폰도 같이 닫힌다. 직원 폰 화면(storeport #770)이 아직 없어도 Wing 은 전처럼 뜬다.
3. 머지해도 된다. 순서는 #418 먼저, 그다음 #419. 직원 폰은 storeport #770 까지 머지돼야 보인다.

**Kyu 확인 항목**: 설계심 — 모두 머지된 뒤 `ds wing on` 답의 두 주소를 폰에서 열고, Wing 에 `I want a refund please` 를 보낸 다음 직원 폰에서 답장해 본다. 진짜 휴대폰으로는 아직 아무도 안 열어 봤다.

리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/419#pullrequestreview-6501062231
- 올리기 전 두 번, 올린 뒤 한 번 저장소와 번호를 확인했다. 리뷰가 붙은 커밋 = 위 head.
- 같은 계정이라 승인 버튼이 막혀 COMMENT 리뷰로 올렸다. 첫 줄은 `판정: APPROVE`.

## 막을 것 4가지

| 걱정 | 해 본 것 | 결과 |
| --- | --- | --- |
| 인터넷에 열림 | 가짜 `tailscale` 로 켬 · 문이 funnel 인 것처럼 답하게 함 · 와이파이 주소로 접속 | 불린 명령은 `serve status --json` 뿐 · funnel 이면 멈춤(종료 코드 1) · 와이파이로는 안 닿음 |
| 끈 뒤에도 열려 있음 | storeport main 은 `off`. #770 가지는 지키는 프로세스를 `kill -9` 한 뒤 `off` | 두 번 다 포트 8개 모두 닫힘 |
| #770 이 없으면 Wing 이 안 뜸 | storeport main `974dd91` 로 띄움 | Wing 200 · 둘째 주소 줄 없음 |
| 두 주소가 뒤바뀜 | #770 가지 `3a15394` 로 띄움 | 두 주소 모두 맞는 화면 |

## 돌린 것

| 명령 | 결과 |
| --- | --- |
| `node --test` 파일 7개(`ds-app-tg` 12 · `cmds` 25 · `ds-units` 10 · `front` 25 · `adapters` 7 · `sim-up` 23 · `wing-ask` 16) | 모두 종료 코드 0 · 합계 118 통과 · 실패 0 |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36(PR 본문에 적힌 main 값과 같음 · main 은 따로 안 돌림) |
| `node scripts/sim-up.mjs wing on` · storeport main | 종료 코드 0 · 1분 49초 |
| 같은 명령 · storeport #770 가지 | 떴음 · 약 1분 40초 |
| 브라우저로 물음 → 답장 → 말풍선(390 폭 · Tailscale 의 https 문을 흉내 냄) | 종료 코드 0 · 20초 · 폰 화면 오류 0 |
| 직원 폰 길에 남의 이름 · 남의 사이트로 표시한 요청 · 폼으로 보낸 글 | 403 · 403 · 415 |
| CI(#419) | 초록 · `sim-e2e` 는 건너뜀 |

- 질문과 답의 글은 설계심 기록에 안 남는다(크기만 적힘).
- 사진 · 기록: `/Users/kyu.lee/.hub-runner/reports/r0/R0-1219-FH/phone.png` · `/Users/kyu.lee/.hub-runner/reports/r0/R0-1219-FH/wing.png` · `/Users/kyu.lee/.hub-runner/reports/r0/R0-1219-FH/on770.log`(비밀번호 가림)

**미검증**: 진짜 Tailscale 주소 · 진짜 휴대폰 · Air 에서 켜기(지시대로 안 건드림). 전체 단위 시험은 무거워서 새로 안 돌리고 CI 초록으로 갈음했다.

## nit 3 (안 고쳐도 머지 가능)

1. 지키는 프로세스가 강제로 죽으면 다음 `ds` 명령 전까지 Wing 과 직원 폰이 함께 떠 있다. 전부터 Wing 이 그랬다. 이때 `off` 는 다 치우고도 "이미 꺼져 있음"이라고만 답한다.
2. 켜짐 답에 같은 주소가 두 번 나온다(첫 줄 · `Wing:`). 직원 폰이 무엇을 하는 곳인지 한마디가 있으면 처음 보는 사람에게 더 쉽다.
3. 상담봇이 떠 있다가 죽으면 `status` 에 직원 폰 주소가 계속 나온다(코드로 읽음 · 안 돌려 봄).

## 범용 5항

1 · intake app 필드: 해당 없음(안 건드림) / 2 · 레인 수: 해당 없음(직원 폰은 레인이 아님) / 3 · whereOf: 해당 없음 / 4 · 단계 사진: 해당 없음 / 5 · 앱 이름 · 경로 금지: 통과(코어에 새 앱 이름 없음 · 합계 36)

## 치운 것

- 코드 수정 · push 0. 진짜 AI · 결제 · 메시지 0. Tailscale 설정과 Air 는 안 건드림.
- 임시 홈 폴더에서 띄워 허브에 구워 둔 Wing(`cfae232`)은 그대로다. 내가 띄운 것 · 임시 폴더 · 리뷰용 워크트리는 치웠고 쓰던 포트는 모두 닫혔다.

이연 순증감: **0** (새로 미룬 것 0 − 끝낸 것 0)
