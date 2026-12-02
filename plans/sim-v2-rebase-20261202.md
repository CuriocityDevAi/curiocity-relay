# 설계심 v2 재정렬 계획서 — 진짜 storeport 기반 · 라운드 발부용 (M2-1202-C · 코드 0 · 2026-12-02 WIB)

원장 대사: `ledger/audit-sim-reqs-20261202.md`(갱신 직후) A1~A16 · B1~B6 · C1~C4 · 🔴 A1·A2·A3·A13 · `ledger/decision-sim-v2-20261201.md` ①~⑧ · `plans/sim-v2-20261201.md`(어제 M3-1201-D) · `plans/sim-fix-20261202.md`(오늘 M3-1202-A S1~S8) · `plans/sim-platform-20261201.md`(헌장 v0.2 A1~A9·B·C·D·E·F·G·I) · Kyu 12-02 15:51 "(가)부터 진행하자" = v2 화면 먼저 · 🔴 회귀 금지(Kyu 12-01 13:41 "이번 변경과 관련이 없는 항목중에 기존에 되던게 안되거나 하면 안됨.")

> 발부: M2-1202-C (opus · bg · relay 브랜치 `docs/sim-v2-rebase` PR · 45분 상한)
> 전제: 이 문서는 **코드 수정 없이** 어제 M3-1201-D 계획서를 오늘 환경(진짜 storeport·레인 선택·말풍선 채널)에 맞춰 재정렬한다. 라운드는 M3-xxxx-? 로 M3 가 집는다. 코드·테스트 수정 0.

---

## 0. 요약 한 줄

- **대사표 판정** = 완료 2(A15·A16) · 부분 6(A2·A4·B2·B4·C1·C2) · 미구현 18(나머지). "확인 필요" 0 (전부 코드 근거로 확정).
- **라운드 7개**(각 30~45분 · 총 ≈4h) — 🔴 먼저: **V-1 A13(맵 통합)** → **V-2 A1·A2·A3(두 모드·색 4단계·안 가본 길)** → **V-3 A10(⏱±5초 · S2 통합)** → **V-4 A8(판정·분기)** → **V-5 A9(두 레인)** → **V-6 A11·A5·A6(승인·토스트·"지금 보낼까")** → **V-7 A7·A12·B 그룹**.
- **통합**: S8 ⊂ V-1 · S2 ⊂ V-3 · S7 "보내기 disabled" ⊂ V-6 (어제 v2 ⑦ 와 R-S8-1, S2 ＋5초 와 v2 ③ 를 한 라운드로 묶어 중복 라운드 금지).
- **M3 진행과 겹치는 지점** = **`sim/core/shell/app.js`가 V-1·V-2·V-3·V-4·V-6·V-7 + R-S7-1 모두의 공유 파일** → §5 겹침 처리.
- **헌장 반영**: A4(코어가 앱 이름 모름) 는 이 재정렬 범위 밖(§6) · 매 라운드가 "앱 이름 하드코드 늘지 않음" 는 만족시킴(새 `APP_IDS` 추가 금지 룰).
- **Kyu 질문 3개** (§7).

---

## 1. 어제 계획서(sim-v2-20261201.md) 대비 바뀐 점

어제 M3-1201-D 는 "가짜 서버 1683줄 + model/machine.js 수기 732줄" 기준. 그 뒤 12-01 15:52·15:57·16:04·16:27 로 (가) 진짜 storeport (나) 레인 선택 (α5) (다) 말풍선 비공개 채널 (α6) 이 결정됨. 각 설계 유효성과 고칠 점:

