계획서 PR #158 · MEROS 화면 24개 · 액션 95개 초안 · 충돌 7건 · 라운드 9개 · Kyu 결정 5개

# M0-1203-M · 설계심 액션 맵 계획서

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/158 (brch `plan/M0-1203-M-sim-action-map` · `1bbc0361b`)
- 파일: `plans/sim-action-map-20261203.md` (449줄 · 코드 0줄)
- 워크트리: `~/projects/curiocity-relay-wts/M0-1203-M`
- 원장 대사 커버: R059(P0) · R060(P1) · R016(P2) · R002 · R003 · R013 · R034 · R004 — Kyu 2026-12-03 15:36 원문 반영.

## 요지
설계심 프로세스맵을 "화면 1개 = 박스 1개 · 박스 안에 사람이 고를 수 있는 액션(1.1·3.3.1 번호 포함)" 모델로 재설계. 액션 ≠ 내부 testID — **명세서 언어 그대로의 사람-액션**. 자유/시나리오 두 테스트 모드가 같은 지도 위에서 각기 다른 색(R002 4단계) 로 뜬다.

## 산출물 요약
- **데이터 모델**(§2): `action-map/pos-cd.yaml` 스키마 · screens[].actions[] · 깊이 3단 · goes_to · ambient · testids[] · spec_ref · 미매핑 버킷.
- **자동 생성기**(§3, R016): specs/screens + names/pos.json(86) + names/cd.json(71) + flow yaml 3입력 → `build/action-map.json`. 사람 편집 우선 · unmapped 는 자동 추가만.
- **첫 지도 초안**(§3.3-3.4): POS 11화면 (Login/Sell/Cart/Checkout/Cash/QRIS/Split/Success/Orders/Order detail/Settings) + CD 13화면 (Welcome/OrderList/Keypad/FirstVisit/Confirm/QrisFull/PaymentComplete/Earned/Skipped/Failed/Thankyou/ReceiptFull/ReceiptMini). INITIAL/SELL/CART 3화면은 Kyu 예시 재현 액션 표 완성.
- **기록 ↔ 액션 매핑**(§4): (app, screen, testid) 3튜플 역색인 + 중복 대응 + 기존 scenario fixture 변환기(`scripts/convert-trace-to-actions.mjs`) 스펙.
- **렌더링**(§5): 수직 화면 박스 열 · 액션 줄 · R002 4색 매트릭스 · R003 ○ 뱃지 · 자유/시나리오 분기 · R060 세로 드래그 + "지나갈 길만" 토글 · 말풍선/+ 를 액션 단위로 이전.

## 충돌 명시(§6 · 7건)
1. R004 한글·줄임 없음 — 유지 (label 소스 명세서 언어로 정본화).
2. mapMode 단계/화면 토글 — **폐지** (app.js:1349-1360 · 1309 분기 삭제).
3. R013 ⑦ 단계 기록 → 맵 통합 — 유지 · 말풍선/+ 재색인.
4. R034 S8 — R013 과 동일 처리.
5. V-2 색 4단계 (R002) — 2단 구현을 4단으로 확장.
6. V-3~V-7 (plans/sim-fix-20261202) — 액션 맵 라운드가 **앞**에 들어가 V-3 코드 변경 없이 흡수.
7. R-β3(제안=진짜 브랜치 · plans/sim-ai-proposal) — 간섭 없음, 서로 독립 축.

## 라운드 (9건 · 30~45분/라운드)
- R-α1 M0 — 본 계획서 PR#158 (현재).
- R-α2 M1 — yaml + 생성기 + CI 가드.
- R-α3 M2 — 24화면 · 95액션 번호·이름 Kyu 승인 반영.
- R-β1 M3 — `renderMap()` 화면박스+액션 렌더러 교체.
- R-β2 M3 — 색 4단계·미매핑 버킷·○ 뱃지.
- R-β3 T1 — R060 크기 조절 + 토글.
- R-γ T2 — 말풍선/+ 액션 단위 이전.
- R-δ T2 — 기존 시나리오 변환기 + fixture 3건.
- R-ε T0 — specs/sim 문서화 + R-id 완료 전환.

## Kyu 결정 칸 (5건)
1. 액션 번호 깊이 최대 → 기본 3단.
2. label 언어 — 명세서 정본 · 실 버튼 다르면 `label_actual` 보조.
3. 자유 모드 미매핑 클릭 색 → 빨강.
4. 안 가본 화면 머리 표시 → 작은 ○.
5. R060 섹션 크기 저장 범위 → localStorage 사용자 단위.

## 세션
- 첫 명령 `git remote -v` 실행(원격 확인).
- staged 범위 = 신규 문서 1건 (`plans/sim-action-map-20261203.md`). §10 docs-only 자가 커밋 범위 안.
- 러너 폴더(~/projects/curiocity-relay) 는 손대지 않음. 모든 작업은 워크트리에서.
- 리포트는 이 파일(러너 리포트 경로) 1회에만 기록.
