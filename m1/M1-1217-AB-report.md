M1-1217-AB · 착지 · relay PR #343 · 오늘 CI 잡 191→128 · e2e 경보 시험 4/4 · head 9ab627b74

- 감시판의 "오늘 CI 잡"에서 요약 글쓰기 61건과 돌지 않은 2건을 빼서 191이 128이 됐습니다.
- 실서버 e2e 의 가장 최근 결과가 빨강이면 주의에 한 줄이 뜨고, 초록이 오면 사라집니다.
- PR 만 열었고 머지하지 않았습니다. iMac 감시판 반영은 머지 뒤라 미검증입니다.

## 바뀐 것
- `scripts/watch/ci-watch-render.mjs`: `isMarkerRecord`(잡 이름 + 워크플로) 추가 · `isCountableJob` 이 neutral 도 제외 · `isMarkerJob` 은 그대로.
- `scripts/tower.mjs`: 집계 전부(풀별 평균대기 포함)가 새 판정 사용 · `computeE2eRedAlert` · v1.57 · 시험용 export `readLastCiFromJsonl`.
- 새 시험 `scripts/test/ci-watch-w157.test.mjs`. 옛 시험은 고치지 않음.
- 경보는 `runnerAlerts` 에 알림 갱신 뒤에 붙임(웹 주의 칸이 이 값만 읽음 · 새 외부 발송 없음).

## 실측 (09:40:00Z 까지 자른 사본 · 358줄 = 당시 파일 전체)
| | 고치기 전 (origin/main v1.56) | 뒤 (v1.57) |
|---|---|---|
| 오늘 CI 잡 | 191 | 128 |
| 전체 PR | 14 | 14 |
| 클라우드 PR | 4 | 2 |
| iMac 잡 | 184 | 123 |
- 뺀 것: `ci-summary · post` 61 · `CI · sim-replay · 승인한 길`(neutral) 2.
- 이 시점의 최근 실서버 e2e 는 success(08:15:12Z)라 실자료에서는 경보 없음. 경보 동작은 시험으로만 확인.

## 실행한 명령
| 명령 | 종료 | 합계 |
|---|---|---|
| `node --test scripts/test/ci-watch-w157.test.mjs` | 0 | 8/8 (e2e 시험 4/4) |
| `node --test scripts/test/ci-watch-*.test.mjs` (고치기 전) | 1 | 350 · 통과 344 · 실패 6 |
| 같은 명령 (고친 뒤) | 1 | 358 · 통과 352 · 실패 6 (실패 목록 같음) |
| 망가뜨리기 ① 워크플로 판정 끔 | 1 | 새 시험 4 빨강 · 되돌림 |
| 망가뜨리기 ② e2e 경보 끔 | 1 | 새 시험 3 빨강 · 되돌림 |
| `git push -u origin M1-1217-AB` · `gh pr create` | 0 | PR #343 |

- 원래 빨강 6건: `ci-watch-m2-1129-k.test.mjs` · T-K1 · T-N1 · T-N2 · T-Q1 · T-W6.

## 알아둘 것
- 경보는 모든 ref 를 통틀어 최근 1건만 봅니다(요구대로). 그래서 `storeport/fork` 성공이 그 전의 storeport sha 빨강을 지웁니다.

## 미검증
- iMac ci-watch-web 새 버전 반영 · 웹 화면에서의 실제 표시(브라우저로 열어 보지 않음).

## 이연
- 순증감 0 (+0 · -0).
