상태 기계 상태 35개 · 이벤트 30개 · 경로 200개 · 설계서 칸 포함 34/35 · 코드와 다른 칸 0 · 테스트 5/5

# M0-1130-S — 시뮬레이터 1라운드 (상태 기계 + 경로 지도) 리포트

- 범위: CONTRACT §2 첫 범위 1·2·3 (기본 판매 · 번호 입력 · QRIS)
- 산출: `sim/pos-cd/model/` 하위 8개 파일 · relay `main` 에 직접 push
- 커밋: `878ac450e feat(sim/pos-cd/model): M0-1130-S 1라운드 상태 기계 + 경로 지도 + 자유 기록 대조`
- 설계서 칸 커버: 34/34 결정됨 · PAY-BUILD-02 는 설계서가 "미정" 이라 상태로만 자리 둠 (undecided 표시)
- 코드와 다른 칸 (meta.codeDiffers): **0건** (설계서 v1.1 counts = `결정됨:34 · 코드 불일치:0`)
- 경로 수 상한 200 적용됨 — 전체 simple path = 58696 · 중 next_customer_wait 종결 경로 그리디 커버리지 선택

## 경로 지도 (대표 25개 · 짧은 순 · 첫 행은 그리디 1위)

경로 id 는 이벤트 시퀀스 SHA-256 앞 10자 → 모델이 조금 바뀌어도 이벤트 열이 같으면 id 유지 (안정적).

| id | step | 칸 | 한국어 제목 |
|---|---:|---:|---|
| 53ca02d292 | 22 | 27 | 시작 → QRIS → QR생성 → 번호묻기 → Skip → Ask again → OK(신규) → Yes → QRIS결제완료 → 5초 → Re-enter → Skip → 5초 → Ask again → OK → 번호수정 → OK(신규) → Yes → Hand over → #2결제시도 → 리셋아이콘 → 다음손님 |
| cbe403491a | 4 | 5 | 시작 → 카드 → 현금결제완료 → 다음손님 |
| 5cf139a86d | 4 | 4 | 시작 → 카드 → 결제실패 → 다음손님 |
| 68835319fb | 4 | 5 | 시작 → 현금 → 현금결제완료 → 다음손님 |
| 1ea0b796bf | 4 | 4 | 시작 → 현금 → 결제실패 → 다음손님 |
| bd4f758bcc | 4 | 4 | 시작 → QRIS → QRIS취소 → 다음손님 |
| cb2e6f4ff9 | 4 | 5 | 시작 → 나눠결제 → 현금결제완료 → 다음손님 |
| 69e2ce59ab | 5 | 6 | 시작 → 카드 → 현금결제완료 → Hand over → CD해제 |
| ce6fcb5056 | 5 | 6 | 시작 → 카드 → 현금결제완료 → Hand over → 다음손님 |
| 04a5eee968 | 5 | 6 | 시작 → 카드 → 현금결제완료 → #2결제시도 → 다음손님 |
| d6942c508b | 5 | 6 | 시작 → 카드 → 현금결제완료 → 리셋아이콘 → 다음손님 |
| 1390acb0e8 | 5 | 5 | 시작 → 카드 → 결제실패 → Hand over → CD해제 |
| 9e2ef1349b | 5 | 5 | 시작 → 카드 → 결제실패 → Hand over → 다음손님 |
| e3193c194a | 5 | 5 | 시작 → 카드 → 결제실패 → 리셋아이콘 → 다음손님 |
| ef7611313b | 5 | 6 | 시작 → 현금 → 현금결제완료 → Hand over → CD해제 |
| 858a61c8a4 | 5 | 6 | 시작 → 현금 → 현금결제완료 → Hand over → 다음손님 |
| e45535ee55 | 5 | 6 | 시작 → 현금 → 현금결제완료 → #2결제시도 → 다음손님 |
| 6328556d8a | 5 | 6 | 시작 → 현금 → 현금결제완료 → 리셋아이콘 → 다음손님 |
| 3d03760664 | 5 | 5 | 시작 → 현금 → 결제실패 → Hand over → CD해제 |
| 51d5146995 | 5 | 5 | 시작 → 현금 → 결제실패 → Hand over → 다음손님 |
| 4567cd3e09 | 5 | 5 | 시작 → 현금 → 결제실패 → 리셋아이콘 → 다음손님 |
| 9d3a13aaff | 5 | 5 | 시작 → QRIS → QR생성 → QRIS취소 → 다음손님 |
| b8f6001acf | 5 | 6 | 시작 → QRIS → QR생성 → QRIS결제완료 → 다음손님 |
| a771c99060 | 5 | 5 | 시작 → QRIS → QRIS취소 → Hand over → CD해제 |
| 976c360b3c | 5 | 5 | 시작 → QRIS → QRIS취소 → Hand over → 다음손님 |