| 어제 설계 | 그대로 유효? | 고쳐야 할 점 |
|---|---|---|
| **R1** 문제1(현금 후 CD 'paid' 반영) | ✕ | 가짜 서버 분기(`sim/apps/meros-pos-cd/server/pos/index.js:665-783`) 수정으로 설계됨 — 진짜 storeport 는 register_session lifecycle 이 처리 → **R-α 로 이미 해소**. v2 재정렬 범위 밖. |
| **R2** 한국어 라벨 (문제2) | ○ | `names/pos.json`(500줄)·`cd.json`(407줄) 는 **이미 채워짐**(M1-1130-V). 남은 문제 = Shift+클릭 시 `__CAROUSEL_ITEM_0__` 류 fallback 노출(B4) · **B 그룹 V-7** 로 흡수. |
| **R3** 맵 2레인 + 자동 연결 화살표 | ○ | `core/model/mapGraph.mjs` 신규 유효. 단, α5 로 "pos 만 / cd 만 / 둘 다" 가 런타임 구성이므로 **mapGraph 가 enabled lane 만 렌더**(selected_lanes 참조) 로 조정. **V-5** 로 이관. |
| **R4** 판정 띠(✓/✕) · 색 4단계 · ✕말풍선 자동 | ○ | 판정 저장소 = 어제는 "아티팩트 db" 였으나 R-STRP amend 4 로 아티팩트 db **폐기**. 저장 위치 = **상태 메모리(세션) + 전환 시 `runs/<ts>.json`** 로 교체 (A5·B3 와 같은 저장소 공유). `expect.mjs` 는 코어 그대로. **V-2 색 4단계 + V-4 판정 분기** 로 쪼갬. |
| **R5** 시간·두 레인·분기 | ○ | "시간 건너뛰기" = 어제는 가상 시계 `clock.js:advance(ms)` 호출. 진짜 storeport 는 **`SIM_CLOCK_MODE=tick`**(manifest.yaml:29,70) 로 getNow() 를 설계심이 밀어주는 방식. **V-3 에서 UI 노드별 ＋5초/＋30초 = `POST /admin/__sim/clock/advance` 1 엔드포인트 호출로 통일**(R-STRP-2 때 확정). S2 ＋5초 와 완전 합침. |
| **R6** 제안 1~N 누적 · 영향 재테스트 | ○ | `proposal.mjs:58-219` 누적 호출 래퍼 신규 그대로 유효. `impact.mjs:36-107` 그대로 재사용. **V-7**. |
| **R7** 종·안 가본 길·자동 저장·renderSteps 제거 | ○ | renderSteps 제거는 **V-1 (A13 S8 통합)** 로 옮김 (어제는 꼬리 라운드 → 오늘은 첫 라운드). 종·안 가본 길·자동 저장은 **V-7** 로 묶음. **단, 종 = 폴링 10초 · 알림 소스 = `~/projects/curiocity-sim-channel` 저장소**(α6 비공개 채널 그대로 · relay 금지). 어제는 "아티팩트 db" 가 알림 소스 → 폐기 후 저장소로 교체. |
| **R0.5** 자동 스펙 6개 추가 | ○ (유효) · 그대로 **V-0** 로 분리 유지 — 다만 E(화면 전체 ＋ 삽입) · F(propVer 뒤로) 는 이미 verify 36 에 포함(M3-1201-C 추가 K-* 2개 포함) 여부 재확인 · 없으면 V-0 에서 추가.

**결론**: 어제 계획서의 **설계 자체는 대부분 그대로 유효**. 바뀐 건 (a) 라운드 순서(🔴 먼저 · S8 ⊂ 첫 라운드 · S2 ⊂ 시간 라운드) (b) 저장소 명세(아티팩트 db → sim-channel 저장소 + 세션 메모리 + runs/ 파일) (c) 레인 선택(α5) 반영.

---

## 2. 라운드 (각 30~45분 · 파일 하나 = 주인 하나 · 라운드별 기계 판정 + Kyu 실기 1줄)

**순서**: 🔴 A13 → A1·A2·A3 → A10 → A8 → A9 → A11·A5·A6 → A7·A12 → B 그룹 (큐 §4 그대로).

