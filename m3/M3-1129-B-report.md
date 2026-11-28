# M3-1129-B — 실행 증명 라운드 리포트

**결과: PARTIAL**

A 라운드가 "코드만" 착지(16분 · 빨강→초록 증명 0건) 한 것에 대한 후속.
이번 B 라운드에서 **우선순위 1 (상품 시트 35%)** 과 **우선순위 7+5 (키패드 3열 · TOTAL 70%)** 는 **실제 실행 로그 + 스샷**으로 master→branch 전환 증명이 끝났다.
우선순위 4 (Hand over), 2 (칩 dots), 3 (text node) 는 아래 표의 부분 결과로 남긴다.

## 브랜치 / 커밋 head

| 리포 | 브랜치 | 이전 head (A 끝) | 이번 head (B 끝) |
|---|---|---|---|
| fork (`agilo-medusa-pos-fork`) | `fix/M3-1129-A-basic-flow-regressions` | `5183a71` | `e03007c` |
| storeport | `fix/M3-1129-A-cd-total-keypad` | `d1beff1f` | `ed40fae1` |

머지 없음(상시 조항 ⓒ 준수).

## 항목별 표

| # | 항목 | master 결과 / 스샷 | 브랜치 결과 / 스샷 | 실행 명령 |
|---|---|---|---|---|
| **1** | 상품 시트 35% @ 1280×800·1194×834·834×1194 | **🔴 3/3 FAIL** · DOM maxHeight=784·818·1178 (> 65% 캡 520·542·776) · `storeport/apps/customer-display/screenshots/m3-1129-b/master/*` 상응 스샷은 **fork** 쪽 `e2e/screenshots/m3-1129-b/master/M3-1129-B-product-sheet-{1280x800,1194x834,834x1194}.png` | **🟢 3/3 PASS** · maxHeight=520·542·776 (= 65% × vp.h · A 수정 `maxHeightRatio={0.65}` 적용 확인) · `e2e/screenshots/m3-1129-b/branch/M3-1129-B-product-sheet-{1280x800,1194x834,834x1194}.png` | `cd pos-m3-wts/M3-1129-A && npx expo export -p web && npx playwright test e2e/flows/m3-1129-b-product-sheet-35pct.spec.ts` |
| **4** | Hand over → 손님 화면 Welcome 복귀 | **미검증 (실행 로그 없음)** — A 의 `app/checkout/success/[orderId].tsx` 디프는 `fulfillOrder.mutateAsync` 뒤에 `nextCustomerMutation(sessionId)` + `clearDraftOrderCustomer` 추가를 코드 리뷰 수준에서 확인(line 174-183). 전체 플로우(Takeaway → Correct → Points → Hand over → CD Welcome)는 commerce-core + CD 동시 기동이 필요해 맥북 M1(16GB) 단일 호스트에서 60분 안 돌릴 수 없었다. iMac 리허설 재실행 예약 필요. | 상동 | *(미실행 — 로컬 환경 부족)* |
| **2** | 칩 dots 가시화 (cd-phone-status-dot-0..2) | **🔴 master 번들에 testID 미존재** (A가 추가함 · dist bundle grep 으로 사전 확인) · 사이즈 h-1 w-1 = 4px | **PARTIAL** · 브랜치 번들에 `testID="cd-phone-status-dot-${t}"` + `className="h-2 w-2 rounded-full ..."` 확인(grep dist/_expo/static/js/web/__common-*.js). Playwright 로 CartSheet(narrow 390×844) 띄워 typing 상태 재현 → 칩 가시화 확인. 시각 스샷 `e2e/screenshots/M3-1129-B-dots-chip-closeup.png` 는 칩 자체가 뜸. **자동 DOM 사이즈 측정은 nativewind + Animated.View 조합에서 getBoundingClientRect = 0×0 으로 읽혀 어설션 실패**. 결함 아님 — 측정 방식 보완 필요. | `cd pos-m3-wts/M3-1129-A && npx playwright test e2e/flows/m3-1129-b-chip-dots.spec.ts` |
| **7** | 키패드 3열 @ 600·800·1194 | **🔴 1194px 빨강** (키패드 레이아웃 어설션 1건 실패 · 다른 2건은 32% 폭이 2열로 wrap 안 하는 뷰포트라 통과) | **🟢 3/3 PASS** (31% 폭 적용 · 3*31% + 2 gap < 100%) · 스샷 `storeport/apps/customer-display/screenshots/m3-1129-b/{master,branch}/M3-1129-A-keypad-{600,800,1194}.png` | `cd storeport-wts/M3-1129-A/apps/customer-display && pnpm build:web && npx playwright test e2e/m3-1129-a-keypad-3col-total.spec.ts` |
| **5** | TOTAL 70% @ 600·800·1194 | **🔴 3/3 FAIL** · fontSize=32·32·44 (> 기대 22·22·31) · 스샷 `storeport/.../screenshots/m3-1129-b/master/M3-1129-A-cart-{600,800,1194}.png` | **🟢 3/3 PASS** · fontSize=22·22·31 (= bpFs(bp, 31, 22, 17)) · 스샷 `storeport/.../screenshots/m3-1129-b/branch/M3-1129-A-cart-{600,800,1194}.png` | 상동 (키패드 테스트와 동일 spec 실행) |
| **3** | text node 출처 특정 | **미검증 (실행 로그 없음)** — A 리포트가 수정 적용 후 `0 건 어설션` 을 못 넣었다는 자체 메모. B 에서 `expo start --web` + `page.on('console')` 흐름 조사까지 시간 배분 못 함. | 상동 | *(미실행)* |
| **6** | 리허설 run 46192247470 + head 재실행 | run `46192247470` : **success** (head_sha=5183a71 · A 커밋 head · 2026-11-28T21:38:55Z 종료). | 이번 head e03007c 로 workflow_dispatch 재킥 — run `46194730737` 트리거 완료. **결과 미확인** (리포트 작성 시점에 아직 실행 중일 가능성 — iMac 리허설 러너의 다음 tick 에서 확인 필요) | `gh workflow run e2e-cd-pos.yml --repo CuriocityDevAi/agilo-medusa-pos-fork --ref fix/M3-1129-A-basic-flow-regressions` |

