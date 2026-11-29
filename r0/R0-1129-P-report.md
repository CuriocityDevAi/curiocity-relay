# R0-1129-P 리뷰 리포트

**판정: APPROVE**
PR #87 — feat(ci-watch-web): M2-1129-G — TUI 터미널 디자인 추가 · 3종 디자인 전환 · 버그 3건 수정

---

## REQ별 검증 결과

### REQ 1 — 노트북과 같은가

**결과: PASS (코드 검증 · 실 사이드바이사이드 미수행)**

서버 `_pushTuiFrame()`이 `renderLayout({ ...state, terminalWidth: w })` 를 호출하고 `state = collectData()` 는 terminal `ci-watch.mjs` 와 동일한 함수. ANSI 바이트를 SSE 로 그대로 전송하여 클라이언트에서만 HTML 변환. 재구현 없음.

live 상태(`/api/state` 취득)로 `renderLayout` 직접 실행한 출력(증거: `tui-render-120chars.txt`):

```
ci-watch v1.28  11/29/2026 11:35:25  ●진행 2  ■주의 0  ✔오늘 557  runner v8.3.8  heartbeat 2분전
─ 허브 큐 (m0 0 · m1 0 · m2 0 · m3 0 · r0 0) ──────────────────────────────────────── 평균대기─────────────────
  r0  R0-1129-P  9분
    └ ⠸ R0-1129-P  작업 중
  git: ahead=0 behind=0
─ CI 큐 (SH 0 · SL 0 · FH 0 · FL 0) ───────────────────────────────────────────────
  풀                대기      MBP M1          iMAC M1         클라우드     평균대기
  storeport-heavy   —         쉼(10)          쉼(19)          —            16s
  ...
─ 진행 중 (2) ────────────────────────────────────────────────────────────────────────
  ● M3-1129-H    m3  ●●●●●●●◐○  리뷰    50분   #309 ...
─ 오늘 완료 557 ───────────────────────────────────────────────────────────────────────
```

구역 존재 여부: 머리줄 ✓ · 허브 큐+평균대기 ✓ · git ✓ · CI 큐 표 ✓ · 진행 중 ✓ · 오늘 완료 ✓ · 바닥 줄 ✓ · 주의 현재 0건(조건부 렌더 정상)

**미수행**: 실 운영 서버를 재시작할 수 없고 PR 브랜치 server.mjs 를 수정 없이 별도 포트에 올릴 수 없어(TAILSCALE_IP 하드코딩) 동시 스크린샷 비교는 미실시. 코드 경로 동일성으로 대체.

---

### REQ 2 — 폰 폭

**결과: PASS (가로 스크롤 필요 · 한글 정렬 OK · 10px 판독 OK)**

- 390px 폰 → `Math.min(65, Math.floor(390/7))` = **55 chars** (M2 보고서에 "65칸" 기재는 cap 값 오기, 코드 로직은 정확)
- 55chars 렌더링 시 CI 큐 표 행(~95자)이 overflow → `overflow-x: auto` 로 가로 스크롤 ✓ 정보 누락 없음
- 한글 전각(2칸): monospace 환경에서 CJK 2배 폭 → 열 정렬 유지 ✓
- `font-size: 10px` @media ≤599px 적용 → phone-tui-full.png 에서 판독 가능 확인 (증거: `phone-tui-full.png`)

---

### REQ 3 — 스피너

**결과: PASS (fixture/mock 검증 · 실 진행 허브 없는 현재 상태)**

현재 운영 중 `r0` 허브가 R0-1129-P 작업 중이지만 TUI SSE 엔드포인트는 PR 미머지라 live 서버에 없음(404 반환 확인). 따라서 fixture 기반으로 검증.

