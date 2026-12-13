R0-1213-X · fork #357 · APPROVE · blocker 0 · nit 2

판정 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/357#issuecomment-7665409141 · 본 커밋 `506856c`(= PR head)

## 쉬운 말 결론
1. 화면과 동작은 안 바뀌었다. 고치기 전과 후를 나란히 띄워 손님 찾기 · 붙이기 · 떼기 · 추가를 걸었고 보이는 것, 누르는 순서, 읽히는 글이 같았다.
2. 손님 번호는 이름표에도, 화면 뒤의 속성에도, 로그에도 새지 않는다. 이름표에 든 손님 id 는 서버가 따로 만드는 값이다.
3. 이 PR 은 지금 머지해도 된다. 대신 설계심 재생기(relay #268)는 새 이름표를 알아보게 고친 뒤에 머지해야 한다. 안 그러면 손님 찾기 길의 승인이 거절된다.

## testid 밖의 변경
| 자리 | 변경 | 영향 |
|---|---|---|
| `components/SearchInput.tsx` | 선택 속성 `testID` 추가 | 안 주면 전과 같음 |
| `components/ui/Dialog.tsx` | 선택 속성 `closeTestID` 추가 | 안 주면 전과 같음. "Close dialog" 라벨 그대로 |
| `components/cart/CartPanel.tsx` FlashList | `@ts-expect-error` 주석 1줄 | 실행에 영향 없음 |
| `TextField` 2개 · 장바구니 `Text` 몇 개 | 줄바꿈만 | 없음 |

새로 감싼 요소, 스타일 · 순서 · 조건 · 접근성 라벨 변경은 없다.

## 나란히 걷기 (master `33dab4a` ↔ PR `506856c`)
웹 빌드 2개를 로컬 서버로 띄웠다. API 는 전부 가짜 응답이고 외부 접속은 막았다.

| 본 것 | 결과 |
|---|---|
| 8장면의 요소 · 속성(testid 제외) · 글자 · 위치 | 같음. body 끝의 빈 div 개수만 다른데, master 끼리 비교해도 달라진다 |
| 낭독 내용(aria 구조) | 8장면 모두 같음 |
| Tab 포커스 순서(찾기 · 추가 화면 각 14번) | 같음 |
| 서버로 보낸 요청(붙이기 · 떼기 · 만들기 · 붙이기) | 같음 |
| 사진 8쌍 | 7쌍은 바이트까지 같음. 마지막 장면 1쌍은 첫 실행에서 다름 |

다른 1쌍은 순서를 바꿔 다시 돌리니 8쌍 모두 같았다. master 끼리 비교했을 때도 같은 장면이 달랐다. 그래서 PR 탓이 아니라 실행마다 생기는 흔들림으로 본다. 어느 점이 달랐는지는 재지 못했다(이 맥에 이미지 비교 도구 없음).

사진(임시 폴더라 나중에 지워질 수 있음):
- 손님 찾기: `/private/tmp/claude-501/s/760020580968/scratchpad/shots/master-2-lookup.png` ↔ `/private/tmp/claude-501/s/760020580968/scratchpad/shots/pr-2-lookup.png`
- 새 손님이 붙은 장바구니(첫 실행에서 달랐던 쌍): `/private/tmp/claude-501/s/760020580968/scratchpad/shots/master-8-new-attached.png` ↔ `/private/tmp/claude-501/s/760020580968/scratchpad/shots/pr-8-new-attached.png`

## 번호 검색 결과
- 가짜 번호 3개의 숫자열을 8장면의 DOM 전체(모든 속성 · 모든 글자)와 콘솔에서 찾았다. 속성 0건 · 콘솔 0건.
- 글자로는 1곳: 추가 화면에서 방금 친 번호가 보이는 칸. master 에도 똑같이 있고, 그 칸과 바깥 요소에 testid 가 없다.
- `cart-customer_<id>` · `customer-row_<id>` 의 id 는 서버(Medusa customer 모델)가 `cus` 머리글로 만드는 값이다. 번호나 이름에서 만들지 않는다.
- 이름이 같은 손님 2명의 줄 testid 는 서로 다르다. 겹치는 새 testid 는 없고, 이름 꼴은 기존 규칙(`화면-자리` · `자리_<id>`)과 맞는다.
- 전부터 있던 것: 장바구니는 +62 번호만 가린다. 이메일이 없는 외국 번호 손님은 번호가 그대로 보인다. 이 PR 이 만든 문제는 아니다.

## 시험
| 명령 | 결과 |
|---|---|
| `npx expo export -p web` (master · PR) | 종료 0 · 0 |
| `npx playwright test` 새 e2e 2 + flow 10 3 (PW_PORT=4397) | 종료 0 · 5 passed |
| `npx vitest run` | 종료 0 · 110 파일 · 1477 passed |
| `node scripts/m3-1105-ap-assertions.mjs` | PASS |
| `npx tsc --noEmit` | 손댄 파일 오류 0 (기존 오류 15) |

**잘못된 코드에서 실제로 빨강이 되는지**(빌드 결과물만 바꿔서 확인 · 소스는 안 건드림)

| 망가뜨린 것 | 새 e2e |
|---|---|
| 이름표 없음(master 빌드) | 2 failed |
| 손님 줄의 접근성 라벨에 번호를 넣음 | 2 failed |
| 줄 이름표에 id 대신 이름을 씀 | 1 failed · 1 passed(추가 화면 시험은 이 줄을 안 봄) |

- 새 e2e 는 testid 로만 걷는다. flow 10 은 누르는 자리를 testid 로 바꿨고, 결과 확인 일부는 글자로 본다.
- ci-summary 의 커밋 `506856c` = head · 전부 초록(heavy-cloud 는 건너뜀).
- 로컬 병합 계산: master · #355 · #356 과 충돌 없음. #355 · #356 과 겹치는 파일 없음.

## 머지 순서
허브의 주의가 **맞다**. #268 현재 head(`ba9e81a`)의 `sim/core/replay/material.mjs:104` 는 이름표가 없는 줄만 시험 손님으로 친다. 이 함수를 직접 돌려 보니 이름표가 없으면 `pick=true`, `customer-row_…` 이면 `false` 였다. 잘못된 초록이 아니라 거절 쪽으로 틀린다.

- **#357 은 먼저 머지해도 된다.** 지금 relay main 은 손님 찾기 길을 이름표와 상관없이 전부 거절하므로 더 나빠지지 않는다.
- **#268 은 M3-1213-I 3번(이름표가 있으면 이름표로, 없으면 지금처럼)이 들어간 뒤에 머지한다.**

## nit (머지를 막지 않음)
1. 새 e2e 의 콘솔 검사는 `+62…` 전체 꼴만 본다. 번호를 직접 치는 둘째 시험에는 콘솔 검사가 없다. 이번 리뷰에서 따로 본 결과는 0건이다.
2. 새 e2e 는 CI 에서 돌지 않는다(M3 가 이미 알림). 나중에 이름표가 빠져도 CI 는 초록이라, "실패는 실패로"를 지키려면 `e2e/flows` 를 CI 에 넣는 일감이 필요하다.

## 미검증
- iPad 실기기 · iOS 시뮬레이터(VoiceOver 포함). 웹 빌드로만 봤다
- 주문 칩에서 들어오는 손님 연결 길(`orderId` 가 있는 찾기 화면)
- 설계심 재생기를 이 커밋으로 끝까지 돌리기. 손님 줄을 알아보는 함수만 돌렸다
- 실서버로 손님 만들기. 가짜 응답으로만 걸었다
- M3 가 적은 전체 `e2e/flows` 실패 78건의 원인. 다시 돌리지 않았다

## 이연 순증감
0 = 새로 미룬 것 0 − 끝낸 것 0 (nit 2 의 CI 공백은 M3-1213-H 가 이미 센 것)