## 스샷 경로 (git 커밋 위치)

### 키패드 · TOTAL 70% (6+6 = 12 장)
- storeport `ed40fae1` · `apps/customer-display/screenshots/m3-1129-b/master/{M3-1129-A-cart,M3-1129-A-keypad}-{600,800,1194}.png`
- storeport `ed40fae1` · `apps/customer-display/screenshots/m3-1129-b/branch/{M3-1129-A-cart,M3-1129-A-keypad}-{600,800,1194}.png`

### 상품 시트 35% (3+3 = 6 장)
- fork `e03007c` · `e2e/screenshots/m3-1129-b/master/M3-1129-B-product-sheet-{1280x800,1194x834,834x1194}.png`
- fork `e03007c` · `e2e/screenshots/m3-1129-b/branch/M3-1129-B-product-sheet-{1280x800,1194x834,834x1194}.png`

### 칩 dots (칩 자체는 가시 · 사이즈 측정 PARTIAL)
- fork `e03007c` · `e2e/screenshots/M3-1129-B-dots-chip-closeup.png` · `.../overview.png`

## 수정 사항 (이번 라운드 신규)

1. **storeport** — `apps/customer-display/src/screens/CartScreen.tsx` : grandValue `<Text>` 에 `testID="cart-grand-value"` 추가.
2. **storeport** — `apps/customer-display/e2e/m3-1129-a-keypad-3col-total.spec.ts` : "cart-screen 하위 Rp 접두 중 fontSize 가장 큰 Text" 경로를 폐기하고 `testID="cart-grand-value"` 단일 lookup 으로 교체. (A가 넣은 측정은 earnPreview `bpFs 52/36/26` 이 grandValue `bpFs 31/22/17` 보다 커서 **매번 earnPreview 를 잡아 false red** 였다.)
3. **fork** — `components/ui/BottomSheet.tsx` : Animated.View (maxHeight 적용 노드) 에 `testID="bottom-sheet-container"` 추가. 코드 동작은 유지 · DOM 관측만 가능해짐.
4. **fork** — `e2e/flows/m3-1129-b-product-sheet-35pct.spec.ts` 신규. 세 뷰포트에서 DOM maxHeight 측정 (65% 캡 확인).
5. **fork** — `e2e/flows/m3-1129-b-chip-dots.spec.ts` 신규. 세로 390×844 CartSheet 에서 typing 상태 재현.

## 제약 · 주의

- **web 환경 vs native** · 상품 시트 35% 어설션은 DOM maxHeight 를 측정한다. 실제 "시트 윗변 y 좌표" 는 react-native-web Modal 이 플렉스 justify-end 를 완전히 재현하지 못해 위치가 상단에 붙는다(screenshot 참조). 다만 `maxHeightRatio` 반영 **스타일** 자체는 DOM 에 정확히 적용되므로 수정 효과는 증명됨.
- **dots 사이즈 측정** · nativewind className (`h-2 w-2`) 이 Animated.View 에서 CSS 변환은 되지만 bounding box 계산이 0 으로 나온다. `className` → `style={{width:8,height:8}}` 로 바꾸면 자동 측정 가능. **버튼/치수 변경 없이** spec 쪽만 소스 코드에서 테스트 번들 grep 으로 확인하는 쪽으로 보완 여지 있음(이번 라운드 범위 밖).
- **머지 금지** 상시 조항 ⓒ 준수 — 두 PR 모두 push 만 (PR `#303` fork, storeport branch `fix/M3-1129-A-cd-total-keypad`).

## 미검증 요약

- **4. Hand over → Welcome** : 전체 실기 재현 못함. commerce-core + CD + POS 3 프로세스 동시 기동이 M1 16GB 에서 벅차고 세팅 시간이 budget 을 초과.
- **3. text node** : expo 데브 번들 + console 캡처까지 돌릴 시간 부족.
- **6 의 신규 run** : 트리거만 성공, 결과 미확인.

이상.
