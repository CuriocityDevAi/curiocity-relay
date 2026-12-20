M2-1219-BI · relay #392 CHANGES · blocker 1 nit 2 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 1c29da76a5e45c3a3cd0f59114f621e9966dbba0

## 쉬운 말 결론
1. 정말 되나: 된다. 맥북이 켜짐 · 바쁨 · 꺼짐일 때 화면이 GitHub 와 같고, iMac 이 꺼지면 빨간 줄이 맨 앞에 나온다.
2. 안전한가: 아직 아니다. 맥북 러너 이름에 든 사람 이름이 공개 브랜치(`ci-watch-state`)에 올라가는 자료에 새로 들어간다.
3. 머지해도 되나: 아직 안 된다. 내보내기 전에 이름에서 사람 이름을 떼고 시험 1개를 더하면 된다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/curiocity-relay/pull/392#pullrequestreview-6431695440
- 리포 이름과 번호(`CuriocityDevAi/curiocity-relay` #392)를 올리기 전과 뒤에 확인했다.
- 같은 계정이라 변경 요청이 막혀 COMMENT 리뷰로 올렸다. 첫 줄은 `판정: CHANGES`.

## blocker 1 — 사람 이름이 공개되는 곳에 나감
- 길: `scripts/tower.mjs:429` 가 받은 원래 이름 → `collectData()` 의 `allJson.ci_runners` · `ghRunners` → `scripts/ci-watch-web/server.mjs:276-319` 가 60초마다 공개 리포의 `ci-watch-state` 에 `state.json` 으로 push.
- `collectData()` 결과에서 러너의 사람 이름: base 0건 → head 2건.
- 지금 올라가 있는 사본(`b95d59481` · 01:06 WIB)에는 러너의 사람 이름이 0건이다. 웹 서버가 이 코드로 돌면 나가기 시작한다.
- 이름을 떼는 함수는 그릴 때만 쓰이고, 새 시험도 이 길은 안 본다.

## nit 2
1. 코드 설명은 "5분 주기" 인데 자동 새로고침은 기본이 꺼짐이다. 켜 둔 터미널 tower 는 r 을 눌러야 러너가 바뀐다(main 도 똑같음).
2. iMac heartbeat 만 끊기고 GitHub 가 켜짐이라 하면 표의 iMac 칸은 "쉼" 이다(전에는 OFF). heartbeat 경보 코드는 그대로다.

## 해 본 것
`node scripts/tower.mjs --once --live --width=140` · 러너 목록 응답만 가짜 `gh` 로 바꿈

| 흉내 | 종료 코드 | gh 부른 수 | 결과 |
|---|---|---|---|
| 실제 목록 | 0 | 17 (main 도 17) | 화면 = GitHub (iMac 4 켜짐 · 맥북 쪽 4 꺼짐) |
| 맥북 켜짐 + 바쁨 | 0 | 17 | "도는 중" |
| 맥북 꺼짐 | 0 | 17 | 회색 · 문제 수 그대로 13 |
| iMac 꺼짐 | 0 | 17 | OFF 4칸 · 문제 맨 앞 1줄(13 → 14) |
| 목록 실패 | 0 | 17 | "러너 목록 모름" |
| 60초 무응답 | 0 | 17 | "러너 목록 모름" · 25초 만에 화면 뜸 |
| 빈 목록 | 0 | 17 | "등록된 러너 없음" |

- 시험(`scripts/__tests__` · `scripts/test` 중 tower · ci-watch · gh-truth, `node --test`): head 717 중 705 통과 · 12 실패(종료 코드 1). main 쪽 707 중 695 통과 · 12 실패(종료 코드 1). 실패 이름이 같아 새 빨강 0.
- `bash scripts/sim-charter-check.sh --mode report`: 합계 36 = main 36.
- CI: charter · sim-unit · dup-gate 초록.
- `--export` 파일의 사람 이름 건수는 main 과 같다(일감 글에 원래 있던 것).

## 범용 5항
`sim/**` · `scripts/sim-*` 변경이 없고 intake 를 쓰지 않아 1 ~ 5 모두 해당 없음.

## 미검증
- 켜 둔 tower 를 실제로 5분 넘게 보기(시계를 +180분 돌려 main 과 같은 것만 확인).
- 웹 서버를 실제로 띄워 push 하기. 공개 브랜치에 쓰게 되므로 하지 않고 코드와 `collectData()` 결과로 확인했다.

Kyu 확인 항목: 없음

이연 순증감: **0** (새로 미룸 0 · 끝낸 미룬 것 0)
