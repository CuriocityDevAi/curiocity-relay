M1-1213-U · 완료 — fork #360 의 `assertions` 원인을 고치고 master(#359)를 합쳐 push 했다. CI 는 시작만 확인(결과 미확인) · 머지 안 함.

**쉬운 말 결론**
- 검사를 막던 파일(`CartSheet.tsx`)을 허용 목록에 한 줄 넣었고, 로컬에서 그 검사는 초록입니다.
- master 를 합칠 때 충돌은 없었고 `That's me` 버튼 코드는 승인받은 그대로입니다. CI 가 초록이면 머지할 수 있습니다.
- 실기 확인은 iPad 로 하세요. 폭 430 이하(폰)에서는 장바구니 시트의 닫기(X)와 버튼이 잘립니다(리뷰어 nit · 이번에 안 고침).

## 상태
- 새 head: `1a0a7b06a65292242f259982a69a68a73eacd1ad`
- `gh pr view 360 --json mergeable,mergeStateStatus` → `{"mergeable":"MERGEABLE","mergeStateStatus":"BLOCKED"}` (push 직후 · `gh pr checks 360` 은 `route` pending)
- PR 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/360#issuecomment-7669702848
- PR 본문의 `check:pr` 요약 블록은 이번 결과(PASS=5)와 같아 그대로 뒀다.

## 1번 선택
- 선택지: (A) `libMountFiles` 에 `CartSheet.tsx` 추가 · (B) 공용 알림 자리에 마운트 컴포넌트를 만들어 경유.
- 채택: A.
- 이유: 규칙이 모으려는 것은 `Toast.show` 호출이고 Modal 안 마운트는 스크립트가 허용하는 경우(`BottomSheet.tsx` 와 같음). B 는 순환 import 가 생기고 5줄 안팎을 넘는다. 단, 예외가 파일 단위라 `CartSheet.tsx` 의 `Toast.show` 는 앞으로 이 검사가 못 잡는다(지금 0건).

## 충돌
- 푼 자리 없음. `git merge origin/master`(`695c795`) 자동 병합 · rebase 안 함.

## 버튼 동작 변경 0
`git diff --name-only 86f598a HEAD`:
- 내 수정: `scripts/m3-1105-ab-assertions.mjs` (1줄)
- #359 에서 온 것: `__tests__/m3-1213-j-order-number.test.ts` · `api/hooks/draft-orders.tsx` · `app/orders/[orderId].tsx` · `components/orders/VoidRefundSheet.tsx` · `e2e/flows/m0-1213-t-order-number-rest.spec.ts` · `scripts/m2-1124-n-order-number-display-playwright.mjs`

## 로컬 시험 (병합 뒤)
| 명령 | 결과 |
|---|---|
| `node scripts/m3-1105-ab-assertions.mjs` | exit 0 |
| `node scripts/run-all.mjs assertions` | exit 1 · 48개 중 47 PASS · 1 FAIL (`m0-1103-c` — 이 맥에 `magick` 없음. CI 결과는 미확인) |
| `npx vitest run m1-1213-t m3-1213-j-order` | 36 / 36 |
| `npx playwright test --config e2e/cd-pos/playwright.config.ts m1-1213-t` | exit 0 · 3 / 3 (서버 `92a06c4` · 임시 DB · 9014/8114/4514) |
| `PW_PORT=4515 npx playwright test --config playwright.config.ts m0-1213-t-order-number-rest` (#359) | exit 0 · 5 / 5 |
| `npm run check:pr` | exit 0 · PASS=5 FAIL=0 · 단위 1559 통과 (예상 실패 6 · todo 3) |

로그: `/private/tmp/claude-501/s/664139244280/scratchpad/` 의 `assert.log` · `e2e-t.log` · `e2e-359.log` · `checkpr.log` (임시 폴더라 지워질 수 있음).
시험 서버는 껐고 임시 DB `test_meros_m1u` 는 지웠다. 개발/운영 DB · 8093~8098 은 쓰지 않았다.

## nit
1. 초록 칩에 `+Rp` 적립 표시 없음 → 다음 일감 (승인된 화면을 바꾸지 않음).
2. 폭 430 이하에서 X·버튼 잘림 → 다음 일감 (M1-1213-T 가 이미 미룬 "폭 768 미만 배치"에 포함).

## 다음 일감
- `npm run check:pr` 에 `scripts/*-assertions.mjs` 검사가 빠져 있다.

## 미검증
- CI 결과 · 실제 iPad · storeport 최신 main(`3129722`)으로의 e2e · 나머지 e2e 전체 로컬 실행.

## 이연 순증감
+2 (새로 미룬 것 2: nit 1 · `check:pr` 검사 누락 / 끝낸 것 0. nit 2 는 이미 센 항목)
