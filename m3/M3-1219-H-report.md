M3-1219-H · relay #370 CHANGES · blocker 1 nit 4 · 범용 5항 통과 4/해당 없음 1 (빠짐 0) · 본 head 9071241d0f5fb65371a4494e1fd7eb83c796e9d1

**쉬운 말 결론**
1. 정말 된다. 설정에 적기만 하면 대화 칸과 이벤트 칸이 나온다. 작성자 예시 말고 따로 만든 앱 4종(대화만 있는 앱 포함)에서도 나왔다.
2. MEROS 는 전과 같다. 흐름 시험 103개가 모두 초록이고, main 과 나란히 비교한 8장면에서 다른 곳이 0이다. 사진의 전화번호 · "이름: 값" 꼴 토큰은 가려진다.
3. 아직 머지하면 안 된다. 말풍선 줄을 눌러 앞 단계로 돌아가면 앱 화면만 되돌아가고 대화 칸은 최신 그대로인데 아무 안내가 없다. 안내 한 줄과 시험 1개를 넣으면 풀린다.

리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/370#pullrequestreview-6424869077 (같은 계정이라 COMMENT · 첫 줄 `판정: CHANGES` · 리포 이름과 번호는 올리기 전후로 확인)

## blocker 1
- `sim/core/shell/app.js` 의 `reloadFrames` 가 웹 레인만 되돌린다. 재현: 2단계를 걸어 대화가 5줄일 때 타임라인 ● → 말풍선 줄 클릭 → 1단계로 이동 · 대화 5줄 그대로 · 까닭 줄 0개. 사진: `shots/jump-after.png`.
- 말풍선의 단계 값은 시험 스크립트가 1 로 넣었고, 클릭은 진짜 마우스 클릭이다.
- 기준: REQ5 "안 되는 것은 조용히 건너뛰지 말고 화면에 까닭 한 줄".

## nit 4
1. 가림 그물이 앞말 없는 키(`sk-…` · `ghp_…`) · 전각 숫자 · 폭 없는 공백이 낀 번호를 못 잡는다. main 의 이벤트 레인에도 있던 구멍이다.
2. 대화 칸에 단 말풍선의 카드가 다른 칸의 화면 이름을 보인다(이 PR 이 안 고친 코드).
3. 레인 4개는 창 1280 에서 16px, 1024 에서 272px 넘친다. `min_width: 300` 이어도 실제 칸은 320px 아래로 안 줄어든다.
4. 시안 합치기(`sim/core/store/parts.mjs:30` · `:41`)가 지도의 `lane` 을 안 읽는다(작성자가 이미 이연으로 적음).

## "앱 비우기 시험 3개 빨강" — main 에서도 셋 다 빨강
- main 과 이 head 모두 같은 3개(통과 · 버리기 · 실패로 종료)가 같은 오류다.
- 까닭: #365 가 "확인할 값이 없는 길"의 [승인] 단추를 [버리기]로 바꿨는데, #364 의 시험은 아직 [승인] 단추를 기다린다. 시험을 고치는 일감이 필요하다.

## 실제로 돌린 것
| 명령 | 결과 |
|---|---|
| `cd sim && npm run test:unit` | 631개 · 문제 0 · 종료 0 |
| `npx playwright test -c scripts/__tests__/sim-flow` | 103 passed (20.6분) · 종료 0 |
| `npx playwright test -c sim/core/shell/__tests__/lane-host.playwright.config.mjs` | 8 passed · 종료 0 |
| `npx playwright test -c scripts/__tests__/sim-app-reset` (main 392cd1479) | 3 failed · 4 passed · 종료 1 |
| 같은 명령 (head) | 3 failed · 4 passed · 종료 1 |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36 · main 36 |
| 따로 만든 앱 4종(대화만 · 대화+이벤트 · 레인 4개 · sample-toy 의 레인+대화) | 모두 보임 · 사진 · 새 길 정상 · 페이지 오류 0 · 보낸 요청에 번호/토큰 0 |
| main 셸과 MEROS 비교(폭 4종 × 첫 화면 · 말풍선 창 · 앱 화면은 빈 자리표) | 다른 요소 0 |
| 망가뜨리기 2종(지도 `lane` 무시 · 채팅 가림 제거) | 둘 다 단위 · e2e 빨강 |
| 가림 20꼴(채팅 · 이벤트 사진) | 15꼴 가려짐 · 못 가린 5꼴 = nit 1 의 4꼴 + 이름 없는 6자리 인증번호 |
| `git merge-tree --write-tree <head> origin/main` (392cd1479 · 5c6960b91) | 충돌 없음 · 종료 0 |

- CI: sim-unit · charter · dup-gate 초록 · sim-e2e 건너뜀.
- 사진: `~/.hub-runner/reports/m3/M3-1219-H/shots/` (번호는 모두 가짜).
- 미검증: 시안 · 합본을 새 레인 위에 띄우기(시안 전환이 새 칸을 안 되돌리는 것은 코드로만 봄).
- 리뷰용 워크트리 2개는 지웠다. 코드 수정 · 커밋 · 실채널 쓰기 0.

## 범용 5항
1 intake app: 해당 없음 · 2 레인 수 무관: 통과 · 3 whereOf 레인 3개: 통과 · 4 단계 사진: 통과 · 5 앱 이름: 통과

## Kyu 확인 항목: 없음(MEROS 화면은 그대로)

## 이연 순증감: +3 (새로 3 − 끝낸 0)
- 새로 3: nit 1 · 2 · 3. nit 4 와 app-reset 시험은 M0-1219-C 리포트가 이미 셌다.
