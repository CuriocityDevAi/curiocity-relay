# sim-action-map-20261203 — 화면 박스 + 액션 단위 프로세스맵 계획서

**원장 대사**: R059(P0 · 단계/화면 토글 폐지 → 화면 박스 + 액션 단위 맵) · R060(맵 섹션 크기 조절 · 전체/지나갈 길만) · R016(명세서에서 자동 생성) · R002(색 4단계) · R003(안 가본 길) · R013/R034(단계 기록 → 맵 통합 · 충돌 확인 대상) · R004(한글·줄임 없음) · Kyu 2026-12-03 15:36 원문 = `reqs.jsonl` R059 · R060

**스코프**: 계획서 1개 · 코드 0줄 · Kyu 승인 뒤 라운드로 쪼개 실행.

**건드릴 파일(이 PR)**: 본 파일만 (`plans/sim-action-map-20261203.md`).

**선후**:
- 끝난 것 · 참고: `plans/sim-platform-20261201.md`(V-1·V-2 → 1·2단) · `plans/sim-fix-20261202.md`(V-3~V-7 상위) · `plans/sim-ai-proposal-20261203.md`(R-β 제안 체인).
- 지금 계획서는 **V-2 뒤 · V-3~V-7 앞 사이에 들어가는 "액션 맵"** 1장.
- Kyu 결정 11~14 (R-β3) 와 간섭 없음 — 액션 맵은 설계심 UI 내부 · 제안 코드 브랜치와 분리.

---

## 1. 지금 맵이 왜 사람에게 자세한가 — 두 줄 요약

- `sim/core/shell/app.js:1319` 의 `cells` 가 **"상태 머신 셀"** 그대로 노출된다. 셀은 `product-handle_cheese` 처럼 testID 섞인 내부 식별자다 (`sim/apps/meros-pos-cd/model/paths.json`).
- "화면" 토글(`mapMode='screen'`) 은 `state.steps[].screen` 유니크 리스트일 뿐 (`app.js:1309-1318`) — 그 안에 **어떤 선택지가 있었는지**는 안 보이고, 걸은 화면만 "박스" 로 접힌다.

둘 다 Kyu 가 원하는 "화면 하나 = 박스 하나 · 박스 안에 사람이 고를 수 있는 액션 전원" 과 다르다. **"무엇을 할 수 있다" 가 보여야** 자유 테스트에서 액션이 초록으로 바뀌고, 시나리오 테스트에서 "어느 액션들을 지나갈 길인지" 가 노랑으로 뜬다. 단계 토글 · 화면 토글은 폐지 (R059).

---

## 2. [REQ 1] 액션 지도 데이터 모델

### 2.1 모양 (A4 유지 · 코어는 앱을 모름)

```yaml
# 앱 어댑터 파일(예: sim/apps/meros-pos-cd/action-map/pos-cd.yaml)
# schema_version: 1
version: '1'
screens:
  - id: pos.initial         # 안정 id (testID/코드 명칭과 무관하게 사람이 고정)
    number: '1'              # 사람이 보는 번호 (R059 예시 "1 INITIAL SCREEN")
    name: INITIAL SCREEN     # 박스 머리 (Kyu 예시 그대로 · R004 "줄임 없음" 적용 — 명세 언어 그대로)
    app: pos                 # pos | cd (앱=레인 매핑)
    spec_ref: specs/screens/pos-payment-flow.md#POS-HDR-PHONE  # 명세 근거(있을 때)
    ambient: POS-HDR-PHONE   # 이 화면에 공통으로 떠 있는 요소 id (칩 · 상단 바 · 로고 등)
    actions:
      - id: pos.initial.sell
        number: '1.1'
        label: Sell            # 화면에서 보이는 글자 그대로 (탭 title · 버튼명 · 칸 placeholder)
        kind: tab              # button | input | select | gesture | tab | link | sheet-close
        testids: [sell]        # names/pos.json 의 하나 이상 · 미매칭 허용(2.3)
        goes_to: pos.sell      # 다음 화면 id (optional · 액션이 다른 화면으로 이동할 때)
      - id: pos.initial.orders
        number: '1.2'
        label: Orders
        kind: tab
        testids: [orders]
        goes_to: pos.orders
      - id: pos.initial.settings
        number: '1.3'
        label: Settings
        kind: tab
        testids: [settings]
        goes_to: pos.settings
  - id: pos.cart
    number: '3'
    name: CART
    app: pos
    spec_ref: specs/screens/pos-payment-flow.md
    actions:
      - id: pos.cart.new_order
        number: '3.1'
        label: New order
        kind: chip
        testids: [chip-new-order]
      - id: pos.cart.add_customer
        number: '3.2'
        label: Add customer (Ask phone)
        kind: button
        testids: [POS-HDR-PHONE]           # ambient 요소라도 액션이면 여기서 재사용
        goes_to: cd.keypad                 # 다른 앱 화면으로 가는 액션도 유효
      - id: pos.cart.adjust                # 자식 액션 묶음(3.3)
        number: '3.3'
        label: Adjust product order
        kind: group
        children:
          - id: pos.cart.adjust.count
            number: '3.3.1'
            label: Adjust product count
            kind: stepper
            testids: [cart-item]
          - id: pos.cart.adjust.add_more
            number: '3.3.2'
            label: Add additional product
            kind: button
            testids: [products-next-customer]  # 참고용 · 실 매핑은 2.3
      - id: pos.cart.promotion
        number: '3.4'
        label: Add promotion
        kind: button
      - id: pos.cart.checkout
        number: '3.5'
        label: Checkout
        kind: button
        testids: [cart-pay]
        goes_to: pos.checkout
      - id: pos.cart.clear
        number: '3.6'
        label: Clear
        kind: button
        testids: [cancel-order-confirm]
```

