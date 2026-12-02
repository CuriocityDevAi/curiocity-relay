계획서 a1c5e56b · 대사표 완료 2 · 부분 6 · 미구현 18 · 라운드 8 · 첫 라운드 = V-0(보존 자동 스펙 6 보강) · Kyu 질문 3

# M2-1202-C — 설계심 v2 재정렬 계획서 (요약)

## 결과

- 신규: `plans/sim-v2-rebase-20261202.md` (relay main · 커밋 `a1c5e56b`).
- 갱신: `ledger/audit-sim-reqs-20261202.md` 상태 칸만 — "확인 필요" 0 (A5·A6·A14·B2·B3·B5·C2 코드 근거로 확정).
- 코드 수정 0 · 포트 미사용.

## 대사표 판정 분포

- 완료 2: A15("시나리오" 이름), A16(paths.json 자동 생성).
- 부분 6: A2(walked 2색 · 번호만), A4(fallback 노출), B2(숫자만), B4(fallback), C1(α5a 서버 필터), C2(채널 fail-open).
- 미구현 18: A1·A3·A5·A6·A7·A8·A9·A10·A11·A12·A13·A14·B1·B3·B5·B6·C3·C4.

## 라운드 (8개 · 각 30~45분 · 총 ≈4h30m)

- **V-0** 보존 자동 스펙 6개 보강 (sim-v2 R0.5 그대로).
- **V-1 🔴** A13 S8 통합 — renderSteps 제거 · 맵 노드 💬·사이 ＋ · `coverage.mjs` 신규.
- **V-2 🔴** A1·A2·A3 — 두 모드(자유/시나리오) · 색 4단계 · 안 가본 길 뱃지.
- **V-3** A10 ＋ S2 통합 — 맵 ⏱ 노드 클릭 → `POST /admin/__sim/clock/advance`.
- **V-4** A8 — verdict ✓/✕ · ✕말풍선 자동 · 분기 ◇ (`meta.branch`).
- **V-5** A9 — 두 레인 SVG · 동기화 화살표 · α5 selected_lanes 연동.
- **V-6** A11·A5·A6 ＋ S7 보내기 disabled 흡수 — "이 버전 승인" · 자동 발견 토스트 · "지금 보낼까" · 보내기 unsent===0 disabled.
- **V-7** A7·A12 ＋ B 그룹(B2·B3·B5·B4) — 종 폴링 · 누적 영향 뱃지 · 말풍선 ON/OFF · `runs/` 자동 저장 · names 보완.

## 겹침 처리

- `sim/core/shell/app.js` = R-S7-1 ∩ V-1~V-7 → **R-S7-1 먼저**, "보내기 disabled"는 V-6 로 이관(§5). R-S7-1 는 (a) 채널 push 로그 (b) [수정] 빈칸 두 가지만.
- 나머지 M3-1202-A 라운드(R-S4-1 진행 · R-S6-1 · R-S5-1) = 파일 겹침 없음.

## 기술 결정 baked-in (Kyu 질문 아님)

1. 보내기 버튼 unsent===0 → `disabled` 속성 (V-6).
2. 맵 노드 사이 ＋ → `machine.js` EVENT 목록에서 선택 (V-1).
3. 주문 번호 = 서버 snapshot 단일 번호(POS·CD 공용) · verify 회귀 단언만 V-0 에 추가 (제품 교정은 R-S5-1).

## Kyu 질문 3개 (UX/범위)

1. **S2** 명세 유지(이름·포인트만 가림 · Welcome 금지) vs Kyu 기대(초기화면) — V-3 ⏱＋5초 재현 기준.
2. **자유 테스트 승인 저장** = (A) `curiocity-sim-channel/scenarios/` push vs (B) 로컬 runs/ only (권장 A).
3. **종 알림 소스** = (A) `sim-channel/proposals/<pathId>/v<n>.json` 통일 vs (B) 알림 전용 파일 (권장 A, 폴링 10초 · "미확인 proposal 수").

## 범위 밖 (이연)

- 헌장 A4(코어가 앱 이름 모름) = M-α R-α3 소관 (platform plan).
- B1(Playwright 승인 flow) = v2 착지 후 Phase 2.
- B6(제안=진짜 코드 브랜치) = M-β R-β2.
- C3(결과 아티팩트) = "아주 나중" 이연.

## 보존

- `bash sim/verify/run.sh` 36/36 유지(V-0 이후 ≥42). 라운드마다 재확인.
- v2 셀렉터 대체: C-jump `[data-testid-map-node="step-3"]` (V-1) · E-bubble 사이드 패널 내 셀렉터 유지(V-1) · G-clock-skip 전역 유지 + 노드별 ⏱ 추가(V-3) · I-map-* 2 레인 + 모드 토글 유지(V-5).

## 산출물

- commit: `a1c5e56ba docs(sim-v2): M2-1202-C — v2 재정렬 계획서 + 대사표 상태 확정`
- files: `plans/sim-v2-rebase-20261202.md` (신규 · 185 줄) · `ledger/audit-sim-reqs-20261202.md` (상태 칸 only · 다른 줄 변경 0).
- push: `origin HEAD:main` (16:30:11 WIB 2026-12-02).
