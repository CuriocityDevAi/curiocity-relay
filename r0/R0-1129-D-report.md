# R0-1129-D — storeport#489 (M3-1129-A/B @ed40fae1) 리뷰

**APPROVE** · 1160px 영수증 패널 상태(=`state=keypad-after`) 3열 **YES** (리뷰 전용 미커밋 spec 으로 확인).

PR 코멘트: https://github.com/CuriocityDevAi/storeport/pull/489#issuecomment-7246860871 · 공식 review 는 self-author guard(API `Can not approve your own pull request`) 때문에 이슈 코멘트로 기록 · PR 에 미해결 review thread 없음(resolve 대상 0).

---

## 1. spec 실행 결과 (브랜치 · master · 1160 추가)

| run | 결과 |
|---|---|
| 로컬 branch `playwright test e2e/m3-1129-a-keypad-3col-total.spec.ts` (600/800/1194 × 키패드/카트) | **6/6 pass** (2.9s) |
| CI heavy-mac(46194670810) 동일 spec 6건 | **6/6 pass** (log 22:18:58~22:19:00) |
| 리뷰 ad-hoc spec @1160×800 `state=keypad` | pass (3열 + 각 셀 ≥44px) |
| 리뷰 ad-hoc spec @1160×800 `state=keypad-after` | pass (`rootTestID=keypad-after-screen` 교정 후) — 스샷에 `Payment complete` badge · 좌측 Order summary + 우측 3열 키패드 확인 |
| master 재현 | PR 에 커밋된 `screenshots/m3-1129-b/master/M3-1129-A-keypad-1194.png` 가 1·2 / 3·4 / 5·6 / 7·8 / 9·⌫ / 0·OK **2열** 로 드러나 master 는 빨강이었음이 명시(M3-1129-B 리포트 메세지와 일치). |

ad-hoc spec 과 그 산출물(스샷·test-results)은 리뷰 종료 시 삭제 — 리포지토리에 반영되지 않음.

## 2. 커밋 스샷 육안 판정

### 키패드
- `branch/M3-1129-A-keypad-1194.png`: `1 2 3 / 4 5 6 / 7 8 9 / ⌫ 0 OK` **3열**. 좌측 Order 요약 카드 + storeName + 전화 입력 박스 + Skip 버튼.
- `branch/M3-1129-A-keypad-800.png`, `keypad-600.png`: 3열 유지(비례 축소).
- `master/M3-1129-A-keypad-1194.png`: 2열 (`1 2` / `3 4` / `5 6` / `7 8` / `9 ⌫` / `0 OK`) → **재현 성공**, 31% fix 가 실제 문제를 해결.

### 카트(YOUR ORDER)
- `branch/M3-1129-A-cart-1194.png`: TOTAL `Rp 126.500` 폰트가 Subtotal/PB1 보다 약간 큼. master(`cart-1194`) 와 비교하면 TOTAL 만 분명히 작아짐(44→31). Subtotal · PB1 10% · 품목 `2× Croissant` / `1× Latte` 폰트 동일. 7자리 금액 한 줄 유지.
- 800/600 도 동일 경향(32→22, 24→17).

### 1160×800 영수증 패널 공존 상태
- wide bp(≥1033). 좌측 470px(Order 카드+전화 입력) + 우측 ≈690px 키패드. 31% × 3 + 14 × 2 ≈ 93% + 4.06% = 97.06% ≤ 100% 로 wrap 안 됨.
- `state=keypad-after` 리뷰 스샷에 `Payment complete` 배지 + 자동 종료 카운트다운 띠 노출되는 "결제 완료 뒤 키패드" 상태에서도 **3열 유지**.

## 3. 테스트 기준 변경 검사

- `git diff 2c6b08e5..HEAD` 삭제 파일 **0**.
- 기존 spec/test 의 assertion 삭제 **0** (해당 diff 라인 `^-.*expect(` 매치 0건).
- M3-1129-B 커밋(ed40fae1)의 spec 수정은 "cart-screen 아래 `Rp ` 접두 Text 중 fontSize 최대값" 식 → `data-testid="cart-grand-value"` **단일 요소 지목** 으로 **좁힘**. 1194px 에서 earnPreview(bpFs 52) 가 grandValue(bpFs 31)보다 커 잘못 잡던 bug 를 정확히 뒤쪽 TOTAL 만 보게 수정 — 기준 완화 아니라 강화.

## 4. CI · 리허설 결과 한 줄

- CI (46194670810) all green: changes-filter · route · markers-and-forbidden · heavy-mac(15m11s) · (heavy-cloud 스킵). `ci-summary` 봇 코멘트도 "✅ all green".
- `rehearsal-dispatch` 46194670648 ✅ (storeport 측 트리거).
- fork e2e-cd-pos run **46194730737** (agilo-medusa-pos-fork#303) 은 `Storeport 체크아웃 (SHA 지정 시 … 아니면 미러)` 스텝에서 `SHA 미지정 리허설은 ci-mirror 가 필요. storeport 'ci-mirror-main' 워크플로 1회 실행 필요.` 로 case1 실패 — **CI 인프라 전제 조건 미달이지 PR 코드 결함 아님**. 리허설 선행 조건 알림.

## 5. 리뷰 판정 — APPROVE

- src 변경 2 파일, 합 +6 / -2 (CartScreen.tsx: grandValue 폰트 44/32/24 → 31/22/17 + testID, KeypadScreen.tsx: keyCell width 32% → 31% + 3줄 왜 주석).
- spec 신규 1 파일 +117 (범위 좁힘).
- 스샷 12장 커밋(master vs branch 6×2).
- 1160×800 `state=keypad-after` 포함 모든 뷰포트에서 3열 유지 확인.
- 기준 완화 없음 · CI green · rehearsal 실패 원인은 인프라.

제안: 머지 전 `ci-mirror-main` 워크플로 1회 돌려 rehearsal 미러 상태 복구하면 다음 PR 부터 fork e2e 가 정상 돌아감(이번 PR 머지 자체에는 블로커 아님).
