# 계획서 — 손님 화면 결제 후 흐름(Points earned → 감사합니다 → Welcome) · M1-1202-C

범위: 결제 완료 뒤 손님 화면이 "Points earned 5초 → 감사합니다 5초 → Welcome(또는 다음 카트)" 로 전환되도록 하는
서버·CD 앱·POS 삼파전 사전 합의. 제품 코드는 이 라운드에서 **한 줄도 고치지 않는다**.

**근거 원장**
- `ledger/decision-cd-thankyou-20261202.md` (Kyu 16:31 · 17:12 "A 로 해줘" · 17:08 정정) — 정본.
  R-E · 11-29 규칙 9(Skip 뒤)를 **대체**. 11-30 R-A·R-B·R-C·R-C2·R-D 는 그대로 유효.
- `ledger/decision-kyu-cd-handover-phone-20261130-1718.md` — R-A·R-B 30초 · R-C 초기화 · R-C2 Ask Phone.
- `ledger/decision-cd-occupancy-20261129.md` — 규칙 1~8 유지 · 규칙 9 는 이번 결정으로 대체.
- `plans/cd-occupancy-20261129.md` — §2 상태 모델·§2.3 `deriveCdOccupancy` · §2.4 랭킹.

**관련 선행 / 열린 작업**
- storeport `origin/main` — `deriveCdOccupancy` 4상태 · `CD_POINTS_EARNED_WINDOW_MS=5000` · `CD_SKIPPED_WINDOW_MS=5000` 이미 머지.
- storeport `proposal/P-1130-1718` (M1-1130-AH·AI) — R-A `handover_wait_sec` · R-E EarnedPanel 5s 뒤 "Thank you only" 영원 유지 · R-A·R-B 서버 전이 pure 판정자. **설계심 승인 전 draft** (아직 머지 안 됨).

---

## 1. 대사표 — 결정 "최종 흐름" 각 줄 ↔ 현재 코드

판정: **됨** = 결정과 일치 · **고침** = 코드 수정 필요 · **신규** = 코드/명세 신설 필요.

### 1.A · 손님 1 (적립 완료 경로)

> 입력 완료 → Points earned 5초 → 감사합니다 5초(이름·포인트 가림) → Welcome

| 포인트 | 파일 : 줄 | 지금 동작 | 판정 |
|---|---|---|---|
| 입력 완료(Correct) → `customer_flow_state='confirmed'` + `customer_flow_confirmed_at=now` 세팅 | storeport `apps/commerce-core/src/modules/register_session/service.ts:1262` (`updates.customer_flow_confirmed_at = patch.confirmed_at`) | 세팅됨 (POS Correct → `confirm_phone` → service 가 confirmed_at 세팅) | **됨** |
| Points earned 패널(이름·포인트·"Thank you for your loyalty") 노출 | CD `apps/customer-display/src/components/cd-sync/EarnedPanel.tsx` (origin/main) · selector = `cd-screen-selector.ts:58` (`confirmed + paid → earned`) | 노출됨. **5초 뒤 전환 UI 없음** — EarnedPanel 자체는 always-on. 서버 `deriveCdOccupancy` 가 5초 뒤 `finished` 를 돌려주지만 **snapshot 자체는 그대로** (`isPostSettlementStale` 가 confirmed 를 가드) · `pickBestSnapshot` 랭킹 ①이 oldest paid_at 로 lock-in · 다음 카트에 상품이 없으면 EarnedPanel 영구 유지. | **고침** — EarnedPanel 5초 뒤 "감사합니다" 전용 화면으로 교체 (이름·포인트 가림). |
| 감사합니다 5초 전용 상태 (이름·포인트 가림) | **없음**. proposal `P-1130-1718` 의 `apps/customer-display/src/components/cd-sync/EarnedPanel.tsx` 는 5s 뒤 "Thank you" 만 보여주되 **영원히 유지**. | 영원히 유지는 결정과 어긋남 (결정: 감사합니다 5초만). | **고침** — 감사합니다 상태의 "5초만" 타이머 추가 + 그 뒤 Welcome/다음 카트. |
| Welcome 전환 트리거 (= 서버가 `finished`/`released` 로 승격 → `pickBestSnapshot` 이 paid snapshot 을 떨어뜨림 → CD 는 MainScreen) | storeport `lifecycle.ts:203` `deriveCdOccupancy` · `confirmed + elapsed ≥ CD_POINTS_EARNED_WINDOW_MS (5000) → finished`. CD = `app/index.tsx:320-406` (cdSnapshot=null → MainScreen fallback). | 현재 5초 윈도 뒤 `finished` 판정 자체는 도달하지만, **released 되기 전에는 occupant lock-in 유지** → MainScreen 복귀 안 됨. `shouldAutoReleaseFinishedOccupant` 는 "다른 active+상품 카트" 가 있어야만 발사. | **고침** — "끝남" 정의 자체를 감사합니다 5초 경과(=총 10초)로 늘리고, finished + 다음 카트 없음 상태에서도 MainScreen 복귀 경로를 서버가 보장. |
| 다음 카트에 상품이 있으면 그 카트 화면 | storeport `lifecycle.ts:323` `pickBestSnapshot` · rank ① occupant 가 released 되면 ② active 승격. `shouldAutoReleaseFinishedOccupant` 가 자동 release. | 현재 5초 윈도 뒤 자동 release → 다음 카트 승격. | **됨** (단, "끝남" 시각이 5초→10초로 바뀜 — 자동 release 타이밍도 그만큼 뒤로). |