### 2.2 필드 규칙

- **번호(`number`)**: 사람이 적는다. 자동 재번호 금지 — 자리수 깊이는 **3단(3.3.1)까지만 허용**. 넘으면 아래 그룹을 쪼개 자식 화면으로 올린다(Kyu 결정 1).
- **label**: 화면에서 보이는 글자 그대로. 명세서 언어 ≠ 실 버튼 라벨이면 **명세서를 따른다**(R004 · "줄임 없음") — 실 라벨이 다르면 `label_actual: "..."` 보조 필드 1줄.
- **kind**: 색 뱃지 분류용. `button | tab | chip | input | stepper | gesture | select | sheet-close | link | group`. 그룹은 자식만 있을 때.
- **testids**: `names/*.json` 의 안정 id 배열. 하나의 testID 가 2개 액션에 등장할 수 있다(예: `POS-HDR-PHONE` = ambient + action).
- **goes_to**: 액션이 "눌렀을 때 다음에 보일 화면" 이면 넣는다. 여러 개면 `goes_to_any: [...]`. 다음 화면이 **다른 레인(cd)** 이어도 허용 — 액션 맵은 앱 간 흐름까지 기록한다.
- **ambient**: 이 화면 전체에 떠 있는 요소(POS 번호 칩 등). 액션이면 `actions` 에 또 둔다 — 중복 허용.
- **spec_ref**: `specs/screens/<file>.md#<anchor>` 또는 `specs/flows/<file>.md`. 자동 생성(2단) 의 역탐색용.

### 2.3 testID 미매칭 처리

- 액션의 testids 가 비거나 실 testID 가 맵에 없으면 **"미매핑 액션"** 버킷(화면 박스 바닥에 접힌 작은 리스트). 뱃지 색은 무채 · 숫자 없음.
- 미매핑이 생기면 생성기(§3) 가 **경고 리포트** 1줄: `WARN unmapped testid "<id>" (screen=<s>) seen 7 times in traces`. 사람이 맵에 올려 매핑한다.

### 2.4 매니페스트에 어디 둘지

```yaml
# sim/apps/meros-pos-cd/manifest.yaml (추가 블록)
action_map:
  source: action-map/pos-cd.yaml        # 사람이 편집하는 정본(선언)
  build:  build/action-map.json         # 자동 생성 산출 (셸이 fetch)
  generator: scripts/build-action-map.mjs
```

- 코어 셸은 `build/action-map.json` 만 읽는다 — A4 유지(코어는 앱 모름).
- `source` 와 `build` 가 어긋나면 CI 가 차단(§7.2 테스트 1).

---

## 3. [REQ 2] 어떻게 만드나 — R016 "명세서에서 자동 생성"

### 3.1 입력 3종

1. **명세서 (SoT)**: `specs/screens/pos-payment-flow.md` · `customer-display.md` · `pos-order-detail.md` 의 테이블(요소 id · 위치 · 승인된 모습).
2. **testID 명칭표**: `sim/apps/meros-pos-cd/names/pos.json`(86건) · `names/cd.json`(71건). **`screen` 필드가 핵심** — 이걸로 screen→actions 묶는다.
3. **앱 코드**: `agilo-medusa-pos-fork/app/**` · `storeport/apps/customer-display/src/**` 의 `testID="..."` 실매칭(166 + 348건) + 그 위 `<Text>` 라벨.

