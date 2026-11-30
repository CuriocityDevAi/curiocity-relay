Kyu처럼 ✓ 16 / ✕ 7 · 기준선 대비 고쳐짐 3 · 새로 깨짐 1 · 대본 오류 1

# R0-1201-A — "Kyu처럼" 중간 검증 리포트

실행일시: 2026-12-01 01:27 KST  
조립본: ~/curiocity-live/sim-out/meros-pos-cd/ (AJ 커밋 후 재조립 — 01:27 완료)  
스크린샷: ~/curiocity-live/verify/2026-11-30T18-27-55/

---

## 기준선 ✕9 → 이번 결과

| 항목 | 기준선 | 이번 | 비고 |
|------|--------|------|------|
| A-cd | ✕ | **✓** | CD Welcome — mountPath 수정 고쳐짐 |
| B-cd-follows | ✕ | **✓** | CD 연동 정상 — CD mountPath 수정 고쳐짐 |
| B-qris | ✕ | ✕ | QRIS 버튼 없음 또는 QR 미표시 (→ 대본 오류 항목 참고) |
| E-attach | ✕ | **✓** | 말풍선 ⌘Enter 달기 정상 — M0-1130-AJ 수정 고쳐짐 |
| E-edit | ✕ | ✕ | 수정 버튼 미노출 — `.bubble-item button[data-action="edit"]` 셀렉터 미스매치 |
| E-delete | ✕ | ✕ | 삭제 버튼 미노출 — `.bubble-item button[data-action="delete"]` 셀렉터 미스매치 |
| G-ask-phone | ✕ | ✕ | POS Ask Phone 미노출 — proposal POS 빌드에 화면 없음 |
| G-clock-skip | ✕ | ✕ | 시계 빨리 감기 버튼 없음 — `[data-testid-clock-ff="30"]` 미구현 |
| H-resize | ✕ | ✕ | 크기 변화 없음 — `section.frame[data-app="pos"]` resize:both 미적용 |

**고쳐짐 3건**: A-cd · B-cd-follows · E-attach

---

## 새로 깨짐 (기준선 ✓ → 이번 ✕)

| 항목 | 이번 | 원인 추정 |
|------|------|-----------|
| G-banner | ✕ 띠 미노출 | M0-1130-AJ 셸 수정 중 `.prop-banner` / `[data-testid-banner="prop-banner"]` 요소 또는 렌더 조건 변경으로 추정. G-key0 ✓(propVer=0 복귀 정상)이므로 상태 변경은 작동, 띠 DOM만 사라진 것 |

---

## ✕ 남은 7건 — 원인 추정

1. **B-qris** ✕ — 현금 결제 완료(success 화면) 상태에서 QRIS 버튼 탐색. POS success 화면에는 QRIS 버튼 없음. → **대본 오류 가능성** (아래 참고)
2. **E-edit** ✕ — 말풍선 달기(E-attach)는 ✓이나 edit 버튼이 DOM에 없음. `sim/shell/` bubble UI 컴포넌트에 `.bubble-item button[data-action="edit"]` 셀렉터 없음.
3. **E-delete** ✕ — 같은 이유. `sim/shell/` bubble UI에 `data-action="delete"` 미구현.
4. **G-banner** ✕ — 위 "새로 깨짐" 참고.
5. **G-ask-phone** ✕ — 제안 POS 빌드(M0-1130-AI 시제품)가 proposals[0]으로 뜨나, Ask Phone 화면(`ask-phone` text)이 해당 빌드에 없거나 현재 화면(Sell)에서 보이지 않음.
6. **G-clock-skip** ✕ — `[data-testid-clock-ff="30"]` 시계 빨리 감기 버튼이 셸 UI에 미존재. M0-1201-A 작업 범위.
7. **H-resize** ✕ — POS 프레임 `resize:both` CSS 미적용 또는 Playwright mouse drag이 실제 CSS resize를 트리거 못함. M0-1201-A 작업 범위.

---

## 대본 오류 항목

| 항목 | 판단 | 설명 |
|------|------|------|
| B-qris | 대본 오류 가능성 | 현금 결제 완료(B-04) 직후 QRIS 버튼 탐색. POS success/receipt 화면에는 QRIS 버튼이 없고, tender 선택 화면(checkout)에서만 존재. 앱 자체가 아니라 대본 흐름이 잘못된 화면에서 체크하는 것으로 보임. 기준선에서도 ✕였음. |

---

## 전체 항목 (23개)

| 항목 | 결과 | 비고 |
|------|------|------|
| A-pos | ✓ | POS Sell 타일 |
| A-cd | ✓ | CD Welcome |
| A-sidebyside | ✓ | |
| A-noscroll | ✓ | scrollHeight=914 (≤920) |
| B-payment-successful | ✓ | |
| B-cd-follows | ✓ | |
| B-qris | ✕ | QRIS 버튼 없음 또는 QR 미표시 |
| C-jump | ✓ | |
| C-cd-route | ✓ | |
| D-frame-label | ✓ | |
| D-selbar | ✓ | |
| E-attach | ✓ | |
| E-edit | ✕ | 수정 버튼 미노출 또는 미동작 |
| E-delete | ✕ | 삭제 버튼 미노출 또는 미동작 |
| E-inbox | ✓ | ~/curiocity-live/sim-inbox/ 에 파일 생성됨 |
| F-dropdown | ✓ | |
| F-overlap | ✓ | 25행 겹침 없음 |
| G-banner | ✕ | 띠 미노출 |
| G-ask-phone | ✕ | POS Ask Phone 미노출 |
| G-clock-skip | ✕ | 시계 빨리 감기 버튼 없음 |
| G-key0 | ✓ | |
| H-resize | ✕ | 크기 변화 없음 |
| H-clip | ✓ | |

✓ 16 / ✕ 7 (총 23)
