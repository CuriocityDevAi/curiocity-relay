M2-1219-KE · fork #377 APPROVE · blocker 0 nit 0 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head d645d9736502ba03e6b388be20893abe47a9a38e

**쉬운 말 결론**
1. 됩니다. 폰 너비 넷(360 · 375 · 390 · 430)에서 짧은 이름도 긴 이름도 손님 번호 끝 네 자리가 다 보입니다. 넘치면 이름이 `…` 로 줄어듭니다.
2. 나머지는 전과 같습니다. 태블릿 모습 · 디자인 · 5초 · 미리보기가 그대로이고, 꺼져 있으면 문의를 묻는 부름이 0 입니다.
3. 머지해도 됩니다. 막는 것은 없고, Kyu 가 머지 단추를 누르면 됩니다.

## Kyu 확인 (POS)
- 사진 둘을 보고 괜찮으면 fork PR #377 의 머지 단추를 눌러 주세요.
  - [태블릿 744](https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/blob/d645d9736502ba03e6b388be20893abe47a9a38e/docs/M1-1219-KE/taken-744.png) (`docs/M1-1219-KE/taken-744.png`)
  - [좁은 화면 390 · 긴 이름](https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/blob/d645d9736502ba03e6b388be20893abe47a9a38e/docs/M1-1219-KE/taken-390-long.png) (`docs/M1-1219-KE/taken-390-long.png`)
- 너비 375 이하에서는 둘째 줄의 앞 글도 `customer en… 4821` 처럼 줄어듭니다. 번호는 다 보입니다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/377#pullrequestreview-6585173966 (`agilo-medusa-pos-fork/pull/377` 확인함)
- 승인 단추 대신 COMMENT 로 올렸습니다. 첫 줄은 `판정: APPROVE` 입니다.
- head 는 시작할 때와 올리기 직전에 확인했고, 발부의 sha 와 같습니다.

## 막는 것 다섯
| 항목 | 결과 |
| --- | --- |
| ① 네 너비 × 두 이름 | 8/8 보임. 599 · 600 · 744 · 1194 와 60글자 이름까지 더한 24칸도 모두 보임 |
| ② 넘칠 때 | 이름이 `…` 로 줄어듦. 360 은 `Maria …`, 390 은 `Maria Mag…`, 430 은 `Maria Magdalen…` |
| ③ 태블릿 | 600 이상의 코드는 지난 head 와 같음. 긴 이름의 600 · 744 사진은 지난 head 의 사진과 파일이 똑같음 |
| ④ 디자인 · 5초 · 미리보기 · 꺼짐일 때 부름 0 | 그대로. 이를 재는 걷기가 통과 |
| ⑤ 사진 둘 | 위 "Kyu 확인" |

## 실측
| 명령 | 결과 |
| --- | --- |
| `npx expo export -p web` | 종료 0 |
| 직접 만든 탐침 (커밋 안 함) | 종료 0 · 24/24 |
| `npx playwright test m1-1219-kb-real-doors` | 종료 0 · 19/19 |
| `npx playwright test m0-1219-ja` · `m1-1219-jv` | 종료 0 · 29/29 · 17/17 |
| `npx vitest run` 방송 시험 4파일 (포크 1) | 종료 0 · 92/92 |
| `npx tsc --noEmit` | 종료 2 · 오류 15, 방송 · 설정 파일 0. PR 본문이 적은 기존 15 와 같은 수 |
| `npx eslint` 바뀐 파일 | 종료 0 · 오류 0 · 경고 1 |

- CI(같은 head)는 돌아간 검사에 실패가 없습니다. `heavy-cloud` 는 건너뜀, `sim-replay` 는 중립(NEUTRAL)입니다.
- 🔴 "시험은 한 번에 하나만" 과 다르게 한 것: 걷기 3묶음(워커 하나씩)과 단위 시험 · 타입 · lint 를 **같이** 돌렸습니다. 부하는 시작 3.23, 끝 4.87 이었습니다(1분 평균 · 코어 8).
- `check:pr` 는 발부 안에서 "돌려라" 와 "돌리지 않는다" 가 엇갈려 돌리지 않았습니다. 관련 시험 · 타입 · lint 로 대신했습니다.
- 진짜 AI · 결제 · 메시지 · 바깥 호출 0(가짜 서버). 상시 설계심은 안 건드렸습니다.

## 미검증
실제 폰 · iPad · 안드로이드 · 진짜 주문 서버 · 너비 360 미만 · 시스템 글자 크기를 키운 경우 · `check:pr` 전체.

범용 5항: 해당 없음 5. POS 앱만 고친 PR 이고 intake · 레인 · `sim/**` · 템플릿을 건드리지 않습니다.

이연 순증감: **0** (새로 미룬 것 0 · 끝낸 것 0)

코드 수정 · push · 머지 없음. 시험용 worktree 와 내가 켠 시험 서버는 치웠습니다.
