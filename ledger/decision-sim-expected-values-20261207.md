# 결정 — 설계심 정답 값 확인 (2026-12-07 10:40 WIB · Kyu "전부 권장")

계획서 = plans/sim-expected-values-20261207.md (PR #204 · M0-1207-F) · 목적 = decision-sim-purpose-20261207 장치 2·4·6·7

## Kyu 결정
- Q1 정답이 바뀔 때: 패널의 "정답 갱신"을 Kyu 가 눌러야만 version+1 · 이전은 expected.v<n>.json 보관 · 자동 갱신 금지
- Q2 해결된 말풍선 → "이렇게 되면 안 됨"(absent) 단언 추가는 Kyu 클릭으로만
- Q3 expected.json 에 `payment_mode` 명시 (sandbox / live)

## 계획서 정정 (오케 · 이 파일이 계획서보다 우선)
1. **§5·Q3 "QRIS 는 가짜 서버가 100% 가로챈다" → 틀림.** 설계심은 실제 Xendit 테스트 모드 + 웹훅 통로(#198 · R055 · Kyu 12-03 "설계심 전용 우회 금지")를 쓴다. `payment_mode: "sandbox"` = Xendit 테스트 모드라는 뜻.
2. **§5 상품 시드 `seed/default.json`(Croissant 25,000) · 세금 0% → 틀림.** 설계심은 개발 DB 복사본(실제 상품·사진 · Kyu 12-02 "설계심 내 모든 것은 실 데이터") · PB1 10% 존재. → 정답 금액은 **승인 순간 화면에서 읽은 실제 값**을 Kyu 가 확인해 고정. 개발 DB 가 바뀌면 Q1 "정답 갱신"으로.
3. **§1 #9 payment_method exact "현금" → "Cash".** MEROS 앱 UI 는 전부 영어.
4. **§6 R1 경로 `sim/core/server/serve.mjs` → `sim/core/build/serve.mjs`.**

발부: R1(서버 · M0) → R2(셸 패널) → R3(대본 생성기) — 같은 서버·셸 파일이라 순차
