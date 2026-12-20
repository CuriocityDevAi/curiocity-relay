M1-1219-BI · relay #392 APPROVE · blocker 0 nit 2 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 08c665acd7d1e1e8d50f9bf94653bf029e65ecbd

## 쉬운 말 결론
1. 정말 된다. 공개 저장소로 올라가는 자료에 러너의 사람 이름이 0건이다. 이름을 일부러 심어 봐도 0건이다.
2. 전과 똑같이 안전하다. iMac · 맥북을 그대로 알아보고 iMac 꺼짐 경보도 뜬다. 새로 빨개진 시험은 없다.
3. 머지해도 된다. 남은 것은 작은 것 2개뿐이다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/392#pullrequestreview-6432215662 (`curiocity-relay/pull/392` 확인함)
- 같은 계정이라 APPROVE 가 막혀(HTTP 422) COMMENT 로 올렸다. 본문 첫 줄 `판정: APPROVE`.
- head 는 시작할 때와 올리기 직전에 같았다.

## 잰 것
"심음" = `all.json` 사본의 러너 목록 · 잡의 러너 칸 · 오류 글 세 곳에 맥북 원래 이름을 넣은 것. 러너 목록은 진짜 GitHub 응답을 썼다.

| 자료 | 러너의 사람 이름 | 종료 코드 |
|---|---|---|
| `collectData()` 실제 자료 | 0 | 0 |
| `collectData()` 심음 + 맥북 바쁨 | 0 (고치기 전 main 쪽 코드는 4) | 0 |
| `collectData()` 심음 + iMac 꺼짐 (경보 글 포함) | 0 | 0 |
| `collectData()` 심음 + 러너 목록 조회 실패 | 0 | 0 |
| 진짜 웹 서버가 쓴 `state.json` (포트 18431 · push 꺼짐) | 0 | - |
| `node scripts/tower.mjs --once --live --width=140` 2가지 | 0 | 0 |
| `node scripts/tower.mjs --export` 첫 파일 / 상세 | 2 / 4 (고치기 전도 2 / 4) | 0 |

`state.json` 에는 사람 이름이 든 글이 1건 더 있다. 요구 원장에 적힌 계정 이름이고, 러너 이름이 아니며 전부터 있던 것이다.

## nit
1. 내보내기 파일에는 러너 원래 이름이 남는다. 큐 글의 인용문이고 원문이 이미 공개 리포에 있다. 이 PR 이 늘린 것은 아니다. 리포 안에 이 파일을 공개로 올리는 코드는 찾지 못했다.
2. 이름 칸이 아닌 글(오류 꼬리 등)에서는 `…-MacBook` 꼴만 뗀다. `…-Mac-mini` · `…-iMac` 꼴은 남는다. 지금 그런 이름의 러너는 없다.

## 시험
| 명령 | 결과 |
|---|---|
| `node --test` 러너 이름 · 러너 목록 · gh-truth 시험 3파일 | 종료 코드 0 · 63 통과 · 0 실패 |
| `node --test` tower · ci-watch · gh-truth 묶음 (head) | 종료 코드 1 · 720 중 708 통과 · 12 실패 |
| 같은 묶음 (base `eedbceb66`) | 종료 코드 1 · 707 중 695 통과 · 12 실패 |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36 (R0-1219-CD 리포트의 36 과 같음 · base 는 다시 재지 않음) |
| CI | charter · sim-unit · dup-gate 초록 |

묶음의 실패 12개는 head 와 base 가 이름까지 같다.

## 범용 5항
`sim/**` · `scripts/sim-*` 변경 0, intake 쓰기 없음.
1. intake app 필드: 해당 없음
2. 레인 수 무관: 해당 없음
3. whereOf 레인 3개: 해당 없음
4. 단계 사진 레인 무관: 해당 없음
5. 앱 이름 · 경로 금지: 해당 없음

## 미검증
- `ci-watch-state` 로 실제 push. 공개 브랜치에 쓰게 되어 하지 않았고, 올라갈 파일까지만 봤다.
- 맥북이 실제로 도는 중인 화면. 지금 꺼져 있어 응답의 켜짐 · 바쁨만 바꿔 봤다.

코드 수정 0 · 커밋 0.

Kyu 확인 항목: 없음

이연 순증감: **0** (새로 미룸 0 · 끝낸 미룬 것 0)
