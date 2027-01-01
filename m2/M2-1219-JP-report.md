M2-1219-JP · storeport #1075 APPROVE · blocker 0 nit 3 · 본 head cfedbb104e07f23eb462c50061c1729fb8cd4172

## 쉬운 말 결론
1. 정말 되나: 조건은 맞게 짜였다. 묶음에서 다 검사한 코드만 main 에서 건너뛴다. 진짜로 건너뛰는 모습은 main 에 들어가야 처음 보인다(미검증).
2. 안전한가: PR 은 늘 전부 검사받는다. 기록이 없거나 못 읽으면 전처럼 돈다. 하루 한 번 검사는 클라우드 돈을 쓰지 않는다.
3. 머지해도 되나: 된다. 단 **#1067 과 같은 묶음에** 넣을 것. #1067 만 넣으면 빨강이다(직접 돌려 확인: 5 통과 · 1 실패).

- Kyu 확인 항목: 도구 (Kyu 가 할 것 없음)
- 리뷰: https://github.com/CuriocityDevAi/storeport/pull/1075#pullrequestreview-6581955022 — 올리기 전 · 뒤로 `storeport/pull/1075` 확인. 같은 계정이라 승인이 막혀 COMMENT 리뷰 · 첫 줄 `판정: APPROVE`.

## 돌린 것
G-next `62412a2a` 에 #1075 의 head(#1067 포함)를 합친 코드에서. 충돌 없음.

| 명령 | 종료 | 합계 |
|---|---|---|
| `node --test .github/scripts/tested-tree.test.mjs` | 0 | 38/38 |
| `bash .github/scripts/route-heavy.test.sh` | 0 | 153/153 |
| `bash .github/scripts/route-heavy.sh --test` | 0 | 20/20 |
| `bash .github/scripts/light-fallback.test.sh` | 0 | 36/36 |
| `node --test .github/scripts/careagent-filter.test.mjs` | 0 | 6/6 |
| `bash .github/scripts/heavy-split.test.sh` | 0 | 61/61 |
| `bash .github/scripts/ci-summary.test.sh` | 0 | 14/14 |
| `bash .github/scripts/cd-runner.sh --test` | 0 | 11/11 |

- 합계 339/339.
- 막는 조건 6곳을 일부러 깨 봄 → 6번 다 시험이 빨강.
- 진짜 GitHub 기록으로 지금 main 을 판단(읽기만) → 표가 없어 "돈다".
- 머지 규칙 main-ci-green 을 읽음 → 필수 검사 다섯의 이름 그대로.
- 진짜 AI · 결제 · 메시지 0. 코드 수정 · PR 가지 push 0.
- 일감은 "시험은 한 번에 하나만" 이었다. 위 표의 시험은 하나씩 돌렸고, 깨 보기만 몇 초짜리를 셋씩 함께 돌렸다(그때 부하 3.6 · 코어 8).

## nit (막지 않음 · 자세한 것은 PR 리뷰)
1. 끄는 스위치가 소문자 `off` 만 듣는다. 끌 때 반드시 `off` 로 적을 것.
2. 중간에 거둔 main 실행 안의 진짜 빨강은 "마지막 빨강" 으로 세지 않는다. 검사 안 받은 코드가 지나가지는 않는다.
3. 상담봇 필터 시험을 workflow-lint 에도 붙이면 #1067 같은 빨강을 미리 본다.

## 미검증
- 진짜 러너에서 표가 올라가고 main 이 건너뛰는 것 · 하루 한 번 예약이 실제로 뜨는 것.
- `actionlint` 는 내 기계에 없어 직접 못 돌림. 이 head 의 workflow-lint 실행 53103407403 이 초록인 것만 확인.
- 타입 검사 · `check:pr` 는 돌리지 않음(`.ts` 변경 없음).

이연 순증감: 새로 미룬 것 2(nit 1 · 2 · nit 3 은 만든 쪽이 이미 셈) − 끝낸 것 0 = **+2**
