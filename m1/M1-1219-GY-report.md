M1-1219-GY · relay #434 · b1cc2fb984 · 가짜 은행이 링크 QR 을 찾음

**쉬운 말 결론**
1. 대화 링크로 온 장바구니의 QR 도 이제 가짜 은행(`/sim-pay`)에 금액과 [돈 냈어요] 단추로 나온다. 시험 31개 통과 · CI 초록 · 머지는 안 했다.
2. 🔴 지금 폰에는 아직 안 보인다. 떠 있는 가짜 은행은 옛 코드라서, 머지한 뒤 상시 설계심이 새 코드로 다시 떠야 한다. Kyu 가 시험 중이라 끄거나 켜지 않았다.
3. QR 이 없을 때 "QR 을 띄운 것과 같은 폰 · 같은 브라우저에서 열어야 보입니다" 가 나온다.

**미검증**: 진짜 서버 묶음 · 폰에서 링크 → QR → [돈 냈어요] → 완료까지 이어서 눌러 보는 것. 아래 시험은 앱 서버 자리에 가짜 서버를 세운 것이다.

## 까닭 (확인함)
storeport main 의 `apps/commerce-core/src/api/linked-cart-privacy.ts` 는 링크 장바구니의 결제 자료에서 `qr_string` · `expires_at` · `amount` 만 내보낸다. 가짜 은행은 빠진 칸 `data.payment_request_id` 만 읽었다. 이 가림 함수를 그대로 돌려 얻은 답을 시험 견본으로 썼고, 옛 코드에서는 "열린 QR 이 없습니다" 가 재현됐다.

## 한 일
| 요구 | 결과 |
|---|---|
| 1 QR 글자에서 번호 읽기 | 번호 칸이 비었을 때만 설정 `bill.at.id_from{at,match}` 로 꺼낸다. 글자 모양은 `sim/apps/wing` · `one-shop` 의 설정에만 있다. 주문 대화 설계심은 wing 설정을 같이 쓴다 |
| 2 가림은 그대로 | storeport 변경 0. 모양이 다르면 없는 것으로 본다 |
| 3 "주문이 만들어졌습니다" | 나온다. `completed_at` 은 가려지지 않는다(견본으로 확인) |
| 4 까닭 한 줄 | 쿠키로 찾는 출처에만 나온다. POS 자리는 어느 폰에서 열어도 같아 안 나온다 |
| 5 시험 | 링크 장바구니 · 주문 된 뒤 · 진짜 QR 모양 세 견본 × 어댑터 둘, 코어 시험 하나 |

그 밖에: 스키마 두 벌 · CHANGELOG · `docs/plans/store-guide.md` 한 줄.

## 내기 전에
- 보통 장바구니와 POS 쪽 QR 이 안 보이게 됨 → 아니다. 둘 다 금액이 보이고 POS 알림 3가지가 그대로 간다. 보통 번호 칸을 안 읽게 바꾸면 22개 빨강.
- 진짜 QR 모양에 알림을 보냄 → 안 보낸다. 단추가 없고 억지로 눌러도 409 · 알림 0. wing 설정을 "아무 글자나" 로 바꾸면 빨강.

## 돌린 것
| 명령 | 종료 | 합계 |
|---|---|---|
| `node --test --test-concurrency=1 sim/core/fakes/__tests__/pay.test.mjs …/adapters.test.mjs` | 0 | 31 통과 |
| 같은 명령 · `pay.mjs` 되돌림 | 1 | 5 빨강 |
| 같은 명령 · 설정 되돌림 | 1 | 2 빨강 |
| `node --test sim/verify/one-shop-adapter.test.mjs` | (파이프라 못 봄) | 9 통과 · 0 실패 |
| `sim-charter-check.sh --mode report` | - | main 36 → 36 |
| `sim-schema-check.sh --mode enforce` | - | 위반 0 |
| PR CI | 초록 | sim-unit · charter · dup-gate · toy 통과 · sim-e2e 는 건너뜀 |

타입 검사 · lint: relay 에 이 파일들을 보는 설정을 찾지 못해 `node --check` 만 했다(통과).
원격 커밋 = 내 HEAD `b1cc2fb984` 확인.
사진(견본 자료로 그린 화면): 이 폴더의 `none.png` · `cart_link.png` · `cart_link_done.png`.

## 선택지
- A 코어에 글자 모양 적기 · B 설정에 한 칸 더하기 · C 주문 서버가 번호 내보내기.
- 채택 B.
- 이유: A 는 코어가 앱을 알게 되고, C 는 일감이 금지했다.

## 범용 5항
1. intake app 필드: 해당 없음(intake 안 건드림).
2. 레인 수: 해당 없음(레인 화면 변경 0).
3. whereOf: 해당 없음.
4. 단계 사진: 해당 없음.
5. 앱 이름 · 경로: 코어에 새로 늘지 않음. 헌장 합계 36 그대로.

## 다음 일감으로
- 머지 뒤 상시 설계심을 새 코드로 다시 띄우고(Kyu 폰 시험이 끝난 때) 폰에서 링크 결제를 끝까지 눌러 보기.

이연 순증감: +1 (새로 미룬 것 1 = 위의 폰 확인 · 끝낸 미룬 것 0)
