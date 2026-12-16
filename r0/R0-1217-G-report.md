R0-1217-G · fork #364 · APPROVE · blocker 0 · nit 4 · 본 head c290fd6a0c22922e8f87bd5f6af05641a43e928e

## 쉬운 말 결론
1. 규칙은 그대로다. 떠난 주문 = PIN, 10분 = PIN, 다른 날 = 불가는 서버가 그대로 판정한다. POS는 문구와 Link customer 시트의 Phone entry 버튼 끄기만 바꿨다.
2. 캐셔가 보는 문구는 맞다. 떠났으면 "Customer left the screen…", 10분이 넘었으면 "Over 10 minutes…"가 뜨고, 둘 다 다음 할 일(Link customer → 직접 입력)을 알려 준다. 정상 주문은 전과 같다(e2e M3-1212-I 모두 통과).
3. Kyu 실기 때 볼 것: ① 떠난 주문에서 That's me를 누르면 "Customer left the screen"이 뜨는가 ② Ask again을 누르면 두 줄 안내가 약 6초 보이는가 ③ Link customer에 PIN을 넣으면 Phone entry가 꺼지는가. 단 ③은 손님 화면이 대기 상태로 오래 있었으면 켜져 있을 수 있다(nit 1 · 서버 후속에서 풀림).

- PR 리뷰: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/364#pullrequestreview-6381070868
  - COMMENT 리뷰이고 본문 첫 줄은 `판정: APPROVE`다(같은 계정이라 APPROVE를 누를 수 없음). 리뷰가 붙은 커밋은 c290fd6이다.
  - 올리기 전 두 번, 올린 뒤 한 번 확인했다: 리포 `CuriocityDevAi/agilo-medusa-pos-fork`, PR #364, 가지 `M1-1217-D`, 주소 `agilo-medusa-pos-fork/pull/364`.
- 중간 결과를 PR 코멘트로 따로 남기지 않았고 relay에 리포트 뼈대도 push하지 않았다. 러너 지시(리포트는 이 파일에만 쓴다)가 발부서보다 우선하기 때문이다. 판정은 리뷰 한 번에 다 넣었다.

## 1. 까닭 판정 대조 (서버는 storeport origin/main `76ed551`에서 읽기만 함)
- 서버 PIN 판정: `apps/commerce-core/src/lib/customer-flow/link-pin.ts:32-48`. 사실값 수집: `src/lib/link-customer-order.ts:430-520`(10분은 `order.created_at` 기준 · `PROMPT_LINK_WINDOW_MS` = `lifecycle.ts:667`). 떠남 판정: `lifecycle.ts:236-242` `leftSincePaid`(`>=`).
- POS `linkPinCause`는 10분을 paid_at 기준 `>`로 먼저 보고, 그다음 떠남을 `left_display_at >= paid_at`으로 본다. created ≤ paid이므로 POS가 late라고 하면 서버도 반드시 late다.

| 경계 | POS | 서버 | 판정 |
|---|---|---|---|
| paid 뒤 정확히 10분 | null(`>`) | created 기준이라 이미 late일 수 있음 | POS 문구가 unknown/left여도 Link customer로 안내함 → nit 3 |
| 10분 + 1ms | late | late | 같음 |
| left_display_at = paid_at | left | leftSincePaid true | 같음 |
| left_display_at < paid_at | null | 첫 연결에서 떠남 아님 | 같음 |
| 10분 넘음 + 떠남 | late | late(서버도 10분을 먼저 봄) | 같음 |
| 스냅샷 없음 · paid_at 없음 · 잘못된 날짜 | null → "Manager PIN needed — use Link customer." · 시트 안 막음 | — | 전과 같음 |
| 시트: 다른 주문이 화면에 떠 있음 | 막음 | off_display면 PIN | 대체로 같음. 화면에 한 번도 안 뜬 주문과 예약 주문 B는 지나치게 막을 수 있음(미검증) → nit 2 |
| 시트: 스냅샷이 null이거나 장바구니(order_id null) | 안 막음 | 떠난 주문이면 여전히 PIN | 막지 못함(전보다 나빠지진 않음) → nit 1 |

이 표는 임시 단위 시험 15개로 돌렸다: `npx vitest run __tests__/zz-r0-boundary.test.ts` → 1 passed · exit 0. 확인 뒤 파일은 지웠다.

## 2. 정상 주문 회귀
- `PW_PORT=4421 npx playwright test e2e/flows/M1-1217-D-link-pin-reason.spec.ts e2e/flows/M3-1212-I-loyalty-off.spec.ts e2e/flows/M3-1126-K-phone-status.spec.ts` → 36 passed · 2 failed · exit 1.
  - M1-1217-D는 4/4 통과, M3-1212-I는 모두 통과했다.
  - 실패 2건은 M3-1126-K V4-7이다. master `0c9770f`에서도 `-g "V4-7"` → 2 failed · exit 1이라 이 PR 이전부터 깨져 있던 것이다.
