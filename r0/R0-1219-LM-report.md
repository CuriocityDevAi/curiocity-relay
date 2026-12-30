R0-1219-LM · storeport #1014 APPROVE · blocker 0 nit 4 · 본 head 1bdc7accd44dff7bb2f91d3ece40a2a935cae485

## 쉬운 말 결론

1. 정말 된다: 안내서의 걸음 · 설정 이름 · 서버가 찍는 글이 코드와 맞고, 끄는 법도 맞다. 진짜 Resend · Railway 화면으로 끝까지 따라 해 본 것은 아니다.
2. 안전하다: 켠 것은 없고 진짜 열쇠 · 주소도 적혀 있지 않다. 손님에게 달라지는 것은 개인정보 안내문의 Resend 한 줄이고, 네 언어 모두 화면에 나온다.
3. 머지해도 된다. 다만 `docs/feature-map.yaml` 한 곳이 지금 바탕과 부딪히니 두 줄을 다 남겨 합친다.

Kyu 확인 항목: Wing — 개인정보 안내문(`/privacy`)의 "누구에게 전하나요" 끝에 있는 Resend 줄.

## 먼저 알 것

- 🔴 머지해도 메일은 아직 켜면 안 된다. 안내서의 "켜기 전에 꼭"이 아직 차지 않았다.
  - 고친 코드가 아직 `main` 에 없고, #1015 는 열려 있다.
  - 안내문에 "초안" 표시가 남아 있다. Kyu 가 날짜 · 보관 기간 · 지우는 법을 정해야 없어진다.
  - 진짜 Wing 이 7월의 옛 판이라고 M2 가 적었다. 이번 리뷰에서는 진짜 서버를 열어 보지 않았다(미검증).
- #1015 와도 `docs/feature-map.yaml` 이 부딪힌다.

## PR 리뷰 주소

https://github.com/CuriocityDevAi/storeport/pull/1014#pullrequestreview-6553733421

- `CuriocityDevAi/storeport` #1014 가 맞는 것을 올리기 전과 뒤에 확인했다. COMMENT 리뷰이고 본문 첫 줄이 `판정: APPROVE` 다.

## nit

1. "잘 안 될 때"의 `resend 422` 줄에 `400` 도 함께 적으면 좋다. Resend 설명서에는 칸의 값이 틀렸을 때가 400 으로도 적혀 있다.
2. 시험용 가짜 메일함의 주소는 Wing 이 아니라 주문 서버 쪽이다. 일감 4 가 끝날 때 맞춘다. 안내서에 "아직 안 된다"고 적혀 있어 지금은 막히지 않는다.
3. #1015 가 들어간 뒤 새 설정 `MAIL_DAILY_RESERVED` 와 관련된 세 곳을 맞춘다.
4. "초안" 표시를 없애려면 무엇을 정해야 하는지 한 마디 있으면 좋다.

## 돌린 것

따로 만든 storeport worktree 에서 돌렸고, 끝난 뒤 그 폴더를 지웠다.

| 명령 | 종료 | 합계 |
| --- | --- | --- |
| `node --test`(wing 의 privacy · i18n · gate · forgot) | 0 | 28 통과 · 실패 0 |
| `jest src/lib/mail src/modules/notification_resend`(commerce-core) | 0 | 37 통과 · 실패 0 |
| `tsc --noEmit`(wing) | 0 | 오류 0 |
| `next lint --dir src/wing/privacy` | 0 | 경고 · 오류 0 |
| Playwright `/privacy` 네 언어(Chromium · 폭 390) | 0 | 넷 다 200 · 새 줄 보임 · 가로 넘침 0 |
| 안내서의 지어낸 값을 `readMailSettings` 에 넣기 | - | 3번 걸음 = `MAIL_ON` 만 빠짐 · 4번 = 켜짐 |
| 안내서의 확인 줄을 `main` · 바탕 · #1015 에서 | - | 있고 없음이 모두 맞음 |
| 진짜 값 · 도메인 · 메일 주소 찾기 | - | 지어낸 넷뿐 |

- `tsc` 는 처음에 종료 2 였다. 내가 패키지를 일부만 설치한 탓이고, 다 설치한 뒤 0 이다. 화면도 그 뒤에 다시 봤다.
- 화면 시험은 주문 서버 없이 했다. 안내문은 주문 서버를 부르지 않는다.
- 진짜 AI · 결제 · 메시지 · 메일 0. 시험 밖에서는 Resend 의 공개 설명서를 읽었다.
- 내가 켠 시험 서버는 껐다. 코드 수정 · 커밋 · push 없음.

미검증: Resend · Railway 의 진짜 화면 · 안내서를 진짜로 끝까지 따라 하기 · 인도네시아어와 일본어를 그 말을 쓰는 사람이 읽기 · 전체 CI(바탕이 `main` 이 아니라 돌지 않는다) · `check:pr`(발부문대로 안 돌림).

이연 순증감: **+3** (새로 미룬 것 3 = nit 1 · 2 · 4 / 끝낸 것 0. nit 3 은 M2 가 이미 미뤄 둔 일이라 세지 않았다)