### 3.2 생성 알고리즘 (요약 · scripts/build-action-map.mjs)

```
1) names/*.json 전체 읽어 screen 별로 testid 묶는다.
2) 각 screen 에 대해 action-map/pos-cd.yaml 의 declared actions 를 그대로 둔다 (사람 편집 우선).
3) declared 에 없는 testid 가 있으면 "unmapped" 섹션에 자동 추가 (kind=guessed · label=ko).
4) 명세서 파일에서 screen id 로 anchor 찾아 spec_ref 채운다.
5) flow/pos-cd-sync.yaml 의 전이로 declared action 의 goes_to 를 보강 (사람 값 있으면 그대로).
6) 결과 → build/action-map.json. SHA 가 CI 산출물.
```

- **사람 편집 우선**: 자동 산출은 미매핑만 추가 · 기존 값 덮어쓰지 않는다.
- **검증**: `sim/core/model/__tests__` 와 같은 결 — `test-action-map-schema.mjs`. missing `number` · 중복 `id` · 미존재 `goes_to` · 깊이 >3 → fail-loud.

### 3.3 MEROS POS + CD 첫 지도 초안 (화면 목록)

아래는 `names/*.json` 의 `screen` 필드 집합을 Kyu 예시 번호 규약으로 정리한 **첫 초안**이다. Kyu 가 번호·이름을 확정하면 생성기 입력에 바로 반영.

#### POS (`app=pos` · 10 화면)

| 번호 | 화면 id | 화면 이름 | 명세 근거 | 주요 액션 수 |
|---|---|---|---|---|
| 1 | pos.login | LOGIN | fork `app/login.tsx` | 3 (email · password · Sign in) |
| 2 | pos.sell | SELL | `pos-payment-flow.md` + fork `app/(tabs)/sell.tsx` | 7 (Products panel 11 testID → 액션 7개로 압축 — 상품 선택/스캔/Pickup 필터/닫기/다음 손님/경고 대기/경고 넘기기) |
| 3 | pos.cart | CART | `pos-payment-flow.md` | 6 (Kyu 예시 3.1~3.6 · 자식 2 포함) |
| 4 | pos.checkout | CHECKOUT | `pos-payment-flow.md` | 5 (Cash · Card · QRIS · Split · Tappable) |
| 5 | pos.tender.cash | CASH PAYMENT | `pos-payment-flow.md` | 5 (정확 · 반올림 · 100k · 기타 · 처리) |
| 6 | pos.tender.qris | QRIS PAYMENT | `pos-payment-flow.md` | 7 (Generate · Scan here toggle · Check · Simulate · Cancel QR · Cancel · New QR) |
| 7 | pos.tender.split | SPLIT TENDER | `pos-payment-flow.md` | TBD (남은 금액 · 결제 수단 반복) |
| 8 | pos.success | PAYMENT SUCCESSFUL | `pos-payment-flow.md` | 3 (Hand over · 영수증 · Ask phone on display(폐지됨)) |
| 9 | pos.orders | ORDERS | `pos-order-detail.md` | TBD (목록 · 검색 · 상태 필터 · 행 탭) |
| 10 | pos.order_detail | ORDER DETAIL | `pos-order-detail.md` | TBD (환불 · 영수증 재인쇄 · 취소) |
| 11 | pos.settings | SETTINGS | 없음(fork) | 4 (Region · Sales channel · Stock location · Printer) |

POS 공통 ambient: `POS-HDR-PHONE` 6상태 칩 · `meros-logo-wordmark` · 초기화 아이콘(`POS-RESET-CD`) · 레지스터 메뉴.

#### CD (`app=cd` · 12 화면 · 손님 화면 = 상태 조합으로 선택되는 패널 묶음)

