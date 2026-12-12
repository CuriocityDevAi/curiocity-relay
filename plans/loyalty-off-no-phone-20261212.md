# 적립이 꺼진 매장에서는 번호 입력 요청을 띄우지 않는다 — 계획서 (M2-1212-F · 2026-12-12)

> Kyu 12-12 17:31 "너 말이 맞아. 적립이 꺼진 매장에서는 번호 입력 요청 자체를 안띄우는게 맞아." (요구 `R093`)

기준 코드: storeport `origin/main` = `062e467` · POS fork `origin/master` = `84e3a7e`. 제품 코드는 고치지 않았다.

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

## 먼저 알아둘 것
1. **적립 켜기/끄기는 지금 매장별이 아니라 브랜드 공통이다**(`getOrCreateStoreSettings()` · fork `api/hooks/pos-settings.ts` 주석 "loyalty = 브랜드 공통"). "꺼진 매장"은 현재는 "꺼진 브랜드 전체"다. 매장별 스위치는 이 일감에 넣지 않는다.
2. **번호의 다른 쓰임은 찾지 못했다**: 키패드 문구가 "Your number is used for loyalty points only."(`KeypadPanel.tsx:166`). 영수증 공유는 이미지 공유라 번호가 필요 없다(`lib/receipt-share`). 번호로 영수증/WhatsApp 을 보내는 코드는 POS·손님 화면에서 찾지 못했다.
3. **켜짐/꺼짐을 지금 아는 앱은 없다.** `display-config` 는 `earn_rate` 만 주고, POS 설정 응답에도 `enabled` 가 없다. 서버 적립 계산만 안다(꺼짐이면 예상 적립 0 · 실제 적립 `loyalty_disabled`).
4. **서버 거절만으로는 부족하다**: 손님 화면은 결제 3초 뒤 서버 응답을 보기 **전에** 키패드를 연다(`app/index.tsx:535-537`). 손님 화면도 값을 알아야 한다.

## 최소 추가안 (API)
| 추가 | 어디 | 이유 |
|---|---|---|
| snapshot 에 `loyalty_enabled: boolean` · 꺼짐이면 `customer_flow.actions = []` | `lib/loyalty/snapshot-earn.ts` `attachEarnPreviewToSnapshot` (이미 설정을 읽고, snapshot 을 내보내는 라우트들이 공통으로 거침) | 손님 화면·POS 가 폴링으로 즉시 안다 |
| `GET /admin/pos/settings` 응답에 `loyalty_enabled` | `api/admin/pos/settings/route.ts` | POS 는 snapshot 이 없을 때도 "Ask phone" 을 그린다(옛 분기) |
| 거절 사유 `loyalty_disabled` | 번호 요청 시작 라우트(아래 S1~S5) | 옛 버전 앱이 눌러도 안 열림 |

값이 없으면(옛 서버) 앱은 **켜짐**으로 본다 = 지금 동작 유지.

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

## 오케 판단 없이 정한 기본값 (선택지 · 채택 · 이유)
- 전달 방식: A snapshot 필드 · B `display-config` · C 앱이 loyalty 설정 API 직접 조회 → **A** 채택. 폴링으로 즉시 반영되고 공통 함수 한 곳이면 된다.
- 꺼짐일 때 결제 뒤 화면: A 영수증+Payment complete 10초 → 최초 · B 3초 뒤 바로 최초 · C POS 가 초기화할 때까지 유지 → **A** 채택. 12-02 결정 "끝난 뒤 10초"와 같은 길이.
- 버튼 모양: A 숨김 · B 흐리게 → **A** 채택. Kyu 원문 "요청 자체를 안띄우는게".

## 구현 일감 (30~45분 단위 · Q1~Q3 답 뒤 발부)
| 일감 | 리포 · 파일 | 테스트 케이스 |
|---|---|---|
| W1 서버 깃발 | storeport `lib/loyalty/snapshot-earn.ts` · `types/customer-display.ts` · `api/admin/pos/settings/route.ts` | 통합: 꺼짐 → `loyalty_enabled=false`·`actions=[]` / 켜짐 → 기존 그대로 / POS 설정 응답 값 |
| W2 서버 거절 (W1 뒤) | storeport S1~S5 라우트 · `lib/customer-flow/orchestrator.ts` | 통합: 꺼짐 → 4개 진입 모두 거절 · 흐름 상태 불변 / `cancel_entry` 성공 / 켜짐 회귀 `cd-pos-sync-v4.spec.ts` 통과 |
| W3 손님 화면 (W1 뒤) | storeport `app/index.tsx` · `cd-screen-selector.ts` · `OrderListScreen.tsx` · `QrisScreen.tsx` · `types/cd-sync-contract.ts` | 단위: 꺼짐 × 상태표 → phone-flow 없음 / e2e: 주문·QRIS 버튼 없음 · 결제 뒤 3초가 지나도 `start_entry` 0회 · 10초 뒤 최초 화면 / 필드 없음 = 켜짐 |
| W4 POS 번호 칸 (W1 뒤) | fork `CustomerPhoneStatus.tsx` · `api/hooks/pos-settings.ts` | e2e: 꺼짐 → 7화면에 Ask phone 없음 · reset 아이콘 있음 / 켜짐 → 6상태 기존 테스트 통과 |
| W5 POS 버튼 (Q2 뒤) | fork `SuccessReceiptAnim.tsx` · `app/orders/[orderId].tsx` · `LateLinkCustomerSheet.tsx` · `OrderChipDetail.tsx` | e2e: 꺼짐 → Phone entry · Ask on display · 결제완료 Link customer 없음 / 켜짐 → 있음 |

보존 요소(켜짐일 때 전부 그대로): `POS-HDR-PHONE`(6상태+버튼) · `POS-RESET-CD` · `CD-ENTER-PHONE-BTN` · `CD-KEYPAD` · `CD-CONFIRM` · `ORDER-LINK-CUSTOMER` · `ORDER-PHONE-ENTRY`.

W3 에서 확인할 것(미검증): 번호 흐름이 없을 때 Hand over 가 손님 화면을 바로 초기화하는지.

## 설계심 시험 DB 로 꺼짐/켜짐 재현 (미검증 · 코드에서 읽은 절차)
1. 상시 서버(8093·8094)는 건드리지 않고 별도 포트: `scripts/sim-boot-storeport.sh --port 8097 --db-tag loyoff`. 8095 는 설계심 셸이라 불가.
2. **꺼짐**: fallback seed(`~/.curiocity/dev-db.env` 없음)는 그대로가 꺼짐(M0-1212-C 실측 `enabled:false`). dev-db 복사 모드면 3의 방법으로 `false` 저장.
3. **켜짐**: `POST http://127.0.0.1:8097/admin/pos/loyalty/settings` 본문 `{"settings":{"enabled":true}}` · 관리자 토큰은 `~/.hub-runner/sim-boot/p8097-admin.json`(값을 로그·리포에 적지 않는다). `enabled` 는 시뮬레이션이 필요 없는 항목.
4. 확인: `GET` 같은 경로로 값 확인 → 주문 1건 결제 → 꺼짐: 키패드 안 뜸 / 켜짐: 3초 뒤 키패드.
5. `sim/` seed 는 이 계획에서 고치지 않는다(M3·M0 작업 중).

## 확인 (기계)
`bash plans/loyalty-off-no-phone-20261212.anchors.sh` — 대사표의 핵심 파일:줄이 기준 커밋에 실제로 있는지 검사.
