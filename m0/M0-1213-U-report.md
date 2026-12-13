M0-1213-U 완료 — fork #359 의 빨간 화면 시험을 고쳐 push 함 (로컬 9/9 통과 · CI 는 시작만 확인, 결과 미확인 · 머지 안 함)

## 쉬운 말 결론
1. #359 를 막던 것은 옛 모양을 기대하던 화면 시험 1개였고, 새 큰 제목을 보도록 고쳤습니다. 긴 주문 번호가 상세 화면에 보이는지는 계속 검사합니다(이제 제목이 번호와 정확히 같아야 통과).
2. 앱 코드는 바꾸지 않았습니다. 새 자동 검사는 돌기 시작했고, 초록 여부는 아직 모릅니다.
3. 번호가 둘 다 없는 옛 주문은 여전히 `Order #<Medusa 번호>` 로 보입니다. 12-03 번호 규칙에 어긋나므로 다음 일감으로 남깁니다.

## 새 head
`c6f81b5cedf8cacb39d18124e1f9aadf905435d4` (브랜치 `M0-1213-T` · 이전 `b86a1141a22b89ea2c949030413110eed1191f6c`)
PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/359

## 고친 줄 (`scripts/m2-1124-n-order-number-display-playwright.mjs`)
| 곳 | 전 | 후 |
|---|---|---|
| 3행 주석 | 주문 상세 헤더 … `order-detail-custom-id` | 주문 상세 큰 제목 … `order-detail-title` |
| (5) 로그 문구 | `order-detail-custom-id 헤더 노출` | `order-detail-title 에 긴 주문 번호 노출` |
| (5) 대상 | `getByTestId('order-detail-custom-id')` | `getByTestId('order-detail-title')` |
| (5a) | `'(5a) order-detail-custom-id 노출'` / `'헤더에 custom_display_id 없음'` | `'(5a) order-detail-title 노출'` / `'상세 제목 없음'` |
| (5b) 이름 | `헤더 텍스트 = "PIM26B1000"` | `제목 텍스트 = "PIM26B1000"` |
| (5b) 판정 | `(detailText ?? '').includes(CUSTOM_ID)` | `(detailText ?? '').trim() === CUSTOM_ID` |

## 로컬 결과
- `npx expo export -p web` → `Exported: dist`
- `npm install --no-save playwright-chromium@1.64.1` (`/tmp/playwright-tmp` · 시험 하네스가 이 경로를 고정으로 읽음 · CI 와 같은 버전)
- `node scripts/m2-1124-n-order-number-display-playwright.mjs` → exit 0 · **9/9 passed · 0 failed**
- 로그: `/Users/kyu.lee/.hub-runner/reports/m0/M0-1213-U/e2e.log`
- 미검증: 나머지 playwright 시험 38개는 로컬에서 돌리지 않음(CI 몫). 리뷰 당시 CI 에서는 38 PASS.

## 제품 코드 변경 0줄
`git diff --stat HEAD~1`
```
 scripts/m2-1124-n-order-number-display-playwright.mjs | 12 ++++++------
 1 file changed, 6 insertions(+), 6 deletions(-)
```

## CI (시작만 확인)
- CI `in_progress`: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/49087822489
- Lint `queued`: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/49087822399

## 리뷰어 nit 2개
- nit 1 (번호 없는 옛 주문의 `Order #<Medusa 번호>`, `lib/order-number.ts:36`): **다음 일감** — 앱 코드이고 대신 쓸 이름도 새로 정해야 함(리뷰어 제안: `Old order · 13 Dec 14:02`).
- nit 2 (대기 칩과 결제 화면이 번호를 읽는 순서가 다름): **다음 일감** — #359 이전부터 있던 앱 코드 동작.

## 이연 순증감
+2 (새로 미룬 것 2: nit 1 · nit 2 − 끝낸 미룬 것 0)
