# Kyu 답 — 12-18

### 12-18 06:07 JST (04:07 WIB) — 오케 질문 3건 답
- 원문: "1. 권고대로 2. 권고대로 3. 권고대로"
- 직전 오케 질문 순서 기준:
  1. **백로그 6번 말풍선 창 크기**(손님 화면을 많이 가림) → **(가)** 창 기본 폭을 줄이고 [접기]로 한 줄까지 줄임(떠 있는 창 유지). → **M0-1217-AB** 작성 · `ledger/held-queue-20261217/M0-1217-AB.md` 보류 — relay #351(M0-1217-Z · 같은 `flow.js placePopover`) 머지 뒤 `queue/m0/` 로 옮김. main 회귀(#350 '? 전체 안내' 단추를 창이 덮어 `sim-flow2-popover-place` 2건 빨강 · M0-1217-Z 리포트)도 같은 함수라 묶음.
  2. **U2 계획서 relay #335(어댑터 계약 v3) 승인 · Q1~Q8 전부 권장안** → #335 머지(squash 7bd78ca36 · docs/plans/** 만 · src 0 · 리뷰 판정 없음 → Kyu 승인으로 머지 · `check.mjs` 는 docs/plans 안의 스키마 확인 도구).
     - Q1 Wing 은 MEROS 와 commerce-core 서버를 함께 씀(`backend_from`)
     - Q2 Wing 가게 화면은 처음엔 commerce-core 관리 화면
     - Q3 CareAgent = 대화 레인 1개 + 참가자 3명
     - Q4 설계심 안 CareAgent 의도 파악 = 정해진 가짜 답
     - Q5 Todoboss 기동 값은 U8 일감이 코드에서 읽음 · **Kyu 는 허브의 todoboss 리포 접근 허락 = 허락으로 기록**
     - Q6 Todoboss 모바일 = 웹 내보내기만(`native` 자리만 예약)
     - Q7 시계 주입점 없는 앱은 시간 건너뛰기 회색으로 먼저 붙임
     - Q8 레인 종류 `web | chat | events | native`
     → 발부 **M0-1217-AA**(U3 · 기동 · 서버 N개 · stack.mjs 매니페스트 boot · MEROS 첫 어댑터 · 승인한 길 초록 유지) · **M2-1217-AR**(U9 · 대화 레인 화면 · 새 폴더라 U3 와 나란히).
  3. **K-1217-23 설계심 화면 시험(103개)을 PR 마다 자동으로** → **(B)** Mac 에 relay 용 self-hosted 러너 등록 + 공개 저장소 막는 설정 5가지(같은 저장소 가지에서 연 PR 만 · 외부 기여자 PR 은 승인 필요 · pull_request_target 금지 · 비밀 없는 전용 사용자로 러너 · 상시 설계심 8094/8095 와 안 겹치는 임시 포트만). → 발부 **M3-1217-X**(워크플로 초안 · Air 설치 스크립트 · 가드 점검 · Kyu 단계 문서 — PR 까지만 · 실제 등록은 Kyu 단계 뒤 · kyu_todo K-1218-01).
