# 손님 화면 감사합니다 흐름 — 계획서 Q1~Q3 Kyu 결정 (2026-12-02 21:29 WIB)

계획서: `plans/cd-thankyou-flow-20261202.md` §6 (M1-1202-C · 72f6caa)

## Kyu 원문
- 21:29 "그리고 Q1, 2, 3은 너의 추천대로 진행해"
- 21:26 Q3 설명 요청 → 오케 설명("서버 장부 하나로 기록 vs 화면만 바꿈 — 새로고침·POS 잠금 어긋남") 뒤 결정.

## 결정
| Q | 채택 |
|---|---|
| Q1 감사합니다 중 Ask Phone | (a) 번호 재입력 — phone/confirmed_at 리셋 + keypad 재진입 · occupant 시계 리셋(in_progress 재진입) |
| Q2 2번 손님 막는 범위 | Payment 버튼만 잠금(10s) · 상품 담기·Checkout 진입은 허용(규칙 3 그대로) |
| Q3 다음 카트 없을 때 Welcome | (a) 서버가 finished(confirmed/skipped + 10s) 시 카트 유무와 무관하게 자동 release(`cd_released_at`) · 서버 단일 원천 · K5(Hand over 미완 표시)는 보류 유지 |

## 발부
- R2(storeport 서버 10s 윈도 + 자동 release + Q1 리셋) → M1-1202-E
- R3(CD 앱 화면 분기 + Welcome) → M2-1202-I
- R4(명세) → R2·R3 착지 뒤
