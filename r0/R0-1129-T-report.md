# R0-1129-T 리뷰 리포트

**판정: APPROVE**  
**대상 PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/90 (M2-1129-I)  
**커밋**: e4737b2db980f883258a9f6b9086f3726e0822f8

---

## 테스트 결과

```
Playwright 16 passed / 6 skipped  (M2 리포트 수치와 일치)
실행 경로: /Users/kyu.lee/projects/curiocity-relay-wts/M2-1129-I/scripts/ci-watch-web/tests
포트: 7798 (test-server.mjs — 운영 7700과 분리)
```

---

## REQ별 검토

### REQ 1 — localStorage terminal → tui  
`ui.js:65`: `if (v === 'terminal') return 'tui'` ✓  
`'summary'` → `DESIGN_CYCLE.includes(v)` 경로 → 유지 ✓  
값 없음 → `return 'tui'` ✓  
테스트 `localStorage 하위 호환 — terminal 값 → 새 터미널(tui)로 로드` phone + desktop pass.

### REQ 2 — 진행 알약 SSE 동기화  
`ui.js:286–296`: SSE 메시지 수신 → `_sseProgCount` 갱신 → `#cw-prog-pill` textContent 직접 업데이트 ✓  
`ui.js:133–135`: TUI 모드 + `_sseProgCount !== null` 조건에만 SSE 카운트 사용 ✓  
`mismatch` 계산(`ui.js:138`)은 `restProg` 유지 — REST 기준이 맞음 ✓  
테스트: SSE pipelineCount:5 / REST fixture 6 → pill "5" phone + desktop pass.  
증거: `r0/evidence/R0-1129-T/phone-prog-pill-sse.png`

### REQ 3 — 아티팩트 폴링 모드  
`ui.js:310`: `_tuiSse.onerror = () => { _enterPollingMode(); }` 즉시 전환 ✓  
`ui.js:280–283`: 10s 타이머 — SSE 연결은 됐으나 프레임 미수신 시 fallback ✓  
`ui.js:343–355`: `renderFromTuiFrames()` — `tuiWidth() < 100` → `tuiFrames.phone`, 이상 → `desktop` ✓  
`ui.js:222–224`: `ansiToHtml()` 내 braille 문자 → `<span class="cw-tui-sp">` 래핑 ✓  
`ui.js:359–366`: `startTuiPollSpinner()` 200ms interval로 `.cw-tui-sp` DOM 갱신 ✓  
"폴링 모드" 배지: `_sseMode === 'polling'` 시 ageBar에 추가 ✓  
"마지막 갱신" = `_lastFetchMs` (스냅샷 시각) ✓  
`ui.js` 외부 파일 의존 없음 — `index.html`에 단일 `<script src="/ui.js">` ✓  
테스트: FIXTURE-TUIFRAMES 등장 · 스피너 3장 변화 phone + desktop pass.  
증거: `r0/evidence/R0-1129-T/phone-poll-spin{1,2,3}.png`

### REQ 4 — state.json 필드  
기존 필드 삭제/개명 없음 — `deepStripAnsi()` 후 새 필드 추가 순서(`server.mjs:362–370`) ✓  
새 필드: `tuiFrames.phone`, `tuiFrames.desktop`, `serverUiCompat` 3개만 추가 ✓  
크기: PR body ~2.6KB · M2 리포트 ~8–9KB — 추정치 불일치 있으나 60초 커밋 주기 기준 어느 쪽도 허용 범위 ✓  
비밀값 없음 — `renderLayout` 출력은 task ID / 상태 / 스피너 문자만 ✓  
`serverUiCompat = 'M2-1129-I'` 단순 버전 문자열 ✓

### REQ 5 — iMac 자동 재시작  
`server.mjs:46–83`: HEAD SHA before/after 비교 → `SERVER_FILES` 패턴 매칭 시만 `launchctl kickstart -k` ✓  
무한 재시작 없음: 재시작 후 새 프로세스 → 동일 HEAD → 재시작 조건 불충족 ✓  
`exec()` fire-and-forget(`await` 없음) → 나머지 gitRefresh 흐름 블로킹 없음 ✓  
러너 간섭 없음: 서버 7700포트 독립, 러너 클론과 별개 ✓  
`serverUiCompat` 불일치 "구서버" 배지: `ui.js:142`, `ui.js:157` ✓

### REQ 6 — 불변 요소  
SSE 모드 TUI / 새 / 요약 디자인 로직 미변경 ✓  
테스트 기대값 변경: `'terminal' → 'summary'` → `'terminal' → 'tui'` 1건만 — Kyu 지시(11-29 10:51) 근거 ✓  
Playwright 16 passed / 6 skipped — M2 리포트와 동일 ✓

---

## 증거 경로

```
r0/evidence/R0-1129-T/
  phone-prog-pill-sse.png   — REQ 2: SSE pipelineCount 5(≠REST 6) pill 표시
  phone-poll-spin1.png      — REQ 3: 폴링 모드 · FIXTURE-TUIFRAMES 렌더
  phone-poll-spin2.png      — REQ 3: 스피너 프레임 2
  phone-poll-spin3.png      — REQ 3: 스피너 프레임 3
```