| 번호 | 화면 id | 화면 이름 | 명세 근거 | 주요 액션 수 |
|---|---|---|---|---|
| C1 | cd.welcome | WELCOME (대기) | `customer-display.md` layout rule | 0 (손님 인터랙션 없음 · ambient 로고) |
| C2 | cd.order_list | ORDER LIST (building/tendering none) | `CD-ORDER-LIST` · `CD-ENTER-PHONE-BTN` | 1 (Enter phone number) |
| C3 | cd.keypad | ENTER PHONE (keypad) | `CD-KEYPAD` | 13 (0~9 · Del · OK · Skip) |
| C4 | cd.first_visit | FIRST VISIT CONFIRM | `CD-FIRST-VISIT` | 2 (Continue · Change number) |
| C5 | cd.confirm | CONFIRM PHONE | `CD-CONFIRM` | 2 (맞아요 · 번호 수정) |
| C6 | cd.qris_full | QRIS QR (big) | `CD-QRIS-QR` | 1 (Enter phone number) |
| C7 | cd.payment_complete | PAYMENT COMPLETE (3초) | `CD-PAYMENT-COMPLETE` | 0 |
| C8 | cd.earned | POINTS EARNED | `CD-EARNED` | 0 (10초 자동) |
| C9 | cd.skipped | SKIPPED | `CD-SKIPPED` | 1 (Enter phone number) |
| C10 | cd.failed | PAYMENT FAILED | `CD-FAILED` | 0 |
| C11 | cd.thankyou | 감사합니다 | `CD-THANKYOU` | 0 (5초 자동) |
| C12 | cd.receipt_full | RECEIPT (full) | `CD-RECEIPT-FULL` | 1 (Get points CTA) |
| C13 | cd.receipt_mini | RECEIPT (mini · 좌 1/3) | `CD-RECEIPT-MINI` + `CD-LEFT-REMAINING` | 0 (passive panel · 결제완료·분할 등 상황 따라 전환) |

CD ambient: `CD-CHIP-ORDERNUM` #N 칩 · 초기화 아이콘(`POS-RESET-CD` 트리거).

### 3.4 액션 표 (Kyu 예시 재현 — INITIAL/SELL/CART 3화면만 샘플 · 나머지는 생성 후 Kyu 승인)

#### 1 INITIAL SCREEN (= POS 로그인 직후 Sell 탭 랜딩)

| 번호 | 액션 이름 | kind | testids | goes_to |
|---|---|---|---|---|
| 1.1 | Choose Sell | tab | `(tabs)` 라우트 "sell" | 2 SELL |
| 1.2 | Choose Orders | tab | `(tabs)` 라우트 "orders" | 9 ORDERS |
| 1.3 | Settings | tab | `(tabs)` 라우트 "settings" | 11 SETTINGS |

#### 2 SELL

| 번호 | 액션 이름 | kind | testids | goes_to |
|---|---|---|---|---|
| 2.1 | Add product (상품 선택) | select | `product-list` 안의 품목 행 (실 testID 품목별) | 3 CART (sheet 열림) |
| 2.2 | Scan QR | button | `sell-scan-qr` | — (스캐너 모달) |
| 2.3 | Pickup filter | select | `products-pickup` | — |
| 2.4 | Next customer | button | `products-next-customer` | dialog (2.5·2.6) |
| 2.5 | Keep waiting | button | `next-customer-keep-waiting` | — (닫기) |
| 2.6 | Next customer anyway | button | `next-customer-anyway` | 1 INITIAL(sell reset) |
| 2.7 | Close product list | gesture | `products-close` | — |

#### 3 CART (= Kyu 예시)

| 번호 | 액션 이름 | kind | testids | goes_to |
|---|---|---|---|---|
| 3.1 | New order | chip | `chip-new-order` | — (새 주문 분기) |
| 3.2 | Add customer (Ask phone) | button | `POS-HDR-PHONE` (ask 상태) | C3 CD.KEYPAD |
| 3.3 | Adjust product order | group | — | — |
| 3.3.1 | Adjust product count | stepper | `cart-item` 안 + / - | — |
| 3.3.2 | Add additional product | button | (Sell 탭 복귀) | 2 SELL |
| 3.4 | Add promotion | button | (promotion 모달 testID 필요) | — |
| 3.5 | Checkout | button | `cart-pay` | 4 CHECKOUT |
| 3.6 | Clear | button | `cancel-order-confirm` | — (주문 비움) |

> **집계**: MEROS 첫 지도 초안 = 화면 24개(POS 11 + CD 13) · 액션 ≈ 95개(POS ≈ 50, CD ≈ 45 · Kyu 번호·이름 확정 전 추정).

---

## 4. [REQ 3] 기록 ↔ 액션 매핑

### 4.1 지금 기록 모양

`sim/core/shell/app.js:13` 에 선언된 step = `{ n, app, kind, selector, testid, name, value, screen, viewport, serverState }`. testID 와 screen 이 둘 다 들어 있다.

### 4.2 매핑 규칙

```
step → action:
  1) (app, screen, testid) 3튜플로 action.testids 를 역색인에서 찾는다.
  2) 단일 매칭이면 그 액션에 "밟음"(색 초록 · R002) 뱃지로 step# 붙인다.
  3) 중복 매칭(한 testID 가 두 액션에 등장)이면 screen 으로 1차 가지치기.
     그래도 중복이면 "action_hint" (step.value · step.kind) 로 나눈다 · 그래도 중복이면 **첫 매칭 1개**만 초록 + 다른 매칭은 소회색 뱃지.
  4) 매칭 0개면 "미매핑 액션" 버킷(2.3) 에 testid 그대로 적재 · 뱃지는 빨강(경로 외)으로.
```

