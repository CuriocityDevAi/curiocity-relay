**옮김 완료. #572 는 이제 main 위에 있다. 새 head `9d287088b1f6900209f7a49e8774b551cd821cfc` (base = main · 충돌 없음).**

## 쉬운 말 결론
1. 딸려 오던 #564 파일 없이 #572 의 파일 10개만 남았고, 핵심 시험 11개와 34개가 모두 통과했다. CI 는 아직 도는 중이라 머지는 그 초록 뒤다.
2. **지금은 캐셔가 결제 전에 손님을 직접 붙이면, 포인트는 쌓이는데 손님 화면에 "Points earned!" 가 뜨지 않는다.** 번호 입력 화면이 뜨고, 손님이 건너뛰면 "No loyalty points will be added" 라고 사실과 다르게 말한다. 정하신 규칙과 어긋난다.
3. "Points earned!" 화면이 뜨는 경우에도 **누구 앞으로** 쌓였는지(번호 · 이름)는 안 보이고 금액과 잔액만 보인다. 이번에는 보기만 했고 고치지 않았다.

## 옮김
- `git rebase --onto origin/main origin/M1-1213-E M2-1213-P` (옛 바탕 `39061c9`) · 충돌 0 · 푼 자리 없음.
- 커밋 3개: `c086530` · `0bf5c52` · `9d28708`. `git range-diff` 결과 옮기기 전과 셋 다 같음(`=`).
- `--force-with-lease` push 성공. PR base 는 확인했을 때 이미 `main` 이었다(따로 바꾸지 않음).
- "Files changed" 10개 = M2-1213-P 작업분(`git diff 39061c9 8b902e2` 의 10개)과 같음. P 리포트 본문에는 파일 목록이 없어 이 git 비교로 맞췄다.
- PR 본문 첫 줄의 옛 안내("#564 머지 뒤 머지 · base M1-1213-E")를 지금 상태로 고쳤다.

## 시험 (옮긴 head `9d28708`)
| 명령 (`apps/commerce-core`) | 결과 |
|---|---|
| `bash scripts/it.sh m2-1213-p` | 11 / 11 통과 · exit 0 (기존 손님 12줄 0 → 320 포함) |
| `bash scripts/it.sh m1-1213-e` | 34 / 34 통과 · exit 0 |

로컬 Postgres 의 임시 DB(`storeport_ci_*`)를 만들어 쓰고 지운다. 개발/운영 DB · 8093~8098 은 쓰지 않았다. 전체 스위트는 CI 몫.
CI (`gh pr checks 572`): 5개 모두 pending.

## 4번 — 캐셔가 직접 붙이고 결제하면 손님 화면에 뜨는 것 (코드로 읽음)
경로: CD = `apps/customer-display` · 서버 = `apps/commerce-core/src` · POS = 별도 리포 `agilo-medusa-pos-fork` `a6cd22b`.

| 캐셔가 붙이는 방법 · 그때 손님 화면 | 결제 뒤 뜨는 것 | "Points earned!" | 누구 앞 · 몇 포인트 | 근거 |
|---|---|---|---|---|
| **결제 전** 손님 선택 · 번호 입력 안 함 | 영수증 + "Payment complete" → 3초 뒤 번호 키패드 | **안 뜸** | 둘 다 안 보임 (적립은 됨) | POS `app/customer-lookup.tsx:364` 는 주문의 `customer_id` 만 바꿈 · CD `src/lib/cd-screen-selector.ts:171-172` · `app/index.tsx:539` · `src/components/cd-sync/LeftPaymentPanel.tsx:199` (작은 영수증에 번호·포인트 표시 없음) |
| 위에서 키패드가 뜬 뒤 손님이 건너뜀 · 시간 초과 | "Phone entry skipped · No loyalty points will be added" | **안 뜸** | 안 보임. **문구가 거짓**(이미 적립됨) | 적립: `subscribers/loyalty-earn-on-paid.ts:181-183` · 문구: CD `SkippedPanel.tsx:54-57` |
| **결제 전** 선택 · 손님이 **번호 입력 중** | 선택해도 키패드 그대로, 결제 뒤에도 그대로 | **안 뜸** (뒤에서는 캐셔가 고른 손님에게 적립) | 안 보임 | 화면 상태를 바꾸는 코드 없음 · `modules/register_session/lifecycle.ts:691` (`confirmed` 일 때만 `points_earned`) |
| 위에서 손님이 자기 번호를 넣고 "Yes" | 손님 번호로 옮겨 적립 | 적립이 0 보다 크면 뜸 | 금액·잔액만. 번호는 앞의 "Is this you?" 에서 봄 | `cd-screen-selector.ts:122-123` · `EarnedPanel.tsx:63-74` |
| **결제 뒤** 성공 화면 "Link customer" (캐셔가 번호 입력) | 손님 화면이 "Is this you?" 로 바뀜. **번호 입력 중이어도 덮어씀** | 손님 화면에서 "Yes" 를 눌러야 뜸 (안 누르면 안 뜸) | "Is this you?" 에 번호 · 적립 화면에는 금액·잔액만 | POS `components/loyalty/LinkCustomerSheet.tsx:71` · `lib/customer-flow/transitions.ts:93-95` · `EarnedPanel.tsx:63-74` |
| **나중에** 주문 상세에서 연결 (매니저 PIN) | 손님 화면은 바뀌지 않음 | **안 뜸** | 안 보임 | POS `app/orders/[orderId].tsx:1055` · `api/admin/pos/orders/[id]/customer/route.ts:34` (영수증 값만 갱신, 화면 상태는 그대로) |

**다음 발부에 쓸 재료**
- 규칙을 지키려면 두 가지가 필요하다: ① 캐셔가 붙인 주문은 결제 뒤 곧바로 적립 화면 ② 그 화면에 누구 앞인지(가린 번호). ②는 지금 어느 경로에도 없다.
- 나중 연결(마지막 줄)도 캐셔가 자기 번호로 쌓을 수 있는 길이다. 손님이 이미 떠났을 수 있어, 화면 표시만으로는 못 막는다.

## 미검증
- 4번 표는 코드만 읽었다. 실제 POS + 손님 화면으로 걷지 않았고 스크린샷 없음.
- 매장 iPad 에 깔린 POS 빌드가 `a6cd22b` 와 같은지는 확인하지 않았다.
- CI 결과(pending) · 화면 쪽 Playwright 는 이번에 다시 돌리지 않았다(push 때 도는 단위 시험은 화면 677개 통과).

## 이연 순증감
**+1** = 새로 미룬 것 1(4번: 캐셔가 붙인 경우의 적립 화면 · 누구 앞 표시) − 끝낸 것 0. P 리포트의 미룬 것 4개는 그대로다.