### 1.B · Skip / 자동 SKIP 경로

> 손님 Skip 또는 R-B 자동 SKIP → Skipped 5초 → 감사합니다 5초 → Welcome

| 포인트 | 파일 : 줄 | 지금 동작 | 판정 |
|---|---|---|---|
| Skipped 패널 노출 | CD `apps/customer-display/src/components/cd-sync/SkippedPanel.tsx` · selector `cd-screen-selector.ts:61` (`skipped → skipped`). | 노출됨. "Phone entry skipped" · "No loyalty points will be added…" 텍스트. | **됨** (문구). |
| Skipped 5초 타이머 (앱 쪽 `skippedDismissed`) | CD `app/index.tsx:447-472` (origin/main) `SKIPPED_DISMISS_MS = 5000`. | 5초 뒤 `skippedDismissed=true` → `cdSnapshot=null` → MainScreen. | **고침** — **중간에 감사합니다 5초**가 필요. 현재는 Skipped → 바로 Welcome. |
| 감사합니다 5초 전용 상태 (Skipped 뒤) | **없음**. | — | **신규**. |
| Welcome 전환 | 위 `skippedDismissed` 로 MainScreen. | 5초 뒤 즉시 Welcome. | **고침** — Skipped 5초 → 감사합니다 5초 → Welcome(=총 10초). |
| R-B 자동 SKIP 트리거 (`last_digit_at` + `keypad_timeout_sec`) | storeport `proposal/P-1130-1718` `lifecycle.ts isKeypadIdleSkipDue` + `service.applyPhoneTimeoutsForRegister` (draft) | draft · main 미반영. 작동 시 `customer_flow_state='skipped'` + `skipped_at=now` 세팅 → 위 Skipped 경로 공유. | **신규**(라운드 외 — 승인 뒤 M1-1130-AI 머지에서 처리). 이번 라운드는 "진입하면 Skipped 로 떨어진다" 를 전제. |

### 1.C · POS Hand over 시 CD 거동

> Hand over 뒤에도 감사합니다 화면까지는 다 보여줬으면 좋겠어.

| 포인트 | 파일 : 줄 | 지금 동작 | 판정 |
|---|---|---|---|
| Hand over 시 `request-cd-release` 발사 → `cd_release_requested_at=now` | storeport `src/api/admin/pos/orders/[id]/request-cd-release/route.ts` (머지 완료) + `service.requestCdReleaseForOrder` | POS `app/checkout/success/[orderId].tsx` 측 호출은 M1-1129-G 라운드에서 추가 (pos-m1 `app/checkout/success/[orderId].tsx:169-179` `onHandOver` — 호출 코드 유무 확인 필요). | **됨** (서버 측) / **고침 필요 가능성** (POS 측 호출 유무 — §6 Kyu 질문 Q3). |
| "진행 중이면 대기, 끝나면 즉시 released" 서버 승격 | storeport `service.ts:1742` `finalizeReleaseRequestsForRegister` · `deriveCdOccupancy` 가 `finished` 를 돌려주는 순간 `cd_released_at=now`. | 작동. **현재 5초 뒤 finished** — Hand over 뒤 "감사합니다까지 보여준다" 는 요구와 어긋남 (감사합니다 5초가 새 in_progress 윈도 안에 포함되어야). | **고침** — in_progress 윈도를 10초로 확장하면 Hand over 뒤에도 감사합니다 5초가 자연히 지나간 뒤에야 released. |
| R-A (Hand over 뒤 손님 무입력 30초 → 초기화) | storeport `proposal/P-1130-1718` `lifecycle.ts isHandoverResetDue` (draft) + `handover_wait_sec` 설정 | draft · main 미반영. R-A 는 "입력창 열려 있는데 손님이 **한 글자도 안 침**" 분기용. 적립 완료(confirmed) 경로와 서로 배타. | **그대로 유효** (라운드 외). |

### 1.D · POS Payment 잠금 해제 조건 (규칙 4 재해석)

> Payment 해제 = 앞 손님 **끝남** 또는 캐셔 초기화 아이콘.

