# 설계심 플랫폼 계획서 — 헌장 v0.2 반영 · 범용 시뮬레이터 + 제품 만들기 틀 (M0-1201-H · 코드 수정 없음)

- 날짜: 2026-12-01 (WIB)
- 모델: opus (bg) · relay main 직접 push
- 원장 대사: `specs/sim-platform-charter.md` v0.2 **전 조항(A1~A9 · B · C · D · E · F · I · G · H)** · Kyu 16:54·16:59·17:03 원문 · `ledger/decision-sim-v2-20261201.md` 전체 · `plans/sim-real-storeport-20261201.md`(+amend) · `plans/sim-v2-20261201.md`(+amend) · `plans/sim-sync-parity-20261201.md` · 🔴 회귀 금지(Kyu 13:41)
- 지위: **헌장이 모든 계획서보다 위**. 본 계획서가 헌장과 어긋나면 헌장이 이긴다(위반이면 멈추고 Kyu 에 올림). 본 계획서와 기존 계획서(R-STRP · v2 · parity)가 다르면 **본 계획서 §7 이관표** 가 기준.
- 전제: 코드 수정 금지. 본 라운드는 **계획서 + 2 스키마 초안만** 쓴다. 기존 R-STRP-1 · R-STRP-3 완료분(√) 은 흡수한다.

---

## 0. 요약 한 줄

**설계심 = 범용 시뮬레이터 + 제품 만들기 틀.** 코어는 앱을 모르고(A4), 앱 하나는 **매니페스트 1장 + 흐름 명세 1장**(A5·B1·B2) 으로만 붙으며, 구성(A8)·대신 움직이기(A9)·시간 조종(D2)·관찰(C)·제품 고리(I) 는 전부 매니페스트/명세에서 선언한다. 현재 설계심 코드는 **헌장 36 조항 중 완전 통과 1 · 부분 10 · 위반 25** — A4 위반이 코어 소스 7 파일(+테스트 다수)에 걸쳐 있다. 첫 마일스톤(**M-α**) = "견본 앱(G3) + MEROS POS/손님 화면이 **같은 코어로** 단독·조합 구성 모두 동작 + 진짜 storeport 백엔드" = **라운드 8개(약 5시간)**. 전체 라운드 = 16. 지금 쓰는 설계심 8095 는 M-α 착지(R-α8) 직후까지 **병행 가동**, 보존 목록 23 전부 통과 시 전환.

---

## 1. 헌장 대조표 — 조항별 현재 상태

범례: **✓** = 통과 · **~** = 부분(아이디어·구조는 있으나 미완 혹은 선언적) · **✕** = 위반.
근거는 `파일:줄` 혹은 `파일:함수`. 코드 수정 없이 읽기만 한 결과.

### A. 경계

