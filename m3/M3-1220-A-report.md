M3-1220-A · fork #370 · head 57336e746e20195690a1b39a8f8f0b5264815d94 · 판단 시험 7/7 · e2e 초록(storeport 11ba4554bb0a517b0cd5adc43a781567091ef12f)

- 실서버 e2e 가 매일 05:17 WIB 에 스스로 살펴보고, 바뀐 것이 있을 때만 돌게 했다. 머지해야 켜진다.
- 64.5시간 빈틈 동안 storeport main 에 들어간 변경까지 이번에 한 바퀴 돌려 보았고 초록이다(16 통과 · 1 건너뜀).
- 정해진 시각 실행 자체는 머지 전에는 볼 수 없어 **미검증**이다. 머지 다음 날 아침에 `nightly-decide` 실행을 한 번 확인하면 된다.

PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/370 (열림 · 머지 안 함)

## 어떻게 도나
1. 05:17 WIB 에 `nightly-decide` 잡만 가벼운 러너(curiocity-mac-fork-light)에서 돈다.
2. 지금 (storeport main · fork master) 와 같은 쌍을 본 마지막 e2e 가 초록이면 "바뀐 것 없음"을 요약에 남기고 끝난다. 바뀜 · 빨강 · 못 읽음이면 돈다.
3. 돌 때는 같은 워크플로를 `workflow_dispatch` 로 띄우고 SHA 둘을 넘긴다. 실행 이름이 `e2e-cd-pos · storeport/<sha> · fork/<sha>` 가 되어 다음 날 읽힌다.

- 시각을 고른 까닭: 12월 `status/ci` 기록에서 iMac 무거운 잡 시작이 05시대 2건 · 22시대 2건으로 가장 적다. 22시대는 청소 시간 바로 뒤라 뺐다.
- 그대로인 것: 기존 길 셋 · 잡 이름 · 기존 실행 이름 · heavy 그룹 한 번에 1개 · 45분 상한 · self-hosted 만. 새 러너 · 라벨 · 비밀값 없음.
- 판단 잡에만 `actions: write` 권한을 줬다(e2e 를 띄우려고 · 기본 토큰).

## 알아둘 것
- 이미 기다리는 e2e 가 있으면 띄우지 않고 `nightly-decide` 가 빨강이 된다. GitHub 는 기다리는 실행을 1개만 두므로, 더 띄우면 남의 PR 리허설이 취소된다. 그날 것은 손으로 다시 돌려야 한다.
- PR 로 뜬 e2e 는 이름이 `storeport/fork` 라 어느 storeport SHA 인지 이름으로 알 수 없어 판단에서 세지 않는다. 그래서 머지 뒤 첫날은 반드시 한 번 돈다.
- e2e 가 시작한 뒤 storeport main 이 8122327(11:58 WIB)로 또 나아갔다. 이번 초록은 11ba455 까지다.

## 기술 선택
- 선택지: (가) 판단 잡이 e2e 를 따로 띄움 · (나) 같은 실행 안에서 이어 돌고 SHA 를 요약에 남김
- 채택: (가)
- 이유: 실행 요약은 API 로 읽을 수 없고 실행 이름은 시작할 때 정해진다. (가)는 이름에 SHA 가 남고 기존 e2e 잡 흐름이 안 바뀐다.

## 실행 기록
| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `npx vitest run __tests__/e2e-nightly-decide.test.ts` | 0(출력으로 확인) | 7 통과 |
| `actionlint -shellcheck "" .github/workflows/*.yml` (1.7.12) | 0 | 오류 없음 |
| `npm run check:pr` 첫 번째 | 1 | 타입 1건(내 시험의 필요 없는 주석) · 단위 5건(새 워크트리 옆에 storeport 폴더가 없어 영수증 원본 비교 실패) |
| `npm run check:pr` 고친 뒤 | 0 | PASS=5 FAIL=0 · 단위 1683 통과 |
| `DRY_RUN=true node scripts/e2e-nightly-decide.mjs` (로컬 · 진짜 기록) | 0 | 아래 |

단위 5건은 워크트리를 `~/projects/pos-M3-1220-A` 로 옮겨 풀었다. 시험은 고치지 않았다.

```
e2e 하루 한 번 판단: **돈다** — 마지막 초록(실행 50048927535) 뒤 바뀜: storeport 5df9224→11ba455
storeport/11ba4554bb0a517b0cd5adc43a781567091ef12f · fork/b3ad5a95251acc0dcac8b0ccf1c9d479540dcda7
DRY_RUN — 띄우지 않음
```

실서버 e2e 실행 50582693170 (11:49:24~11:56:08 WIB · 6분 44초 · success):
```
storeport 체크아웃: 요청 sha=11ba4554bb0a517b0cd5adc43a781567091ef12f (시작 시각의 main) · 실제 체크아웃 sha=11ba4554bb0a517b0cd5adc43a781567091ef12f
[machine-load:before] 11:52 load averages: 13.10 7.64 5.32 · 동시에 도는 러너 잡 3개(이 잡 포함)
  1 skipped
  16 passed (3.2m)
[machine-load:after] 11:55 load averages: 6.65 7.10 5.55 · 동시에 도는 러너 잡 4개(이 잡 포함)
```
건너뛴 1건 = `e2e/cd-pos/sequential.spec.ts:79` "3-5 연속: Order A hand-over → CD 대기 화면 → Order B 영수증". 이 PR 은 그 파일을 건드리지 않았다.

PR 의 다른 검사: actionlint · assertions · flow-tests · lint · playwright · unit-tests · route 모두 초록. heavy-cloud · nightly-decide 는 조건에 따라 건너뜀.

## 미검증
- 05:17 정해진 시각에 실제로 뜨는 것
- 러너에서 `nightly-decide` 가 storeport main 을 읽고 e2e 를 띄우는 것(로컬에서는 판단까지만 봄)
- 기다리는 실행이 있을 때 안 띄우고 빨강이 되는 길(시험 없음)

이연 순증감: 0
