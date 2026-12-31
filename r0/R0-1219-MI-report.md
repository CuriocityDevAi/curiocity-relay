R0-1219-MI · storeport #1054 APPROVE · blocker 0 nit 3 · 본 head d825b9f296eb3a27e4e39f8331737c0765334ff3

## 쉬운 말 결론
1. 정말 된다. 돈 낸 뒤 저장한 그림을 네 언어로 열어 봤고, "그림에 취소 코드가 들어 있습니다. 다른 사람에게 보내지 마세요."가 화면과 그림에 잘리지 않고 나온다.
2. 전과 같다. 주문 번호 · 픽업 때 · 금액은 가려지지 않고, 목록에서 바로 담기와 주문 취소도 된다. 먼저 쌓인 것들과 합쳐도 화면은 잘 돈다.
3. 머지해도 된다. 단, CI 의 무거운 검사 셋이 아직 기다리는 중이라 초록이 된 뒤에 한다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/1054#pullrequestreview-6577482118 (올린 뒤 `storeport/pull/1054` 인지 확인함 · 같은 계정이라 COMMENT · 첫 줄 `판정: APPROVE`)
- head 는 일감에 적힌 것과 같다. 시작할 때와 올리기 직전에 확인했다. 가지 이름은 일감의 `M1-1219-JH` 가 아니라 `M1-1219-JF` 다.
- CI: `heavy-mac-cd` · `heavy-mac-pos-shard (1)(2)` 는 기다리는 중. 끝난 것은 초록 · 빨강 없음.

## 돌린 것 (G-next e6b00ac4 + #1054)
G-next 에는 #1043 · #1049 · #1051 · #1052 · #1055 가 이미 들어 있다.

| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| `ci-walks.sh quick-buy checkout-easy bag-line member-walk` | 1 | 4/4 · 3/4 · 8/8 · 2/2 |
| `ci-walks.sh checkout-easy member-cancel` (시험 한 줄을 내 폴더에서만 고침) | 0 | 4/4 · 5/5 |
| wing `pnpm test` | 0 | 493 통과 · 실패 0 |
| wing `tsc --noEmit` · `next lint` | 0 · 0 | |

- 빨강 하나는 #1054 탓이 아니다. #1055 의 시험이 #1051 이 없앤 화면 표시를 아직 찾는다. 화면은 맞고 시험만 낡았다.
- 진짜 AI · 결제 · 메시지 0. 걷기의 바깥 연결 막이에 걸린 기록도 없다. PR 가지에 push 하지 않았고, 내가 만든 작업 폴더는 지웠다.

## 오케가 할 일
- 합칠 때 G-next 와 셋이 부딪힌다: `ci-walks.config.ts` · `ci-walks.sh` · `ui/README.md`. 양쪽을 살리는 법을 리뷰에 적었다. 화면 코드는 부딪히지 않는다.
- G-next 의 `apps/wing/e2e/checkout-easy.spec.ts` 363줄에서 `login-done` 을 `my-info` 로 바꾼다. CI 는 이 걷기를 돌지 않아 저절로 드러나지 않는다.

## 미검증
- 진짜 아이폰 · 안드로이드에서 그림 저장.
- `delivery` 걷기(CI 가 돈다).

## Kyu 확인
- Wing: 결제 뒤 [주문 저장하기]로 폰에 남은 그림을 한 번 열어 본다.

이연 순증감: +1 (새로 미룬 것 1: G-next 의 낡은 시험 한 줄 − 끝낸 미룬 것 0 · nit 3 은 PR 에만)