| V | 제목 | 소유 | 건드릴 파일(한 파일=한 주인) | 기계 판정(verify 신규/변경) | Kyu 실기 1줄 | M3 겹침 |
|---|---|---|---|---|---|---|
| **V-0** | 보존 자동 스펙 6개 보강 (sim-v2-20261201.md §5 "R0.5") | M3 | `sim/verify/kyu-walkthrough.spec.mjs`(단언 추가 only) · `sim/verify/run.sh`(summary 파싱) | run.sh 완주 뒤 summary.md ✓ 수 ≥ 현 기준선(M0-1130-S 36 · M3-1201-C K-* 2 포함) · 신규 단언 6 개 모두 ✓ | 없음 (스펙만) | 없음 |
| **V-1 🔴** | A13 — 하단 단계 기록 → 맵 통합 (S8 흡수) | M3 | `sim/core/shell/app.js` **고쳐 씀** (renderSteps 제거 · renderMap 노드에 `data-testid-map-node="step-N"` · 💬 N 아이콘 · 노드 사이 ＋) · `sim/core/model/coverage.mjs` **신규** (노드 단위 밟음/안 밟음) | shell e2e: C(:245-293) 대체 셀렉터 `[data-testid-map-node="step-3"]` → currentStep=3 · E(:343-466) 사이드 패널 열림 · "renderSteps 영역 0 요소" | 자유 테스트 1회 — 맵 노드 3번 클릭 → 그 단계 복원 · 💬 N 보이는지 | **R-S7-1 과 `core/shell/app.js` 공유** → 선후 결정 §5 |
| **V-2 🔴** | A1·A2·A3 — 두 모드(자유/시나리오) · 색 4단계 · 안 가본 길 | M3 | `sim/core/shell/app.js` **고쳐 씀** (mode 플래그 · map-chip CSS 클래스 노랑/빨강 추가 · 안 가본 길 뱃지) · `sim/core/shell/index.html` **고쳐 씀** (.map-chip.expected/.failed 스타일) · `sim/core/model/coverage.mjs` (V-1 결과물 재사용) | shell e2e 신규: 시나리오 모드 전환 → 노랑 ≥ 1 · 자유 모드에서 밟음 → 초록 · 명세 외 경로 → 빨강 · 안 밟음 뱃지 ≥ 1 | 두 모드 토글 → 색 바뀌는지 · 안 가본 길 뱃지 눈으로 확인 | V-1 바로 뒤 (같은 파일) |
| **V-3** | A10 — 시간 경과 칸 ⏱ + [＋5초] (S2 흡수) | M3 | `sim/core/shell/app.js` **고쳐 씀** (⏱ 노드 클릭 → `POST /admin/__sim/clock/advance?ms=5000`) · `sim/apps/meros-pos-cd/model/machine.js` **데이터만** (auto 전이 meta.ms 추가 · `TICK_5S_EARNED_HIDE`·`TICK_20S_IDLE`·`QR_GENERATED` 3 건 ms 필드) | shell e2e 신규: ⏱ 노드 클릭 → earned 패널 가림(이름·포인트 사라짐) · G-clock-skip 전역 버튼 그대로 ✓ | S2 Kyu 재현 — ⏱＋5초 눌러 이름·포인트 가림 확인 (명세대로 Welcome 전환 금지 · §7 Q1 과 짝) | V-2 바로 뒤 |
| **V-4** | A8 — 기대 결과 · 단계별 ✓/✕ · ✕ = 말풍선 · 분기 마름모 | M3 | `sim/core/shell/app.js` **고쳐 씀** (verdict UI · ✕ → bubble 모달 자동) · `sim/core/model/expect.mjs` **고쳐 씀** (verdict 필드 지원) · `sim/apps/meros-pos-cd/model/machine.js` **데이터만** (meta.branch={condition,label} 2 건 — 기존 고객·신규 고객) · `sim/core/model/mapGraph.mjs` **신규 1부** (분기 엣지 라벨 추출) | model/__tests__/expect.test.js: pending+fail 공존 · mapGraph 단위 스펙: 분기 노드 1건 추출 | 자유 테스트 중 ✕ 눌러 말풍선 모달 자동 열림 · 마름모 1 개 보이는지 | V-3 뒤 (같은 shell/app.js) |
| **V-5** | A9 — 두 레인(POS/손님 화면) + 동기화 화살표 | M3 | `sim/core/model/mapGraph.mjs` **확장 2부** (레인 배치) · `sim/core/shell/app.js` **고쳐 씀** (renderMap SVG 2 레인 · 보라 점선 edge-auto) · `sim/core/shell/index.html` **CSS** · α5 레인 선택과 연동(selected_lanes 에 없는 레인은 숨김) | shell e2e: lane="pos" 노드 N≥1 · lane="cd" 노드 M≥1 · class="edge-auto" K≥2 (QRIS·CASH→Ask phone) · α5 pos-only 설정 시 cd 레인 0 노드 | B 자유 테스트 1회 — POS 결제 → CD 화면 따라가는 화살표 보이기 | V-4 뒤 |
| **V-6** | A11·A5·A6 — 버전 승인 · 자동 발견 토스트 · "지금 보낼까" (S7 "보내기 disabled" 흡수) | M3 | `sim/core/shell/app.js` **고쳐 씀** (버튼 라벨 "이 경로 승인"→"이 버전 승인" · 승인 전 unsent 체크 → "지금 보낼까?" 모달 · matchTrace 결과 토스트 [적용]/[무시] · 보내기 버튼 `disabled: unsent === 0`) · `sim/core/model/match.js` 그대로 재사용 · `scenarios/<id>.json` 쓰기(로컬 fs 또는 세션 저장 — §7 Q2) | shell e2e 신규: unsent≥1 → 승인 시 prompt 뜸 · 토스트 [적용] → pathId 교체 · unsent===0 → 보내기 버튼 disabled | 자유 테스트 완주 → 토스트 자동 발견 뜸 · unsent 있는 상태로 승인 → prompt · 보내기 버튼 상태 확인 | **R-S7-1 과 중복 범위** → §5 결론: R-S7-1 는 S7 "[수정] 빈칸"·"채널 push 로그" 만 · "unsent disabled" 는 V-6 에서 |
| **V-7** | A7·A12 · B 그룹 (B2·B3·B5·B4) | M3 | `sim/core/server/router.js` **고쳐 씀** (`GET /inbox/notifications` 신규) · `sim/core/shell/app.js` **고쳐 씀** (종 폴링·안 본 수·제안 모달·안 가본 길 뱃지·누적 영향 뱃지·바뀐 지점 하이라이트·말풍선 ON/OFF 버튼·beforeunload runs/) · `sim/core/model/proposal.mjs` **고쳐 씀** (buildCumulativeProposal 래퍼) · `sim/core/store/channel.mjs` 읽기(notifications 소스) · `names/pos.json`·`cd.json` **데이터 보완** (Kyu 실기 fallback 노출 셀 채움 — B4) | shell e2e 신규: 종 수 변화 mock · 누적 뱃지 N건 · 말풍선 ON/OFF 토글 · 자동 저장 runs/<ts>.json 생성 · names 보완 뒤 Kyu 실기 fallback `__CAROUSEL_*` 노출 0 | Kyu 최종 자유 테스트 1회 — 종·뱃지·토글·이름 전부 한국어 | V-6 뒤 · B6(제안=진짜 브랜치)·B1(승인=Playwright) 은 §6 로 이연 |