| 포인트 | 파일 : 줄 | 지금 동작 | 판정 |
|---|---|---|---|
| POS `paymentLocked` 로컬 판정식 | pos-m1 `app/checkout/[draftOrderId].tsx:134` · `occupant.state === 'in_progress' && occupant.order_id !== draftOrderId` | 식 자체는 OK. `occupant.state` = `deriveCdOccupancy().state`. | **됨** (POS 로컬 식). |
| 서버 `derivePaymentLocked` | storeport `lifecycle.ts:445+` · `occupant.state !== 'in_progress' → false` | 식 자체는 OK. | **됨** (서버 식). |
| "끝남" 정의 (=in_progress → finished 전이 시각) | `deriveCdOccupancy` confirmed+5000 / skipped+5000 → finished. | **고침 대상**. 결정 = **감사합니다 5초 경과** = confirmed/skipped 로부터 10초. | **고침** — `CD_POINTS_EARNED_WINDOW_MS` · `CD_SKIPPED_WINDOW_MS` 를 10_000 으로 늘리거나, `CD_THANKS_WINDOW_MS=5000` 를 둘 중간 상태로 추가(§2 참조). 둘 다 "payment_locked 해제 시각" 은 동일하게 **10초 뒤**. |
| 다음 카트 자동 승격 (`shouldAutoReleaseFinishedOccupant`) | `lifecycle.ts:286` · occupant 가 `finished` 이고 다른 active+상품 카트가 있으면 자동 release. | 식 자체는 OK. finished 시각이 위 10초로 밀리면 동일한 로직으로 자동 승격. | **됨**. |

### 1.E · 캐셔 초기화 / Ask Phone (R-C · R-C2)

| 포인트 | 파일 : 줄 | 지금 동작 | 판정 |
|---|---|---|---|
| R-C 초기화 버튼 (`reset-customer-display` · 44pt · ②③④⑤⑥ 상태) | pos-m1 `components/customer-display/*` + checkout 화면들 | 공용 아이콘 신설 라운드(M1-1129-G) 작업 중 (별도 라운드). | **그대로 유효** (이 라운드 외). |
| R-C2 Ask Phone (= 옛 Re-enter · 입력 중 자리 보존) | pos-m1 `components/customer-display/CustomerPhoneStatus.tsx` | 옛 "Re-enter" 문구 삭제 · "Ask Phone" 통일 라운드 진행 (별도). | **그대로 유효** (이 라운드 외). |
| R-E "감사합니다" 뒤 재입력(Ask Phone) 호출 허용? | — | 결정 미명시. 감사합니다 상태 중 캐셔가 Ask Phone 누르면 어떡할지. | **Kyu 질문 Q1** (§6). |

### 1.F · 요약 (대사 25줄 · 됨 9 · 고침 10 · 신규 6)

| # | 대사 | 판정 |
|---|---|---|
| 1 | Correct → confirmed + confirmed_at 세팅 | 됨 |
| 2 | Points earned 패널 노출 | 됨 |
| 3 | 5초 뒤 이름·포인트 가림 ("감사합니다"만) | 고침 |
| 4 | 감사합니다 5초만 유지 | 신규 (타이머 + 신 UI 분기) |
| 5 | 감사합니다 뒤 Welcome(또는 다음 카트) | 고침 (현재는 영원히 유지 or finished occupant lock-in) |
| 6 | Skipped 패널 5초 | 됨 |
| 7 | Skipped 뒤 "감사합니다 5초" | 신규 |
| 8 | 감사합니다 뒤 Welcome | 고침 (현재는 Skipped 바로 뒤 Welcome) |
| 9 | Hand over 시 POS = Sell | 됨 |
| 10 | Hand over 시 CD = 감사합니다까지 보여줌 | 고침 (in_progress 윈도 10s 확장) |
| 11 | 다음 카트에 상품이 있으면 그 카트 승격 | 됨 (랭킹 그대로 · 승격 시각만 뒤로) |
| 12 | Payment 해제 = 앞 손님 끝남 | 고침 (끝남 = 10s 뒤) |
| 13 | Payment 해제 = 캐셔 초기화 | 됨 (R-C 라운드 외) |
| 14 | 초기화 아이콘 상태 무관 즉시 | 됨 (`release-cd` 엔드포인트) |
| 15 | 번호 칩 점유 중 카트 번호 | 됨 (라운드 외 UI) |
| 16 | 자동 시간 초과 없음 (11-29 규칙 7) | 됨 (R-A·R-B 로 교체 · 라운드 외) |
| 17 | R-A 30초 매장 설정 | 신규 (별도 라운드) |
| 18 | R-B 30초 매장 설정 | 신규 (별도 라운드) |
| 19 | R-C2 "Ask Phone" 통일 | 됨 (라운드 외 UI) |
| 20 | R-E Points/Skipped 윈도 서버 판정 | 고침 (윈도 10s · 또는 중간 thanks 상태) |
| 21 | POS `payment_locked` 폴링 1틱 반영 | 됨 |
| 22 | 서버 자동 넘김 (`shouldAutoReleaseFinishedOccupant`) | 됨 (시각만 뒤로) |
| 23 | Welcome 전환 = `cdSnapshot=null` fallback | 됨 (단, finished occupant 가 혼자일 때 MainScreen 복귀 트리거 필요 — §2 Q4) |
| 24 | R-C 초기화 버튼 범위 | 됨 (라운드 외) |
| 25 | R-D 수기 입력 = Order 상세 | 됨 |