### 4.3 기존 시나리오 변환 (53ca02d292 등)

- `sim/apps/meros-pos-cd/proposals/P-1130-1718.json` 류 시나리오 fixture 는 step 배열을 그대로 가진다.
- 변환기 `scripts/convert-trace-to-actions.mjs`: 위 매핑을 전체에 돌려 "지나갈 길" (= scenario expected action ids) 를 산출 → 설계심 셸이 그 배열을 받으면 시나리오 모드에서 노랑으로 깐다.
- 기존 fixture 는 손대지 않는다 — 변환은 런타임.

### 4.4 못 맞추는 클릭

- scenario 모드에서 scenario 에 없는 액션을 누르면 **빨강**(경로 외 · R002 네 번째 색) · 지도 아래 "경로 외 액션 n 개" 배지. 기존 overflow 박스(`app.js:1549 'chip-overflow'`) 를 **액션 단위**로 재활용.
- free 모드에서는 **색 분기 없음** — 모두 초록. 미매핑만 빨강(= 명세 외 UI 를 건드렸다는 신호).

---

## 5. [REQ 4] 어떻게 그리나 — 화면 박스 + 액션 줄

### 5.1 레이아웃

```
┌────────────────────────── map-section (R060 세로 드래그 ↕) ──────────────────────────┐
│  [자유 ◉  시나리오 ◯]   [전체 보기 ◯ · 지나갈 길만 ◉]   <경로 PICK ▾>   ⌃ 접기        │
├─────────────────────────────────────────────────────────────────────────────────────┤
│ ┌── 1. INITIAL SCREEN  (pos · spec_ref) ──────────────────────────────────────────┐ │
│ │  1.1 Choose Sell         [tab]   → 2 SELL              ✓1                        │ │
│ │  1.2 Choose Orders       [tab]   → 9 ORDERS            ○                         │ │
│ │  1.3 Settings            [tab]   → 11 SETTINGS         ○                         │ │
│ └──────────────────────────────────────────────────────────────────────────────────┘ │
│  ↓                                                                                   │
│ ┌── 2. SELL (pos) ────────────────────────────────────────────────────────────────┐ │
│ │  2.1 Add product         [select] → 3 CART             ✓3 ✓5 ✓7                  │ │
│ │  2.2 Scan QR             [button] → —                  ○                         │ │
│ │  2.3 Pickup filter       [select] → —                  ○                         │ │
│ │  2.4 Next customer       [button] → dialog(2.5|2.6)    ○                         │ │
│ └──────────────────────────────────────────────────────────────────────────────────┘ │
│  ↓                                                                                   │
│ ┌── 3. CART (pos) ────────────────────────────────────────────────────────────────┐ │
│ │  3.1 New order           [chip]                        ○                         │ │
│ │  3.2 Add customer        [button] → C3 ENTER PHONE     ✓9                        │ │
│ │  3.3 Adjust product order [group]                                                │ │
│ │    3.3.1 Adjust count    [stepper]                     ✓8                        │ │
│ │    3.3.2 Add more        [button] → 2 SELL             ○                         │ │
│ │  3.4 Add promotion       [button]                      ○                         │ │
│ │  3.5 Checkout            [button] → 4 CHECKOUT         ✓10                       │ │
│ │  3.6 Clear               [button]                      ○                         │ │
│ └──────────────────────────────────────────────────────────────────────────────────┘ │
│  … 이어서 4~11, C1~C13                                                              │
│  ╔ 미매핑 액션 (2) · pos.cart ╗ 🔴                                                   │
│  ║ unknown-testid-xxx (3회)                                                          │
│  ╚═══════════════════════════╝                                                      │
└─────────────────────────────────────────── 손잡이 ⇕ ─────────────────────────────────┘
```

### 5.2 색 4단계 (R002)

| 색 | 상태 | 자유 모드 | 시나리오 모드 |
|---|---|---|---|
| 무채 | 안 가본 길(기본) | 기본 | 기본 (지나갈 길 아님) |
| 노랑 | 지나갈 예정(시나리오 경로) | — (없음) | scenario.expected 에 있는 액션 |
| 초록 | 실제로 밟음 | 자유에서 누름 | 시나리오에서 누름 |
| 빨강 | 경로 외 · 미매핑 | 미매핑만 빨강 | scenario 에 없는 액션을 누른 경우 + 미매핑 |

