M2-1219-DC · relay #410 · 시험 상품 크기 값

**쉬운 말 결론**
1. 설계심의 시험 케이크 2개에 지어낸 크기를 넣었다. 상품 화면에서 "how big is the size?" 를 물으면 상담봇이 "Size: 22 cm" 처럼 바로 답한다(영어 · 인니어 · 한국어 · 일본어 확인).
2. 조각 케이크 1개는 일부러 비워 두었다. 거기서 물으면 지금처럼 사람에게 넘긴다.
3. 🔴 **폰에서는 아직 안 된다.** storeport #752(아직 열려 있음)와 이 PR 을 머지하고, Kyu 가 설계심을 다시 켜야 보인다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/410 · 커밋 `82c060257` (`git ls-remote` 로 원격 = 내 HEAD 확인)

## 상품별 값 (전부 지어낸 값)
| 상품 | 넣은 자리 | 값 | 크기를 물으면 |
|---|---|---|---|
| Custom Cake | 옵션 `Size` | Small 16 cm · Medium 20 cm · Large 24 cm | 답한다 |
| Chocolate Cake (Whole) | 메타데이터 `size` · `serves` | 22 cm · 8-10 | 답한다 (몇 명 분도) |
| Chocolate Cake (Slice) | 일부러 비움 | 없음 | 사람에게 넘긴다 |

## 건드린 파일
- `sim/apps/wing/seed/sizes.json` (새 파일 · 값)
- `sim/apps/wing/boot.json` (값을 넣는 `sizes` 단계 1개)
- `sim/verify/wing-ask.test.mjs` (시험 1개) — 일감의 [BUILD] 는 "시드 파일만" 이지만, 상시 조항의 "기계가 판정할 수 있는 항목은 시험으로" 를 따라 넣었다.

상품은 storeport 의 `seed-soopsok.ts` 가 만든다. storeport 는 고치지 않고 relay 에서 그 위에 값을 얹었다.

**선택지**
- A: 옵션 값을 `16 cm` 로 통째로 바꿈 / B: 이름을 남기고 `Large 24 cm`
- 채택: B
- 이유: 걷기 시험 4번과 storeport 시험이 `Large` 라는 이름으로 버튼을 누른다. A 면 깨진다.

값은 DB 에 바로 적는다. 상품에 붙은 옵션 값은 Medusa 2.17.2 관리 API 로 이름을 못 바꾼다(설치된 코드로 확인). 하나라도 못 찾으면 멈춘다.

## 해 본 것
이 맥이 Air 라 설계심은 켜지 않았다. 이미 구워 둔 Medusa · Wing(777bdbd)을 다른 포트(18386 ~ 18388)에 임시 DB 로 띄웠고, 끝난 뒤 모두 껐다(남은 포트 0). 진짜 AI · WhatsApp · 결제 호출 0.

| 확인 | 결과 |
|---|---|
| 새 `sizes` 단계의 명령을 boot.json 에서 그대로 꺼내 실행 | 종료 0 · Store API 에 값이 보임 |
| 같은 명령을 한 번 더(바꿀 것이 없는 상태) | 종료 1 로 멈춤(뜻한 대로) |
| #752 상담봇 코드 + 진짜 Medusa · 상품 3개 × 물음 8개 | 크기 4언어: 2개는 답 · Slice 는 사람. 몇 명 분 4언어: Whole 만 답 · 나머지는 사람 |
| `cd sim && npm run test:unit` | 종료 0 · 파일 65개 · 850개 · 문제 0건 |
| `sim-charter-check --mode report` | main 36 (M2-1219-DB 리포트의 값) · 이 가지 36 |
| PR CI | charter · dup-gate · sim-unit 초록 · sim-e2e 는 건너뜀(skipping) |

## 내기 전에
- **옵션 Size 값 바꿈이 주문 · 장바구니를 깨지 않는지**: 깨지 않는다. Wing 390px 화면에서 Small · Medium · Large 를 이름으로 골라 값(Rp 500.000 · 750.000 · 1.000.000)이 전과 같고, Large 를 담아 장바구니 → 픽업 → "가게가 확인" 안내까지 갔다. QR 은 안 뜸(걷기 4번의 기대와 같음). 가로 스크롤 0.
- **처음에 틀렸던 것**: 값을 `.sql` 파일로 두었더니 헌장 합계가 37 로 늘었다. json 으로 옮겨 36 으로 되돌렸다.
- **POS**: POS 설계심 시드와 one-shop 은 건드리지 않았다. POS 화면은 따로 켜 보지 않았다.

## 범용 5항
1. intake app 필드: 해당 없음 (intake 를 건드리지 않음)
2. 레인 수 무관: 해당 없음 (화면 코드 변경 없음)
3. whereOf 레인 3개: 해당 없음
4. 단계 사진 레인 무관: 해당 없음
5. 앱 이름 · 경로 금지: `sim/core` 와 `scripts` 변경 0 · 헌장 합계 늘지 않음

## 미검증
- 설계심 전체를 `boot.json` 으로 처음부터 켜 보기, 걷기 시험 도구로 7개 걷기 전부, Kyu 폰.
- Wing 채팅 창에서 끝까지 물어보기. 상담봇 답은 상담봇 코드에 직접 물어 확인했다.
- 옛 이름(`Large`)으로 이미 담긴 장바구니. 설계심 DB 는 켤 때마다 새로 만들어 생기지 않는다.

## Kyu 폰 확인용 질문 (상품 화면을 연 채로)
- 영어: how big is the size? / how many people does it serve?
- 인니어: ukurannya berapa kak? / untuk berapa orang?
- 한국어: 크기가 얼마예요? / 몇 명이 먹을 수 있어요?
- 일본어: 大きさはどのくらいですか？ / 何人分ですか？

## 다음 일감으로
- 새로 나온 것 없음. M2-1219-DB 의 2번(상담봇 설정 두 값을 시험 파일로 남기기)은 그대로 남아 있다.

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 1 (M2-1219-DB "다음 일감으로" 1번) = **−1**