합계: **됨 9 · 고침 10 · 신규 6** (서로 배타 — 각 줄 하나 판정).

---

## 2. 상태 모델 — 두 안

목표 = 서버 단일 원천(`cd_occupancy_state`) 을 유지하면서 "감사합니다 5초" 를 1급 시민으로 올리는 것.

### 안 A — 윈도 단순 확장 (권장)

- `CD_POINTS_EARNED_WINDOW_MS`: 5_000 → **10_000**.
- `CD_SKIPPED_WINDOW_MS`: 5_000 → **10_000**.
- `deriveCdOccupancy` 식 그대로 유지 (confirmed/skipped + elapsed < 10s → in_progress, 그 외 → finished).
- CD app 이 `points_earned_remaining_ms` / `skipped_remaining_ms` 를 보고 자체적으로 UI 분기 — 남은 ms 가 >5s 면 full(Points earned / Skipped 설명), ≤5s 면 "감사합니다"만.
- SkippedPanel 과 EarnedPanel 각각 `remaining_ms` prop 받음(서버가 내려주는 값 그대로).
- POS `payment_locked` 는 `occupant.state === 'in_progress'` 로 자연히 10s 간 잠김. 서버 `shouldAutoReleaseFinishedOccupant` 도 10s 뒤 작동.

**장점**: 서버 상태 enum 변경 없음 · 랭킹/가드 코드 1줄도 안 바꿈 · POS 쪽 `occupant.state` 소비 코드 그대로.

**단점**: "Points earned 5s" 와 "감사합니다 5s" 의 경계가 서버 enum 으로는 안 보이고 `remaining_ms` 로만 구분됨. 테스트 가독성 저하 — 10초 안쪽에서 "지금은 full? thanks only?" 를 ms 로 계산해야 함.

### 안 B — 서브스테이트 추가

- `CD_POINTS_EARNED_WINDOW_MS = 5_000` 유지 + 신규 `CD_THANKS_WINDOW_MS = 5_000`.
- `CdOccupancyResult` 에 서브 상태 필드 추가: `sub?: 'points_earned' | 'thanks' | null`.
- 식:
  - confirmed + elapsed < POINTS → in_progress + sub='points_earned'
  - confirmed + POINTS ≤ elapsed < POINTS+THANKS → in_progress + sub='thanks'
  - confirmed + elapsed ≥ POINTS+THANKS → finished
  - skipped 분기 동일(단 sub 값은 'skipped'|'thanks').
- CD app · 테스트 가독성 상승 (sub 값만 보면 됨).
- POS `payment_locked` · 자동 넘김 · 랭킹: `occupant.state === 'in_progress'` 조건 그대로 작동 (in_progress 두 서브 다 포함).

**장점**: "지금 어느 단계" 가 서버 응답에 드러나 디버깅·테스트 명료.

**단점**: 계약서 v1.5 추가 필드 1개(sub) · 클라 타입 업데이트 · 통합 테스트 신규 사례 2개.

### 권장

**안 A**. 코드 변경 최소 + 기존 서버 랭킹/가드 손 안 댐 + 테스트는 "elapsed 2s / 5s / 7s / 10s" 4경계로 충분. 안 B 는 서브스테이트의 디버깅 가치가 있으나 이번 결정은 **UI 가 서버 시각 기반 remaining ms 만 보고 그리면 충분** (CD-earned 패널 5초 안쪽은 full · 5초 이후는 thanks).

---

## 3. "끝남" 정의 변경의 전파 영향