전체 200 경로는 `sim/pos-cd/model/paths.json`.

## 경로 id 선택 기준

- id = `SHA-256(events.join("|"))[0:10]`
- 이벤트 시퀀스가 **그 경로의 정체성** 이다 (설계서 "경우의 수" 와 1:1 대응). 상태 이름을 바꿔도 이벤트 열이 같으면 id 유지.
- 반대로 이벤트 하나를 끼워도 id 가 바뀌어 "다른 경우" 임을 즉시 구분.
- 대안으로 state 열 해시도 고려했지만, 상태 이름 리팩터 때마다 id 가 흔들려 안정성이 떨어져 기각.

## 설계서가 말하지 않아 내가 정한 전이 (Kyu 확인 필요)

설계서 (yaml) 는 각 칸의 (given · when · expect) 만 서술하고, 칸 사이를 잇는 "그 뒤 무엇이 오는지" 는 명시하지 않는다. 상태 기계를 완성하기 위해 아래 전이를 내가 집어넣었다. **빠짐없이** 열거.

1. `idle --SESSION_OPENED--> building_none` — 세션 열기. yaml 은 세션 전/후 구분 없음. "영업 시작 시 자동 open" (yaml scope 제외) 을 모델상 입구 이벤트로.
2. `building_none --ITEM_ADDED/ITEM_REMOVED/CHECKOUT_OPENED--> building_none (self)` — Sell → Cart 시트 → Checkout 전환은 설계서상 전부 PAY-BUILD-01 로 묶여 있음. 모델에서는 self-loop. (simple-path 는 self-loop 를 안 돌므로 경로에 나타나지 않음.)
3. `tendering_* --PAYMENT_FAILED--> paid_failed_none` — yaml 에 "결제 실패" 는 PAY-PAID-FAIL-01 (confirmed+failed) 만 명시. 번호 입력 전 결제 실패/취소 분기를 paid_failed_none 으로 분리해 처리.
4. `tendering_qris_pre --QRIS_CANCELLED--> paid_failed_none` · `tendering_qris_qr --QRIS_CANCELLED--> paid_failed_none` — QRIS 취소 (Kyu 15:13 범위 §2.3) 의 종착 화면이 설계서에 없음 → paid_failed_none 으로 통합.
5. `phone_first_visit_tender --PHONE_YES--> phone_confirmed_pending` — yaml PAY-PHONE-OK-01 은 OK 뒤 first_visit 또는 confirming 분기만 적고, first_visit 에서 "Yes" 가 눌렸을 때의 다음 상태를 적지 않음. confirming 과 동일하게 confirmed 로 가는 것으로 모델.
6. `phone_first_visit_tender --PHONE_CHANGE--> phone_entering_partial_tender` — PAY-PHONE-CHANGE-01 은 "confirming 또는 first_visit" given 이라 first_visit 포함되지만 결과 state 는 common 이라고 봄.
7. `PHONE_OK_FIRSTVISIT` 이벤트 분리 — yaml 은 OK 뒤 서버 판정으로 confirming/first_visit 로 가는 것을 하나로 묶음. 모델에서는 "신규/기존" 결정을 외부 이벤트로 명시해 시뮬레이터가 선택 가능하게 (`PHONE_OK` = 기존 → confirming · `PHONE_OK_FIRSTVISIT` = 신규 → first_visit).
8. `phone_confirmed_pending --PAYMENT_FAILED--> paid_failed_confirmed` — yaml PAY-PAID-FAIL-01 은 failed+confirmed → failed-panel 만. confirmed_pending + 결제 실패 와 분리.
9. `phone_confirmed_pending --QRIS_CANCELLED--> paid_failed_confirmed` — 동일 논리로 QRIS 취소도 failed 분기로 묶음.
10. `phone_confirmed_paid_earned_inprog --TICK_5S--> earned_finished` — yaml PAY-OCC-EARN-5S-01 에 "5초 경과" 로 명시. TICK_5S 는 5s 고정 전진.
11. `phone_skipped_inprog_tender --TICK_5S--> phone_skipped_finished_tender` — yaml PAY-OCC-SKIP-5S-01 (paid 쪽) 과 유사하게 tendering 쪽에서도 5s 시계 적용. 설계서는 "tendering 이면 order-list 복귀" 라고 적지만 그 전이 트리거를 5s 로 간주.
12. `paid_skipped_inprog --TICK_5S--> paid_skipped_finished` — 같은 5s 규칙.
13. `handover_inprog --TICK_5S--> handover_finished` — 설계서 PAY-OCC-HANDOVER-PROG-01 은 "앞 손님 끝나는 순간 초기화" 라고만 하고 trigger 를 명시 안 함. "끝남 = earned 5s 경과 또는 Skip 5s 경과" 로 추론 → TICK_5S.
14. `handover_inprog --CD_RELEASED--> next_customer_wait` · `handover_finished --CD_RELEASED--> next_customer_wait` — `cd_released_at=now` 이후 "다음 손님 대기" 터미널로 수렴.
15. `handover_finished --NEXT_CUSTOMER--> next_customer_wait` · `reset_released --NEXT_CUSTOMER--> next_customer_wait` · `paid_* --NEXT_CUSTOMER--> next_customer_wait` · `next_cart_unlocked --NEXT_CUSTOMER--> next_customer_wait` — yaml PAY-MISC-NEXT-CUST-DEL-01 은 "Next customer 버튼 없음" 만 적고 어디서 넘어오는지 명시 안 함. "거래 종결 지점" 에 모두 연결.
16. `next_cart_locked --TICK_5S--> next_cart_unlocked` · `next_cart_locked --RESET_ICON_CLICKED--> next_cart_unlocked` — yaml PAY-OCC-NEXT-CART-UNLOCK-01 은 "앞 손님 finished 또는 캐셔 리셋" 2가지 trigger 명시 → 그대로 모델.
17. `phone_confirmed_paid_earned_inprog --PHONE_REENTER--> paid_entering_reenter` · `earned_finished --PHONE_REENTER--> paid_entering_reenter` · `phone_earned_pre_bug --PHONE_REENTER--> paid_entering_reenter` — Re-enter 버튼이 어떤 state 집합에서 활성인지는 PAY-PHONE-REENTER-01 에 "paid 또는 tendering · confirmed" 로 주어짐. earned/earned_finished/earn_pre_bug 모두 해당.
18. `paid_case1_receipt_full --ASK_PHONE--> paid_entering` — PAY-PAID-CASE1-01 3단계 ("3초 뒤 키패드 slide-in") 는 자동 발사인지 캐셔 누름인지 명시 없음. 모델에서는 ASK_PHONE (캐셔 Ask phone 또는 손님 Enter phone) 로 통합.
19. `paid_entering --PHONE_TYPED--> paid_entering_case2` — case1 에서 키패드 열린 뒤 손님이 입력 시작하면 case2 state (mini 영수증 + keypad with partial) 로 수렴.
20. `paid_entering_reenter --PHONE_TYPED--> paid_entering_case2` · `paid_entering_askagain --PHONE_TYPED--> paid_entering_case2` — Re-enter / Ask again 후 추가 입력 시 case2 state 로 수렴 (mini 영수증 + 키패드 유지).
21. `paid_entering_case2 --PHONE_SKIP--> paid_skipped_inprog` — yaml 의 "paid+entering → Skip" 분기 명시 없음. tendering 쪽 Skip 규칙을 paid 쪽에도 그대로 적용.
22. `phone_entering_empty_tender --TICK_20S_IDLE--> self` — PAY-OCC-TIMEOUT-DEL-01 "자동 Skip 없음 · CD 그대로" 를 self-loop 로 구현. 자동 전이가 없음을 모델이 **명시적으로 확인** 하게 하기 위함.
23. `paid_entering_case2 --NEXT_CART_PAY_ATTEMPT--> next_cart_locked` · `phone_confirmed_paid_earned_inprog --NEXT_CART_PAY_ATTEMPT--> next_cart_locked` · `phone_earned_pre_bug --NEXT_CART_PAY_ATTEMPT--> next_cart_locked` — in_progress state 집합 에서 #2 결제 시도 시 locked. PAY-OCC-NEXT-CART-LOCK-01 의 "앞 손님 번호 입력 중" 조건에 포함.
24. `earned_finished --NEXT_CART_PAY_ATTEMPT--> next_cart_unlocked` · `paid_skipped_finished --NEXT_CART_PAY_ATTEMPT--> next_cart_unlocked` · `paid_case1_receipt_full --NEXT_CART_PAY_ATTEMPT--> next_cart_unlocked` — finished state 집합에서는 즉시 unlocked. PAY-OCC-NEXT-CART-UNLOCK-01 의 연장.
25. `paid_failed_* --RESET_ICON_CLICKED--> reset_released` — 리셋 아이콘의 "상태 무관 강제 초기화" (PAY-OCC-RESET-ICON-01) 를 failed state 에서도 적용.