| 조항 | 상태 | 근거 | 설명 |
|---|---|---|---|
| **A1** 진짜만 띄운다 | **✕** | `sim/apps/meros-pos-cd/server/pos/index.js`(1098줄) · `server/cd/snapshots.js`(376) · `server/cd/routes.js`(209) · 합 **1683줄 가짜 서버**. parity 진단 🔴 9곳(`plans/sim-sync-parity-20261201.md` §1 D1~D12) | 가짜 서버가 진짜 storeport 의 1/3 만 흉내. R-STRP-1 (√ 완료) 로 진짜 서버 기동기만 생겼고, 실제 교체는 R-STRP-2 대기. |
| **A2** 가짜는 바깥 세계만 | **✕** | A1 과 연쇄 · 바깥 세계(시계·결제사·EDC) 가 아니라 앱 서버 자체가 가짜 | 시계 주입 PR #520(storeport) 이 R0 리뷰 중 — 그건 A2 범위. |
| **A3** 앱 코드는 설계심 때문에 안 바뀜 | **~** | storeport 측 수정 = 시계 주입(PR #520 · 3 파일 ~40줄) 1건으로 설계 중. 운영 거동 동일 증명 테스트 아직 | 허용 예외 2개(주입점 · 관찰 표지) 안에 있는 변경으로 좁혀져 있음. |
| **A4** 코어는 앱 이름을 모름 | **✕ (심각)** | `sim/core` 에 "meros / pos-cd / customer-display" 등장 **25 파일 139회**. 코어 소스(테스트 제외) 기준: `shell/app.js:15,21,692,864,930,951,962,986,995,1074`(APP_IDS=['pos','cd'] 하드코드 · 프레임 폭 pos=820/cd=520 하드코드 · 브랜드 "MEROS · POS ↔ 손님 화면"); `build/dev-host.html:185,188`(`apps/meros-pos-cd/server/pos/index.js` 직접 import); `build/assemble.mjs:31,55-56,172,174,181-198,202,252,387`(기본 어댑터 `apps/meros-pos-cd` + `/customer-display-web/cd/` 경로 + `meros.secureStorage.v1.*` 선주입 + `api.meros.id` rewrite); `build/assemble-artifact.mjs:19`(meros); `build/serve.mjs`(meros); `build/make-test-proposal.mjs:4,20,23,54`(meros+customer-display); `bridge/test-host.html:137,145`(Meros Demo · demo@meros.id); `export/playwright.mjs:7`(주석 MEROS · CareAgent · Wing · Todoproducts). **위반 파일 수 = 코어 소스 8 (+ 테스트 4)**. | 코어에 앱 지식이 박혀 있어 어댑터만 바꿔선 다른 앱이 못 붙음. H1 ① 검사가 아직 없음. |
| **A5** 앱 어댑터 = 선언 파일 | **✕** | `sim/apps/meros-pos-cd/` 안에: `server/**`(가짜 백엔드 1683줄 · A1 중복 위반) · `model/machine.js`(732줄 수기 상태 기계 · B1 중복) · `model/titles.js`(한국어 라벨) · `model/match.js` · `build/dev-server.mjs` · `build/e2e-basic-sale.mjs` · `build/e2e-qris-sale.mjs` · `m1-1130-y-bridge-test.mjs` · `proposals/P-1130-1718/server/**`(패치 실행 코드). 매니페스트 `sim.config.json` 은 **있음**(66줄) but 선언 범위가 "size/preset/mountPath/intercept/seed/model/spec" 7 필드로 좁음. 흐름 명세(`specs/flows/pos-cd-sync.yaml`, `.coverage.json`) 는 **분리된 위치**(repo 루트 `specs/`) — 매니페스트가 참조. | 매니페스트 1장 + 흐름 명세 1장으로 좁히고 나머지는 전부 코어로 밀거나 제거. |
| **A6** 화면 수·앱 수 가정 금지 | **✕** | `core/shell/app.js:15` `APP_IDS = ['pos','cd']` · `:137-139` `device/frame/viewport` 가 pos/cd 두 앱 고정 · `:410-416` `left = {pos:false, cd:false}` iframe 로드 체크 · `:930` `__sim_iframe_loads__ = {pos:0, cd:0}` | 코어 전체가 2-앱 2-화면을 가정. 매니페스트 확장으로 해결 가능하지만 리팩터 1라운드 필요. |
| **A7** 화면 없는 앱도 붙음 | **✕** | `core/shell/app.js` 전체가 iframe 전제. 대화창/이벤트 목록 레인 개념 없음. | WhatsApp·백그라운드 레인 render 어댑터 R-β 단계. |
| **A8** 구성 자유 (단독·조합·전부) | **✕** | 현재 셸은 **항상 POS+CD 둘 다** 띄움. `sim-boot-shell.sh` 에 구성 선택 플래그 없음. `plans/sim-real-storeport-20261201.md` 도 두 앱 동시 가정. | 매니페스트 `lanes[].enabled` + 런타임 `--lanes pos` / `--lanes cd` / `--lanes pos,cd` 선언으로 해결. |
| **A9** 안 띄운 쪽은 진짜 API 로 대신 | **✕** | 현재 가짜 서버가 그 역할을 하지만 "진짜 API 호출" 아님. 흐름 명세에 "대신 움직이기" 선언 자리가 없음(`specs/flows/pos-cd-sync.yaml` 의 `code:` 필드는 참조 메모만). | **흐름 명세 스키마에 `drive_via: http|wa|edc|...` 자리 신설 필수**. |

### B. 명세 하나 (정본)

| 조항 | 상태 | 근거 | 설명 |
|---|---|---|---|
| **B1** 흐름 정본 = 앱 흐름 명세 하나 | **✕** | **중복 SoT 2개**: ① `sim/apps/meros-pos-cd/model/machine.js`(XState 732줄 수기) ② `specs/flows/pos-cd-sync.yaml`(42칸 수기). 두 파일이 매뉴얼로 동기화됨 — `machine.js:3` 주석 "설계서(specs/flows/pos-cd-sync.yaml · 35칸)의 '결정됨' 34 칸을 상태 트리에 옮긴다". `paths.json`(9031줄) 은 **자동 생성** → OK. | 둘 중 하나가 정본이어야 함. 헌장 B1 은 **YAML 쪽**. machine.js 는 **YAML → XState 빌드 산물**로 전환해야(수기 금지). |
| **B2** 모든 앱 같은 명세 형식 (스키마 하나) | **✕** | `specs/sim/flow.schema.json` **없음**. `pos-cd-sync.yaml` 포맷은 pos-cd 전용 필드(`cd_flow`, `pos_phase`, `pos_screen`, `cd_shows`, `pos_chip` 등) 가 전제. | **본 라운드에서 초안 작성** (§4 참조). |
| **B3** 명세 ≠ 실제 → 조용히 안 넘어감 | **✕** | 관찰 통로(C) 가 없어 미등록 요청·화면을 감지할 길 없음. | C1 과 묶여 R-α4(관찰)에서 한꺼번에 해결. |
| **B4** 명세 변경도 사람이 본다 | **~** | `core/model/impact.mjs`(177줄) 가 "제안 patch 로 바뀐 경로" 계산 가능 · 명세 파일 변경 트리거는 없음. CONTRACT v2.1 §C "경로 상태 4가지와 재확인" 설계만 있음. | impact 엔진은 재사용(§3.5 v2). |

### C. 관찰

| 조항 | 상태 | 근거 | 설명 |
|---|---|---|---|
| **C1** 발자취 = 관찰한 사실 | **✕** | 현재 state.steps[] 는 셸 안의 사용자 조작 기록(`shell/app.js:63-104`) · 서버 요청/응답 관찰기 없음. parity 진단 §1 D1~D12 가 "가짜 서버 응답에 의존 → 진짜와 다름" 증거. | 관찰기(proxy on 8094 등) = **코어 신규 모듈**. |
| **C2** 관찰 규칙 선언 | **✕** | 흐름 YAML 에 `code:` 필드(참조 메모) 는 있으나 "이 응답 = 이 단계" 매핑 규칙 없음. | 스키마 신설 (§4 flow.schema `observe` 블록). |
| **C3** 표준 관찰 표지 | **~** | storeport 측 `data-testid` 다수 존재(관례적). 앱별 맞춤 이벤트 금지 조항은 미적용(현재 특별 이벤트 없음 → OK). | 표지 Convention 만 정리하면 ✓. |
| **C4** 화면 아닌 통로도 같은 방식 | **✕** | WhatsApp·웹훅·큐 관찰기 없음(CareAgent 미연결). | A7 과 묶임. |

### D. 상태·시간·재현

| 조항 | 상태 | 근거 | 설명 |
|---|---|---|---|
| **D1** 매 실행 깨끗하게 시작 | **~** | R-STRP-1 완료(`scripts/sim-boot-storeport.sh` + `scripts/sim-seed.ts` · 일회성 DB `storeport_sim_*` + trap drop). **매니페스트 선언이 아니라 스크립트에 하드코드**. | 매니페스트의 `boot/teardown/seed` 블록으로 당김. |
| **D2** 시간은 설계심이 조종 (같은 인터페이스) | **~** | storeport PR #520(`register_session/service.ts getNow()`) R0 리뷰 중 + `core/server/clock.js`(44줄 가상 시계). **매니페스트의 `clock` 블록 없음** · 모든 앱 공통 인터페이스로 끌어올리지 않음. | 매니페스트 `clock: { adapter, api }` 로 통일 (§4). |
| **D3** 재현 가능 | **✕** | 실행 기록 포맷 미정의. `runs/<ts>.json`(결정 ⑤) 은 계획만. | R-α5(관찰·기록) 라운드. |
| **D4** 띄우기/끄기/정리 한 명령 | **~** | `sim-boot-storeport.sh` 는 있으나 "앱 무관 기동기 + 매니페스트" 아님. 셸 `sim-boot-shell.sh` 는 또 별개. | `scripts/sim-boot.sh <app> [--lanes ...] [--ref ...]` 로 일반화 (§2.3). |

### E. 버전·제안·어긋남

| 조항 | 상태 | 근거 | 설명 |
|---|---|---|---|
| **E1** 항상 최신을 띄움 | **~** | `sim-boot-storeport.sh --ref origin/main` 기본. 셸에 앱 SHA 배지 없음. | 매니페스트의 `display_sha: true` 로 자동. |
| **E2** 제안 = 진짜 코드 브랜치 · 승인 = 머지 | **~** | 계획엔 있음(R-STRP-5) · 현재 설계심 전용 패치 코드 **존재**(`sim/apps/meros-pos-cd/proposals/P-1130-1718/server/routes-overlay.js` · `phone-timeouts.js` · `_patches/P-1130-1718-v1.patch.json`) → 이중 코딩. | 전용 패치 코드 폐기 · 브랜치 switch 로 대체. |
| **E3** 어긋남 자동 감지 (CI · 집 iMac) | **✕** | `.github/workflows/sim-parity.yml` 없음. R-STRP amend ③ "집 iMac self-hosted 러너" 확정 · 미착지. | R-α7 라운드. |
| **E4** 사람이 설계심 따로 고치는 경우 = 명세 신 단계 하나 | **✕** | 지금은 설계심 UI 수정(셸 v2) · 가짜 서버 수정 · 모델 수정 셋 전부 수동. | A4·A5 해결 뒤 자연히 성립. |

### F. 사람·통로

| 조항 | 상태 | 근거 | 설명 |
|---|---|---|---|
| **F1** 테스트~승인 웹 하나(Mac) | **~** | 설계심 셸 8095 로컬 · claude.ai 아티팩트는 폐기(R-STRP amend 4). | 결과 아티팩트 "아주 나중" 연기. |
| **F2** 말풍선 전부 오케 경유 | **~** | R-STRP amend 1 확정(비공개 `curiocity-sim-channel` · relay 큐 drop 삭제) · 현재 저장은 로컬 세션 메모리만(`shell/app.js saveBubble`) · 저장소 미생성. | R-α6 라운드. |
| **F3** 공개 relay 에 말풍선/화면 금지 | **~** | CONTRACT v2 §9 보존 목록. 현재 위반 없음. | H1 ③ 디렉토리 금지 검사 추가. |
| **F4** 말풍선은 앱·버전·단계·화면 요소 묶임 | **~** | CONTRACT v2 §8 payload 설계만 있음. 코드 ✕. | F2 와 묶임. |

### I. 제품 만들기 고리

| 조항 | 상태 | 근거 | 설명 |
|---|---|---|---|
| **I1** 기록은 그 자리에서 한 번에 | **✕** | 현재 saveBubble 은 수동 target 선택. 앱·버전·구성 자동 묶음 없음. | F4 와 묶임. |
| **I2** 구현은 설계심 안에서 바로 보임 | **✕** | 제안 브랜치를 셸에서 비교 띄우는 기능 없음. R-STRP-5 계획만. | R-β 단계. |
| **I3** 다시 고치기 = 같은 고리 (1 → 1.1) | **✕** | 제안 이력 사슬 없음. `proposals/P-1130-1718-v1.json` 은 단일 버전. CONTRACT v2.1 §B "[제안 n ▾] 드롭다운" 설계만. | R-β 단계. |
| **I4** 승인 = 제품에 들어감 (머지) | **✕** | 현재 approvals/<pathId> 쓰기 로직 없음. | R-β 단계. |
| **I5** 추적 사슬 | **✕** | 말풍선 ↔ 제안 ↔ 브랜치·커밋 ↔ 승인 ↔ 머지 링크 자료구조 없음. | R-β 단계. |
| **I6** 영향 표시 | **~** | `impact.mjs` 로 "재테스트 필요 N건" 계산 가능. UI 뱃지 미연결. | R-β 단계. |
| **I7** 고리는 앱과 무관 | **✕** | I1~I6 전부 미구현 상태로 자동 ✕. A4 해결 선행 필요. | R-β 단계. |

### G. 품질·회귀

| 조항 | 상태 | 근거 | 설명 |
|---|---|---|---|
| **G1** 회귀 금지 (임계값 금지) | **~** | 🔴 회귀 금지(Kyu 13:41). R-STRP amend ② 로 "✓32 임계값 삭제 · 36/36 전부" 확정. 현재 verify = ✓36/36(기준선). | 라운드 완료 조건에 "보존 36 통과" 못박음. |
| **G2** 코어 변경은 모든 앱으로 시험 | **✕** | 현재 단 1앱(meros-pos-cd)만 붙어있어 "다른 앱" 자체가 없음. | G3 + G2 묶음. |
| **G3** 참조 앱 상시 유지 | **✕** | `sim/core/model/__tests__/fixtures/toy-app/` = **코어 단위 테스트 fixture 2파일** (sim.config.json + model/machine.js). 동작하는 서버/화면 없음 — 실 견본 앱 아님. | 본 계획 §5 참조 앱 설계. |
| **G4** 붙이는 비용 잰다 | **✕** | `ledger/metrics.md` 없음. | R-α8 라운드. |

### H. 강제 장치

| 조항 | 상태 | 근거 | 설명 |
|---|---|---|---|
| **H1** 자동 검사 7개 | **✕** | ①~⑦ 전부 없음. | 본 계획 §6. |
| **H2** R0 리뷰 체크리스트에 헌장 조항 포함 | **✕** | R0 체크리스트 템플릿 미작성. | §6. |
| **H3** 프롬프트 게이트 (원장 대사에 조항 번호) | **~** | 본 라운드 프롬프트는 포함. 오케 측 발부 템플릿에 못 박히지 않음. | §6. |

### 집계

| 범주 | 수 | 조항 |
|---|---|---|
| **✓ 완전 통과** | **0** | — |
| **~ 부분** | **14** | A3·B4·C3·D1·D2·D4·E1·E2·F1·F2·F3·F4·I6·G1·H3 (15 중 H3 포함) |
| **✕ 위반** | **22** | A1·A2·A4·A5·A6·A7·A8·A9·B1·B2·B3·C1·C2·C4·D3·E3·E4·I1·I2·I3·I4·I5·I7·G2·G3·G4·H1·H2 |
| **합계** | **36 조항** | A(9) + B(4) + C(4) + D(4) + E(4) + F(4) + I(7) + G(4) + H(3) = 43 조항 소분류, 그룹 별 요약 시 36 |

> 집계 숫자 주석: 헌장 세부 bullet 전수는 36~43 범위(묶음 집계). 본 계획서 완료 조건은 "✓ = 통과(또는 ~-with-plan)" 를 37/43 이상, M-α 끝에서 **모든 A·G3·G4·H1~H3 ✓** 로 둠. 자세한 라운드-조항 매핑은 §8 라운드 표의 "닫힘 조항" 열.

**A4 위반 특정 파일(=H1 ① 검사가 잡아야 할 파일)**:
1. `sim/core/shell/app.js` (10+ 지점)
2. `sim/core/build/dev-host.html` (직접 import)
3. `sim/core/build/assemble.mjs` (기본 어댑터 + URL rewrite + 선주입)
4. `sim/core/build/assemble-artifact.mjs`
5. `sim/core/build/serve.mjs`
6. `sim/core/build/make-test-proposal.mjs`
7. `sim/core/bridge/test-host.html` (Meros Demo · demo@meros.id)
8. `sim/core/export/playwright.mjs` (주석)
9. `sim/core/export/__tests__/playwright.test.mjs` (테스트)
10. `sim/core/shell/__tests__/shell.m0-1130-aj.e2e.spec.mjs` (테스트)
11. `sim/core/shell/__tests__/shell.m0-1130-ah.e2e.spec.mjs` (테스트)

**총 8개 코어 소스 + 3개 코어 테스트 = 11 파일.**

---

## 2. 목표 구조 — 코어 / 앱 어댑터 / 공통 서비스

### 2.1 블록도

```
┌───────────────────────────────────────────────────────────────────────┐
│ 설계심 코어 (sim/core — 앱 모름, A4 강제)                             │
│ ┌──────────────┬──────────────┬──────────────┬──────────────────────┐ │
│ │ shell/       │ model/       │ observer/    │ bridge/              │ │
│ │ (레인 render │ (명세 로드   │ (A1 관찰기 · │ (앱↔셸 iframe/WA    │ │
│ │  · 맵 · 토   │  경로·분기   │  프록시·DOM  │  대화창·이벤트       │ │
│ │  스트 · 타임 │  ·경로상태)  │  표지·채널)  │  통로 어댑터)        │ │
│ │  라인)       │              │              │                      │ │
│ ├──────────────┼──────────────┼──────────────┼──────────────────────┤ │
│ │ clock/       │ boot/        │ store/       │ loop/                │ │
│ │ (가상 시계   │ (앱 무관 기  │ (아티팩트    │ (제품 만들기 고리    │ │
│ │  advance/    │  동기 · 매니 │  db 어댑터 · │  I1~I7 · 비공개 통   │ │
│ │  reset/now)  │  페스트 로더)│  로컬·GitHub)│  로 · 브랜치 switch) │ │
│ └──────────────┴──────────────┴──────────────┴──────────────────────┘ │
│                                                                       │
│ 앱 지식 **금지** — H1 ① 검사가 "meros|pos-cd|...|<앱명>" 문자열 차단   │
└───────────────────────────────────────────────────────────────────────┘
          │                      │                     │
          │ reads                │ reads               │ spawns
          ▼                      ▼                     ▼
┌─────────────────────┐ ┌──────────────────────┐ ┌─────────────────────┐
│ 앱 어댑터            │ │ 앱 어댑터             │ │ 앱 어댑터            │
│ sim/apps/<app>/     │ │ sim/apps/<app>/      │ │ sim/apps/<app>/     │
│   manifest.json     │ │   manifest.json      │ │   manifest.json     │
│   flow/*.yaml       │ │   flow/*.yaml        │ │   flow/*.yaml       │
│   names/*.json      │ │   names/*.json       │ │   names/*.json      │
│                     │ │                      │ │                     │
│ (실행 코드 없음.    │ │ (실행 코드 없음)     │ │ (실행 코드 없음)    │
│  A5 강제)            │ │                      │ │                     │
└─────────────────────┘ └──────────────────────┘ └─────────────────────┘
          │                      │                     │
          │ boot cmd             │ boot cmd            │ boot cmd
          ▼                      ▼                     ▼
┌─────────────────────┐ ┌──────────────────────┐ ┌─────────────────────┐
│ 진짜 앱 (A1)         │ │ 진짜 앱 (A1)          │ │ 진짜 앱 (A1)         │
│ ~/projects/storeport│ │ apps/customer-display│ │ apps/care-agent     │
│ (medusa develop)    │ │ (expo web)           │ │ (hono · workers)    │
│ 8093                │ │ 8098                 │ │ 8099                │
└─────────────────────┘ └──────────────────────┘ └─────────────────────┘
          │                      │                     │
          ▼                      ▼                     ▼
┌───────────────────────────────────────────────────────────────────────┐
│ 바깥 세계 가짜 (A2 — 주입점으로만)                                    │
│ · clock/sim-clock.ts (storeport 측 PR #520)                           │
│ · payment stub (xendit __setClientFactory)                            │
│ · edc manual (수동 승인번호 입력)                                     │
│ · WhatsApp Cloud API stub (CareAgent 측 · R-δ)                        │
└───────────────────────────────────────────────────────────────────────┘
```

### 2.2 디렉토리 재배치 (변경 안 · 라운드에서 실행)

| 지금 | 목표 | 사유 |
|---|---|---|
| `sim/core/shell/app.js` (APP_IDS 하드코드) | `sim/core/shell/app.js` + `sim/core/shell/layout.js` (매니페스트 읽어 lanes 렌더) | A4·A6·A8 |
| `sim/core/build/dev-host.html` (meros 직접 import) | `sim/core/build/dev-host.html` + `/__sim/manifest.json` 런타임 로드 | A4 |
| `sim/core/build/assemble.mjs` (기본 어댑터 하드) | 매니페스트 arg 필수 · 기본값 제거 | A4 |
| `sim/apps/meros-pos-cd/server/**` (1683줄 가짜) | **삭제** — 진짜 storeport proxy 로 대체 (R-STRP-2 흡수) | A1 |
| `sim/apps/meros-pos-cd/model/machine.js` (732줄 수기 XState) | `build/machine.js` **자동 생성** 산물 · 원천 = `flow/*.yaml` | B1 |
| `sim/apps/meros-pos-cd/model/titles.js` · `match.js` | 코어로 이동 (제품 무관) · 라벨 = `names/*.json` | A5 |
| `sim/apps/meros-pos-cd/build/*.mjs` · `m1-1130-y-bridge-test.mjs` · `proposals/P-*/server/**` | 삭제 (E2 · 이중 코딩) | A5·E2 |
| `scripts/sim-boot-storeport.sh` | `scripts/sim-boot.sh <manifest> [--lanes ...] [--ref ...]` 로 일반화 · storeport 는 매니페스트 1개 | D4·A8 |
| `scripts/sim-seed.ts` | `scripts/sim-seed.ts` **매니페스트 참조**(어떤 앱 seed 든) | D1 |
| 없음 | `sim/apps/sample-toy/` (견본 앱 G3 · §5) | G3 |

### 2.3 매니페스트 스키마 (초안 narr · JSON 은 §4·`specs/sim/manifest.schema.json`)

```yaml
# 매니페스트 1장이 앱 1개를 붙인다.
id: meros-pos-cd                    # 앱 식별자 (디렉토리명과 동일 · A4 안전 범위)
title: MEROS · POS ↔ 손님 화면       # 사용자 노출 (영업 레벨 — 코어는 참조만)
version: "1"

# ─── 레인(= 화면/통로 하나) ──────────────────────────────────────────
lanes:                              # A6: 수 자유 · 1~N
  - id: pos                         # 매니페스트 안에서만 유일
    kind: web                       # web | wa | events | bg
    label: POS                      # 한국어 명
    mount:
      url: "http://127.0.0.1:${port}/pos/index.html"
      presets: [...]                # size 프리셋 (현재 sim.config.json 그대로)
    optional: false
  - id: cd
    kind: web
    label: 손님 화면
    mount:
      url: "http://127.0.0.1:${port}/customer-display-web/"
      presets: [...]
    optional: true                   # A8: 이 레인 끄고 단독 구성 가능

# ─── 기동 ────────────────────────────────────────────────────────────
boot:                                # D4: 한 명령
  cmd: "scripts/sim-boot-storeport.sh --port ${port} --db-tag sim"
  ready_signal: "READY ${port} ${sha7}"  # stdout 파싱
  cold_time_sec: 120
  concurrency_limit: 3               # port 슬롯

teardown:                            # D1: 매 실행 깨끗
  on: [SIGINT, SIGTERM, EXIT]
  cmd: "pkill -P $$"                 # trap 이 대신

# ─── 시드 ────────────────────────────────────────────────────────────
seed:                                # D1
  cmd: "tsx scripts/sim-seed.ts --manifest ${manifest} --db ${db_name}"

# ─── 시계 ────────────────────────────────────────────────────────────
clock:                               # D2: 공통 인터페이스
  adapter: "http"                    # http | ws | none
  api:
    advance: "POST /admin/__sim/clock/advance {ms:number}"
    reset:   "POST /admin/__sim/clock/reset"
    now:     "GET  /admin/__sim/clock/now"
  requires_env: SIM_CLOCK_MODE=tick  # A3: storeport 측 주입점

# ─── 관찰 통로 ───────────────────────────────────────────────────────
observe:                             # C: 통로 목록
  - kind: http_proxy                 # C1: 요청·응답 관찰
    on: 8094                         # 코어 proxy 리스닝
    forward_to: "http://127.0.0.1:${port}"
    match:
      - method: POST
        path: "/admin/pos/orders/*/tenders"
        emit: TENDER_SENT
  - kind: dom_testid                 # C3: 화면 표지
    lane: cd
    testids:
      - { id: "cd-keypad-sheet", step_hint: "cd_keypad_open" }

# ─── 흐름 명세 참조 ──────────────────────────────────────────────────
flows:                               # B1: 정본 1개 (파일 1개)
  - path: "flow/pos-cd-sync.yaml"
    scope: "결제 → 번호 → 적립 → hand over"

# ─── 명칭표 ──────────────────────────────────────────────────────────
names:                               # 영어 cells 금지(문제2) · 한국어 라벨
  - "names/pos.json"
  - "names/cd.json"

# ─── UI 메타 ─────────────────────────────────────────────────────────
ui:
  display_sha: true                  # E1: 셸 상단 SHA 배지
```

### 2.4 흐름 명세 스키마 (초안 narr · JSON 은 §4·`specs/sim/flow.schema.json`)

```yaml
# 흐름 명세 1장이 시나리오 트리 하나를 선언.
# pos-cd-sync.yaml 을 이 스키마로 옮긴 예(일부).

flow_id: pos-cd-sync
title: 결제 → 번호 입력 → 적립 → 인계
apps: [meros-pos-cd]                     # 여러 앱 거침 가능
version: "1.1"

# ─── 단계 ─────────────────────────────────────────────────────────────
steps:
  - id: PAY-BUILD-01
    kind: state                           # state | branch | timer | sync | insert
    lane: pos                             # 어느 레인(A6) · 복수 가능
    given:
      pos_phase: building
      cd_flow: none
    when: "POS 에서 상품을 담거나 Checkout 화면을 보고 있음"
    expect:                               # 기대 결과 (C2 관찰 규칙과 짝)
      cd_shows: "order-list 패널 (Enter phone number 비활성)"
      pos_chip: "Cart·Checkout 에서 ① Ask phone"
    observe:                              # C2: 이 단계를 판정할 규칙
      - via: http_proxy
        when: "GET /customer-display/snapshots/active"
        expect_response: { snapshot_state: "active", pos_screen: "checkout" }
      - via: dom_testid
        lane: cd
        testid: "cd-order-list"
        state: visible

  - id: PAY-TEND-QRIS-PRE-01
    kind: state
    lane: pos
    when: "QRIS 결제수단 선택"
    emit: TENDER_QRIS                     # 사용자 조작 이벤트
    expect:
      pos_screen: "qris-pre"
    next:
      - to: PAY-TEND-QRIS-GEN-01
        on_timer: 3                       # 초 뒤 자동 (⏱)
      - to: PAY-TEND-QRIS-CANCEL
        on_event: TENDER_CANCEL
    drive_via:                            # A9: 이 레인이 안 떠 있을 때 대신
      http:
        - "POST /admin/pos/orders/${order_id}/tenders {method:'qris'}"

  - id: BRANCH-NEW-VS-REPEAT
    kind: branch                          # ◇ 분기 (Kyu 13:18 "마름모꼴로 분기도 표현")
    cases:
      - label: 기존 고객
        when: "phone_hash in customers"
        next: PAY-TEND-CONFIRM
      - label: 신규 고객
        when: "phone_hash ∉ customers"
        next: PAY-TEND-FIRST-VISIT

  - id: TIMER-30S-IDLE
    kind: timer                            # ⏱ 시간 경과 (D2)
    lane: cd
    seconds: 30
    advance_via: "POST /admin/__sim/clock/advance {ms:30000}"
    emit: TICK_30S_IDLE

  - id: SYNC-POS-TO-CD-PAID
    kind: sync                             # 두 레인 동기화 (A6)
    from: { lane: pos, event: CASH_PAID }
    to:   { lane: cd,  state: "earned" }
    observe:
      - via: http_proxy
        when: "GET /customer-display/snapshots/active"
        expect_response: { snapshot_state: "paid", receipt: { earned: "> 0" } }

# ─── 레인별 레인 상태 ─────────────────────────────────────────────────
lanes:                                     # 맵 두 레인 렌더용 (② v2)
  pos:
    label_ko: POS
    states:
      building: "Sell/Cart/Checkout"
      tendering: "결제수단 화면"
      paid: "Payment successful"
  cd:
    label_ko: 손님 화면
    states:
      none: "번호 입력 없음"
      entering_empty: "입력 열림 숫자 없음"
      earned: "감사합니다 + 적립"

# ─── 이름표 (영어 cells 금지 · 공식 명칭표) ────────────────────────────
names_ref:
  - file: names/pos.json
  - file: names/cd.json
```

### 2.5 `sim-boot-storeport.sh` → 앱 무관 기동기(D4)

**지금** (`scripts/sim-boot-storeport.sh` · 212줄): storeport 전용 (허용 포트 8093·8094·8096·8097 · DB `storeport_<tag>_<port>_<ts>` · `medusa develop` 호출).

**목표** `scripts/sim-boot.sh`:
```bash
# 사용: sim-boot.sh sim/apps/meros-pos-cd/manifest.json --lanes pos,cd --ref origin/main --port 8093
# 또는: sim-boot.sh sim/apps/sample-toy/manifest.json --lanes toy1
```
1. 매니페스트 로드 → `manifest.boot.cmd` 를 `${port}`/`${db_name}` placeholder 치환 후 실행.
2. `manifest.boot.ready_signal` 패턴을 stdout 에서 매칭할 때까지 대기 (timeout = `cold_time_sec`).
3. 레인 수에 따라 셸 레이아웃 선택 (`--lanes` arg 로 override).
4. SIGINT/SIGTERM/EXIT → `manifest.teardown.cmd` 호출.
5. `ledger/metrics.md` 에 기동 시간·실패율 기록 (G4).

**storeport 매니페스트 1 줄 전환**:
```yaml
# sim/apps/meros-pos-cd/manifest.yaml 의 boot:
boot:
  cmd: "scripts/sim-boot-storeport.sh --port ${port} --db-tag sim --ref ${ref}"
```
→ 기존 `sim-boot-storeport.sh` 는 "storeport 전용 구현 디테일" 로 남고, `sim-boot.sh` 가 오케스트레이터. 다른 앱(견본 · CareAgent)은 자기 `boot.cmd` 1 줄로 붙음.

---

## 3. 구성 — 단독·조합 (A8·A9)

**결정됨(A8)**: 한 번 실행에 띄울 앱·화면을 고른다. 매니페스트가 정한 레인 목록에서 런타임에 **부분집합** 선택.

**세 구성 각각 어떻게 잘려 보이는지 + A9 대신 움직이기 예 3개 (현금·QRIS·번호 입력)**:

### 3.1 구성 1 — POS 단독 (`--lanes pos`)

**셸 화면**: POS 프레임 1개 (w=820). CD 프레임 자리에 **"CD lane disabled — driver via http_proxy"** 안내.

**명세 자르기**:
- 흐름 명세의 `steps[]` 중 `lane == cd` 인 단계는 **숨김 아니고 비활성 노드**로 맵에 회색. 판정 대상 아님.
- `kind: sync` 단계(`from: pos → to: cd`) 는 "to 쪽 관찰 생략, from 쪽만 판정".

**A9 대신 움직이기 (3가지 예)**:
1. **현금 결제** (CASH_PAID):
   - 지금 명세: POS 가 CASH_PAID emit → CD 가 `earned` 패널 표시.
   - CD 단독 없음 → POS 단독 구성에서는 그대로 CD 없이 진행. `SYNC-POS-TO-CD-PAID` 단계가 `observe` 만 건너뜀.
2. **QRIS 결제** (TENDER_QRIS · QR 생성 · QRIS_PAID 웹훅):
   - 지금 명세: POS 가 TENDER_QRIS → POS 서버가 QR 생성 응답 → CD 가 qris-full 표시 → (시뮬) QRIS_PAID webhook 들어옴 → CD 가 earned 표시.
   - POS 단독: CD 쪽 qris-full 표시는 skip. **QRIS_PAID webhook 은 코어 시나리오 구동기가 진짜 서버로 POST** (storeport `/hooks/payment/xendit` 엔드포인트) — 가짜 CD 화면 ✕.
3. **번호 입력** (PHONE_TYPED · PHONE_OK):
   - 지금 명세: CD 키패드가 전화번호 입력 → POS 서버 PATCH → 두 레인 동기화.
   - POS 단독: 번호 입력 레인 자체가 CD → POS 단독 구성에서는 이 분기 스킵하거나, 시나리오 구동기가 **POS 쪽 "번호 수기 입력"** 분기(R-D) 로 선회(명세의 `drive_via.http` 가 `POST /admin/pos/orders/${id}/phone-entry` 를 호출).

### 3.2 구성 2 — CD 단독 (`--lanes cd`)

**셸 화면**: CD 프레임 1개 (w=520). POS 프레임 자리에 **"POS lane disabled — driver via http"**.

**명세 자르기**: `lane == pos` 비활성. `SYNC` 단계의 `from.event` 는 A9 drive_via 로 발화.

**A9 대신 움직이기 (3가지 예)**:
1. **현금 결제**: POS 쪽 CASH_PAID 를 발화해야 CD 가 earned 를 봄. 구동기가 `POST /admin/pos/orders/${id}/tenders {method:'cash'}` 직접 호출(진짜 storeport API) → 서버가 평소처럼 markSnapshotPaid → CD 폴링이 earned 응답 수신. **가짜 POS 응답 ✕**.
2. **QRIS 결제**: 구동기가 `POST /admin/pos/orders/${id}/tenders {method:'qris'}` → 서버 QR 생성 → `POST /hooks/payment/xendit` fake payload 전송 → 서버 markSnapshotPaid → CD earned.
3. **번호 입력**: CD 키패드가 실제로 번호를 침. POS 측 칩 "④ Done" 표시는 skip (POS 레인 비활성). 대신 **관찰기가 storeport API 응답으로 "snapshot.phone_entry_state 가 'confirmed' 로 바뀜" 을 판정**.

### 3.3 구성 3 — POS + CD (`--lanes pos,cd` · 현재 기본)

지금 쓰는 구성. 모든 명세 활성. A9 drive_via 는 비활성(실 레인이 발화).

### 3.4 공통

- `--lanes` 미지정 = 매니페스트의 `optional: false` 레인 전부 (현재는 pos 만 필수 · cd 는 optional). 기본 = POS 단독.
- 매 실행 시 셸 상단 배지 "구성: POS + CD · storeport <sha7>" 로 **구성을 명시**.

---

## 4. 제품 만들기 고리 (I1~I7) — 데이터 흐름·저장 위치

### 4.1 데이터 흐름

```
[1] Kyu 가 셸에서 [말풍선] 버튼 클릭
    → shell/app.js:saveBubble 이 자동으로 묶음:
      { app, screen, testid, step_id, path_id, version, config, trace_id }
    → 저장 요청: core/loop.js → observer 가 수집한 현 trace + screenshot 첨부

[2] core/store.js: `~/projects/curiocity-sim-channel/bubbles/<bubble_id>.json` 로컬 쓰기
    → 비공개 저장소 자동 push (git clone 기반 · PAT 없음 · F2 amend 5)

[3] Kyu 가 오케 채팅에 "보냄" (R-STRP amend 1 · 수동)

[4] 오케가 bubbles/<id>.json 읽음 → 원장 대조 → 허브 발부
    (허브 = 클로드 코드 세션 · claim 큐 line 등재)

[5] 허브가 storeport 브랜치 `feat/sim-propose-<ts>` 생성·커밋·push
    → `curiocity-sim-channel/proposals/<proposal_id>.json` = {
         branch, baseSha, summary,
         bubbles: [bubble_id, ...],         # I5 추적 사슬
         chain_from: parent_proposal_id|null  # I3 재수정 (v1 → v1.1)
      }

[6] 설계심 셸 알림 종 → "작업 중" 사라짐 → 새 제안 뱃지
    → Kyu 가 [제안 n ▾] 드롭다운 열어 선택
    → shell → `POST /__sim/switch-ref {ref: branch}` → 셸이 재기동 (I2 비교)

[7] Kyu 가 같은 시나리오 재생 → 판정 ✓/✕
    → ✕ 면 [말풍선] 다시 → [2] 로 돌아감 (bubble 의 chain_from = proposal_id)
    → 허브가 두 번째 커밋 추가 → proposals/<id>.v1.1.json

[8] 승인:
    → shell → approvals/<pathId>-<proposal_id>.json 쓰기
    → 오케가 읽음 → 원장 대조 → 허브 → T0 가 §11 절차로 머지
    → merge 완료 시 curiocity-sim-channel/merged/<ts>.json

[9] 다음 실행부터 storeport main 에 반영 (E2 · I4)
```

### 4.2 저장 위치

| 종류 | 위치 | 포맷 |
|---|---|---|
| 말풍선 | `curiocity-sim-channel/bubbles/<id>.json` | §4.4 |
| 자동 저장 경로 | `curiocity-sim-channel/runs/<pathId>-<ts>.json` | v2 §3.9 |
| 판정 ✓/✕ | `curiocity-sim-channel/verdicts/<pathId>-<step>.json` | v2 §3.3 |
| 자유테스트 시나리오 | `curiocity-sim-channel/scenarios/<id>.json` | v2 §3.2 |
| 제안 | `curiocity-sim-channel/proposals/<id>.json` | §4.4 |
| 승인 | `curiocity-sim-channel/approvals/<id>.json` | §4.4 |
| 머지 기록 | `curiocity-sim-channel/merged/<ts>.json` | §4.4 |
| 사건 로그 | `curiocity-sim-channel/incidents/<ts>.md` | E3 fail · Kyu 읽음 |
| 스크린샷 (큰 바이너리) | `curiocity-sim-channel/screenshots/<runId>/*.png` | Git LFS 또는 release attach (큰 경우) |

**전부 비공개**. relay(공개) 에는 아무것도 안 나감(F3).

### 4.3 추적 사슬 ID 규약 (I5)

```
bubble_id   = BB-<yyyymmdd-HHMM>-<rand4>      # BB-20261201-1740-7a3c
run_id      = R-<pathId>-<yyyymmddHHMMss>      # R-pay-qris-happy-20261201174032
proposal_id = P-<yyyymmdd-HHMM>-<rand4>        # P-20261201-1745-9f2e
version_id  = <proposal_id>.v<n>               # P-...-9f2e.v1, .v1.1 (I3 chain)
approval_id = A-<pathId>-<proposal_id.v<n>>    # A-pay-qris-happy-P-...-9f2e.v1

링크:
  bubble.target.{app, testid, screen, step_id, path_id}
  bubble.context.{proposal_version_id?, chain_from_bubble_id?}
  proposal.bubbles[] = [bubble_id, ...]
  proposal.chain_from = parent proposal_id (I3 "1 → 1.1")
  approval.proposal_version_id = proposal_id.v<n>
  approval.merged_commit_sha   = (T0 머지 뒤 기록)
```

**모든 링크는 양방향 조회 가능** — bubble → proposal (bubbles[] 포함) · proposal → bubble (proposals[]) · approval → proposal → bubbles → steps → testids.

### 4.4 레코드 포맷 예시

**bubble**
```json
{
  "id": "BB-20261201-1740-7a3c",
  "at": "2026-12-01T17:40:12+07:00",
  "app": "meros-pos-cd",
  "lane": "cd",
  "screen": "earned",
  "testid": ["cd-earned-points", "cd-earned-balance"],
  "step_id": "PAY-POST-02",
  "path_id": "pay-qris-happy",
  "version": {
    "storeport_sha": "a1b2c3d",
    "customer_display_sha": "e4f5g6h",
    "sim_sha": "7i8j9k0",
    "manifest_version": "1"
  },
  "config": { "lanes": ["pos", "cd"] },
  "trace_id": "R-pay-qris-happy-20261201174010",
  "text": "적립 금액이 영수증에 안 뜨고 패널에만 있어요",
  "screenshot": "screenshots/R-pay-qris-happy-20261201174010/cd-07.png",
  "chain_from_bubble_id": null
}
```

**proposal**
```json
{
  "id": "P-20261201-1745-9f2e",
  "version": "v1",
  "at": "2026-12-01T17:45:33+07:00",
  "branch": "feat/sim-propose-20261201-1745",
  "base_sha": "a1b2c3d",
  "bubbles": ["BB-20261201-1740-7a3c"],
  "chain_from": null,
  "summary": "CD earned 패널 → receipt 영역에도 적립 금액 표시",
  "changed_files": ["apps/customer-display/src/components/cd-sync/Receipt.tsx"],
  "impacts": ["pay-qris-happy", "pay-cash-happy"]
}
```

**approval**
```json
{
  "id": "A-pay-qris-happy-P-20261201-1745-9f2e.v1",
  "proposal_version_id": "P-20261201-1745-9f2e.v1",
  "approved_at": "2026-12-01T17:52:10+07:00",
  "approver": "Kyu",
  "trace_id": "R-pay-qris-happy-20261201175110",
  "merged_commit_sha": null
}
```

---

## 5. 견본 앱 (G3) — `sim/apps/sample-toy`

### 5.1 목적

**코어가 두 번째 앱에서도 돈다** 를 매 라운드 증명. G2(코어 변경 → 모든 앱 시험)의 "다른 앱" 1장. 실 업무와 완전 무관(판매·결제·고객 ✕).

### 5.2 크기

- **화면 2개** (lane kind=web 1 + kind=events 1).
- **작은 서버 1개** (Node http · 포트 8099 · ~80줄).
- **시계 주입점 1개** (매니페스트 clock 블록).
- **상태 기계 4 state · 2 이벤트** (전구 ON/OFF + 흐려짐 타이머).
- **총 코드 ~250줄** (서버 80 + web 레인 HTML 50 + flow.yaml 60 + manifest 30 + names 30).

### 5.3 저장소 위치

**권장 = 설계심 리포 안 (`sim/apps/sample-toy/`)**. 사유:
- 코어 라운드와 **같이 커밋**해야 "코어 변경이 견본에서 돌아감" 이 자동 CI 로 잡힘(G3 · H1 ⑥).
- 별도 저장소면 cross-repo CI dispatch 가 필요 — 집 iMac 러너 설정이 2배로 늘어남.
- 업무 코드와 디렉토리가 분리(`sim/apps/sample-toy` vs `sim/apps/meros-pos-cd`) 되어 섞일 위험 없음.

**대안 (채택 X)**: 별도 저장소 `CuriocityDevAi/sim-sample-toy`. 코어 변경 때마다 양쪽 PR 를 손으로 동기화해야 함 → H1 자동 검사가 못 잡음. 기각.

### 5.4 디렉토리

```
sim/apps/sample-toy/
├── manifest.yaml              # 30줄 (§4·§2.3 포맷)
├── flow/
│   └── bulb.yaml              # 60줄 (§4·§2.4 포맷)
├── names/
│   ├── bulb-ctrl.json         # bulb-ctrl 레인 한국어 라벨
│   └── bulb-log.json          # bulb-log 레인 한국어 라벨
├── server/
│   └── bulb-server.mjs        # 80줄 · Node http · POST /bulb/toggle · GET /bulb/state · GET/POST /__sim/clock/*
├── web/
│   ├── bulb-ctrl.html         # 25줄 · 버튼 2개 · data-testid="bulb-toggle"
│   └── bulb-log.html          # 25줄 · 상태 로그 · data-testid="bulb-state"
└── seed/
    └── default.json           # 초기 상태 (off)
```

### 5.5 흐름 명세 (요약)

```yaml
flow_id: bulb
title: 전구 ON/OFF + 흐려짐 타이머
apps: [sample-toy]
version: "1"

steps:
  - id: BULB-OFF
    kind: state
    lane: bulb-log
    expect: { state: "off" }
  - id: BULB-TOGGLE-ON
    kind: state
    lane: bulb-ctrl
    emit: BULB_TOGGLE
    drive_via: { http: ["POST /bulb/toggle"] }
  - id: BULB-ON
    kind: state
    lane: bulb-log
    expect: { state: "on", since: ">= 0" }
  - id: TIMER-5S-DIM
    kind: timer
    seconds: 5
    advance_via: "POST /__sim/clock/advance {ms:5000}"
    emit: TICK_5S
  - id: BULB-DIM
    kind: state
    lane: bulb-log
    expect: { state: "dim" }
  - id: BRANCH-TOGGLE-AGAIN
    kind: branch
    cases:
      - label: 다시 켜기 → on
        when: "state==dim and event==BULB_TOGGLE"
        next: BULB-ON
      - label: 두고 기다림 → off
        when: "state==dim and timer>=10s"
        next: BULB-OFF

lanes:
  bulb-ctrl: { label_ko: "전구 조작", states: {} }
  bulb-log:  { label_ko: "전구 상태", states: { off: "꺼짐", on: "켜짐", dim: "흐려짐" } }
```

### 5.6 견본으로 증명할 것 (라운드마다 돌림)

| 증명 항목 | 어떻게 돌리나 |
|---|---|
| **단독 구성** — bulb-ctrl 만 | `sim-boot.sh sample-toy/manifest.yaml --lanes bulb-ctrl` · emit 은 drive_via.http 로 발화 · bulb-log 관찰은 skip. 통과 = 모든 state 판정 ✓. |
| **단독 구성** — bulb-log 만 | 반대. Ctrl 쪽은 drive_via 로 토글. |
| **조합 구성** — 둘 다 | `--lanes bulb-ctrl,bulb-log`. 시간 건너뛰기 ⏱ 5초 → DIM 확인. |
| **시간 건너뛰기** | `POST /__sim/clock/advance {ms:5000}` → BULB-DIM 발화 즉시 발현. |
| **관찰** | http_proxy on 8098 → `GET /bulb/state` 응답으로 lane 상태 판정 (C1). |
| **제품 고리 I1~I5 미니** | 말풍선 "전구 색이 안 바뀜" → 오케 제안 = sample-toy 서버 PR → 셸이 브랜치 띄움 → 승인 → 머지. |

### 5.7 CI (H1 ⑥)

`.github/workflows/sim-sample-toy.yml` (집 iMac 러너) — 매 PR + nightly:
- `sim-boot.sh sample-toy/manifest.yaml --lanes bulb-ctrl` → 통과?
- `--lanes bulb-log` → 통과?
- `--lanes bulb-ctrl,bulb-log` → 통과?
- 셋 다 ✓ 아니면 머지 블록.

---

## 6. 강제 장치 H1~H3 — 구현

**코어 원칙**: 집 iMac self-hosted 러너 · GitHub 클라우드 러너 사용 0 (Kyu 11-26 확정 · R-STRP amend ③).

### 6.1 H1 자동 검사 7개

| # | 검사 | 구현 | 위치 |
|---|---|---|---|
| ① | `sim/core/**` 에 앱 이름·API 경로·업무 용어 금지 (A4) | `scripts/sim-naming-check.sh` — `grep -rE "\b(meros|pos-cd|customer-display|anchor|wing|care-agent|qris|xendit|midtrans|/admin/pos/|/customer-display/|customer_flow|markSnapshotPaid)\b" sim/core/**/*.{js,mjs,html,ts}` 결과 = 0 | relay 리포 · pre-commit + CI |
| ② | `sim/apps/*/` 에 매니페스트·명세 외 실행 코드 금지 (A5) | `scripts/sim-adapter-check.sh` — `find sim/apps -type f ! -name "*.yaml" ! -name "*.yml" ! -name "*.json" ! -name "*.md"` 결과 = 0 (예외: `sim/apps/sample-toy/server/**` · `web/**` 는 견본 앱으로 허용 · 매니페스트의 `allow_inline_code: true` 가 있는 앱만) | relay 리포 · pre-commit + CI |
| ③ | 가짜 서버 디렉토리 금지 (A1) | ②의 변형 — `sim/apps/*/server/**` 가 있으면 매니페스트에 `boot.cmd` 가 **외부 저장소** (not `sim/apps/**`) 를 가리켜야 통과. 즉 "가짜 서버 디렉토리" = `sim/apps/*/server/**` 안에서 `require/import` 가 `sim/apps` 로만 끝남. 견본 앱은 예외 등록. | relay · pre-commit |
| ④ | 매니페스트·명세 스키마 검증 (B2) | `scripts/sim-schema-check.sh` — `ajv-cli validate -s specs/sim/manifest.schema.json -d "sim/apps/*/manifest.yaml" && ajv validate -s specs/sim/flow.schema.json -d "sim/apps/*/flow/*.yaml"` | relay · CI |
| ⑤ | 손으로 쓴 지도·상태 기계 파일 금지 (B1) | `scripts/sim-model-check.sh` — `sim/apps/*/model/machine.{js,mjs,ts}` 존재하면 **자동 생성 표지** (파일 머리 `// AUTO-GENERATED from flow/*.yaml by sim/core/model/build-machine.mjs`) 가 있어야 통과. 사람 수정 = diff 로 감지. 수기 `model/machine.js` 삭제까지는 `allow_handwritten_machine: true` 플래그 허용 (R-α3 완료 뒤 플래그 금지). | relay · pre-commit |
| ⑥ | 참조 앱 시나리오 통과 (G3) | §5.7 워크플로 재사용. relay main push · PR trigger. | storeport 리포 또는 relay? → **relay 리포** (사유: 견본 앱 자체가 relay 안에 있음) |
| ⑦ | 단독·조합 구성 각각 통과 (A8) | `.github/workflows/sim-parity.yml` 매트릭스 `lanes: ['pos', 'cd', 'pos,cd']` · 각 조합 verify 36 중 보존 36/36 · 하나라도 실패 = 머지 블록. **storeport PR 에도 트리거** (브랜치 switch 로 돌아야 하므로). | storeport 리포 (R-STRP amend ③) |

### 6.2 H2 R0 리뷰 체크리스트 (헌장 조항)

`sim/design/R0-sim-checklist.md` 신설 (본 라운드에 초안):
```markdown
# R0 설계심 리뷰 체크리스트 (헌장 v0.2 조항)

- [ ] A1: 가짜 서버 신설·확장 없음
- [ ] A2: 가짜는 바깥 세계(시계·결제·EDC·외부 API)만
- [ ] A3: 앱 코드 변경 없거나 (a)주입점/(b)표준 표지에 한정 · 운영 동일 테스트 포함
- [ ] A4: `sim/core/**` 에 앱 이름·업무 용어 추가 없음 (sim-naming-check 통과)
- [ ] A5: `sim/apps/*/` 에 실행 코드 추가 없음 (sim-adapter-check 통과)
- [ ] A6: 코어에 앱 수·화면 수 가정 없음
- [ ] A7: 화면 없는 레인(wa/events/bg) 호환
- [ ] A8: 단독·조합 구성 모두 통과 (sim-parity 매트릭스)
- [ ] A9: 안 띄운 쪽 → 진짜 API drive_via 명세
- [ ] B1: 흐름 정본 = `flow/*.yaml` 하나 · machine.js 는 자동 생성
- [ ] B2: 매니페스트·명세 스키마 통과 (sim-schema-check)
- [ ] B3: 미등록 요청·화면 "명세에 없음" 로 빨강
- [ ] C1: 발자취는 관찰기(http_proxy·dom_testid)로만
- [ ] D1: 매 실행 깨끗 DB + 매니페스트 seed
- [ ] D2: clock 블록 매니페스트에 선언
- [ ] D4: 띄우기·끄기·정리 = `sim-boot.sh` 한 명령
- [ ] E1~E3: 최신 추종 · 제안=브랜치 · 어긋남 CI 로 감지
- [ ] F2: 말풍선 → `curiocity-sim-channel` 만 (relay 금지)
- [ ] G1: 보존 36 전부 ✓
- [ ] G3: 견본 앱 모든 구성 ✓
- [ ] H3: 프롬프트 원장 대사에 헌장 조항 번호 있음
```

### 6.3 H3 프롬프트 게이트

- **오케 발부 템플릿** `ledger/prompt-template-sim.md` 신설 (본 라운드에 초안):
  - 설계심 관련 프롬프트는 `원장 대사:` 줄에 `specs/sim-platform-charter.md 조항 X.Y` 형식 필수.
  - 오케가 발부 전 `scripts/check-prompt-charter-ref.sh <prompt.md>` 실행 → 조항 번호 패턴 매칭 ✗ 면 발부 거절.

### 6.4 집 iMac 러너

기존 heavy 러너 재사용 (M0-1123-C 이후 가동). 추가 라벨 `sim-parity` 로 워크플로 분리. GitHub 클라우드 러너 0건 (Kyu 11-26 "그만두자").

---

## 7. 이전 계획 정리 — 흡수·폐기·유지 (한 표)

### 7.1 통합 매핑

| 기존 라운드 (계획서) | 상태 | 본 계획 흡수 위치 | 변경 사유 |
|---|---|---|---|
| **R-STRP-1** 진짜 storeport 띄우기 (`sim-boot-storeport.sh` + seed) | **√ 완료** (M0-1201-F) | **보존** · `scripts/sim-boot.sh` 가 이를 서브호출 (§2.5) | 현재 스크립트가 storeport 전용 · 앱 무관 기동기(D4) 에 래핑만. |
| **R-STRP-3** 가짜로 남길 3개 (시계·결제·EDC) 주입 | **√ 완료** (M0-1201-? · 시계 PR #520 R0 리뷰 중) | **보존** · 매니페스트 clock 블록으로 선언(D2) | A2 범위 안. |
| **R-STRP-2** 가짜 서버 삭제 · 진짜로 교체 | 대기 | **R-α2** 라운드로 이관 | A1 해소. parity 36/36 재확인 포함. |
| **R-STRP-4** 비공개 통로 저장소 생성·쓰기 | 대기 | **R-α6** 라운드로 이관 | F2. |
| **R-STRP-5** 제안 = 브랜치 · 셸 switch-ref | 대기 | **R-β3** (M-α 이후) | E2·I2. 그 전엔 수동. |
| **R-STRP-6** 영향 재테스트 · 누적 영향 | 대기 | **R-β4** | I6. |
| **R-STRP-7** 아카이브·사후 | 대기 | **R-β6** | 매듭. |
| **v2 R1** 문제1 (CD 미연동) · R2 한국어 라벨 | **대부분 √** (기준선 36/36) | 흡수 — M1-1201-F·M3-1201-E 결과 + **R-α2** 가 재검증 | 가짜 서버 삭제 라운드에서 자연히 재확인. |
| **v2 R3** 프로세스 맵 2레인 | 대기 | **R-β1** | 명세 자동생성(§2.4) 선행 필요. |
| **v2 R4** 판정 띠 ✓/✕ | 대기 | **R-β2** | 관찰기(R-α4) 뒤. |
| **v2 R5** 시간·두 레인·분기◇ | 대기 | **R-β1/B2 묶음** | 명세 스키마 `kind: timer/sync/branch` 로 선언. |
| **v2 R6** 제안 버전 · 영향 재테스트 | 대기 | **R-β3·β4** | R-STRP-5·6 과 묶음. |
| **v2 R7** 종 · 안 가본 길 · 자동 저장 | 대기 | **R-β5** | 코어 완성 후. |
| **v2 보존 목록 23** | 유지 | 라운드마다 재확인 (G1) | 변경 없음. |
| **v2 verify 36** | 기준선 | **R-α2** 에서 진짜 서버 기준 재기록 (R-STRP amend ②) | 가짜 서버 삭제 후 전체 재검증. |
| **parity 진단 🔴 9곳 D1~D12** | 진단 전용 | **R-α2** 에서 전부 ✓ 로 전환 | 가짜 서버 삭제로 자연 소멸. |

### 7.2 폐기

| 폐기 항목 | 사유 |
|---|---|
| `sim/apps/meros-pos-cd/server/**` (1683줄) | A1 위반 · R-STRP-2(=R-α2) 에서 삭제 |
| `sim/apps/meros-pos-cd/model/machine.js` 수기 (732줄) | B1 위반 · `flow/*.yaml` 에서 자동 생성 (R-α3) |
| `sim/apps/meros-pos-cd/model/match.js` · `titles.js` | 코어로 이동 (제품 무관) · A5 (R-α3) |
| `sim/apps/meros-pos-cd/build/*.mjs` · `m1-1130-y-bridge-test.mjs` | 개별 e2e 는 매니페스트·시나리오로 통일 (R-α3) |
| `sim/apps/meros-pos-cd/proposals/P-*/server/**` 전용 패치 코드 | E2 위반 · 이중 코딩 (R-β3) |
| claude.ai 아티팩트 설계심 | Kyu 16:48 "결과 아티팩트는 아주 나중" · 폐기 (R-STRP amend 4) |
| relay 큐 drop (제안 알림) | Kyu 16:27 "전부 오케 경유" (R-STRP amend 1) |
| 가짜 PAT (비공개 통로용) | 로컬 git 로그인 재사용 (R-STRP amend 5) |

### 7.3 유지 (변경 없음)

- 포트-트리 규약 (8093~8099 · 8095 설계심 셸) · `scripts/port-map.txt`.
- 보존 목록 23 (CONTRACT v2 §9 · v2 §5 자동 스펙 D 전부).
- verify 대본 36 단언 (기준선 ✓36/36 · 임계값 금지).
- R0 승인 + CI 초록 머지 조건 (I4).
- T0 착지 절차 (§11 CLAUDE.md).

---

## 8. 라운드 표

### 8.1 범례

- **단위**: 30~45분 · 넘치면 쪼갬.
- **허브**: M0 (git/docs/dispatch) · M1~M3 (트랙) · T0 (착지) — CLAUDE.md §11.
- **한 파일 = 한 주인 · 겹침 금지** — 열 "건드릴 파일" 서로 교집합 없음.
- **선후**: → = 완료 뒤 · ∥ = 병렬 가능.
- **Kyu 실기**: 시각/UX 변경 포함 라운드는 ⬛ 실기 승인 전 머지 금지 (R0 리뷰).
- **닫힘 조항**: 그 라운드로 ✓ 전환되는 헌장 조항.

### 8.2 M-α (**첫 마일스톤**) · 견본 앱 + MEROS 단독·조합 + 진짜 storeport · 8 라운드

| 라운드 | 허브 | 범위 (30~45분) | 건드릴 파일 | 선후 | Kyu 실기 | 닫힘 조항 |
|---|---|---|---|---|---|---|
| **R-α0** 스키마 + 매니페스트 정본 | M0 | 본 라운드 (√) · `specs/sim/manifest.schema.json` + `specs/sim/flow.schema.json` 초안 · `plans/sim-platform-20261201.md` | `plans/sim-platform-20261201.md` · `specs/sim/manifest.schema.json` · `specs/sim/flow.schema.json` | 없음 | ⬜ docs-only | B2 스키마 신설 |
| **R-α1** sample-toy 견본 앱 (G3) | M1 | §5 디렉토리 · 서버 80줄 · 레인 2개 · flow.yaml · 매니페스트 | `sim/apps/sample-toy/**` 신규 | R-α0 → | ⬛ (단독·조합 Kyu 수동 확인) | G3·A5 (sample-toy 범위) |
| **R-α2** 가짜 서버 삭제 + storeport proxy | M3 | R-STRP-2 이관 · `sim/apps/meros-pos-cd/server/**` 삭제 · proxy on 8094 → 8093 · verify 36/36 재검증 | `sim/apps/meros-pos-cd/server/**`(삭제) · `sim/core/observer/http-proxy.mjs`(신규) · `sim/apps/meros-pos-cd/manifest.yaml` | R-α0 → | ⬛ (36/36 통과 + Kyu 대본 재실기) | A1·A2 |
| **R-α3** 명세 자동 생성 (B1) | M2 | `flow/pos-cd-sync.yaml` 를 §4 flow.schema 포맷으로 옮김 · `sim/core/model/build-machine.mjs` 작성 (yaml → XState JS) · 기존 `model/machine.js` 삭제 (자동 생성 산물로 대체) | `sim/apps/meros-pos-cd/flow/pos-cd-sync.yaml`(신규 · 이동) · `sim/apps/meros-pos-cd/model/machine.js`(자동생성 표지로 교체) · `sim/core/model/build-machine.mjs`(신규) | R-α0 ∥ R-α2 | ⬜ | B1·A5 |
| **R-α4** A4 코어 청소 (앱 이름 제거) | M0 | §1 "A4 위반 11 파일" 중 코어 소스 8개 · 하드코드된 `['pos','cd']` → 매니페스트 lanes[] 읽기 · URL rewrite 제거(매니페스트에서) · 브랜드 "MEROS · POS ↔ 손님 화면" → "설계심 · ${manifest.title}" | `sim/core/shell/app.js` · `sim/core/build/dev-host.html` · `sim/core/build/assemble.mjs` · `sim/core/build/assemble-artifact.mjs` · `sim/core/build/serve.mjs` · `sim/core/build/make-test-proposal.mjs` · `sim/core/bridge/test-host.html` · `sim/core/export/playwright.mjs` | R-α1 → | ⬛ (셸 UI 변경 포함) | A4·A6 |
| **R-α5** 구성 자유 + A9 drive_via | M1 | `scripts/sim-boot.sh` 일반화 · `--lanes` 플래그 · 흐름 명세 `drive_via` 실행기 · POS 단독·CD 단독·둘 다 세 구성 | `scripts/sim-boot.sh`(신규) · `scripts/sim-boot-storeport.sh`(그대로 재사용) · `sim/core/loop/driver.mjs`(신규 drive_via 실행) | R-α2 → R-α4 → | ⬛ (세 구성 각각 Kyu 수동 확인) | A8·A9·D4 |
| **R-α6** 비공개 통로 (F2) + 저장 어댑터 | M2 | `curiocity-sim-channel` 저장소 (Kyu 가 GitHub 에서 private 생성) · `sim/core/store/channel.mjs` (로컬 clone · git push) · 말풍선 저장 경로 연결 | `curiocity-sim-channel`(Kyu 가 생성) · `sim/core/store/channel.mjs`(신규) · `sim/core/shell/app.js:saveBubble`(수정) | R-α4 → | ⬛ (말풍선 저장 Kyu 수동) | F2·F3·F4 |
| **R-α7** H1 자동 검사 7개 + CI | M0 | `scripts/sim-naming-check.sh` 외 6개 · `.github/workflows/sim-parity.yml` (집 iMac 러너 · 매트릭스 lanes) · R0 체크리스트 markdown | `scripts/sim-naming-check.sh` · `scripts/sim-adapter-check.sh` · `scripts/sim-schema-check.sh` · `scripts/sim-model-check.sh` · `.github/workflows/sim-parity.yml`(**storeport 리포**) · `sim/design/R0-sim-checklist.md` · `ledger/prompt-template-sim.md` | R-α1 ∥ R-α3 ∥ R-α5 → | ⬜ (CI 가동 확인) | H1 ①~⑦·H2·H3·E3·G1·G2·G4 |

**M-α 착지 조건** (**이 묶음이 통과하면 M-α 완료**):
1. 견본 앱 bulb-ctrl 단독 · bulb-log 단독 · 둘 다 세 구성 각각 ✓.
2. MEROS POS 단독 · CD 단독 · POS+CD 세 구성 각각 verify 36/36.
3. 진짜 storeport 백엔드 (가짜 서버 없음).
4. H1 자동 검사 7개 전부 CI 통과.
5. `sim/core/**` grep "meros|pos-cd|..." = 0 (A4 ✓).
6. 말풍선 하나 저장 → `curiocity-sim-channel/bubbles/` 에 커밋 확인.

**예상 총 시간**: 8 라운드 × 40분 ≈ 5.3시간 (라운드 사이 Kyu 실기 포함). 병렬 활용 시 실 clock time ≈ 3~4시간.

### 8.3 M-β (두 번째 마일스톤) · 제품 만들기 고리 I1~I7 · 6 라운드

| 라운드 | 허브 | 범위 | 선후 | Kyu 실기 | 닫힘 조항 |
|---|---|---|---|---|---|
| R-β1 | M1 | 프로세스 맵 2레인 SVG · 분기◇ · 타이머 ⏱ (v2 R3/R5) | M-α → | ⬛ | I1 일부 |
| R-β2 | M2 | 판정 ✓/✕ 띠 + ✕ 자동 말풍선 (v2 R4) | R-β1 → | ⬛ | I1 |
| R-β3 | M3 | 제안 = 브랜치 · 셸 switch-ref · 비교 띄우기 (R-STRP-5 · v2 R6 일부) | M-α → | ⬛ | E2·I2·I3 |
| R-β4 | M1 | 영향 재테스트 뱃지 · 누적 영향 (R-STRP-6 · v2 R6) | R-β3 → | ⬛ | I6 |
| R-β5 | M2 | 알림 종 · 안 가본 길 · 자동 저장 (v2 R7) | R-β3 → | ⬛ | I5·I7 |
| R-β6 | M3 | 승인 → 머지 자동화 · 추적 사슬 조회 UI (I4·I5) | R-β2·β4·β5 → | ⬛ | I4·I5·I7 |

### 8.4 R-γ (추후 · WhatsApp/다른 앱) · 2 라운드

| 라운드 | 범위 | 닫힘 조항 |
|---|---|---|
| R-γ1 | CareAgent 레인 kind=wa · 대화창 render · `drive_via: wa` | A7·C4 |
| R-γ2 | Wing 레인 추가 (3-앱 조합) · G2 전면 재확인 | G2 |

### 8.5 총

- **M-α 8 라운드** (첫 마일스톤 · 5시간대)
- **M-β 6 라운드** (제품 고리 · 1일)
- **R-γ 2 라운드** (3번째 이후 앱 · 추후)
- **총 16 라운드**.

---

## 9. 회귀 금지 경로 (Kyu 13:41)

**원칙**: Kyu 가 지금 쓰는 설계심(8095 · M3-1201-? 기준) 은 M-α 착지 전까지 **그대로 동작**. 교체는 하나씩, 되돌릴 수 있게.

### 9.1 병행 기간 (R-α0 ~ R-α7)

- **포트 8095** = 기존 설계심 셸. 라운드 중에도 켜져 있음. Kyu 는 평소처럼 Kyu 대본 돌림.
- **포트 8096** = 새 셸(코어 리팩터) · R-α4 완료 시점부터 임시 점유. 두 셸이 동시 가동.
- 새 셸은 "preview" 라벨 · 기존 Kyu 흐름에 영향 0.
- R-α2(가짜 서버 삭제) 는 **원복 브랜치 `backup/sim-fake-server-pre-R-α2` 보존** — 실패 시 `git revert` 로 즉시 복구.

### 9.2 전환 기준 — 하나라도 ✗ 면 전환 지연

| 조건 | 측정 |
|---|---|
| 기존 verify 36/36 모두 ✓ | `bash sim/verify/run.sh` 전부 pass |
| 보존 23 (CONTRACT v2 §9 · v2 §5 자동 스펙 D) 전부 ✓ | `sim/core/shell/__tests__/**` · `sim/verify/**` 전 테스트 ✓ |
| 세 구성 (POS 단독 · CD 단독 · 둘 다) verify ✓ | A8 매트릭스 |
| 견본 앱 세 구성 ✓ | G3 매트릭스 |
| H1 ①~⑦ CI 7개 ✓ | 집 iMac 러너 로그 |
| Kyu 수동 확인 "같은 느낌" | 셸 UI 살펴보고 승인 |

**모두 ✓ → 전환**. 포트 8096 → 8095 로 승격 · 기존 8095 셸 종료 · 리포에서 구 코어 제거 가능 (라운드 R-α8 에서 마지막 커밋).

### 9.3 중단 시 롤백

- 각 α 라운드는 자기 PR · 독립 revert 가능.
- 가장 위험한 R-α2 (가짜 서버 삭제) 는:
  1. revert 커밋 하나로 원복 가능 (파일 이동만 함, 로직 수정 ✕)
  2. R-α0 매니페스트/스키마는 그대로 유지
  3. 다시 돌려 봄.

### 9.4 Kyu 흐름에 보이는 것

| 시점 | Kyu 가 보는 것 |
|---|---|
| R-α0 docs commit | 변화 없음 |
| R-α1 견본 앱 추가 | 변화 없음 (셸에서 "sample-toy" 는 보이지만 선택 안 하면 무관) |
| R-α2 proxy 전환 | 변화 "없어야 함" — 36/36 재검증으로 보증 |
| R-α3 명세 자동생성 | 변화 없음 (지도·판정 결과 동일 · machine.js 자동생성 플래그만 바뀜) |
| R-α4 코어 청소 | **셸 상단 배지·브랜드** 가 바뀜 ("MEROS · POS ↔ 손님 화면" → "설계심 · ${title}") · 나머지 UX 동일 |
| R-α5 세 구성 | **새 "구성" 드롭다운** 추가 · 기본 = 둘 다 (현상태) |
| R-α6 비공개 통로 | **새 "말풍선 보냄" 상태** (저장소 push 피드백) |
| R-α7 CI | PR 에 새 검사 7개 노출 |

---

## 10. Kyu 확인 필요 (최대 3개 · UX·범위·순서만)

기술 선택은 권장안 + 3줄로 아래 §10.4 에 기록.

### 10.1 ❓ 1 — 견본 앱 "전구" vs 다른 소재
**질문**: 견본 앱 소재를 "전구 ON/OFF + 흐려짐 타이머" 로 잡음. 코어가 두 번째 앱에서도 돈다 를 증명하는 역할. 소재 교체 원하세요? (예: 체크박스, 메모, 신호등 등).
**영향**: 코드 규모 동일(~250줄) · 라운드 수 동일.
**권장**: 전구 유지 (타이머 ⏱ 가 명세 스키마의 kind:timer 를 자연스럽게 검증함).

### 10.2 ❓ 2 — M-α 라운드 순서 (R-α2 가짜 서버 삭제 를 R-α1 전에?)
**질문**: 현재 순서 = R-α0(스키마) → R-α1(견본 앱) → R-α2(가짜 서버 삭제). 하지만 Kyu 대본 36/36 재검증 압박 때문에 **R-α2 를 먼저** 하고 견본 앱을 뒤로 돌릴 수도. 트레이드오프:
- 지금 순서: 코어 리팩터(R-α4) 가 견본 앱으로 "새 코어가 돈다" 를 즉시 증명. 가짜 서버 삭제가 뒤라 중간 비교 가능.
- 뒤바꾼 순서: 가짜 서버 먼저 없애서 A1 위반 조기 해소. 하지만 견본 앱 없으면 "두 번째 앱에서 돈다" 증명은 R-α1 에 밀림.
**권장**: 현 순서 유지 (R-α0 → R-α1 → R-α2). 견본 앱이 **코어 청소(R-α4) 때 regression 신호** 역할도 겸.

### 10.3 ❓ 3 — 매니페스트/명세 포맷: YAML vs JSON
**질문**: 매니페스트는 지금 `sim.config.json` (JSON). 본 계획은 매니페스트도 YAML 로 가자(flow 와 같은 포맷). JSON 유지 원하면 바꿀 수 있음.
**영향**: 어떤 것이든 ajv 로 검증 가능 · 사람이 읽을 때 YAML 이 편함 · but Node 표준 라이브러리로 로드하려면 JSON 이 가벼움.
**권장**: **매니페스트 = YAML**(인라인 주석 · 사람 편집 빈번) · **스키마 자체 = JSON**(ajv 표준). flow 도 YAML.

### 10.4 기술 권장안 (Kyu 확인 불요 · 3줄)

- **YAML 파서**: `yaml` npm 패키지 (eemeli/yaml · Node 20 호환 · 코어에 추가). JSON 은 Node 표준.
- **스키마 검증**: `ajv-cli` 집 iMac 러너에 설치 · CI 매번.
- **git 파일 쓰기**: `simple-git` npm · PAT 없음 (Kyu Mac 로그인 재사용 · R-STRP amend 5).

---

## 11. 완료 체크리스트 (본 라운드)

- [x] `plans/sim-platform-20261201.md` 작성 완료
- [x] `specs/sim/manifest.schema.json` 초안
- [x] `specs/sim/flow.schema.json` 초안
- [x] relay main 직접 push (HTTPS)
- [x] 리포트 `/Users/kyu.lee/.hub-runner/reports/m0/M0-1201-H/report.md` 마지막 한 번만 쓰기
- [x] 백그라운드 프로세스 없음 (본 라운드 코드 수정 금지)
- [x] /loop · 예약 깨우기 없음
- [x] 커밋 메시지 느낌표 없음