- ③④에서 정상 주문은 `phoneEntryOpenedToast`의 cause가 null이므로 success 토스트 한 줄만 뜬다(단위 시험 `toast normal` = success).
- 참고: 처음에는 node_modules를 심볼릭 링크로 걸어 빌드했다. 그러자 expo-router가 원래 체크아웃(옛 코드)의 app/ 라우트를 묶어 ④ 하나가 가짜로 실패했다. node_modules를 실제로 복사(`cp -cR`)하고 다시 빌드하니 통과했다. PR 문제가 아니다.

## 3. PIN이 필요한 주문
- 시트 Phone entry: `disabled={isPending || phoneEntryNeedsPin}` + `text-warning` 안내 문구(`LateLinkCustomerSheet.tsx:256-268`). e2e ②가 통과했다.
- Cashier enters directly 길은 `POST /admin/pos/orders/:id/customer`에 `manager_pin`을 함께 보낸다(`LateLinkCustomerSheet.tsx:99-103`). 바뀌지 않았다.

## 4. 범위 · 문구 · 색
- 앱 코드는 4개 파일만 바뀌었다(`lib/confirm-for-customer.ts`, `LateLinkCustomerSheet.tsx`, `PhoneEntryButton.tsx`, `app/checkout/success/[orderId].tsx`). 그 밖에는 시험 2개, e2e spec 1개, 스샷 4개뿐이다.
- 새 문구는 `LINK_PIN_MESSAGES` 한 곳에 모였다.
- 색은 `text-warning`만 쓴다. diff에 hex나 rgb 하드코딩은 없다.

## 5. 시험 합계 · CI
| 명령 (로컬 임시 worktree @c290fd6) | 결과 |
|---|---|
| `npx vitest run` 관련 5개 파일(m1-1217-d · m1-1213-t · m3-1127-i · m3-1128-c · m3-1126-k) | 95 passed · exit 0 (리포트와 같음) |
| `npx vitest run` 전체 | 116 files 통과 · 1603 passed · 5 failed · exit 1. 5건은 `m1-1127-m-receipt-lines-sync`로, 임시 사본 옆에 `../storeport`가 없어서 실패했다. 원래 자리에서는 11 passed → 합치면 1608로 리포트와 같다 |
| `npx tsc --noEmit -p .` | exit 2 · 오류 15건 모두 기존 것 · 바뀐 파일 0건 (리포트와 같음) |
| `npx expo export -p web --clear` | exit 0 |
| playwright | 위 2번 참고 |

CI(c290fd6): route · lint · assertions · flow-tests · unit-tests · playwright(`scripts/*-playwright.mjs` 39/39) · e2e case 1(실서버) 모두 SUCCESS, heavy-cloud는 SKIPPED. 별도 워크플로 Lint와 e2e-cd-pos도 SUCCESS다. 단 `e2e/flows/*.spec.ts`는 CI에서 돌지 않는다(nit 4).

## nit (머지를 막지 않음)
1. ②는 계산대 스냅샷이 이 주문이거나 다른 주문일 때만 막는다. 스냅샷이 null이거나 새 장바구니면 Phone entry가 켜진 채 남고, 서버가 거절하는 옛 길이 남는다. 서버 phone-entry가 PIN을 받게 되는 후속에서 풀린다.
2. 다른 주문이 화면에 떠 있을 때 막는 것은, 화면에 한 번도 안 뜬 주문과 예약 주문 B에서 지나치게 막을 수 있다(미검증). 직접 입력 길은 열려 있다.
3. 생성 뒤 10분이 넘었지만 결제 뒤로는 10분이 안 된 주문은 서버 까닭이 late인데 POS 문구는 left/unknown이다. 다음 할 일은 같다.
4. M1-1217-D e2e spec이 CI에 들어 있지 않다.

## 못 돌린 것 (미검증)
실제 iPad, 손님 화면 짝, 실제 매니저 PIN, 실제 서버 응답에 `left_display_at`이 들어오는지, nit 2의 지나친 막힘이 실제로 생기는지.

## 이연 순증감
+0 = 새로 미룬 것 0 − 끝낸 것 0. nit 1·2는 이미 M1이 미룬 "서버 phone-entry가 PIN 받기" 후속에 속한다. nit 4(e2e를 CI에 넣기)는 권고일 뿐 따로 미루는 일로 세지 않았다.

## 선택지 · 채택 · 이유
- e2e 빌드 방식: A node_modules 심볼릭 링크 / B APFS 복제 복사 → B 채택. A는 expo-router가 원래 체크아웃의 라우트를 묶어 검증이 틀어졌다.
