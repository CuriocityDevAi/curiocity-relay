M2-1212-F · 적립 꺼짐 번호 요청 숨김 계획 · 지점 23곳 · 부딪힘 5 · 열린 질문 3 · PR #258

## 쉬운 말 결론
- 지금 POS 와 손님 화면은 적립이 꺼졌는지 모릅니다. 서버가 그 값을 내려주고 앱이 번호 요청을 숨기는 계획을 만들었습니다.
- 질문 3개(적립금 사용 · 캐셔의 Link customer · 결제 도중 설정 변경)에 답해 주시면 구현을 발부할 수 있습니다. 모두 권장안은 A 입니다.
- 제품 코드는 고치지 않았습니다. 참고로 지금 적립 켜기/끄기는 매장별이 아니라 브랜드 전체 공통입니다.

## 열린 질문 (Kyu 답 대기 · 3개)

**Q1. 적립은 껐는데 이미 쌓인 잔액이 있는 손님이 적립금을 쓰려면, 번호를 받아야 하나?**
- 사실: 지금 POS 에는 적립금을 **쓰는 기능이 아직 없다**. 입력칸 `CreditRedeemPanel.tsx` 는 글자만 있는 자리표시이고, 이것을 담은 `CustomerLinkSheet` 는 어느 화면에서도 쓰지 않는다. 서버에도 결제 때 잔액을 빼는 경로가 없다(`debitAccounts` 는 만료·환불 회수뿐).
- 부딪히는 원문: 11-15 05:52 "결제금액의 부분사용도 가능하다는 말이지? Admin 설정은 기본값 100%에 동의함."
- **권장 A**: 지금은 꺼짐 = 번호 요청 없음. 쌓인 잔액은 지우지 않고 보관. 사용 기능을 만들 때 "꺼짐이어도 사용 허용" 여부를 다시 정한다.
- B: 꺼짐이어도 잔액 있는 손님용 번호 입력을 남긴다(누가 잔액이 있는지는 번호를 받아야 알 수 있어 결국 모든 손님에게 묻게 됨).

**Q2. 캐셔가 쓰는 "Link customer"(주문에 손님 달기)도 숨기나?**
- 사실: 이 버튼 안에는 두 길이 있다 — ① 손님 화면으로 번호 요청 ② 캐셔가 직접 입력. ②는 손님에게 묻는 화면이 아니다.
- 부딪히는 원문: 11-18 16:58 "추후에 order을 찾아서 link 를 하는 경우는 매니저 4자리 비밀번호를 넣게 하자"
- **권장 A**: 손님 화면으로 보내는 길(①)만 숨기고, 캐셔 직접 입력(②)은 남긴다. 결제완료 화면의 Link customer(손님 화면 확인으로 이어짐)는 숨긴다.
- B: Link customer 전부 숨김. C: 전부 유지(캐셔가 ①을 눌러도 서버가 거절).

**Q3. 결제 도중에 설정을 바꾸면?**
- 사실: 켜기/끄기는 저장 즉시 반영된다(시뮬레이션 불필요 항목). 적립은 결제 완료 시점의 설정으로 판정한다(`earn.ts:175`).
- **권장 A**: 즉시 반영. 끄면 입력 중인 손님 화면도 주문 화면으로 돌아가고, 켜면 "Ask phone" 이 바로 나타난다. 화면과 실제 적립이 어긋나지 않는다.
- B: 그 주문은 시작 시점 설정 유지(적립 계산도 같이 바꿔야 함 · 작업 커짐).

## 대사표 (지점 23곳)

