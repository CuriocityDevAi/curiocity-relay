M1-1219-E · relay #368 · head 294caa02d · 시험 10/10 · CI 초록(charter · dup-gate · sim-unit)

- 앞으로 tower 코드(`tower.mjs` · `lib` · `watch` · 화면 서버)가 바뀌어 머지되면 화면 서버가 30초 안팎에 스스로 다시 켜기를 시도한다.
- heartbeat · 원장 · 큐 · 시험 파일만 바뀌면 켜지 않는다. 다시 켜기가 실패하면 5분 간격으로 5번까지 시도하고 멈춘다.
- iMac 에서 진짜로 다시 켜지는지는 **미검증**이다. 머지 뒤 화면의 버전 경고가 사라지는지 봐야 한다.

## 무엇이 문제였나
- 다시 켜는 목록에 `scripts/tower.mjs` · `scripts/lib/` 가 없었다(작업서대로).
- 작업서에 없던 것 하나 더: `scripts/ledger/reqs-check.mjs` 도 빠져 있었다. `watch/closed-states.mjs` 가 불러온다. 함께 넣었다.
- `scripts/ci-watch.mjs` 는 서버가 불러오지 않아 목록에서 뺐다.

## 고친 것
- `scripts/ci-watch-web/restart-check.mjs`(새 파일): 판정 순수 함수와 목록
- `scripts/ci-watch-web/server.mjs`: 위 판정을 30초마다 부름
- `scripts/test/ci-watch-web-restart.test.mjs`(새 파일): 시험 10개. import 를 끝까지 따라가 목록에 빠진 파일이 있으면 실패

## 기술 선택
- 선택지: (가) git diff 에 "놓친 것" 기록 추가 · (나) 켤 때의 파일 내용과 지금 내용 비교
- 채택: (나)
- 이유: 놓친 변경이 다음 회차에 저절로 잡히고, 새로 켜진 서버는 둘이 같아 무한 재시작이 없다.

## 추정 확인: 이 PR 을 머지하면 지금 도는 옛 서버도 다시 켜지나
- 코드로는 맞다. 옛 `server.mjs` 43행 목록에 `scripts/ci-watch-web/` 가 있고 이 PR 이 그 폴더를 바꾼다.
- 단, 옛 코드는 받은 그 순간 한 번만 시도한다. 그때 실패하면 손으로 한 번 켜야 한다: `launchctl kickstart -k gui/$(id -u)/com.curiocity.ci-watch-web`

## 실행 로그
| 명령 · 확인 | 결과 |
|---|---|
| `node --test scripts/test/ci-watch-web-restart.test.mjs` | 10 통과 · 0 실패 (종료 코드는 따로 안 적음) |
| 목록에서 한 줄씩 빼고 같은 시험 | `ledger` 1 실패 · `lib` 3 실패 · `tower.mjs` 5 실패 (빠지면 잡는다) |
| Node 가 tower.mjs 를 켤 때 실제로 읽은 파일 | 37개 · 목록 밖 0개 |
| `node --test` tower · ci-watch · ci-health 시험 46파일 | 종료 1 · 750개 중 742 통과 · 8 실패 |
| 같은 시험을 base 에서 | 740개 중 732 통과 · 8 실패 · 실패 목록 같음 |

격리한 복제본에서 진짜 서버를 띄운 시험(포트 7799 · 가짜 origin · 가짜 launchctl · 간격은 줄인 값: 30초→2초, 5분→3초):
```
1) heartbeat 뒤 0회
2) tower 뒤(항상 실패) 5회 (상한 5)
[ci-watch-web] 서버 코드 변경 1개(scripts/tower.mjs) — 재시작 1/5 … 5/5
[ci-watch-web] 다시 켜기 5번 실패 — 멈춤 (코드가 또 바뀌면 다시 시도)
3) 새로 켠 서버 0회
```

## 이연 순증감: +2 (새로 2 · 닫음 0)
1. relay CI 는 `scripts/test/` 를 돌리지 않는다. 새 시험도 손으로 돌려야 목록이 낡는 것을 잡는다. workflow 는 이번 수정 범위 밖이었다.
2. 켜지지 않는 코드가 머지되면 다시 켠 서버가 죽고, 첫 줄에서 죽으면 고친 판도 스스로 못 받는다. `scripts/watch/` 에 전부터 있던 위험인데 이제 tower · lib 까지 넓어진다. 권장: 다시 켜기 전에 새 코드가 켜지는지 먼저 확인하는 단계 추가.

## 미검증
- iMac 에서 실제 launchctl 로 다시 켜지는 것
- 원래 간격(30초 · 5분) 그대로의 실행. 5분 간격과 상한은 순수 함수 시험으로만 확인했다.