- 뱃지에 **step# 복수 표기** 허용 (`✓1 ✓5 ✓7` — 같은 액션을 세 번 밟았다). 같은 액션 세 번 = 재방문(지금 `revisitAt` 로 하는 것 그대로).

### 5.3 안 가본 길 (R003)

- 뱃지 `○` 를 미매핑 아닌 모든 "자유 모드 미방문" 액션에 붙인다 (`app.js:1518` 의 `.map-unvisited-badge` 그대로 이름 재사용).
- 자유 모드 **전체 화면 자체가 미방문** 이면 박스 머리에도 작은 `○` (예: "9 ORDERS ○").

### 5.4 자유 vs 시나리오 (R059 후반부)

- `state.testMode = 'free' | 'scenario'` — V-2 에서 이미 토글 있음 (`app.js:1362`). 그대로 쓴다.
- 자유: 맵 전체 노출 · 누르면 그 액션 초록 (지금 trace 1건 = step 1건 = action 1건).
- 시나리오: scenario fixture 의 expected action id 집합을 노랑으로 깔고 · 누르면 초록으로 교체 · 외 액션은 빨강.

### 5.5 R060 — 섹션 크기 + 전체/지나갈 길만

- **크기**: `map-section` 세로 드래그 손잡이 (iframe 프레임 손잡이와 같은 결 — `app.js:757` 에 이미 안내 문구). 저장 범위 = **localStorage 사용자 단위**(결정 5).
- **보기 토글**:
  - 전체 — 위 §5.1 그대로
  - 지나갈 길만 — scenario 모드 전용. scenario 의 expected action ids 로 **액션 줄만** 거른다. 해당 화면에 그 액션이 없으면 **박스 자체도** 접어 숨긴다.
  - 자유 모드일 때 토글은 비활성(회색) — 지나갈 길이 없음.

### 5.6 말풍선 · ＋(새 단계) 의 붙는 위치 변경

- 지금(V-1): `app.js:1485 chip onClick` · `app.js:1527 insertWrap` 는 **셀** 단위.
- 바뀐 뒤: **액션 단위** — 액션 줄 끝 `💬 n` 아이콘 · 액션 사이 `＋` 버튼. `insertMenuAt` 는 `{screen_id, action_id}` 튜플로 바뀐다.
- `renderEventPicker(i, pathEvents)` 의 pathEvents 도 **그 액션 이후 가능한 EVENT** (= flow yaml 의 현재 상태 전이) 로 좁힌다.

---

## 6. [REQ 5] 기존 요구와 부딪히는 점

| 기존 | 상태 | 어떻게 처리 |
|---|---|---|
| R004 "맵 한글 · 줄임 없음" | 유지 · 강화 | label 은 명세 언어 그대로. Kyu 예시 영문(ADJUST PRODUCT COUNT) 가 아닌 **명세서 표기(Add customer · Checkout)** 를 정본으로. 현재 `cellLabel()` (`app.js` 공식 명칭표) 는 **testID→label** 이므로 액션 모델에선 **직접 label** 을 쓴다 — 코드 1줄 기능 교체. |
| mapMode '단계'|'화면' 토글 (R-?) | **폐지** | `app.js:1349-1360 seg` · `state.mapMode` · `app.js:1309 if (mapMode === 'screen')` 분기 전원 삭제. 액션 맵이 "화면 박스 안 액션" 하나뿐. |
| R013 ⑦ "단계 기록 → 맵 통합" | 유지 · 세분화 | 말풍선·＋ 의 붙는 위치가 **step → action** 으로 바뀜. 기록 패널은 V-1 에서 이미 제거됨 — 여기선 데이터만 액션 단위로 재색인. |
| R034 S8 | 같음(R013 의 재진술) | R013 과 함께 처리. |
| V-2 색 4단계 (R002) | **확장** | 현 코드는 walked/expected 2단 (`app.js:1461 colorClass`). "미매핑=빨강" 분기와 "미방문 화면 전체=○" 를 추가. |
| V-3~V-7 (`plans/sim-fix-20261202.md`) | 순서 조정 필요 | V-3~V-7 은 "자유 테스트 완성" · "시나리오 재생 자동화" 등 액션 맵을 **쓰는 쪽**. 액션 맵 라운드가 앞서야 V-3~V-7 코드가 안 바뀌어도 자동 흡수. 본 계획서가 **V-3 앞**에 들어감. |
| R-β3(sim-ai-proposal) 제안 = 진짜 브랜치 | 간섭 없음 | 제안 체인은 **코드 브랜치**를 iframe 으로 바꾸는 축. 액션 맵은 **설계심 UI**. 서로 독립. |
| cells / paths.json | 유지 but 숨김 | 상태 머신 셀은 내부(테스트 매칭용) 로만 유지. 설계심 UI 에는 노출 안 함. **삭제는 금지** — 매칭·impact 검증에 필요. |