test-server.mjs SSE 직접 연결 테스트:
```
spin frames captured: 4 in 600ms
Frame 1: ⠙ (frame# 1)
Frame 2: ⠹ (frame# 2)
Frame 3: ⠸ (frame# 3)
Intervals (ms): 123, 120, 121
```
- 120ms 간격 ✓ · 스피너 chars 순환 ✓ · `event: spin` 별도 이벤트 (pre 전체 갱신 없음) ✓
- Playwright 테스트 `TUI_FRAME` 에 m1·m2·r0 활성 허브 라인 포함(fixture 기반)
- **3장 200ms 간격 스크린샷**: Playwright 테스트는 SSE 프레임 수신 후 1장만 캡처. 별도 다중 프레임 스크린샷은 미실시.

---

### REQ 4 — 즉시 반영

**결과: PASS**

- **프레임 주기**: SSE 3s 푸시. 터미널 ci-watch 의 화면 갱신 주기(데이터 300s, 스피너 120ms)와 비교 시 프레임 단위 동등 이상.
- **마지막 갱신 초 카운터**: `#cw-tui-age` → `ensureTuiAgeInterval()` 1초마다 갱신, 프레임 도착 시 `_tuiLastFrameTs` 갱신 → 경과 초 표시 ✓
- **SSE 재연결**: 브라우저 native `EventSource` 의 자동 재연결(HTTP spec) + 연결 즉시 `_pushTuiFrame` 호출(최초 프레임 즉시) ✓
- 폰 화면 잠금 복귀 테스트: 미실시(Playwright 범위 밖). `EventSource` 표준 동작에 의존.

---

### REQ 5 — 기본값·보존

**결과: PASS**

- **첫 방문 기본 = TUI**: `loadDesignMode()` → `return 'tui';` ✓
- **기존 두 디자인 픽셀 동일**: `desktop-terminal-prev.png` (M2-1129-C "터미널") vs `desktop-summary-pr.png` (이 PR "요약") 비교. 레이아웃 구조·색상·폰트 동일. 차이점: 버튼 라벨 "터미널" → "요약" ✓ · 버전 "vv8.3.7" → "v8.3.7" (버그 수정) · 타임스탬프 경과시간 차이(정상)
- **`localStorage 'terminal' → 'summary'` 하위 호환**: `if (v === 'terminal') return 'summary';` + Playwright 테스트 `localStorage 하위 호환` 통과 ✓
- **`cw-design-terminal` body 클래스 유지**: `_designMode === 'summary'` 일 때 `cw-design-terminal` 클래스 토글 → 기존 CSS 호환 ✓

---

### REQ 6 — 머리띠 버그 수정 검증

**결과: PASS**

#### ① "진행 N" 과대 표시

- **수정 내용**: `renderHeader` 에서 `.filter(p => p.column !== 'queue')` 제거 → `pipelinePrompts.length` 사용
- `renderLayout`(터미널)도 `pipelinePrompts.length` 사용 → 일치 ✓
- 단, `pipelinePrompts` 는 `buildExtendedView().inProgress` 를 통해 이미 `column !== 'queue'` 필터 적용 상태. 이중 필터 제거로 함수 간 일관성 확보.
- fixture 에 queue-column 항목 없어 fixture 단독으로 버그 재현 불가 — 코드 경로 일치로 검증.

#### ③ "데이터 불일치" 조건 변경 (`claimCnt > prog`)

- **구 조건**: `claimCnt !== null && claimCnt !== prog` → 정상 운영(큐 항목 존재)에서도 항상 표시
- **신 조건**: `claimCnt !== null && claimCnt > prog` → claims 가 전체 pipeline 초과 = 불가능 상태에서만 표시
- live 운영 스크린샷(`desktop-live.png`) 에서 "데이터 불일치" 알약이 항상 켜져 있던 것 확인 → 오발 증거 ✓
- 현재 live 상태: `claimCnt=1, pipelinePrompts=2` → `1 > 2` = FALSE → 알약 없음 ✓
- 경고 약화 근거: M2 보고서에 "정상 운영에서 항상 불일치" 기술 + 운영 스크린샷 증거. 판단 적절.

---

