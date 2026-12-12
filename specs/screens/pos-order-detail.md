# POS Orders → 주문 상세 — 승인된 화면 요소

범위: 결제 완료 후 Orders 탭에서 특정 주문을 연 뒤의 **Orders Detail** 화면.
공용 `POS-HDR-PHONE` 은 이 화면에서 뜨지 않는다(결제 진행 중만) — [pos-payment-flow.md](./pos-payment-flow.md) 참조.

**점유 규칙 (11-29 추가 · M0-1129-E)**: 상세의 Hand over 버튼도 `fulfillOrder` + `POST /admin/pos/orders/:id/request-cd-release` 를 병렬 호출해 "진행 중이면 대기 · 끝나면 초기화" 규칙을 지킨다 (`decision-cd-occupancy-20261129.md` 규칙 1 `[cd-occ]` · `plans/cd-occupancy-20261129.md`).

**주제별 도메인 규칙(정본)**: [../domain/order-number.md](../domain/order-number.md) · [../domain/loyalty-points.md](../domain/loyalty-points.md) · [../domain/tax-pb1.md](../domain/tax-pb1.md). 색인 → [../INDEX.md](../INDEX.md).

## 요소

| ID | 위치 | Kyu 원문 · 승인일 | 승인된 모습 | 현재 구현 | 일치 여부 |
|---|---|---|---|---|---|
| `ORDER-LINK-CUSTOMER` | 주문 상세 하단 버튼 (Done 과 같은 줄 왼쪽) | 11-18 16:49 "기존에 있었던 order을 찾아서, link customer 라는 버튼은 … 그 버튼 눌르고 들어가면 나오는 화면에서 **고객에게 핸드폰 번호넣는 화면 보여주기 버튼이 있는거지**" + 16:58 "추후에 order을 찾아서 link 를 하는 경우는 **매니저 4자리 비밀번호를 넣게 하자**. 매니저 비밀번호가 쓰인 기능들 … admin 의 매니저 비밀번호 조회하는 화면에서 날자별로 어떤 경우에 어떤 건에 대해서 매니저 비밀번호가 쓰였는지 조회될수있도록 하자" (`decision-cd-ask-phone-20261118.md:4-5`) | 버튼 `Link customer` · canceled/voided 주문은 숨김 · 누르면 `LateLinkCustomerSheet` (매니저 4자리 PIN) · 손님 화면에 번호 입력 열기 또는 캐셔 직접 입력 · **PIN 사용은 서버 기록 → Admin "Manager PIN" 화면에서 날짜·기능·주문번호·금액·시각·캐시어 조회** | `fork/app/orders/[orderId].tsx:947-957` + `fork/app/orders/[orderId].tsx:1013-` `<LateLinkCustomerSheet .../>` (M0-1118-L) | **일치** (POS 측 · PIN 기록 Admin 쪽은 M2-1118-N 로 분리 소유) |
| `ORDER-RECEIPT` | 상세 본문 영수증(또는 영수증 탭) | 11-24 11:03 승인 "POS 영수증 = 손님 화면 영수증 … 모든 POS 화면 · 손님 화면 구석 · 영수증 맨 위 = 칩 번호 #N 하나 · **긴 Order 번호는 영수증 아래·주문 상세에만 작게**" (`decision-pos-ui-approval-20261124.md:10,12`) | 영수증 데이터 = POS/CD 과 동일(품목·옵션·세금·결제·QR·Thank you) · 긴 Order display_id 는 상세 화면 안에 작게 노출 가능 | `fork/app/orders/[orderId].tsx` (lineSummary 등) | **일치** (CD 쪽 "Store" 만 보이는 결함은 `CD-RECEIPT-FORMAT` 별도 · V3-2) |
| `ORDER-HAND-OVER` | 상세 하단 Hand over 버튼 (takeaway paid 전용) | 11-24 11:03 승인 범위 · **11-29 규칙 1** "Handover 를 눌러도 손님 화면이 진행 중이면 그대로 두고 끝나는 순간 초기화" `[cd-occ]` (`decision-cd-occupancy-20261129.md`) | 누르면 `fulfillOrder` + `POST /admin/pos/orders/:id/request-cd-release` 병렬 호출 → 상세에서 나와도 CD 는 서버 판정대로 (진행 중이면 유지 · 끝나면 자동 초기화). 주문 자체는 fulfilled 로 전이. | `fork/app/orders/[orderId].tsx:769` `handOver.mutateAsync` + `770-771` `setPosScreenHint({ pos_screen: 'handover' })` **(M1-1129-G 로 request-cd-release 호출 추가 예정)** | **갱신 필요** (M1-1129-G) |
| `ORDER-PHONE-ENTRY` | **Link customer 오른쪽** (V4-7) | 11-26 15:40 "Link Customer 오른쪽에 **Phone Entry** 라는 버튼을 넣는거야. 그러면 아직 새로운 주문이 들어오기전이라면 phone entry 의 버튼이 생기는거고, 새로운 주문이 들어와버리면 phone entry 버튼은 사라저벼리는거지" + 15:53 "응 그렇게 하자" · "결제가 완료된 건들은 여기서 고객에게 전화번호 입력기회를 주는거고" (`decision-cd-pos-sync-v4-20261126.md:12-14`) | 버튼 `Phone entry` · Link customer 바로 **오른쪽** · 조건 = ① 가장 최근 결제 주문 · ② 새 장바구니 시작 전 · ③ 번호 미확인 · ④ 영업 마감 전 (`link_open_until > now`) · **PIN 없음** · 누르면 CD 에 그 주문 영수증(좌 1/3) + 키패드(우 2/3) 열림. 서버 거절: `no_snapshot` · `not_paid` · `phone_already_linked` · `link_window_closed` · `not_latest_paid` · `new_cart_started` · `phone_entry_busy`(다른 snapshot 가 phone_entry_open 중). 엔드포인트 `POST /admin/pos/orders/:id/phone-entry` → `{ eligible, snapshot, reason? }` (storeport v1.4 §4 · `docs/contracts/cd-sync-contract-v1.4.md:89-144`) | `fork/app/orders/[orderId].tsx` (#276 Phone entry 추가 · 6eb28bd) · 서버 = storeport M0-1126-M 보존 테스트 (663e260 `feat(commerce-core): V4-7/V4-8 보존 테스트 + phone-entry 판정·열기 원자화`) | **일치** (fork #276 머지 완료 · 6eb28bd · 2026-11-26 · storeport v1.4 §4 머지 완료) |

## 적립 꺼짐 (`ORDER-LOYALTY-OFF`)

- 결정: Kyu 12-12 17:31 "너 말이 맞아. 적립이 꺼진 매장에서는 번호 입력 요청 자체를 안띄우는게 맞아." (`queue/m2/M2-1212-F.md` · `R093`)
- 상태: **승인됨 · 미구현** · 상세 대사표 = [`plans/loyalty-off-no-phone-20261212.md`](../../plans/loyalty-off-no-phone-20261212.md)
- 지금 스위치는 매장별이 아니라 **브랜드 공통**(`loyalty_settings.enabled`).

| 대상 요소 | 꺼짐일 때 |
|---|---|
| `ORDER-PHONE-ENTRY` | 숨김 |
| `ORDER-LINK-CUSTOMER` 의 "손님 화면" 선택지 | 숨김 |
| `ORDER-LINK-CUSTOMER` 버튼 · 캐셔 직접 입력 | **결정 대기**(Q2 · 권장 = 유지) |

---

## 충돌·미결

### 충돌 1 (POS-LINK-CUSTOMER 이중과의 관계)
- `SUCC-LINK-CUSTOMER` 와 같은 뿌리. 자세한 내용 [pos-payment-flow.md](./pos-payment-flow.md) 충돌 1 참조.
- 요지: Order 상세 `Link customer` 는 PIN 필수 · V4-7 `Phone entry` 는 PIN 없음 — 조건이 다름(이미 결제 완료 + 조건 4개 만족 시 PIN 면제).

## 보존 테스트 목록

| 요소 | 자동 검사 1줄 | 기존 테스트 |
|---|---|---|
| `ORDER-LINK-CUSTOMER` | `order-link-customer` testID 존재 · 눌림 → PIN 시트 노출 · canceled 주문에서 숨김 | 없음 |
| `ORDER-RECEIPT` | 영수증 필드 1:1 (POS 영수증과) | 없음 |
| `ORDER-PHONE-ENTRY` | eligible=true 입력 → 버튼 노출 · false 입력 → 숨김 · 눌림 → CD 좌영수증+우키패드 | storeport M0-1126-M 보존 테스트(663e260) · fork 쪽 통합 테스트 다음 라운드 |
| `ORDER-HAND-OVER` | 상세 Hand over 눌림 → `fulfillOrder` + `request-cd-release` 양쪽 호출 어설션 · CD 는 서버 occupancy_state 로 유지/초기화 분기 | 없음 — M1-1129-G |
