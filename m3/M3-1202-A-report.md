# M3-1202-A — 설계심 실기 S1~S8 계획서

계획서 `plans/sim-fix-20261202.md` 4cae2f4ae · S2/S3 결론 = 명세 공백 + 설계심 시계(SIM_CLOCK_MODE=tick) 가 서버 5s 타이머 멈춤 · S7 원인 = 채널 push:false(fail-open) · [수정] 빈칸(재현 후 확정) · 보내기는 스타일만 off · 라운드 7개 · 보존 23항목.

## 변경

- `plans/sim-fix-20261202.md` (신규) — S1~S8 각 항목 원인·소유·건드릴 파일 · 라운드 7개 · 보존 23 + 추가 5.
- `sim/design/sim-fix-mockup-20261202.html` (신규) — S8 프로세스 맵 통합 ASCII 스케치 1장.
- 코드 수정 0.

## 각 S 결론 요지

| S | 결론 | 소유 | 건드릴 파일 |
|---|------|------|-------------|
| S1 | 어댑터 seed(Rp 10 → ≥Rp 10,000) | 어댑터 | manifest.yaml seed: / sim/apps/meros-pos-cd/seed/ |
| S2 | **명세 공백 + 설계심 시계 탓** · Welcome 복귀는 명세 외 (R-E), tick 모드라 서버 5s 타이머 안 뜀 | 코어 셸 + 명세 | sim/core/shell/app.js ⏱＋5초 노드 · specs/screens/customer-display.md |
| S3 | **명세 공백** · 11-29 결정부터 "점유 중이면 강제 초기화 금지" (R-A) · 제품 버그 아님 | 명세만 | specs/flows/pos-cd-sync.yaml PAY-OCC-HANDOVER-* |
| S4 | 어댑터 seed(IDR 3종 ≥Rp 10,000) | 어댑터 | manifest.yaml seed: / sim/apps/meros-pos-cd/seed/ |
| S5 | 제품 쪽 단일 출처(POS display_id) + 설계심 회귀 스펙 1개 | 제품 storeport | apps/customer-display/src/.../Receipt* + verify/kyu-walkthrough |
| S6 | **커밋 8f092f5 (2026-11-26 M3-1126-H/J PR #274)** `object-cover` → `resizeMode=contain` 1 줄 역치환 | 제품 POS fork | agilo-medusa-pos-fork/app/product-details.tsx:32 (+ M3-1126-H 스냅샷 재생성) |
| S7 | ① channel.mjs push 실패 fail-open 설계 — Kyu 로컬 `~/projects/curiocity-sim-channel` SSH 확인 필요. ② [수정] 빈칸 재현 미달성 — R-S7-1 1st action = raw state 캡쳐로 가설 α/β 중 확정. ③ "보내기 비활성" = 버튼은 disabled 아님 · 'on' class 유무만 · unsent=0 이면 눌러도 서버에 보낼 게 없음 (명세 M0-1130-AJ REQ 6). | 코어 셸 + store | sim/core/shell/app.js (disabled 추가) · sim/core/store/channel.mjs (진단 로그) |
| S8 | v2 ⑦ 재언급 — renderSteps 제거 · 맵 노드 클릭=jump · 💬 N 아이콘 · ＋ 노드 추가 · 사이드 패널(bubble pane 이전) · C·E·I 테스트 셀렉터 매핑 포함 | 코어 셸 | sim/core/shell/app.js (renderMap 확장) · sim/core/model/coverage.mjs (신규) |

## 라운드 순서 (7개 · ≈4h)

1. **R-S4-1** 45분 — 매장형 IDR seed · S1 포함
2. **R-S2-1** 40분 — ⏱＋5초 노드 · S2·S3 Kyu 재확인
3. **R-S8-1** 45분 — 프로세스 맵 통합 1차 (노드 클릭·💬)
4. **R-S8-2** 30분 — ＋노드 추가·분기 ◇
5. **R-S6-1** 30분 — object-cover 역치환
6. **R-S5-1** 30분 — 주문 번호 단일 출처
7. **R-S7-1** 45분 — 채널 push·수정 빈칸·보내기 비활

## 보존 (라운드마다 재확인)

verify 23 (M3-1201-C K-* 포함 36/36) + 추가 5 (CD follows / 말풍선 저장 / 채널 저장 로그 / 제안 비교 / 승인) · 러너 폴더 변경 금지 · 포트 8093/8095 Kyu 점유 중일 가능성 · 운영 DB·운영 xendit 금지.

## Kyu 물음 4 개

1. S2/S3 — 명세(R-E Welcome 금지) 유지 vs Kyu 기대(5초 뒤 Welcome) 로 명세 되돌리기?
2. S5 — POS display_id 로 CD 밀 것 vs CD receipt counter 로 POS 밀 것?
3. S7 — 보내기 unsent=0 이면 실제 `disabled` 로 차단 vs 스타일만?
4. S8 — ＋ 노드 추가 모달은 EVENT 목록 vs 자유 액션(kind+selector+value)?

## 커밋 · PR

- 상류 커밋 = `4cae2f4ae docs(sim): M3-1202-A — 설계심 실기 S1~S8 계획서 + 맵 통합 스케치` (origin/main 직접 push · b062064b8 → 4cae2f4ae).
- 러너 복구 트리거: 다음 tick 에 자동 복구 (러너 폴더 변경 0).
