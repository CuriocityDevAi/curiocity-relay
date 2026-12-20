M3-1219-AR · 낱개 검사 취소 2(#667 · #669) · 맥북 #663 = 끝까지 감/53분 31초/초록 · storeport #668 · head f444b2a · 돈 표기 한 가지(28곳 · 17파일) · ,00 0번 · 걷기 4/4 · CI 대기 중(시작 전)

## 쉬운 말 결론
1. Wing 의 돈 표기는 이제 어디서나 `Rp 45.000` 하나다. 인니어 · 영어가 같고 `,00` 은 없다.
2. 섞여 보인 까닭은 기기 차이였다. 같은 코드인데 서버와 크롬은 "Rp 49.500", 애플(사파리)은 "Rp49.500,00" 으로 적었다. 걷기 시험은 크롬으로만 돌아서 못 잡았고, 이제는 사파리 표기를 흉내 내서 잡는다.
3. **#668 이 머지되고 설계심이 새 main 을 띄워야** Kyu 화면에서 바뀐다. 진짜 사파리로는 아직 걷지 못했으니, 그때 Kyu 기기로 한 번 보면 된다.

## CI 줄 (20:18 ~ 20:52 WIB)
- **맥북 #663**: `heavy-mac-pos` 를 `Youngkyus-MacBook-Pro-M1` 이 19:09:03 에 집어 20:02:34 에 끝냈다. 53분 31초, 초록.
- **맥북이 지금 돌리는 것**: main 의 `heavy-mac-pos`(run 50632137262 · 20:40 시작).

| PR | 처음 봤을 때 무거운 검사 | 한 일 |
| --- | --- | --- |
| #664 (묶음) | cd 초록 · pos 줄 섬 | 그대로 둠. 그 뒤 머지됨 |
| #665 (묶음) | cd 초록 · pos 도는 중(`heavy-imac`) | 그대로 둠. 그 뒤 머지됨 |
| #666 | 이미 취소돼 있었음 | 없음 |
| #667 | cd 도는 중(`light-imac`) · pos 줄 섬 | cd 가 초록으로 끝난 뒤 pos 취소 |
| #669 | 나중에 cd · pos 둘 다 줄 섬 | 가벼운 검사가 끝난 뒤 둘 다 취소 |
| #668 | 나중에 cd 초록 · pos 도는 중(`heavy-imac`) | 내가 취소하지 않음. 내 push 뒤 옛 검사가 취소됨 |
| main | pos 도는 중(맥북) · cd 줄 섬 | 그대로 둠 |

- `gh run cancel` 은 낱개가 아니라 그 실행 전체를 끈다. 그래서 도는 것이 없어진 뒤에만 눌렀다. 다시 돌리기(rerun)는 하지 않았다.
- #668 의 새 검사(run 50633623566)는 시작 전이다. 무거운 검사가 줄을 서면 취소할지는 오케가 정하면 된다.

## 돈을 그리는 곳
모두 `convertToLocale`(`src/lib/util/money.ts`)을 부른다. 고치기 전 표기는 어디서나 같은 규칙이었다: 서버 · 크롬이 그리면 "Rp 45.000", 사파리가 그리면 "Rp45.000,00".

| 화면 | 파일 (`apps/wing/src/`) | 곳 |
| --- | --- | --- |
| 상품 목록 · 상품 상세 | `lib/util/get-product-price.ts` | 2 |
| 장바구니 줄 | `modules/common/components/line-item-price` · `line-item-unit-price` | 4 |
| 장바구니 합계 | `modules/common/components/cart-totals` | 5 |
| 장바구니 미리보기 | `modules/layout/components/cart-dropdown` | 1 |
| 픽업 칸 (우리 것) | `wing/pickup/form.tsx` | 1 |
| QR (우리 것) | `wing/qris/panel.tsx` | 1 |
| 완료 (우리 것) | `wing/qris/done.tsx` | 1 |
| 취소 (우리 것) | `wing/cancel/form.tsx` | 1 |
| 스타터의 배송 · 할인 · 무료 배송 알림 | `modules/checkout/components/shipping` · `discount-code` · `modules/shipping/…/free-shipping-price-nudge` | 7 |
| 스타터의 주문 · 회원 화면 | `modules/order/…`(3파일) · `modules/account/…`(2파일) | 5 |
| 관리 화면의 픽업 칸 | `commerce-core/src/admin/routes/pickup/page.tsx` | 0 (돈 표기 없음) |

## 한 일
- `src/wing/money/format.mjs` 의 `rupiah()` 가 기기에 기대지 않고 직접 적는다. `money.ts` 에는 이것을 부르는 줄만 더했다. 다른 통화는 그대로다.
- `e2e/full-walk.spec.ts`: 브라우저의 통화 표기를 사파리처럼 바꿔 놓고 걷는다. 목록 · 상품 · 장바구니 · 픽업 · QR · 완료 · 취소에서 `,00` 0번과 `Rp` 뒤 한 칸을 확인한다.
- **main 합치기**: 시작할 때는 합칠 것이 없었는데, 작업 중 #664 · #665 가 머지돼 #668 과 부딪혔다. 3파일(`pickup/rules.mjs` · `rules.test.mjs` · `qris/done.tsx`)에서 우리가 더한 줄을 살려 합쳤다. 합치기 전후로 Wing 과 commerce-core 코드는 같다.
- 커밋 2개(돈 표기 `eb1b44e` · 합치기 `f444b2a`), 올라간 push 1번. 금액 · 세금 계산 · POS · workflow 는 건드리지 않았다. PR 본문에 고침 절을 넣었다.

## 돌린 증거
| 명령 | 결과 |
| --- | --- |
| `playwright test full-walk` | exit 0 · 28 통과 (걷기 4 × 화면 크기 2 포함) |
| 고침만 빼고 완료 화면 시험 | exit 1 · 2 실패 (일부러 낸 빨강 · `Rp45.000,00`) |
| 크롬 · Node 표기와 새 표기 비교 | 금액 51,095개 · 다름 0 |
| macOS 의 JavaScript 엔진(`osascript`)으로 49500 표기 | `Rp49.500,00` (원인 확인) |
| 나머지 Wing 시험 7파일 (`check:pr` 과 동시) | **exit 1 · 82 통과 · 14 실패** |
| 그중 장바구니 링크만, 시험 경로를 고친 뒤 | exit 1 · 11 통과 · 1 실패 |
| `walk` · `checkout` 의 실패한 시험만 6번씩 (`check:pr` 과 일부 겹침) | exit 1 · 10 통과 · 2 실패 |
| 남은 세 시험 8번씩 · 새 코드 (덜 붐빌 때) | exit 0 · 24 통과 |
| 같은 세 시험 8번씩 · 고침 전 코드 | exit 1 · 23 통과 · 1 실패 |
| `pnpm --filter wing test` | 57 통과 · 0 실패 |
| `npm run check:pr` (head `f444b2a`) | exit 0 · PASS 5 · FAIL 0 |

14 실패 중 12 는 내가 시험 파일을 다른 폴더에 복사해 돌리면서 불러오기 경로가 깨진 탓이다. 나머지는 가끔만 난다(이번에 고치지 않음).
- `walk.spec.ts` "결제 앞까지 걷는다": React 오류 #418. **고침 전 코드에서도 났다.** 원인은 모른다.
- `checkout.spec.ts` "큰 케이크를 담으면 QR 을 만들지 않는다": QR 이나 매장 확인 안내가 15초 안에 안 떴다. 붐빌 때만 났고, 고침 전 코드에서는 나지 않았다(그때는 덜 붐볐다).
- `cart-link.spec.ts` "영어로도 나온다": 영어를 골랐는데 15초 동안 인니어로 남았다. 한 번 났다.

로그: `/private/tmp/claude-501/s/591741481940/scratchpad/` 의 `g1` · `r1` · `o1` · `o2` · `o3` · `n1` · `b1` · `pr2`(각 `.log`). 사진: `~/projects/storeport-wts/M3-1219-AO/apps/wing/e2e/.out/ar-g1/.out/shots/`.
시험 서버는 8347–8349 · 9339 로 따로 띄웠다(8329 는 M0-1219-AW 가 쓰는 중이었다). 끝나고 끄고 시험 DB 도 지웠다. 진짜 결제 · WhatsApp · LLM 호출 0.

## 미검증
- 진짜 사파리 화면. 이 맥의 WebKit 시험 브라우저가 멈춰서 흉내로 확인했다.
- 설계심(8095)에서의 확인(머지 전).
- #668 새 head 의 CI 결과. 걷기 시험은 CI 에서 돌지 않는다.
- 합친 head 에서 걷기를 다시 돌리지는 않았다(Wing · commerce-core 코드가 같아서).

## 선택 3줄
- 선택지: A) 루피아 글자를 직접 만든다 · B) `Intl` 에 "소수 0자리" 만 더한다
- 채택: A
- 이유: 기기마다 다른 부분은 소수만이 아니라 `Rp` 뒤 한 칸도 있어서, B 로는 한 칸이 맞는다고 보장할 수 없다.

## 이연
순증감 **+1** (새로 미룬 것 1 = `walk.spec.ts` 의 React #418 원인 찾기 · 끝낸 미룬 것 0)