### POS (fork)
| # | 지점 (파일:줄) | 꺼짐일 때 지금 | 바뀔 동작 | 꺼짐을 지금 아나 |
|---|---|---|---|---|
| P1 | 상단 번호 칸 ①⑤④ `components/customer-display/CustomerPhoneStatus.tsx:325,445` — Cart(`CartSheet.tsx:91`) · Checkout(`:355`) · Cash/Card(`:424`) · QRIS(`:486`) · 나눠결제(`:614`) · 결제완료(`:310`) · 나중연결(`LateLinkCustomerSheet.tsx:284`) | "Ask phone" 표시 · 누르면 손님 화면 키패드 | 칸 전체 숨김. 단 손님 화면 reset 아이콘(`POS-RESET-CD`)은 유지 | 아니오 |
| P2 | 같은 칸 옛 분기(snapshot 없음) `CustomerPhoneStatus.tsx:152` | "Ask phone" 표시 | 숨김(POS 설정의 `loyalty_enabled` 사용) | 아니오 |
| P3 | 결제완료 Link customer `components/payment/SuccessReceiptAnim.tsx:435` → `app/checkout/success/[orderId].tsx:349` | 번호 입력 → 손님 화면 확인 요청 | 숨김 (Q2) | 아니오 |
| P4 | 주문 상세 Link customer `app/orders/[orderId].tsx:980` → `LateLinkCustomerSheet.tsx:246,249` | PIN → 손님 화면 요청 또는 직접 입력 | "손님 화면" 선택지 숨김 · 직접 입력 유지 (Q2 결정 대기) | 아니오 |
| P5 | 주문 상세 Phone entry `app/orders/[orderId].tsx:989` | 손님 화면 키패드 열림 | 버튼 숨김 | 아니오 |
| P6 | 주문 칩 상세 "Ask on display" `components/order-chips/OrderChipDetail.tsx:92` | 손님 화면 요청 | 버튼 숨김 | 아니오 |
| P7 | 인쇄·공유 영수증 적립 줄 (`lib/receipt-lines`, `lib/printer`, `components/receipt`) | 적립 줄 없음 | 변화 없음 | 해당 없음 |
| P8 | 영수증 아래 "Ask phone on display" `SuccessReceiptAnim.tsx:171` | 결제완료 화면이 `askPhoneBtn` 을 넘기지 않아 안 뜸(11-24 삭제) | 변화 없음 | 해당 없음 |

### 손님 화면 (storeport `apps/customer-display`)
| # | 지점 | 꺼짐일 때 지금 | 바뀔 동작 | 아나 |
|---|---|---|---|---|
| C1 | 주문내역 Enter phone `src/screens/OrderListScreen.tsx:154` | 결제 중 활성 | 버튼 자체를 그리지 않음(흐리게 X) | 아니오 |
| C2 | QRIS 화면 "Enter phone number" `src/screens/QrisScreen.tsx:271` | 활성 | 버튼 숨김 · QR·금액은 그대로 | 아니오 |
| C3 | 결제 3초 뒤 자동 키패드 `app/index.tsx:533` | 영수증 → 키패드 | 키패드 없음. 영수증 + Payment complete → 10초 뒤 최초 화면 | 아니오 |
| C4 | 키패드 · First visit · Confirm(잔액 표시) `src/screens/PhoneFlowScreen.tsx:103,115,123` | "Current balance Rp 0" | 도달 불가. 남아 있던 흐름 상태는 무시하고 주문/영수증 화면 | 아니오 |
| C5 | Earned · Waiting · Failed · Skipped+재입력 버튼 `PhoneFlowScreen.tsx:153,164,172` · `SkippedPanel.tsx:61` | 적립 문구 표시 | 도달 불가(같은 규칙) | 아니오 |
| C6 | 작은 영수증 적립액 `src/components/cd-sync/LeftPaymentPanel.tsx:266` | 적립 0 | 적립 줄 없음(0 이면 숨김인지 렌더 확인 필요 · 미검증) | 0 값으로만 |
| C7 | 옛 경로 Cart/Keypad/KeypadAfter `app/index.tsx:779-820` (서버가 새 필드를 안 줄 때만) | 번호 버튼·적립 예상 Rp 0 | 같은 조건으로 버튼 숨김 | 아니오 |