**각 라운드 완료 조건 공통**:
1. `bash sim/verify/run.sh` **36/36 유지** (M3-1201-C K-* 2 개 포함). V-0 이후 ≥36+6=42.
2. §4 보존 목록 재확인.
3. 한 단언이라도 ✕ → **착지 아님** · 그 라운드 되돌리고 원인 보고.

---

## 3. 오케 기술 결정 (Kyu 질문 아님 · baked-in)

큐 §5 그대로 반영. 각 라운드에 못박는다.

1. **보내기 버튼** — unsent === 0 이면 `disabled` 속성 추가(스타일만 `off` 로 바꾸는 현 행태 수정). V-6 에서 구현. 근거: `sim/core/shell/app.js:706,721-725` 현 상태는 disabled 없음.
2. **맵 노드 사이 ＋** — 클릭 시 `apps/<id>/model/machine.js` EVENT 목록에서 고르기(자유 액션 기술자 아님). V-1 에서 구현. 근거: xstate 모델과 1:1 유지(헌장 B1 중복 SoT 금지) · `machine.js:58-89` EVENT 열람 가능.
3. **주문 번호** — POS·CD 둘 다 서버 snapshot 의 **단일 번호**(`register_session.display_id`) 사용. S5 라운드(R-S5-1)에서 storeport 측 교정 — **v2 범위 밖**. v2 는 `kyu-walkthrough.spec.mjs` 에 "POS 번호 === CD mini-receipt 번호" 회귀 단언만 1개 둠(V-0 에서).

