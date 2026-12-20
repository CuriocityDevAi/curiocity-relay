M1-1219-AY · relay #388 · head 6eed28d67 · 통과 기준 4/5 (103개는 102 + 1개 재실행 통과) · 스샷 7 · charter 36 그대로(relay) · CI 초록(sim-e2e 는 꺼져 있어 건너뜀)

## 쉬운 말 결론
1. 칸이 넷 이상이면 이제 칸이 우표만 하게 줄지 않는다. **제 크기를 지키고, 한 줄에 안 들어가면 다음 줄로 넘어간다.** 크게 키우면 한 줄에 하나, 작게 하면 셋까지 선다.
2. **칸 머리줄을 끌어 다른 칸에 놓으면 둘의 자리가 바뀐다.** 머리줄의 [←] [→] 로도 된다. 안의 화면은 다시 뜨지 않는다.
3. 크기와 순서는 브라우저가 기억하고 [처음대로] 로 되돌린다. **칸 셋 이하는 지금과 같다.**

계획서 `docs/plans/sim-pos-wing-one-db-plan-20261220.md` 일감 3a · "큰 칸 둘" 은 Kyu 12-20 23:33 원문대로 줄 바꿈으로 바꿨다.

## Kyu 가 볼 화면
| 창 1728 | 끄는 동안 놓일 자리 |
| --- | --- |
| ![1728](https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/6eed28d6709d4cd61b4b16c5ed8a38bfffc6e175/docs/plans/sim-lanes-wrap-20261220/lanes-5-1728.png) | ![drag](https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/6eed28d6709d4cd61b4b16c5ed8a38bfffc6e175/docs/plans/sim-lanes-wrap-20261220/lanes-5-drag.png) |

| 자리 바꾼 뒤 | 칸을 키워 줄이 바뀐 뒤 | 칸 셋 (그대로) |
| --- | --- | --- |
| ![swapped](https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/6eed28d6709d4cd61b4b16c5ed8a38bfffc6e175/docs/plans/sim-lanes-wrap-20261220/lanes-5-swapped.png) | ![grown](https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/6eed28d6709d4cd61b4b16c5ed8a38bfffc6e175/docs/plans/sim-lanes-wrap-20261220/lanes-5-grown.png) | ![three](https://raw.githubusercontent.com/CuriocityDevAi/curiocity-relay/6eed28d6709d4cd61b4b16c5ed8a38bfffc6e175/docs/plans/sim-lanes-wrap-20261220/lanes-3-1440.png) |

## 확인 항목
| 통과 기준 | 결과 |
| --- | --- |
| 칸 다섯에서 가로 스크롤 0 | 창 1728 · 1440 · 1024 · 768 통과. 390 은 칸은 안 넘치고 타임라인 머리 단추가 넘친다(아래) |
| 모든 칸이 보임 | 통과 (칸마다 300 × 300 이상) |
| 칸 폭을 390 넘게 키울 수 있고 줄이 바뀐다 | 통과 |
| 칸 셋 이하는 그대로 | 통과 (한 줄 · 새 단추 없음 · 전과 같은 배율 계산) |
| 화면 시험 103개 | 한 번에 돌려 102 통과 · 1 실패 → 실패한 1개만 3번 다시 돌려 3번 다 통과. 한 번에 103개가 다 초록인 판은 없다. 실패는 POS 앱의 "교대 시작" 안내창이 상품 카드를 덮어 누르지 못한 것이고, 왜 그때 떴는지는 밝히지 못했다(그때 컴퓨터 부하 30) |

| 명령 | 결과 |
| --- | --- |
| `lane-host.playwright.config.mjs` 의 `lane-wrap` (새 시험) | chromium 9 통과 · webkit 9 통과(1개는 다시 돌려 통과) |
| 같은 설정의 `lane-host` · `lane-up` (있던 시험) | 11 통과 |
| `cd sim && npm run test:unit` | 771 통과 · 실패 0 (바닥 값 766 → 771) |
| `sim-charter-check.sh --mode report` | 36 (main 과 같음) |

webkit 에서 다시 돌린 1개는 첫 시험이 새 창을 여는 단계에서 30초 멈춘 것이다. 설정 파일에 이미 적혀 있는 증상과 같다.

## 고른 것
- **놓으면 "끼우기" 대신 "맞바꾸기"**: 원문이 "자리가 바뀐다" 이고, 다른 칸들이 밀리지 않는다. [←] [→] 도 옆 칸과 맞바꾼다.
- **옮길 때 화면 요소를 떼지 않고 보이는 차례(CSS order)만 바꾼다**: 떼었다 붙이면 안의 앱이 처음부터 다시 뜬다. 대신 Tab 키 차례와 타임라인의 줄 차례는 설정 순서 그대로다.
- **손가락으로는 끌지 않고 단추로 옮긴다**: 머리줄을 미는 동작은 화면 스크롤에 쓴다.
- 칸이 넷 이상이면 본문 폭 1440 제한을 풀고, 설정의 `frameDefault` 높이를 420 으로 자르지 않는다. 꺼진 칸도 자리를 차지하므로 수에 넣는다.

## 남은 것 · 다음 일감으로
- 타임라인이 칸 다섯에서 높이 610 을 차지한다 → 계획서의 3b.
- 폰 폭(390)에서 타임라인 머리의 단추 줄이 197 넘친다. 칸이 하나여도 같고, 이 일감의 파일 밖이다.
- 진짜 앱 다섯 칸으로는 **미검증**이다(설정이 아직 없다). 가짜 화면 넷 + 대화 칸 하나로 봤다.
- 크기 손잡이는 지금도 마우스와 Enter(키우기)만 된다. 손가락으로는 크기를 못 바꾼다.

## 범용 5항
1. intake `app`: 건드리지 않음.
2. 레인 수 무관: 시험이 칸 1 · 2 · 3 · 5 개 설정의 모든 칸을 돈다.
3. `whereOf`: 칸 다섯 예시를 더함.
4. 단계 사진: 건드리지 않음. 새 함수 이름에 pos · cd · iframe 없음.
5. 앱 이름 · 경로: 새로 는 것 0. 시험의 칸 이름은 설정에서 읽는다.


## 이연 순증감
- 새로 미룬 것 2 (폰 폭 타임라인 머리 넘침 · 손가락 크기 조절) − 끝낸 미룬 것 0 = **+2**
- 3b(얇은 타임라인)와 진짜 앱 다섯 칸 확인은 계획서에 이미 있는 일감이라 세지 않았다.

## 리뷰가 볼 것
- 첫 전체 실행의 1개 실패(`flow.e2e.spec.mjs:370`)는 main 과 나란히 비교하지 않았다. 103개는 변수 이름 하나(`over` → `spot`)를 바꾸기 직전 코드로 시작했고, 재실행 3번은 head 코드다.
- `.github/workflows/sim-unit-floor.txt` 는 열린 #385 · #387 · #355 도 고친다. 머지 때 숫자가 부딪힐 수 있다.
- 주인 파일 셋 밖에는 시험 파일 · 바닥 값 · 사진만 더했다.
- push 는 중간 1번 · 이름 고침 1번, 모두 2번.