---

## 7. [REQ 6] 라운드 쪼개기 · Kyu 결정 · 그림

### 7.1 라운드 (M0 허브 · 라운드당 30~45분)

| 라운드 | 허브 | 파일 | 할 일 | 수용 조건 |
|---|---|---|---|---|
| R-α1 | M0 | `plans/sim-action-map-20261203.md` | 본 계획서(이 PR). Kyu 결정 1~5 확정. | Kyu 승인. |
| R-α2 | M1 | `sim/apps/meros-pos-cd/action-map/pos-cd.yaml` + `scripts/build-action-map.mjs` + manifest 블록 | 데이터 모델 선언 + 생성기 + CI 테스트 | `node scripts/build-action-map.mjs` 성공 · schema 테스트 green · unmapped 리포트 0줄 (초안 기준). |
| R-α3 | M2 | `sim/apps/meros-pos-cd/action-map/pos-cd.yaml` | 24화면 · 95액션 번호·이름 확정 (Kyu 승인 후 반영) | 생성기 2회 돌려도 diff 0. |
| R-β1 | M3 | `sim/core/shell/app.js` | `renderMap()` 를 **화면 박스 + 액션 줄** 렌더러로 교체. mapMode 토글 삭제. `cellLabel` → `actionLabel` 교체. | 셸 수동 실기 OK · 기존 e2e green. |
| R-β2 | M3 | `sim/core/shell/app.js` | 색 4단계(R002 확장) · 미매핑 버킷 · ○ 뱃지 · 화면 머리 ○. | 자유/시나리오 두 모드에서 색 매트릭스 수동 실기. |
| R-β3 | T1 | `sim/core/shell/app.js` + CSS | R060 크기 조절 · 전체/지나갈 길만 토글. | 드래그 저장 → 새로고침 유지. 토글 전환 즉시 반영. |
| R-γ | T2 | `sim/core/shell/app.js` + fixture | 말풍선·＋ 를 **액션 단위**로 이전. `insertMenuAt = {screen_id, action_id}`. | 말풍선 send/approve 일주. |
| R-δ | T2 | `scripts/convert-trace-to-actions.mjs` + fixture | 기존 시나리오(53ca02d292 등) 변환기 · scenario expected action ids 를 셸에 주입. | 기존 fixture 3건을 변환해 시나리오 모드에서 노랑으로 뜸. |
| R-ε | T0 | 문서 (`specs/sim/*.md`) | 액션 맵 스키마 · 생성기 CLI · 색 매트릭스 문서화. R004 · R013 · R034 상태 완료 전환. | docs-only · T0 §11 착지. |

### 7.2 CI · 가드

1. **schema 가드** — `action-map/pos-cd.yaml` JSON Schema 검증. 깊이 >3 · 중복 번호 · goes_to 미존재 → fail.
2. **unmapped 가드** — 생성기 unmapped 목록이 N 이상이면 PR 실패(초기 threshold = 0 · 명세 테스트 fixture 제외).
3. **mapMode 사용 금지** — `grep -rE "mapMode|map-mode" sim/core/` 결과 0줄.
4. **R-id 자동 전환** — R059/R060/R002/R003/R013/R034/R004 는 라운드 수용 조건 통과 시 ledger 에서 `state_manual='완료'` 로 전환(수동).

### 7.3 Kyu 결정 칸

| # | 결정 필요 | 기본 제안(승인 전까지 작업 보류) |
|---|---|---|
| 1 | 액션 번호 자릿수 최대 깊이 | 3단(`3.3.1`) — 더 깊어지면 자식 화면으로 승격 |
| 2 | 액션 label 언어 — 영/한 혼재 처리 | 명세서 언어가 **정본** · 실 버튼 라벨이 다르면 `label_actual` 1줄 추가(괄호로 보조 표기) |
| 3 | 자유 모드에서 "미매핑 클릭" 색 | 빨강(= 명세 밖 UI 눌림 경고) |
| 4 | 안 가본 "화면" 전체 표시 | 박스 머리에 작은 `○` — 액션 내부 ○ 와 별개 · 스캔성을 위해 |
| 5 | R060 섹션 크기 저장 범위 | localStorage 사용자 단위 (셸 방문자가 혼자라서 충분) |