---

## 4. 🔴 보존 목록 (sim-v2-20261201.md §5 28 항목 재사용 + v2 셀렉터 대체안)

기준선 = `plans/sim-v2-20261201.md §5 23 + 자동 스펙 없음 6` = **28 항목**. 각 라운드에서 재확인.

### 4.1 자동 스펙 있음 23 항목 (verify 로 커버)

sim-v2-20261201.md §5 표 1~23 번 그대로 재사용. 변경되는 셀렉터만 아래 표:

| # | 보존 항목 | 기존 셀렉터 | v2 대체 셀렉터 | 변경 라운드 |
|---|---|---|---|---|
| 9 | 3번째 단계 클릭 → currentStep=3 (C-jump) | `[data-testid="step-card-3"]` | `[data-testid-map-node="step-3"]` | V-1 |
| 13 | 말풍선 달기·수정·삭제·되돌리기(E-*) | 하단 bubble-pane | 맵 노드 💬 아이콘 → 사이드 패널 (내부 셀렉터 `bubble-edit-ta-${id}` 유지) | V-1 |
| 16 | 제안 키 1/2/3(G-banner) | 상단 띠 | 상단 띠 **유지** + 누적 영향 뱃지(V-7) 추가 | V-7 |
| 18 | 시계 ＋30s SKIP(G-clock-skip) | 전역 버튼 | 전역 버튼 **유지** + 노드별 ⏱ 추가(V-3) | V-3 |
| 19 | 지도 머리·칩·접기·모드 토글(I-map-*) | 단일 행 cells | 2 레인 SVG + "단계/화면" 모드 토글 **유지** + 접기 **유지** | V-5 |

### 4.2 자동 스펙 없음 6 항목 (V-0 에서 스펙 추가)

sim-v2-20261201.md §5 "R0.5" 표 A~F 그대로 유효. V-0 라운드가 추가한다. 이미 M3-1201-C 가 K-* 2 개(K-cd-1440 한도) 는 추가 완료 → 중복 확인 후 미추가분만 작성.

### 4.3 추가 보존(sim-fix-20261202.md 에서 가져옴)

- 싱크(결제 후 CD 'paid' 전환) = R-α 이후 작동(B-cd-follows) · verify ✓.
- 말풍선 sim-inbox json(E-inbox) · 채널 저장소 push(R-S7-1 로그 재확인) — **R-S7-1 착지 후 V-6 가 합류** · 둘 다 유지.
- 제안 비교(G-banner) · 승인(approvals/<ts>.json) 수동 확인 — V-7 에서 자동 스펙 추가 검토.

---

## 5. M3 진행 라운드와 겹침 처리 (오늘 M3-1202-A: R-S4-1 진행 중 · S6·S5·S7 대기)

**공유 파일 분석**:

| 파일 | M3-1202-A 라운드 | V 라운드 | 결론 |
|---|---|---|---|
| `sim/apps/meros-pos-cd/seed/*` · `manifest.yaml` seed | R-S4-1 | 없음 | 겹침 없음 |
| `agilo-medusa-pos-fork/app/product-details.tsx` | R-S6-1 | 없음 | 겹침 없음 |
| `storeport/apps/customer-display/src/*` | R-S5-1 | 없음 | 겹침 없음 (V-0 verify 단언 1개 추가만) |
| **`sim/core/shell/app.js`** | **R-S7-1** | **V-1·V-2·V-3·V-4·V-6·V-7** | **직렬화 필수** |
| `sim/core/store/channel.mjs` | R-S7-1 | V-7(읽기만) | 쓰기 겹침 없음 (V-7 은 읽기만) |

**결론 (직렬화 순서)**:

1. R-S7-1 먼저 — S7 세 원인 중 (a) "채널 push 로그" (b) "[수정] 원문 빈칸" 두 개만 범위. (c) "보내기 disabled" 는 V-6 로 이관 (중복 작업 회피 · 큐 §5 #1 결정).
2. 이후 V-0 → V-1 → V-2 → … → V-7 순서.
3. V-1 이 `renderSteps` 를 제거하므로 R-S7-1 [수정] 창의 기존 위치(`bubble-edit-ta`) 는 V-1 사이드 패널 안에서 **같은 셀렉터**로 유지(V-1 설계에 명기).

**R-S7-1 쪽 조정 지시** (M3-1202-A 계획서 §S7 "소유·건드릴 파일" 블록 수정 안):
- (a) 보내기 버튼 `disabled` 추가 → **삭제**(V-6 로 이관).
- (b) 회귀 스펙 "unsent=0 면 disabled" → **삭제**(V-6 로 이관).
- 나머지 2 항목(채널 push 로그 · [수정] 빈칸)만 R-S7-1 수행.

---

## 6. 재정렬 범위 밖 (헌장 · 제품 · 이연)

| 항목 | 이유 | 다음 소유 |
|---|---|---|
| **헌장 A4** 코어가 앱 이름 모름(25 파일 139 회 "meros/pos-cd" 노출) | sim-platform-20261201.md M-α 범위 · 리팩터 1 라운드 단독 | M-α R-α3 (platform plan) |
| **B1** 승인 흐름 = Playwright 대본 · 착지 기준 초록 | 11-30 23:20 Kyu v1 동결 → 연기 · v2 완성 뒤 결합 | Phase 2 (v2 착지 후) |
| **B6** 제안 = 진짜 코드 브랜치(눌러 보는 빌드) | 설계심 전용 patch 코드 폐기 + 브랜치 switch 경로 신규 = R-β 범위 | M-β R-β2 (sim-platform §5.3) |
| **C3** 결과 아티팩트 | Kyu "아주 나중" (R-STRP amend 4) | 이연 |
| **S1·S4·S5·S6** (제품/seed/포크) | sim-fix-20261202.md M3-1202-A 소관 | R-S4-1 진행 중 |

---

## 7. Kyu 에게 물을 것 (UX/범위만 · 최대 3개)

1. **S2 명세 결정** — "결제 완료 ＋5초 뒤 이름·포인트만 가림 · '감사합니다' 유지 · Welcome 전환 금지"(현 명세·R-E) 를 유지할지, Kyu 기대("초기화면으로 가야") 로 명세를 되돌릴지. V-3 ⏱＋5초 가 어느 쪽을 재현해야 하는지가 이 선택에 달림. (sim-fix-20261202.md §5 Q1 중복이지만 v2 라운드 발부 전 확정 필요.)
2. **자유 테스트 승인 저장 위치** — 새 시나리오 저장 = (A) 비공개 채널 저장소 `curiocity-sim-channel/scenarios/<id>.json` 로 push(오케 경유) vs (B) 로컬 세션+runs/ 로만. (A) 는 오케가 다른 Mac 에서도 열어볼 수 있음 · (B) 는 Kyu Mac 전용. 권장안 = (A).
3. **종(A7) 알림 소스** — 오케가 "제안 완료" 를 어디에 쓰는가 = (A) `curiocity-sim-channel/proposals/<pathId>/v<n>.json` (α6 저장소) vs (B) 새 알림 전용 파일. 권장안 = (A) (저장소 하나로 통일 · 폴링 10초 · 종 뱃지는 "미확인 proposal 수"). V-7 설계 전 확정.

---

## 8. 변경 요약

- **신규 파일 1**: `plans/sim-v2-rebase-20261202.md` (이 문서).
- **수정 파일 1**: `ledger/audit-sim-reqs-20261202.md` (상태 칸 only · 다른 줄 변경 0).
- **코드 수정 0** · **포트 미사용** · **8093/8095 미접근**(M3 실측 중 보존).
- M3-1202-A §S7 "보내기 disabled" 범위 이관 지시(§5) 는 M3 가 다음 라운드에서 반영.

---

## 9. 보존 요소 (이 라운드)

- 러너 폴더(`~/projects/curiocity-relay`) 브랜치 전환·커밋·push 금지 · 작업은 `~/projects/curiocity-relay-wts/M2-1202-C` 에서만.
- 포트 8093/8095 미사용(Kyu/M3 실기 중).
- 운영 DB · 운영 xendit 금지.
- 리포트는 `~/.hub-runner/reports/m2/M2-1202-C/report.md` 에만 (한 번).