### REQ 7 — ci-watch-state 브랜치 state.json 필드

**결과: PASS**

PR diff 에서 `pushSnapshot()` 함수 미수정. `ci-watch-state` 브랜치의 `state.json` 최상위 키:
```
['git', 'hubs', 'last_tick', 'log_tail', 'pid', 'queue_seen', 'repo', 'runner', 'script']
```
PR 전후 동일. 핀 아티팩트 읽기 경로 불변 ✓

터미널 출력·키 동작: `ci-watch.mjs` · `ci-watch-render.mjs` 미수정 ✓

---

### REQ 8 — 테스트 기준 완화 여부

**결과: PASS (6 skipped 정당)**

```
12 passed / 6 skipped (4.3s)  ← 직접 실행 확인
```

6개 skip 분류:
- `[phone] 데스크톱 스샷` × 1 : `test.skip(viewport.width < 900)` — phone 뷰포트에서 desktop 테스트 skip ✓
- `[desktop] 폰 상세 왕복 + 스샷` × 5 : `test.skip(viewport.width >= 900)` — desktop 뷰포트에서 phone 테스트 skip ✓

이전 PR(M2-1129-C)에서도 동일 패턴. 기준 완화 없음.

---

## Playwright 실행 로그

```
✓  [phone]   TUI 기본 + 3종 토글 순환 (tui→new→요약→tui) (390ms)
✓  [desktop] TUI 기본 + 3종 토글 순환 (tui→new→요약→tui) (389ms)
✓  [phone]   선택 유지 — 요약 선택 후 새로고침 (239ms)
✓  [desktop] 선택 유지 — 요약 선택 후 새로고침 (239ms)
✓  [phone]   localStorage 하위 호환 — terminal 값 → 요약으로 로드 (120ms)
✓  [desktop] localStorage 하위 호환 — terminal 값 → 요약으로 로드 (120ms)
-  [phone]   데스크톱 스샷 (skip: 폰 뷰포트)
✓  [desktop] TUI + 새 + 요약 (611ms)
-  [desktop] 폰 상세 왕복 + 스샷 × 5 (skip: 데스크톱 뷰포트)
✓  [phone]   새 디자인 — 전체 + 상세 (1.1s)
✓  [phone]   page.goBack() 복귀 (531ms)
✓  [phone]   왼쪽 가장자리 스와이프 복귀 (541ms)
✓  [phone]   TUI 디자인 — 폰 스샷 SSE 프레임 수신 대기 (115ms)
✓  [phone]   요약 디자인 — 폰 전체 + 상세 스샷 (453ms)
12 passed / 6 skipped (4.3s)
```

---

## 증거 경로

```
relay r0/evidence/R0-1129-P/
  desktop-tui.png          — TUI 1440px Playwright 스샷
  phone-tui-full.png       — TUI 390px Playwright 스샷 (SSE 프레임 수신 후)
  desktop-new-pr.png       — 새 디자인 PR 브랜치
  desktop-summary-pr.png   — 요약 디자인 PR 브랜치
  desktop-terminal-prev.png — 이전 터미널 디자인 (M2-1129-C, 비교용)
  tui-render-120chars.txt  — renderLayout 출력 120칸 (live state)
  tui-render-55chars.txt   — renderLayout 출력 55칸 (phone 실제 width)
```

---

## 미검증 사항

1. **실 사이드바이사이드**: PR 서버를 별도 포트로 올리지 못해 터미널 출력과 웹 TUI 동시 스크린샷 미수행. 코드 경로 동일성(`renderLayout` 직접 호출)으로 대체.
2. **SSE 재연결 실기**: 서버 재시작·폰 화면 잠금 후 복귀 시나리오 미실시. `EventSource` 표준 동작에 의존.
3. **스피너 3장 200ms 스크린샷**: Playwright가 1장만 캡처. SSE 직접 연결 시 간격 121ms, 프레임 순환 ⠙→⠹→⠸ 확인으로 대체.
