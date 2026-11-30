최종 검증 Kyu처럼 ✓34/✕0 · 막힘 0 · 불편 0 · 사소 2 · 아침 실기 가능

## 실행 조건
- 서버: `node sim/core/build/serve.mjs` → 포트 8095 (기존 빌드 그대로 재사용)
- Playwright: 1440×900 Chromium, 시크릿 컨텍스트
- 스크린샷: `~/curiocity-live/verify/2026-11-30T19-36-31/`

## 자동 체크리스트 결과 (34항목)

| 항목 | 결과 | 비고 |
|------|------|------|
| A-pos | ✓ | POS Sell 타일 |
| A-cd | ✓ | CD Welcome |
| A-sidebyside | ✓ | POS 왼쪽·CD 오른쪽 |
| A-noscroll | ✓ | scrollHeight=900 |
| B-qris | ✓ | QR 표시 (Checkout 화면) |
| B-payment-successful | ✓ | |
| B-cd-follows | ✓ | CD 연동 확인 |
| C-jump | ✓ | 3번째 단계 이동 |
| C-cd-route | ✓ | CD 정상 라우트 |
| D-frame-label | ✓ | 이름표 "상품 목록 패널" |
| D-selbar | ✓ | 팝오버에 명칭 표시 (v3) |
| E-attach | ✓ | |
| E-edit | ✓ | |
| E-delete | ✓ | |
| E-inbox | ✓ | sim-inbox/ 파일 생성됨 |
| F-dropdown | ✓ | 드롭다운 열림 |
| F-overlap | ✓ | 25행 겹침 없음 |
| G-banner | ✓ | "제안 P-1130-1718 보는 중" 띠 |
| G-ask-phone | ✓ | POS Ask Phone 노출 |
| G-clock-skip | ✓ | +30s 클릭 성공 |
| G-key0 | ✓ | propVer=0 복귀·띠 사라짐 |
| I-map-head | ✓ | 경로 지도·단계/화면 세그 visible |
| I-map-chips | ✓ | chip 27개 |
| I-map-collapse | ✓ | 접기→요약·펼치기 복원 |
| I-map-screen-mode | ✓ | 화면 모드 전환 |
| I-popover-visible | ✓ | 부품 옆 팝오버 노출 |
| I-no-legacy-selbar | ✓ | sel-bar 0개 (v3) |
| I-popover-attach | ✓ | ⌘Enter 저장 |
| I-inline-edit | ✓ | 인라인 textarea 노출 |
| I-inline-save | ✓ | ⌘Enter 저장 후 텍스트 반영 |
| I-undo-toast | ✓ | 되돌리기 토스트 노출 |
| I-undo-restore | ✓ | 말풍선 복원 |
| H-resize | ✓ | 822→884px |
| H-clip | ✓ | iframe 잘림 없음 |

**합계: ✓34 / ✕0**

## 사람 눈 점검

### 첫 화면
- POS Sell 타일·CD Welcome 화면 나란히, 경로 지도 헤더·단계 칩 행 visible, 스크롤 없음.
- **소견**: 이상 없음.
- 스크린샷: `01-A-first-screen.png`

### 지도 펼침/접기/화면 토글
- 접기 → 단계 ID 텍스트 한 줄 요약 정상 표시 · 펼치기 → 칩 행 복원.
- 화면 모드 전환 (`단계` ↔ `화면`) 클릭 반응 정상.
- **소견**: 이상 없음.
- 스크린샷: `21-I-02-map-collapsed.png`, `22-I-03-map-screen-mode.png`

### 판매(현금·QRIS) 중 POS↔손님 화면
- POS Checkout → QRIS 버튼 클릭 → QR 화면 노출(B-qris-screen.png 확인).
- 현금 선택 → Payment successful → CD가 Ask Phone 화면으로 연동.
- **소견**: 이상 없음.
- 스크린샷: `05-B-qris-screen.png`, `08-B-05-payment-successful.png`, `09-B-06-cd-follows.png`

### 단계 점프
- 단계 3 클릭 → 단계 칩 하이라이트 이동, 경로 매핑 표시.
- **소견**: 이상 없음.
- 스크린샷: `10-C-step-jump.png`

### Shift+클릭 이름표 + 말풍선 팝오버
- 이름표 tooltip "상품 목록 패널 / ProductList" 프레임 위에 표시.
- 팝오버 (#draft-popover)가 부품 옆에 올바르게 열림. ⌘Enter 달기 동작.
- **소견**: 이상 없음.
- 스크린샷: `11-D-name-label.png`, `23-I-04-popover.png`

### 목록 수정·삭제
- 수정: 인라인 textarea 열림 → ⌘Enter 저장 → 텍스트 즉시 반영.
- 삭제: "말풍선 삭제됨 · 5초 안에 되돌리기 가능 | 되돌리기" 토스트 하단 노출.
- 되돌리기 버튼 클릭 → 말풍선 복원.
- **소견**: 이상 없음.
- 스크린샷: `25-I-06-inline-edit-saved.png`, `26-I-07-undo-toast.png`

### 키 1 (띠 · Ask Phone · +30초 SKIP · 적립)
- 키 1 → 상단에 "제안 P-1130-1718 보는 중 · 지금 코드와 다른 단계 0개 · 서버 overlay 로딩됨" 띠 표시.
- +10초, +30초 빠리 감기 버튼 visible.
- 제안 POS 결제 완료 → Ask Phone 화면 표시.
- **소견 (사소)**: 제안 POS 첫 로드 직후 짧게 흰 프레임이 보임(~1.5초 초기화 지연). 아침 실기 막힘 없음.
- 스크린샷: `17-G-01-prop-banner.png`, `18-G-02-clock-skip.png`

### 키 0 복귀
- 키 0 → 띠 사라짐, "지금 코드 0" 복귀, 단계 기록 유지.
- **소견**: 이상 없음.
- 스크린샷: `19-G-03-key0-revert.png`

### 프레임 손잡이
- POS 오른쪽 하단 `.resize-handle` 드래그 → 822→884px 넓어짐.
- 리사이즈 후 POS iframe 잘림 없음.
- **소견 (사소)**: 리사이즈 후 CD 프레임 오른쪽 끝이 1440px 창 경계에 맞닿아 손잡이가 살짝 가림. 기능 영향 없음.
- 스크린샷: `27-H-frame-resize.png`

### 경로 드롭다운 글자 겹침
- #btn-path-toggle 클릭 → 25행 경로 목록 팝오버 열림.
- bounding box 겹침 0 (자동 검증 통과).
- **소견**: 이상 없음.
- 스크린샷: `16-F-path-dropdown.png`

## 사소 항목 목록

| # | 심각도 | 내용 | 재현 | 추정 위치 |
|---|--------|------|------|-----------|
| 1 | 사소 | 제안 POS 첫 로드 시 ~1.5초 흰 프레임 | 키 1 → 제안 POS 첫 진입 | serve.mjs iframe 초기화 타이밍 |
| 2 | 사소 | 리사이즈 후 CD 손잡이 경계 가림 | H 손잡이 오른쪽으로 60px 드래그 | shell CSS `.frame[data-app="cd"] .resize-handle` |

막힘 0 · 불편 0 · 사소 2. 아침 실기 가능.