**셀을 상태가 아닌 전이 특성에 묶은 경우** (meta.cells 추가 2건):
- `phone_entering_partial_tender` 에 `PAY-PHONE-CHANGE-01` 추가 — 번호 수정 후의 결과 상태가 "keypad + 이전 번호 채워짐" 이라 동일 state 로 수렴.
- `phone_entering_empty_tender` 에 `PAY-OCC-TIMEOUT-DEL-01` 추가 — 20s 무입력 self-loop 가 이 상태의 "아무 일도 안 함" 속성 자체.

## 실행한 테스트 (vitest run · 끝 30줄)

```
 RUN  v2.1.9 /Users/kyu.lee/projects/curiocity-relay-wts/M0-1130-S/sim/pos-cd/model

 ✓ __tests__/machine.test.js (5 tests) 102972ms
   ✓ 경로 생성 > 두 번 돌려도 id · 개수가 같다 (결정성) 34184ms
   ✓ 경로 생성 > 설계서의 결정됨 칸이 최소 한 경로에 등장한다 17213ms
   ✓ matchTrace > 기본 판매 샘플 기록은 complete=true 인 경로가 하나 존재 16998ms
   ✓ matchTrace > 엉뚱한 이벤트는 unexpected 반환 17211ms
   ✓ matchTrace > 초기 상태에서 받을 수 없는 이벤트도 unexpected 17365ms

 Test Files  1 passed (1)
      Tests  5 passed (5)
   Start at  15:32:04
   Duration  103.42s (transform 75ms, setup 0ms, collect 95ms, tests 102.97s, environment 0ms, prepare 62ms)
```

