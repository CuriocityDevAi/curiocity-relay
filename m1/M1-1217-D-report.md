M1-1217-D · 착지 · fork PR #364 · 떠난 주문에 PIN 이 필요할 때 4곳 모두 진짜 까닭과 "Link customer" 안내가 보임 (서버 판정은 그대로)

## 쉬운 말 결론
1. 캐셔가 보는 것: 떠난 주문에서 That's me 가 거절되면 "Over 10 minutes" 대신 "Customer left the screen. Manager PIN needed — use Link customer." 가 뜬다. Phone entry · Ask again 으로 다시 띄우면 "points need a manager PIN. Use Link customer." 가 함께 뜬다.
2. 손님이 넣고도 거절당하던 길: 막혔다. Link customer 시트에서 PIN 이 필요한 주문은 Phone entry 가 꺼지고 "choose Cashier enters directly" 가 보인다. 정상 주문은 전처럼 켜져 있다.
3. Kyu 가 실기로 볼 것: 아이패드 + 손님 화면에서 손님이 건너뛰고 10초를 기다린 뒤 → ① Ask again 을 누르면 안내 토스트가 뜨는지 ② 손님이 번호를 넣고 That's me 를 누르면 "Customer left the screen…" 이 뜨는지 ③ Orders → Link customer → PIN 을 넣으면 Phone entry 가 꺼져 있는지.

- PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/364 (가지 `M1-1217-D` · 커밋 `bef2f27` · `c290fd6` · 머지 안 함)
- 리포트 위치: 러너 지시에 따라 `~/.hub-runner/reports/m1/M1-1217-D/report.md` 에만 썼다. relay 에 단계별 뼈대는 올리지 않았다(러너 지시가 발부서 [REPORT] 보다 우선).

## 4곳 (최신 master `0c9770f` → 이 가지)
| # | 곳 | 전 | 후 |
|---|---|---|---|
| ① | `lib/confirm-for-customer.ts:40` → `:72-79` | 늘 `Over 10 minutes. Manager PIN needed.` | 떠남 `Customer left the screen. Manager PIN needed — use Link customer.` · 10분 그대로 · 다른 날 `Only today's orders can get points.` · 모름 `Manager PIN needed — use Link customer.` |
| ② | `components/orders/LateLinkCustomerSheet.tsx:142-163, :252` → `:76, :256-268` | PIN 뒤 Phone entry 선택 가능 → 서버로 PIN 이 안 가서 거절 | PIN 필요 주문이면 Phone entry 꺼짐 + `Phone entry can't use the manager PIN yet — choose Cashier enters directly.` |
| ③ | `components/customer-display/PhoneEntryButton.tsx:41-46` → `:47` | `Phone entry opened on display` 만 | + `Customer left the screen before — points need a manager PIN. Use Link customer.` (10분이면 `Over 10 minutes — …`) · info 6초 |
| ④ | `app/checkout/success/[orderId].tsx:102-115` → `:109` | 같음 | ③ 과 같음 |

까닭 가리기: 서버가 까닭을 따로 주지 않아서 응답 스냅샷으로 가린다. 10분 = `now − paid_at > 10분`(서버는 생성 시각 기준이라 POS 가 10분이라 할 때는 서버도 10분 넘음 · 먼저 봄). 떠남 = `left_display_at ≥ paid_at`(서버 `leftSincePaid` 와 같음). ① 은 confirm 거절 응답의 `snapshot`, ③④ 는 phone-entry 응답의 `snapshot` 을 쓴다. 그래서 4개 파일 밖(훅 · 타입 파일)은 안 건드렸다.
i18n: 이 레포에는 i18n 틀이 없다(영어 상수). 기존 방식대로 `LINK_PIN_MESSAGES` 한 곳에 모았다. 색은 `text-warning` 만 썼다.

