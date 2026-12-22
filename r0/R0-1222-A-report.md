R0-1222-A · relay #408 APPROVE · blocker 0 nit 2 · 본 head 88ae2c920f10b042a28fdf17cb0f0093333a5d43

1. 고쳐졌다. 진짜 자료에서 막힘 경보 18=18 · 오늘 타임라인 46=46 · 진행 중 2=2 (새 코드 = 직접 센 값).
2. 옛것은 되살아나지 않고, 지운 파일 · 깨진 파일에도 죽지 않는다. 첫 틱만 조금 느리고(141ms) 그 뒤는 더 빠르다(약 22~24ms · 전 약 65ms).
3. 머지해도 된다. 화면에는 머지 뒤 웹 tower 가 새 코드로 다시 켜져야 보인다(실제 화면은 미검증).

PR 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/408#pullrequestreview-6457206980
(`CuriocityDevAi/curiocity-relay` #408 확인 · COMMENT 리뷰, 본문 첫 줄 `판정: APPROVE` · commit 88ae2c920)
head 는 시작할 때와 리뷰 올리기 직전 모두 같았다. 코드 수정 · push · 머지 없음.

## 실측 (자료 = relay main 64a917b1a · 09:46Z)

| 값 | 새 코드 | 직접 셈 | 고치기 전 | 발부 때 1차 값(09:42Z) |
|---|---|---|---|---|
| 48시간 안 blocked(비 stale-auto) | 18 | 18 | 재실행 안 함 | 18 |
| 오늘(WIB) started 타임라인 | 46 | 46 | 7 | 45 |
| 지금 started | 2 | 2 | 1 | 1 |

- 1차 값보다 1건 많은 것은 09:45Z 에 시작한 이 일감이다(started 2 = M1-1219-CY · R0-1222-A).
- 되살아남: 경보 18건 중 첫 시작이 48시간 넘은 것 0 · 타임라인 46건 중 첫 시작이 오늘 전인 것 0.
- 번호가 오늘이어도 오래된 것 · `원 at=` · `elapsed=` · stale-auto 숨김은 지정 시험으로 통과.
- readDirCached: 지운 파일 빠짐(A,B → A) · 깨진 JSON 과 `null` 에도 예외 없음 · 되돌리면 다시 나옴.
- 시간(타임라인+진행 중): 첫 틱 64.0+77.4ms · 둘째 11.5+12.6 · 셋째 10.4+12.1 · 넷째 10.4+11.9. 고치기 전 73.8 / 66.5 / 64.3ms. PR 본문의 첫 틱 76.5ms 보다 내 측정(141ms)이 크다.
- 경보 계산 `computeBlockedClaimAlerts`: claim 3447건에 평균 0.3ms.
- import: server.mjs 는 전부터 불러오면 켜진다. 이 PR 은 export 만 더했고 제품 코드에서 import 하는 곳은 없다.

## 친 명령과 종료 코드

| 명령 | 결과 | 종료 코드 |
|---|---|---|
| `git worktree add --detach ~/projects/curiocity-relay-wts/R0-1222-A origin/M1-1222-B` | head 88ae2c920 | 0 |
| `node --test scripts/__tests__/tower-gh-truth.test.mjs scripts/__tests__/ci-watch-web-today.test.mjs` | 61/61 | 0 |
| `node --test scripts/__tests__/tower-v4.test.mjs` (PR) | 55/56 · plan.json 초기값 1건 | 1 |
| 같은 명령 (main 64a917b1a) | 55/56 · 같은 1건 | 1 |
| `node <scratchpad>/real.mjs <PR> <main 자료> <임시 HOME>` | 위 실측 표 · 시간 | 0 |
| `node <scratchpad>/edge.mjs <PR> <main> <scratchpad>` | 고치기 전 시간 · 지움/깨짐 | 0 |
| `node <scratchpad>/gh.mjs <PR> <main>` | 경보 18 · 0.3ms | - |
| `gh pr checks 408 -R CuriocityDevAi/curiocity-relay` | charter · dup-gate · sim-unit pass | - |
| `gh pr review 408 -R CuriocityDevAi/curiocity-relay --comment --body-file <scratchpad>/review.md` | 리뷰 올림 | 0 |
| `git worktree remove` (리뷰용 2개) | 정리 | 0 |

- 고치기 전 시간은 main 임시 워크트리의 server.mjs 끝에 export 한 줄을 붙여 쟀다(그 워크트리는 삭제).
- 러너 relay 폴더에서는 fetch 와 worktree 추가 · 삭제만 했다. 포트는 열지 않았다(listen 을 막고 import).

## nit (머지를 막지 않음)
1. 옛 claim 을 손으로 닫으며 `원 at=` · `elapsed=` 를 안 적으면 48시간 동안 경보에 보인다(PR 본문에 적힌 대로). 손 종결 추정 13건 중 2건이 그 형식이 없다(지금은 안 보임).
2. 새 시험에 깨진 JSON 경우가 없다. 어설션 제안(`ci-watch-web-today.test.mjs`): pipeline · claim 에 `{broken` 을 쓴 뒤 `buildTodayTimeline` · `countStartedClaims` 가 던지지 않고 그 id 가 빠지며, 되돌리면 다시 나오는지.

## 미검증
- 실제 웹 tower 화면(7700 포트 · Air 설치본).

이연 순증감: 0 (이 리뷰에서 새로 미룬 필수 일 없음. PR 이 적은 plan.json 시험 빨강 +1 은 그대로)
