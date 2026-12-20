M1-1219-BO · relay #396 · head 78c8dde · sim-unit 초록 · 망가뜨리면 빨강 · CI 초록 (PR #397 → base R0-1219-CP)

## 쉬운 말 결론
1. 한 DB 설정(one-shop)이 들어와 빨강이던 코어 시험 3개를 #396 본문의 줄 그대로 고쳤다. 이제 "구성" 은 빼고 본다. 단위 시험은 805개 모두 통과하고 문제는 0이다.
2. 일부러 망가뜨려 봤다. 보통 앱의 레인을 0개로, 구성 표시를 빼먹게, loadAdapter 결과를 바꾸게 해 보니 세 경우 모두 빨강이 됐다. 옛 잘못은 여전히 잡힌다.
3. PR #397 은 #396 가지 위로 열었다. CI 는 sim-unit · toy/replay 초록이다. #397 을 #396 에 넣으면 #396 도 초록이 된다(머지는 오케 몫).

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/397 (base `R0-1219-CP`)
가지 · 워크트리: `M1-1219-BO` · `~/projects/curiocity-relay-wts/M1-1219-BO` (origin/R0-1219-CP 1386a3b 에서 출발)

## 한 일
- `sim/core/replay/__tests__/compose.test.mjs` · `sim/core/shell/__tests__/fail-direct.test.mjs` · `sim/core/shell/__tests__/target-kinds.test.mjs` 를 각 한 줄씩 고쳤다(#396 diff 그대로 · 3+ / 3−).
- PR 본문에 문서 한 줄을 넣었다.

## 돌린 것
| 명령 | 결과 |
| --- | --- |
| `cd sim && npm run test:unit` | 종료 0 · 805 · fail 0 · "sim-unit 초록 · 파일 61개 · 바닥 값 805" |
| 세 파일 `node --test`, 대조군(앞 · 뒤 두 번) | 종료 0 · 81 통과 · 0 실패 |
| 망가뜨림 A: `sample-toy` 의 apps 를 [] 로 | 종료 1 · 4 실패(fail-direct · target-kinds · compose 의 묶기 2) |
| 망가뜨림 B: `one-shop` 의 kind 를 adapter 로(구성 표시 빠뜨림) | 종료 1 · 2 실패(fail-direct · target-kinds) |
| 망가뜨림 C: `adapter-manifest.mjs:148` 에서 보통 앱 레인 하나 빼기(임시) | 종료 1 · compose "묶음이 아닌 앱은 파일 그대로" 빨강 |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36(base 와 같음) |
| CI #397 | sim-unit pass(51초) · toy/replay pass · Result pass · sim-e2e 건너뜀 |

망가뜨린 파일은 모두 되돌렸다(`git status` 에는 세 시험 파일만 남음).
로그: `/private/tmp/claude-501/s/894575035125/scratchpad/` 의 `unit-green.log` · `break-control.log` · `break-control2.log` · `break-A-plain-no-lanes.log` · `break-B-composition-unlabeled.log` · `break-D.log`

## 선택 3줄
- 선택지: A #396 diff 그대로 · B 공통 도우미 `isComposition` 만들기 · C 구성도 펼친 설정으로 돌게 하기.
- 채택: A.
- 이유: 일감이 허락한 것이 "세 줄 그대로" 다. B · C 는 sim/core 의 다른 파일을 건드린다.

## 범용 5항
1. intake app: 해당 없음(시험 필터만 바꿈).
2. 레인 수 무관: 시험은 여전히 설정의 모든 레인을 돈다. 새 화면은 0.
3. whereOf 레인 3개: target-kinds 의 레인 3개 묶음이 sample-toy 를 포함해 그대로 돈다(A 로 확인).
4. 단계 사진: 해당 없음.
5. 앱 이름 · 경로: 세 줄에 앱 이름 0 · 헌장 합계 36 그대로.

## 미검증
- sim-e2e: CI 에서 건너뜀.
- 흩어진 가지 순서: #397 → #396 → #394(M1-1219-BE) → main 차례로 머지해야 한다.

## 다음 일감으로
- 세 줄이 manifest 를 읽는 방법이 3가지다. 공통 도우미 하나로 모으는 정리가 남았다.

이연 순증감: 0 (새로 미룬 것 1 − 끝낸 미룬 것 1 · #396 의 "코어 시험 3개" 를 끝냄)