| 영향 지점 | 변경 전 (origin/main) | 변경 후 (안 A) | 비고 |
|---|---|---|---|
| POS Payment 버튼 비활성(`paymentLocked`) | 앞 손님 confirmed 뒤 5s 간 잠김 | **10s 간 잠김** | pos-m1 `app/checkout/[draftOrderId].tsx:134` 코드 그대로 (식은 occupant.state) |
| 다음 카트 자동 승격(`shouldAutoReleaseFinishedOccupant`) | confirmed+5s 뒤 자동 release · 다른 active+상품 있으면 | **confirmed+10s 뒤 자동 release** | 10s 지나기 전 다음 카트에 상품 추가되어도 **CD 는 감사합니다 다 보여준 뒤** 승격 (결정 요구 그대로) |
| CD 초기화 아이콘(R-C) | 상태 무관 즉시 released | **그대로** (즉시 released 가 결정 R-C 요구) | Kyu 16:31 "캐시어가 Hand over 누른 뒤에 다음 손님 카트 … 감사합니다까지 나오고 나서야 2번에서 payment 진행" = 자동 승격만 10s 뒤 · R-C 는 즉시 그대로 |
| Hand over 뒤 `request-cd-release` → released 시각 | finished 되는 순간 즉시 released (최대 5s) | **최대 10s 뒤 released** | Hand over 뒤 감사합니다까지 CD 유지 요구 자연 만족 |
| Welcome(MainScreen) 복귀 | finished 상태에서 다음 카트 없으면 occupant 가 lock-in 유지 (현재도 Welcome 안 됨) | **finished + 다음 카트 없음 + released 아님** 조합의 MainScreen 복귀 보장 필요 | §2 안 A 로도 이 분기는 별도 — §6 Q4 참조 |
| `isPostSettlementStale` (M0-1127-G·N) | confirmed 상태를 `settled` 로 안 보기 · `CD_STALE_PAID_SETTLED_MS=30_000` 윈도로 가드 | **그대로** | 10s 확장은 settled 가드 안쪽 → 영향 없음 |
| 기존 e2e `case1` · `case1b` · `case1c` · `3-6(a)(b)(c)` 어설션 | "EarnedPanel 5초 노출" | **"EarnedPanel full 5초 → thanks-only 5초"** 로 조이거나, "EarnedPanel visible 10초" 로 느슨하게 | §5.4 보존 테스트 영향 |

---

## 4. 명세 갱신 목록 (바뀔 행 ID)

### 4.1 `specs/screens/customer-display.md`

| 행 ID | 변경 | 근거 |
|---|---|---|
| `CD-EARNED` | **"5초 뒤 이름·포인트 가림 · '감사합니다' 유지"** → **"5초 뒤 이름·포인트 가림 · 감사합니다 5초 · 그 뒤 Welcome/다음 카트"** · 설정 테이블 "earned 5초 → thanks 5초 → 종료" 추가 | 결정 12-02 |
| `CD-SKIPPED` | **"5초 표시 뒤 전환(paid: 영수증+재입력 유지 · 결제 전: 주문 화면 복귀)"** → **"5초 표시 뒤 감사합니다 5초 · 그 뒤 Welcome (결제 전: 주문 화면)"** · 11-29 B "영수증+재입력 유지" 는 **삭제** (결정 12-02 "A 로 해줘") | 결정 12-02 Kyu 17:12 |
| `CD-OCCUPANCY-STATE` | "진행 중 = 번호 입력 중 OR Points earned 5초 이내" → **"… OR confirmed/skipped 10초 이내 (Points earned 5초 + 감사합니다 5초)"**. 끝남 정의도 함께. | 결정 12-02 · 11-29 규칙 9 대체 |
| `CD-RELEASE-REQUEST` | `cd_occupancy_state='finished'` 되는 순간 released = "**confirmed/skipped 로부터 10초** 뒤" 로 숫자만 교체 | 상동 |
| (신규) `CD-THANKYOU` | 신설 요소: confirmed/skipped 5초 뒤 "감사합니다" 전용 화면 · 이름·포인트 가림 · 5초 뒤 Welcome · testID `earned-thanks-only` / `skipped-thanks-only` | 결정 12-02 |

### 4.2 `specs/flows/pos-cd-sync.yaml`

| 노드/엣지 | 변경 | 비고 |
|---|---|---|
| `cd.earned` 상태 노드 | 체류 5s → **체류 10s (sub: points_earned 5s + thanks 5s)** | 안 A 기준 |
| `cd.earned → cd.welcome` 엣지 | timer 5s → **timer 10s** | 상동 |
| `cd.skipped` 상태 노드 | 체류 5s → **체류 10s** | 11-29 B 영수증+재입력 유지 경로 삭제 |
| `cd.skipped → cd.welcome` 엣지 | timer 5s → **timer 10s** | 상동 |
| `server.payment_locked` 해제 조건 | `occupant.state === 'in_progress'` false 시 | 식 자체는 동일 · 시각만 10s 뒤 |
| `pos.handover → cd.*` 엣지 라벨 | "진행 중이면 대기, 끝나면 released" 그대로 · 주석에 "끝나는 시점 = confirmed/skipped+10s" 추가 | — |

### 4.3 `specs/screens/pos-payment-flow.md`