## 선택지 · 채택 · 이유
- ② 막는 범위: A 늘 끄기 / **B 스냅샷으로 PIN 필요가 보일 때만 끄기 + 안내 (채택)** / C 토스트만. A 는 정상 주문까지 막고 e2e M3-1212-I 를 깬다. C 는 거절당하는 길이 남는다.
- ③④ 안내: **토스트 (채택)** / 버튼 옆 한 줄. 다시 띄우는 동작은 그대로이고, 칩 자리가 좁다.
- 열린 PR 겹침: #307(11-29 · CONFLICTING · 18일 멈춤)이 ④ 파일을 고친다. 바꾼 덩어리(`onAskPhone` 3줄 + import 1줄)는 #307 과 겹치지 않아 진행했다. 다른 열린 PR 과는 파일이 겹치지 않는다(#332 · #300 은 CustomerPhoneStatus.tsx 만).

## 시험 (명령 · 종료 코드)
| 명령 | 결과 |
|---|---|
| master(`0c9770f`) 임시 worktree 에 새 시험 2개를 넣고 `npx vitest run __tests__/m1-1217-d-link-pin-reason.test.ts __tests__/m1-1213-t-confirm-for-customer.test.ts` | 빨강: 26 failed · 29 passed · exit 1 |
| 이 가지에서 같은 명령 + `m3-1127-i` · `m3-1128-c` · `m3-1126-k` | 초록: 5 files · 95 passed · exit 0 |
| `npm run check:pr` (커밋 뒤) | PASS=5 FAIL=0 · exit 0 · unit 117 files · 1608 passed · 6 expected fail · 3 todo · lint 0 error · typecheck 변경 파일 오류 0 (기존 15건은 무시) |
| `npx eslint <바뀐 5개 파일>` | 0 error · 경고 3 (모두 이번에 안 바꾼 줄 · 원래 있던 것) |
| `npx expo export -p web` → `PW_PORT=4391 npx playwright test e2e/flows/M1-1217-D-link-pin-reason.spec.ts` | 4 passed · exit 0 |
| `PW_PORT=4392 npx playwright test e2e/flows/M3-1212-I-loyalty-off.spec.ts e2e/flows/M3-1126-K-phone-status.spec.ts` | 32 passed · 2 failed · exit 1 — 실패 2개(`M3-1126-K · V4-7 Phone entry chip on Payment successful`)는 master 웹 빌드에서도 똑같이 실패(exit 1) → 원래 깨져 있던 것 |

스샷(웹 미리보기 · 서버는 모의 응답 · PR 에 커밋): `e2e/screenshots/M1-1217-D-1-thats-me.png` · `-2-link-sheet.png` · `-3-phone-entry.png` · `-4-ask-again.png`
미검증: 실제 아이패드 · 손님 화면 짝 · 실제 매니저 PIN · 실제 서버 응답에 `left_display_at` 이 들어오는지(storeport 코드에서만 확인: `lifecycle.ts:1013-1016`, `orchestrator.ts:510-515`).

## 후속(서버 · storeport · PR 본문에 적음)
- `api/admin/pos/orders/[id]/phone-entry` 가 `manager_pin` 을 받아 손님 입력 뒤 연결(`lib/link-customer-order.ts:697-705` PIN 검사)에 넘기기 → 그러면 ② 의 막힘을 풀 수 있다.
- `link_failed` 응답에 까닭(`lib/customer-flow/link-pin.ts:30` 의 `late|off_display|left_before|pinned`)을 같이 주기 → POS 가 짐작하지 않아도 된다.

## 건드린 파일
`lib/confirm-for-customer.ts` · `components/orders/LateLinkCustomerSheet.tsx` · `components/customer-display/PhoneEntryButton.tsx` · `app/checkout/success/[orderId].tsx` · `__tests__/m1-1213-t-confirm-for-customer.test.ts` · `__tests__/m1-1217-d-link-pin-reason.test.ts`(새) · `e2e/flows/M1-1217-D-link-pin-reason.spec.ts`(새) · `e2e/screenshots/M1-1217-D-*.png`(새 4). storeport · `.github/**` · PIN 판정 로직은 안 건드렸다.

## 이연 순증감
−2 = 새로 미룬 것 2(서버 phone-entry PIN 전달 · 서버가 까닭을 주는 일) − 끝낸 것 4(fork 4곳: AH 3곳 + BC 1곳)