`node paths.mjs` 실행 결과:
```
paths.json: 200 경로 (총 58696 · 상한 200 · 상한 적용됨)
```

## 미커버 / 유보

- `PAY-BUILD-02` — 설계서 "미정". 상태 `building_entering_undecided` 로 자리만 두고 전이를 내지 않음 (막다른 자리 · meta.undecided=true). Kyu 가 "building phase 에서 phone entry 허용 여부" 결정 후 M1·M2 에 반영.
- `ITEM_ADDED` · `ITEM_REMOVED` · `CHECKOUT_OPENED` 가 모두 building_none self-loop 라 simple-path 경로에 나타나지 않음 → `matchTrace` 는 이 self-transition 을 "explicitSelf" 로 알고 unexpected 를 안 낸다 (match.js 참고).

## 다음 허브가 알아야 할 것

- **EVENTS.md 확정 이름 변경 요약** (CONTRACT §5 임시 목록 대비):
  - `PHONE_SUBMITTED` → `PHONE_OK` · UI 레이블 일치
  - `PHONE_SKIPPED` → `PHONE_SKIP`
  - `PHONE_TIMEOUT` → `TICK_20S_IDLE` · 자동 Skip 삭제 · 가상 시계 계열로 통일
  - `PAID` → `CASH_PAID` · `QRIS_PAID` 분리 · 적립 계산 분기 (QRIS pre-confirm 버그) 때문
  - `QRIS_PENDING` → `TENDER_QRIS` · `QR_GENERATED` 2단계
  - 신설: `TENDER_CARD` · `TENDER_SPLIT` · `PHONE_CHANGE` · `PHONE_YES` · `PHONE_REENTER` · `PHONE_ASKAGAIN` · `QRIS_CANCELLED` · `PAYMENT_FAILED` · `RESET_ICON_CLICKED` · `NEXT_CART_PAY_ATTEMPT` · `TICK_5S` · `HAND_OVER` · `CD_RELEASED` · `CHECKOUT_OPENED` · `ITEM_REMOVED` · `PHONE_OK_FIRSTVISIT`
- **M1 (가짜 서버 · POS 처리기)**: `ctx.emit` 에 위 이름 그대로 사용. POS 라우트 → 이벤트 매핑은 EVENTS.md 각 항목에 한 줄로.
- **M2 (가짜 서버 · CD 처리기 + 스냅샷 도우미)**: 결제 완료 webhook → `CASH_PAID` or `QRIS_PAID` · 5s/20s 타이머는 `ctx.clock.advance(ms)` 후 `TICK_5S` / `TICK_20S_IDLE` emit.
- **shell/ (오케)**: path id 는 **이벤트 시퀀스 hash 10자**. paths.json 재생성 시에도 동일 이벤트 열이면 id 불변 — 아티팩트 DB "확인됨" 상태 영속화 키로 쓸 수 있음.
- **PAY-BUILD-02 결정 필요** (building phase 에서 phone entry 허용 여부). Kyu 가 결정하면 M0 가 상태/전이 추가.
- **경로 상한 200 적용됨** — 그리디 커버리지 선택이라 모든 cell 은 최소 1 경로에 포함되지만, 깊은 조합 (예: #2 결제 시도 중 리셋) 은 200 안에 들어있지 않을 수 있음. 자유 기록이 걸어본 경로가 paths.json 에 없으면 `matchTrace` 가 partial coverage 로 반환 (unexpected 는 **설계서에 없는** 이벤트 전이에서만 발사).
