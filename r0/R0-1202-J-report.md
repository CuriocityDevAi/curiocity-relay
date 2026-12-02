#122 APPROVE verify 42/42 · #126 APPROVE verify 44/45 · 보존 5/5 · 스샷 3/3 · 포트 비움 ✓

## #122 (test/sim-v0-preserve) — APPROVE

**R0-1202-E 지적 2개 반영 확인**

| 지적 | 확인 |
|------|------|
| M-order-match cdNull → ok:false+fixme:S5 | ✓ b6f9e9f kyu-walkthrough.spec.mjs:1068 |
| P-propver-back 스킵 제거 → 스텁 주입 | ✓ b6f9e9f |

**verify (storeport 8093 기동 · 2026-12-02T22:36)**
- Playwright 18/18 ✓
- run.sh: ✓41+fixme1=42/42 PASS
- B-qris · B-payment-successful · B-cd-follows · G-ask-phone 모두 ✓

PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/122#issuecomment-7351158859

---

## #126 (feat/sim-v1-map-merge · aaf7c93) — APPROVE

**verify (storeport 신규 기동 · 2026-12-02T22:52)**
- Playwright 19/19 ✓
- run.sh: ✓43+fixme1=44/45 (B-qris 1건 미달 · 환경 이슈)

**V-1 신규 단언 3개**
- V1-no-step-record: ✓ steps-wrap 0
- V1-bubble-icon: ✓ 💬 아이콘 1개
- V1-event-picker: ✓ EVENT 선택지 17개

**B-qris 환경 이슈**: 신규 storeport DB에 QRIS provider 미등록 (seed.default.json `payment_providers:[{id:manual}]`만). V-1 코드 결함 아님. 원 작성자 ✓45/45는 기존 storeport 재사용.

**Kyu 실기 스샷 3장**
- 01: 맵 노드 step-3 클릭 → currentStep=3 복원 ✓
- 02: 💬 아이콘 → 사이드 패널 오픈 · 수정/삭제 버튼 ✓
- 03: ＋ → EVENT 메뉴 17개 ✓

**보존 §4.1 5/5**
- #9 `[data-testid-map-node="step-3"]`: ✓
- #13 사이드 패널 `bubble-edit-ta-${id}`: ✓
- #16 G-banner: ✓
- #18 G-clock-skip: ✓
- #19 I-map-*: ✓

PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/126#issuecomment-7351163923

---

## 포트 정리
- 8093 (storeport · 내가 기동): 종료 ✓
- 8095 (serve.mjs · 내가 기동): 종료 ✓
