M1-1219-BV · storeport #702 APPROVE · blocker 0 nit 3 · 본 head 28be4bc49c8684f3d6ee97e16846ec196c3de93f

## 쉬운 말 결론
1. **정말 된다.** 재고 4 인 상품을 주문 하나로 팔았더니 Wing 이 "Sisa 4" 에서 "Sisa 3" 으로 줄었다. 0 이면 담기가 막히고, 재고를 안 세는 상품에는 숫자가 없다. POS 앱 화면에서 직접 판 것은 미검증.
2. **전과 같이 안전하다.** 빨강이던 `bag.spec.ts:85` 는 main 에서도 빨강이라 이 PR 탓이 아니다. 장바구니 픽업은 결제 칸 · 서버 값과 같다.
3. **머지해도 된다.** CI 는 `heavy-mac-pos` 까지 초록, main 과 충돌 없음. 다만 숫자는 두 매장 재고의 합이라, 고른 매장이 0 이어도 다른 매장 수가 보인다(nit 1).

**Kyu 확인**: Wing 메뉴와 상품 화면에 "남은 N"(Sisa N / N left)이 보이는지, POS 에서 하나 팔고 새로 고치면 하나 줄어드는지.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/702#pullrequestreview-6433505081 (`storeport/pull/702` 확인)
- 같은 계정이라 `--approve` 가 거절됨(exit 1) → COMMENT 리뷰, 첫 줄 `판정: APPROVE`(exit 0)

## 직접 본 것 (새 DB · 포트 9341 · 가짜 결제)
| 본 것 | 결과 |
| --- | --- |
| 옵션 둘 중 하나만 재고를 셈 | 메뉴 숫자 없음 · 세는 옵션 "Sisa 3" · 안 세는 옵션 숫자 없음 |
| 관리 주문을 만들어 확정 | 재고 4 중 1 예약 → "Sisa 3" |
| 옵션 하나만 0 | 그 옵션만 막힘 + 까닭 |
| 화면을 연 뒤 재고가 0 이 됨 → 담기 | 서버가 거절 · 장바구니 0 |
| 장바구니 픽업 · 결제 칸 · 서버 (390 · 1280) | 셋 다 PIM 3 · 2026-12-25 · 13:00-15:00 |
| 다 뜬 메뉴 (390 · 1280 · 두 언어) | "Sisa 6" / "6 left" · 가로 넘침 0 |

## nit 3
1. PIM 3 = 0 · Plaza Senayan = 4 일 때 PIM 3 을 골라도 "Sisa 4" 가 나오고 담기 단추가 켜진다. PR 본문에 밝힌 한계. 서버(commerce-core)가 매장별 수를 줘야 풀린다. **두 매장이 재고를 따로 세기 전에 할 일.**
2. 폰에서 장바구니를 열 때 "읽는 중" 그림이 옆으로 194px 넘친 채 약 0.3초 보인다(main 약 0.01초). 다 뜨면 정상. 고칠 줄은 리뷰에 적음(돌려 보지는 않음).
3. PR 의 폰 메뉴 사진 두 장은 빈 자리 채움만 찍혀 숫자가 안 보인다. 다 뜬 화면은 내가 따로 확인했다.

## 실제로 돌린 것
| 명령 | 종료 코드 · 합계 |
| --- | --- |
| PR: `playwright test bag stock-left product-pickup --workers 1` | exit 1 · 23/24 (빨강 1 = `bag.spec.ts:85` 1280) |
| main(`6f2507aa`): `playwright test bag --workers 1` | exit 0 · 8/8 |
| PR: `bag -g "키보드만으로 골라" --repeat-each 8` | exit 1 · 폰 8/8 초록 · 1280 8/8 빨강 |
| main: 같은 명령 | exit 1 · 폰 8/8 초록 · 1280 8/8 빨강 |
| PR: `pnpm test` (apps/wing) | exit 0 · 99/99 |
| main + PR 로컬 합침: `pnpm test` · `tsc --noEmit` | exit 0 · 118/118 · exit 0 |
| 직접 짠 확인(재고 · 픽업 · 폭) | exit 0 |

- `bag.spec.ts:85` 는 한 번씩만 돌렸을 때 main 초록 · PR 의 1280 빨강이었다. 되풀이하니 양쪽이 똑같아 가끔 통과하는 시험으로 판단했다. 왜 깨지는지는 찾지 않았다.
- PR 가지에 push 없음 · 코드 수정 없음. 시험 서버 · DB · 워크트리 2개는 지웠다. 결제는 가짜, 진짜 LLM · WhatsApp 을 부르는 시험은 돌리지 않았다.

이연 순증감: 새로 미룬 것 2(nit 2 · 3) − 끝낸 것 0 = **+2** (매장별 재고와 `bag.spec.ts:85` 고치기는 M2-1219-BU 가 이미 센 것)
