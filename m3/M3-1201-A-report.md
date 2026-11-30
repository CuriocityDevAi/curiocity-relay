Kyu처럼 대본 <됨> · 기준선 ✓ 14 / ✕ 9 (A-cd Unmatched Route, B-cd-follows 미연동, B-qris 미노출, E-attach/edit/delete 말풍선 UI, G-ask-phone, G-clock-skip, H-resize)

## 추가 파일

| 파일 | 설명 |
|------|------|
| `sim/verify/kyu-walkthrough.spec.mjs` | Playwright 대본 — 항목 A~H |
| `sim/verify/playwright.config.mjs` | 1440×900 · 127.0.0.1:8095 · 1 worker |
| `sim/verify/run.sh` | 서버 자동 시작 + 실행 스크립트 |
| `sim/verify/README.md` | 언제·명령 5줄 |
| `sim/verify/package.json` | @playwright/test^1.49.0 |

커밋: `204c7159f` → `git push origin HEAD:main` 완료

## 기준선 ✓/✕ 표

| 항목 | 결과 | 비고 |
|------|------|------|
| A-pos | ✓ | POS Sell 타일 |
| A-cd | ✕ | CD Unmatched Route |
| A-sidebyside | ✓ | POS 가 CD 보다 왼쪽 |
| A-noscroll | ✓ | scrollHeight=900 |
| B-payment-successful | ✓ | POS "Payment successful" 노출 |
| B-cd-follows | ✕ | CD 미연동 (결제 후 화면 안 따라옴) |
| B-qris | ✕ | QRIS 버튼 없음 |
| C-jump | ✓ | 3번째 단계 클릭 → currentStep=3 |
| C-cd-route | ✓ | CD Unmatched Route 아님 |
| D-frame-label | ✓ | "상품 목록 패널 / ProductList" 노출 |
| D-selbar | ✓ | sel-bar 에도 명칭 표시 |
| E-attach | ✕ | 말풍선 달기 버튼 미작동 |
| E-edit | ✕ | 수정 버튼 미노출 |
| E-delete | ✕ | 삭제 버튼 미노출 |
| E-inbox | ✓ | ~/curiocity-live/sim-inbox/ 에 파일 생성됨 |
| F-dropdown | ✓ | 경로 드롭다운 노출 |
| F-overlap | ✓ | 25행 겹침 없음 |
| G-banner | ✓ | "제안 … 보는 중" 띠 노출 |
| G-ask-phone | ✕ | POS Ask Phone 문구 미노출 |
| G-clock-skip | ✕ | 시계 빨리 감기 버튼 없거나 CD SKIP 미확인 |
| G-key0 | ✓ | 키 0 → 띠 사라짐 · base 복귀 |
| H-resize | ✕ | resize:both 끌기 크기 변화 없음 |
| H-clip | ✓ | iframe clientSize 정상 |

스크린샷: `~/curiocity-live/verify/2026-11-30T18-10-01/`

## ✕ 항목 요약 (기준선 — 아직 안 된 것 정상)

- **A-cd**: CD iframe 이 `/cd/index.html?_t=…` URL → expo-router Unmatched Route (M0-AJ 에서 fix 대기)
- **B-cd-follows**: POS 결제 후 CD 가 번호 입력/영수증 화면으로 안 따라옴
- **B-qris**: POS 화면에 QRIS 결제 버튼 없음
- **E-attach/edit/delete**: 말풍선 달기(⌘Enter) · 수정 · 삭제 버튼 미노출 (셸 UI 미구현)
- **G-ask-phone**: 제안 전환 후 POS "Ask Phone" 문구 미확인
- **G-clock-skip**: 시계 빨리 감기 버튼 없거나 +30s 후 CD SKIP 미확인
- **H-resize**: 프레임 손잡이 끌기로 크기 변경 미작동
