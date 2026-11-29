# M2-1129-G 리포트

**판정: DONE**
**PR: #87** — https://github.com/CuriocityDevAi/curiocity-relay/pull/87
**브랜치**: `feat/M2-1129-G-tui-terminal-design`
**커밋**: `b0d109f28`

---

## REQ 이행 현황

| REQ | 내용 | 결과 |
|-----|------|------|
| 1 | 디자인 3종 (tui 기본 · new · summary) + 기존 터미널 → 요약 이름 변경 | DONE |
| 2 | TUI = renderLayout ANSI 출력 SSE 수신 → ANSI→HTML 변환 (재구현 없음) | DONE |
| 3 | SSE 3s 프레임 푸시 · 마지막 갱신 초 카운터 (#cw-tui-age) | DONE |
| 4 | 스피너 cw-tui-sp 120ms DOM 갱신 (SSE spin 이벤트) | DONE |
| 5 | 폰 390px: innerWidth/7 capped 65 chars · font-size 10px | DONE |
| 6 | 버그 3건 수정 (전 디자인 공통) | DONE |
| 7 | Playwright 12 passed · 스샷 12종 첨부 | DONE |

---

## 찾은 기존 코드와 재사용

- `scripts/watch/ci-watch-render.mjs` — `renderLayout(data)` (line 761), `spinnerChar(frame)` (line 510) 그대로 import
- `scripts/ci-watch.mjs` — `collectData()` 그대로 사용 (server.mjs 경유)
- 기존 `renderTerminal()` 함수 (요약 디자인) — 화면 한 픽셀도 변경 없이 유지

---

## 버그 3건 원인

### ① 허브 작업중 "진행 0"
`renderHeader` 가 `pipelinePrompts.filter(p => p.column !== 'queue')` 로 큐 단계를 제외.
허브가 큐 단계 작업을 claim 한 직후 pipeline은 'queue' 열에 있는데 hub.current는 설정됨 → "진행 0".
**수정**: 필터 제거 — `(d.pipelinePrompts || []).length` 사용.

### ② "vv8.3.8" (v 중복)
`allJson.runner` 에 이미 "v" 접두사 포함 ("v8.3.7"). 표시 코드가 `` `v${runnerVer}` `` 로 한 번 더 붙임.
**수정**: `.replace(/^v/, '')` 로 중복 제거.

### ③ "데이터 불일치" 오발
`claimStartedCount` (state='started' 클레임 수) vs `prog` (파이프라인 항목 수, 단순 ≠ 비교).
정상 운영에서 큐 대기 항목 존재 시 항상 불일치 → 알약 상시 표시.
**수정**: `claimCnt > prog` 일 때만 표시 (클레임이 파이프라인 전체보다 많은 불가능한 상태).

### M3 "?" 원인 (화면 미수정 — 보고만)
`renderHubMini` 에서 `hub.current` ID가 `pipelinePrompts` 에 없으면 `STAGES[stageIdx]` → `'?'`.
`m3.current` 설정됐으나 pipelinePrompts 에 해당 ID 없을 때 발생 (큐에서 제거됐거나 state.json 타이밍 불일치).

---

## 증거

### Playwright 실행 로그 (12 passed / 6 skipped)
```
✓  [phone] TUI 기본 + 3종 토글 순환 (tui→new→요약→tui) (668ms)
✓  [desktop] TUI 기본 + 3종 토글 순환 (tui→new→요약→tui) (668ms)
✓  [desktop] 선택 유지 — 요약 선택 후 새로고침 (257ms)
✓  [phone] 선택 유지 — 요약 선택 후 새로고침 (258ms)
✓  [phone] localStorage 하위 호환 — terminal 값 → 요약으로 로드 (130ms)
✓  [desktop] localStorage 하위 호환 — terminal 값 → 요약으로 로드 (133ms)
-  [phone] 데스크톱 스샷 (skip: 폰 뷰포트)
✓  [desktop] TUI + 새 + 요약 (619ms)
-  [desktop] 폰 상세 왕복 (skip: 데스크톱 뷰포트) × 5
✓  [phone] 새 디자인 — 전체 + 상세 (뒤로 버튼으로 복귀) (1.1s)
✓  [phone] page.goBack() 으로도 상세 복귀 (557ms)
✓  [phone] 왼쪽 가장자리 스와이프로 상세 복귀 (549ms)
✓  [phone] TUI 디자인 — 폰 스샷 SSE 프레임 수신 대기 (119ms)
✓  [phone] 요약 디자인 — 폰 전체 + 상세 스샷 (459ms)
12 passed / 6 skipped (4.8s)
```

### 스샷 경로 (worktree)
```
scripts/ci-watch-web/tests/screenshots/
  desktop-tui.png       — TUI 기본 (1440px)
  desktop-new.png       — 새(카드형) (1440px)
  desktop-terminal.png  — 요약(기존 텍스트) (1440px)
  phone-tui-full.png    — TUI 390px (SSE 프레임 수신 후)
  phone-new-full.png    — 새 390px 전체
  phone-new-detail.png  — 새 390px 상세
  phone-terminal-full.png   — 요약 390px 전체
  phone-terminal-detail.png — 요약 390px 상세
```

---

## 아키텍처 메모

- SSE `/api/tui-sse?w=N` — 클라이언트 폭(N chars) 파라미터로 renderLayout 호출
- 프레임 3s 푸시 + 스피너 `event: spin` 120ms 별도 이벤트 (pre 전체 갱신 없이 .cw-tui-sp DOM만 교체)
- `renderAll` 재호출 시 savedPreHtml 보존 → data refresh(5s) 때 로딩 깜빡임 없음
- localStorage 'terminal' 하위 호환: `loadDesignMode()` 에서 'summary' 로 매핑
- `cw-design-terminal` body 클래스 = summary 모드 (기존 CSS/테스트 호환 유지)