| 행 ID | 변경 |
|---|---|
| `POS-PAYMENT-LOCK` | 캡션 그대로 (`"손님 화면: #N 번호 입력 중"`). 해제 조건 "앞 손님 끝남 = Points earned 5초 뒤" → **"= 감사합니다 5초 뒤 (총 10초)"** 로 숫자 조정 |
| `SUCC-HAND-OVER` | 설명 그대로 (`fulfillOrder` + `request-cd-release`). 주석에 "CD 는 감사합니다까지 보여준 뒤(10초) released" |
| `SUCC-AUTO-RELEASE` | 상동 |

### 4.4 **변경 없음** (보존)

- `specs/screens/pos-order-detail.md` — R-D(수기 입력) 경로 그대로.
- `specs/domain/loyalty-points.md` — 적립 금액 계산 변경 없음.
- `plans/cd-occupancy-20261129.md` — 11-29 규칙 9(B)만 **대체 표기** 추가 (문서 보존 · 각주).

---

## 5. 설계심 확인 경로

### 5.1 지금 가능한가

- **구현 전** 라운드. 서버 식·CD UI 변경이 모두 이 라운드 **뒤** 에 들어감.
- 지금 테스트 가능한 것:
  - storeport `deriveCdOccupancy` 단위 테스트 (현재 원장 규칙으로 작성된 `m0-1129-h-auto-handover.unit.spec.ts` 가 "confirmed + 5s = finished" 를 고정) — **이 라운드 뒤 수정 대상**.
  - CD app `cd-sync-flow.spec.ts` · `receipt-done.spec.ts` — "EarnedPanel visible after 5s" 어설션 — **이 라운드 뒤 수정 대상**.

### 5.2 V-3(시간 칸)이 필요한가

**필요**. 이유:
- "5초 → 5초 → Welcome" 의 각 전이는 서버 시각 기반(`customer_flow_confirmed_at`·`skipped_at` + now). 설계심이 "지금 시각" 을 주입할 수 없으면 10초를 실시간 대기해야 하며, 실제 지연 테스트는 flaky.
- `sim-clock` 기반 주입 시계(`R-STRP-3 · M2-1201-C`) 가 이미 `register_session` 폴링 라우트·`finalizeReleaseRequestsForRegister` 경로에 머지됨 (storeport commit `d5eb2f0b` · `cd5b506b`). V-3 UI 칸만 추가되면 설계심에서 "경과 ms 를 직접 밀기" 가능.
- V-3 없이 확인하려면: unit 테스트 `now: Date` 주입으로 커버(안전 · 실시간 대기 없음) · CD UI 는 e2e 가 아니라 컴포넌트 테스트에서 `remaining_ms` prop 을 직접 넣어 렌더 결과만 확인.

### 5.3 V-3 그 전 확인 방법

1. storeport `deriveCdOccupancy` 단위 테스트에 4경계 추가: elapsed 2s · 5s · 7s · 10s.
2. CD app `EarnedPanel` · `SkippedPanel` **컴포넌트 테스트** (RNTL) 로 `remaining_ms` prop 변화 시 full↔thanks 전환 어설션.
3. storeport 통합 테스트 `cd-occupancy-server.spec.ts` 에 10s 경계 (confirmed + sim-clock advance 11000 → finished) 케이스 추가.
4. e2e 는 "서버 시각 10s 앞당기기" 가능 환경에서만 (설계심 or sim-clock env). 그 전엔 skip.

---

## 6. Kyu 질문 (최대 3개)

> 결정 파일과 명확히 다르거나 빈 구멍만. 추측 금지.

### Q1. 감사합니다 5초 동안 캐셔가 Ask Phone 을 누르면 어떡할지

- **쉬운 말**: 결정은 "감사합니다 5초만 보여주고 Welcome". 그 5초 안에 캐셔가 '이 손님 번호를 다시 넣게 해주고 싶다' 고 Ask Phone 을 누른다. 지금 R-C2 는 "입력해 둔 숫자 유지 하면서 keypad" 를 뜻하는데, 이 손님은 이미 confirmed 됐다(=번호 OK). 감사합니다 상태에서의 Ask Phone 은 (a) 번호 재입력(기존 번호 지우고 다시), (b) 무시(이미 끝났으니 토스트), (c) Points earned 로 되돌려서 "다시 보여줌" 중 어떤가.
- **오케 권장**: (a). R-C2 의 "이미 몇 자리 입력해 둔 게 있으면 유지" 는 skipped/entering 상태 전제. confirmed → 감사합니다 상태에서 Ask Phone 은 "번호 다시" 로 해석해 phone/confirmed_at 리셋 + keypad 재진입 (이 경우 occupant 시계도 리셋 → in_progress 재진입).

### Q2. 다음 카트에 상품이 추가된 시점이 "Points earned 중" 이면