### 7.4 완성 그림 (ASCII)

```
┌───────────────────────────── 설계심 상단 (map-section · R060 ⇕) ──────────────────────────────┐
│ [자유 ◉  시나리오 ◯]   [전체 보기 ◯ · 지나갈 길만 ◉]   <PATH: PAY-HAPPY-CASH ▾>    ⌃ 접기   │
├────────────────────────────────────────────────────────────────────────────────────────────────┤
│  ┌─ 1. INITIAL SCREEN (pos) ────────────────────────────────┐                                  │
│  │  1.1 Choose Sell    [tab]  → 2 SELL        ✓1            │                                  │
│  │  1.2 Choose Orders  [tab]  → 9 ORDERS      ○             │                                  │
│  │  1.3 Settings       [tab]  → 11 SETTINGS   ○             │                                  │
│  └──────────────────────────────────────────────────────────┘                                  │
│       │  ＋ 새 단계                                                                             │
│  ┌─ 2. SELL (pos) ──────────────────────────────────────────┐                                  │
│  │  2.1 Add product    [select] → 3 CART      ✓3 💬2        │                                  │
│  │  2.2 Scan QR        [button]              ○             │                                  │
│  │  2.4 Next customer  [button]              ○             │                                  │
│  └──────────────────────────────────────────────────────────┘                                  │
│       │                                                                                         │
│  ┌─ 3. CART (pos) ──────────────────────────────────────────┐                                  │
│  │  3.2 Add customer   [button] → C3 ENTER PHONE   🟡(길)   │  ← 시나리오 노랑 (지나갈 길)    │
│  │    3.3.1 Adjust count [stepper]             ✓5 💬1       │                                  │
│  │  3.5 Checkout       [button] → 4 CHECKOUT   ✓6           │                                  │
│  └──────────────────────────────────────────────────────────┘                                  │
│       │                                                                                         │
│  ┌─ 4. CHECKOUT (pos) ──────────────────────────────────────┐                                  │
│  │  4.1 Cash           [button] → 5 CASH       ✓7           │                                  │
│  │  4.2 Card           [button] → ?            ○             │                                  │
│  │  4.3 QRIS           [button] → 6 QRIS       ○             │                                  │
│  └──────────────────────────────────────────────────────────┘                                  │
│       ┌ 미매핑 액션 (1) · pos.cart ┐ 🔴                                                         │
│       │ unknown-testid-abc (1회)   │                                                            │
│       └───────────────────────────┘                                                            │
│                                                                              손잡이 ⇕          │
└────────────────────────────────────────────────────────────────────────────────────────────────┘
```

범례: `✓n` 밟음(초록 · n=step#) · `○` 안 가본 길 · `🟡(길)` 시나리오 지나갈 길 · `💬n` 말풍선 n 개 · `＋` 액션 사이 새 단계 · `🔴` 경로 외/미매핑.

---

## 8. 수락 기준 (Kyu 승인 뒤 라운드 전체 녹색)

1. 설계심 맵이 `renderMap()` 한 번에 **24 화면 박스 + 95 액션 줄**로 렌더되고, mapMode(단계/화면) 코드가 0줄이다.
2. 자유 모드에서 임의 액션을 누르면 즉시 초록 + step# · 미매핑 클릭은 빨강 · 안 가본 액션에 ○.
3. 시나리오 fixture 1건을 골라 "지나갈 길만" 체크하면 그 화면·액션만 남고 노랑(미밟음)/초록(밟음)/빨강(경로 외)로 구분된다.
4. map-section 손잡이 드래그 → 새로고침 유지.
5. 액션 맵 yaml 1곳만 바꾸고 `node scripts/build-action-map.mjs` 돌리면 셸에 즉 반영(iframe 재부팅 없이 F5).

---

## 9. 메모

- "MEROS" 는 코드/디렉토리에 노출 금지(CLAUDE.md §0). 이 계획서는 `plans/` 문서라 허용되는 범위이지만, 생성될 yaml·json 파일명·identifier 에는 `meros-pos-cd`(앱 id) 만 들어간다 — 추가 노출 없음.
- 포트-트리 규약은 본 계획서와 무관(설계심 셸은 relay 8090/8091 그대로).
- 액션 맵은 **설계 산출물**(명세의 자식). 실 테스트 자동화(Playwright) 는 별도 — 액션 맵이 "셀렉터 소스" 가 되면 그때 `data-action-id` 등 코드 변경 PR 이 생길 수 있다. **본 PR 범위 밖**.