### 서버 (storeport `apps/commerce-core/src`)
| # | 지점 | 꺼짐일 때 지금 | 바뀔 동작 |
|---|---|---|---|
| S1 | 손님 화면 흐름 `api/customer-display/customer-flow/route.ts` | 모두 허용 · 번호 조회 | `start_entry`·`submit_phone` 거절 |
| S2 | POS 흐름 `api/admin/pos/customer-flow/route.ts` | 허용 | `start_entry`·`link_phone` 거절 · `cancel_entry` 허용 |
| S3 | `api/admin/pos/orders/[id]/phone-entry/route.ts` | 열림 | `eligible:false, reason:'loyalty_disabled'` |
| S4 | `api/admin/pos/orders/[id]/ask-phone-on-display/route.ts` | 열림 | 409 `loyalty_disabled` |
| S5 | 번호 연결 `api/customer-display/snapshots/[id]/link-phone` · `api/admin/pos/loyalty/sessions/snapshots/[id]/link-phone` · `api/admin/pos/orders/[id]/customer` | 손님 연결 | 손님 화면 쪽만 거절 · 캐셔 직접(`orders/[id]/customer`)은 Q2 |
| S6 | 동작 목록 `modules/register_session/lifecycle.ts:604` · 예상 적립 `lib/loyalty/snapshot-earn.ts:62` | `ask` 내려감 · 예상 0 | `actions=[]` + `loyalty_enabled:false` |
| S7 | `api/customer-display/display-config/route.ts` | `earn_rate` 만 | 변화 없음(snapshot 으로 전달 — 설정 재조회 계기에 의존하지 않기 위해) |
| S8 | 적립 `lib/loyalty/earn.ts:175` | `loyalty_disabled` 로 적립 안 함 | 변화 없음 · 환불 회수·만료도 변화 없음 |

## 기존 요구와 부딪히는 곳 (5)
| # | 기존 요구 (원문) | 부딪힘 | 처리 |
|---|---|---|---|
| K1 | 11-24 11:03 번호 상태 칸 6상태 승인 · 11-26 15:53 "결제도중에 언제든지 캐시어가 할수 있어야 … 우측상단에 그 버튼을 상시로" | 꺼짐이면 "상시"가 아님 | 새 결정이 "꺼짐" 조건을 덧붙임. 켜짐은 그대로 |
| K2 | 11-25 17:23 "영수증 출력을 다 보여주고나서 3초 후에 … ENTER PHONE 화면이 우측으로부터 밀려나옴" | 꺼짐이면 안 나옴 | 새 결정 우선(켜짐은 그대로) |
| K3 | 11-29 05:01 AB "QRIS 를 고르는 순간부터(Generate QR 전) 활성 — Cash·Card 와 동일" | 꺼짐이면 버튼 없음 | 새 결정 우선(켜짐은 그대로) |
| K4 | 11-15 05:52 적립금 전액/부분 사용 | 번호 없이는 잔액 사용 불가 | **Q1** (사용 기능은 아직 미구현) |
| K5 | 11-18 16:58 나중 연결(매니저 PIN) · 손님 화면 보여주기 버튼 | 그 버튼이 번호 요청임 | **Q2** |

## 선택지 · 채택 · 이유
- 전달: snapshot 필드 / display-config / 설정 API 직접 조회 → snapshot (폴링 즉시 반영)
- 결제 뒤 화면: 10초 뒤 최초 / 3초 / POS 초기화까지 → 10초 (12-02 결정과 같은 길이)
- 버튼: 숨김 / 흐리게 → 숨김 (원문 "요청 자체를 안띄우는게")

## 산출물
- PR https://github.com/CuriocityDevAi/curiocity-relay/pull/258 (브랜치 `M2-1212-F` · 커밋 147ea618b · 머지 안 함 · PR 체크 목록은 조회 시점에 비어 있음)
- `plans/loyalty-off-no-phone-20261212.md` (먼저 알아둘 것 · 일감 W1~W5 · 설계심 시험 DB 재현 절차 포함)
- 명세: customer-display · pos-payment-flow · pos-order-detail · loyalty-points §8 · INDEX / 원장: R093

## 실측 증거
- 기준 코드: storeport origin/main `062e467` · fork origin/master `84e3a7e` (정적 읽기)
- `bash plans/loyalty-off-no-phone-20261212.anchors.sh` → exit 0 · `anchors pass=21 fail=0` (핵심 근거 줄만 검사 · 대사표 전 항목은 아님)
- `node --test scripts/test/reqs-check.test.mjs scripts/test/reqs-view.test.mjs` → tests 67 · pass 67 · fail 0
- `node scripts/ledger/reqs-check.mjs` → exit 1 · 위반 16건은 모두 기존 줄, R093 줄은 0건
- 미검증: 적립 꺼짐/켜짐 서버 재현(시험 서버를 띄우지 않음) · Hand over 가 손님 화면을 초기화하는지 · 작은 영수증의 0원 적립 줄

## 이연 순증감
+1 (새로 미룬 것 1 = R093 구현 W1~W5 · 끝낸 이연 0)