- **쉬운 말**: 결정은 "hand over 뒤 다음 손님 장바구니를 열어 물건을 추가하게 되면, 기존 고객 화면에서 Points earned 이후 감사합니다(5초) 까지 나오고 나서야 2번에서 payment 진행". 지금 서버는 `shouldAutoReleaseFinishedOccupant` 가 **finished 되는 순간** 다른 active+상품 카트가 있으면 자동 release. in_progress (10초 안) 에는 자동 release 안 함 → OK.
  그런데 만약 다음 카트에 상품이 추가된 **직후** CD 가 아직 Points earned 중이면, CD 는 10초 다 지나기 전엔 다음 카트로 안 넘어가지만, POS 는 `payment_locked=true` 로 2번 Payment 버튼 비활성. 캐셔는 10초 동안 상품만 더 담거나 Checkout 진입까지만 가능 (규칙 3). **이게 결정과 일치하는지** 확인.
- **오케 해석**: 일치. "payment 진행" = Payment 버튼 활성화 = 10초 뒤. 상품 담기·Checkout 은 그 전에도 허용 (규칙 3 그대로). 다만 결정 원문의 "손님 2번에서 payment 를 진행" 이 (a) Payment 버튼 활성만 말하는지 (b) Checkout 진입까지 포함하는지 확인하고 싶다.

### Q3. Welcome 복귀의 트리거 — "다음 카트 없음 + 감사합니다 10초 지남"

- **쉬운 말**: 결정은 "그리고 첫화면 Welcome 으로 넘어가야 해". 다음 카트가 없을 때 Welcome 으로 어떻게 넘어갈지. 현재 서버는 finished + released 가 돼야 pickBestSnapshot 이 paid 를 떨어뜨리고 CD 가 MainScreen fallback 한다. `shouldAutoReleaseFinishedOccupant` 는 다른 active+상품 카트가 있을 때만 release. **다음 카트 비어 있으면 occupant 는 finished 로 lock-in → Welcome 복귀 안 됨.**
  이번 결정은 "감사합니다 5초 뒤 Welcome" 이므로, "다음 카트 없고 캐셔 아이콘도 안 눌렀는데도" Welcome 으로 넘어가야 함. 즉:
  - (a) 서버가 confirmed/skipped + 10초 뒤 자동으로 `cd_released_at=now` (다음 카트 유무 무관)
  - (b) CD 쪽이 10초 뒤 서버 응답 무시하고 로컬에서 MainScreen 으로 전환
  - (c) 기타
- **오케 권장**: (a). 서버 단일 원천 유지. `shouldAutoReleaseFinishedOccupant` 와 별도로 "finished 되자마자 자동 release(카트 유무 무관)" 를 새 조건으로. 영향: Hand over 안 끝난 주문 표시 (K5 11-29) 와 혼선 가능 — Hand over 뒤 released 돼도 fulfillment 는 미완일 수 있음. 명세는 "카트 칩에 '#N · Hand over' 로 잔류" 로 이미 자리만 둬 있음 (plan cd-occupancy §4 K5). → 이 라운드에서 Q3 만 확정하고 K5 는 그대로 보류.

---

## 7. 라운드 분할 (40~45분 · 리포별 · 파일 하나 = 주인 하나)

의존 순서: **R1 (이 PR, docs-only)** → R2 → R3 → R4.

### R1 — docs/plans (이 PR) · 45m · relay

- 건드릴 파일:
  - `plans/cd-thankyou-flow-20261202.md` (이 문서 · 신규)
- 기계 판정: markdown lint 통과(릴레이 `check:docs` 있음) · 링크 relative 유효.
- Kyu 실기 1줄: **"이 계획서 §6 Q1·Q2·Q3 에 답" — 코드 0줄.**
- 보존: `plans/cd-occupancy-20261129.md` 수정 금지(각주만 추가 가능) · `decision-cd-thankyou-20261202.md` 수정 금지.

### R2 — storeport 서버 윈도 10s + Welcome auto-release · 40m · storeport

- 건드릴 파일:
  - `apps/commerce-core/src/modules/register_session/lifecycle.ts` (상수 5000→10000 2곳 · 주석 갱신 · `shouldAutoReleaseFinishedOccupant` 확장 또는 별도 자동 release 분기 신설)
  - `apps/commerce-core/src/modules/register_session/__tests__/m0-1129-h-auto-handover.unit.spec.ts` (경계값 수정)
  - `apps/commerce-core/src/modules/register_session/__tests__/<new>-thanks-window.unit.spec.ts` (신규 4경계)
  - `apps/commerce-core/integration-tests/pos/cd-occupancy-server.spec.ts` (11s/5s 교차)
  - `apps/commerce-core/src/modules/customer_display_settings/__tests__/*` 영향 無
- 기계 판정: `pnpm --filter commerce-core test:unit && test:integration` 그린 · `sim-clock` 경유 11s 경계 통과.
- Kyu 실기 1줄: iMac 설계심 simulator 에서 "손님 A Correct → 10s 기다리기 → B 카트 Payment 버튼 활성" 1회.

### R3 — CD app EarnedPanel/SkippedPanel 분기 + Welcome 복귀 · 40m · storeport/customer-display

- 건드릴 파일:
  - `apps/customer-display/src/components/cd-sync/EarnedPanel.tsx` (5s 뒤 thanks-only 분기 · 10s 뒤 complete signal)
  - `apps/customer-display/src/components/cd-sync/SkippedPanel.tsx` (5s 뒤 thanks-only 분기)
  - `apps/customer-display/app/index.tsx` (`SKIPPED_DISMISS_MS` 5000→10000 또는 두 단계 분리 · 기존 `skippedDismissed` 분기의 "paid 유지" 삭제 — 결정 12-02 "A 로 해줘" 반영)
  - `apps/customer-display/src/lib/cd-screen-selector.ts` (`sub` 필드 쓸지 — 안 B 면)
  - `apps/customer-display/src/components/cd-sync/__tests__/EarnedPanel.test.tsx` (신규 · RNTL)
  - `apps/customer-display/e2e/cd-sync-flow.spec.ts` (10s 경계 어설션)
  - `apps/customer-display/e2e/receipt-done.spec.ts` (Welcome 10s)
- 기계 판정: `pnpm --filter customer-display test:unit && playwright` 그린.
- Kyu 실기 1줄: iMac 설계심 CD 프리뷰에서 "Correct → 5s 이름·포인트 사라짐 → 다시 5s 뒤 Welcome" 1회 · Skip 경로도 동일.

### R4 — relay 명세·pos-cd-sync.yaml 갱신 · 30m · relay

- 건드릴 파일:
  - `specs/screens/customer-display.md` (§4.1 행들)
  - `specs/screens/pos-payment-flow.md` (§4.3 행들)
  - `specs/flows/pos-cd-sync.yaml` (§4.2 노드/엣지)
  - (선택) `plans/cd-occupancy-20261129.md` 각주(§4.4)
- 기계 판정: `node scripts/specs-check.mjs` (있으면) 그린 · relay `check:pr` 그린.
- Kyu 실기 1줄: **"Diff 읽기 · OK"** — 코드 0줄.

### R5 (선택) — POS fork 영향 확인 · 20m · pos-m1

- 코드 변경 **없음** (POS `paymentLocked` 식은 그대로 재사용). 확인만:
  - `pos-m1/e2e/cd-pos/*` 중 "앞 손님 5s" 시나리오 → "10s" 로 상수 갱신.
  - 10s 로 바뀌면서 깨지는 e2e 가 있는지 `check:pr` 돌려 확인.
- Kyu 실기: 실 매장 검증 1회.

### 보존 목록 (이번 라운드가 건드리지 **않는** 기존 e2e / 스펙)

- storeport `apps/customer-display/e2e/receipt-same-as-pos.spec.ts` (영수증 동일성 · 영향 없음).
- storeport `apps/commerce-core/integration-tests/pos/snapshot.polling.spec.ts` (존재 시) · `register-session.spec.ts` (snapshot_state 라이프사이클 · 영향 없음).
- pos-m1 `e2e/cd-pos/sequential-3-5.spec.ts` · `case1*.spec.ts` (경계 상수만 조정될 뿐 로직 그대로).
- fork `e2e/flows/M3-1125-R-customer-flow.spec.ts` (customer_flow 상태 자체 영향 없음).
- fork `e2e/flows/M1-1124-B-phone-status.spec.ts` (6상태 · 영향 없음).

---

## 8. 변경 안 하는 결정 (이 라운드)

- OrderSnapshot 컬럼 추가/삭제 **없음** (`customer_flow_confirmed_at`·`skipped_at` 재사용).
- `CdOccupancyState` enum **변경 없음** (`none|in_progress|finished|released` 그대로).
- POS `occupant.state` 소비 식 **변경 없음** (`in_progress` 조건 그대로).
- `pickBestSnapshot` 랭킹 **변경 없음**.
- `isPostSettlementStale` 가드 **변경 없음**.
- `CD_STALE_PAID_SETTLED_MS=30_000` · `PHONE_ENTRY_ABANDON_MS` **변경 없음** (10s 가 둘보다 작음 — 영향 無).
- R-A·R-B 30s 서버 전이 (`isHandoverResetDue`·`isKeypadIdleSkipDue`) **그대로** — M1-1130-AH/AI 머지는 별도 라운드.
- POS 폴링 주기 **변경 없음**.
- 적립·결제·환불 라우트 **변경 없음**.
- Case 2 (결제 전 번호 입력) 흐름 **변경 없음**.
