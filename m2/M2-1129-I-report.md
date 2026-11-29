# M2-1129-I 리포트

**판정: PASS**  
**PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/90  
**커밋**: e4737b2db

---

## "진행 0" 의 진짜 원인 (파일:줄)

`scripts/ci-watch-web/ui.js:131` (구 버전):
```js
const prog = (d.pipelinePrompts || []).length;
```
SSE는 3초마다 `cw-tui-pre`만 갱신하고, `renderAll`(REST 5초 주기)이 호출될 때만 `renderHeader`가 재실행된다.  
relay#87에서 `pipelinePrompts.length` 를 쓰도록 고쳤지만 **SSE 메시지 페이로드에 pipelineCount가 없었다**. iMac 서버는 `collectData`를 통해 카운트를 계산하는데, 서버 재시작 후 첫 30초(`GIT_REFRESH_MS`) 안에는 `pipelinePrompts`가 비어있을 수 있어 "진행 0"이 출력됐다.

**수정**: SSE 메시지에 `pipelineCount` 필드 추가 → 클라이언트가 SSE 도착 즉시 `#cw-prog-pill` 텍스트를 직접 갱신. REST 주기에 의존하지 않음.

---

## state.json 새 필드

```json
"tuiFrames": {
  "phone":   ["ANSI-line1", "ANSI-line2", ...],  // 폭 55 · spinnerFrame 0
  "desktop": ["ANSI-line1", "ANSI-line2", ...]   // 폭 120 · spinnerFrame 0
},
"serverUiCompat": "M2-1129-I"
```

- `tuiFrames.phone` / `tuiFrames.desktop`: `renderLayout` 출력 그대로 · ANSI 코드 포함 · 클라이언트가 `ansiToHtml()` 로 렌더 · 스피너 `<span class="cw-tui-sp">` 에서 200ms 간격 클라이언트 타이머로 애니메이션
- **크기 증가량**: 10줄 샘플 기준 ~1KB × 4배(실제 ~40줄) × 2종(phone+desktop) ≈ **약 8–9KB 추가**
- `serverUiCompat`: 버전 문자열. 클라이언트 `UI_COMPAT = 'M2-1129-I'` 와 불일치 시 "구서버" 배지 표시

---

## 증거 경로

```
scripts/ci-watch-web/tests/screenshots/
  phone-prog-pill-sse.png   — ② 진행 5(SSE) ≠ 6(REST)
  phone-poll-spin1.png      — ③ SSE 차단 · tuiFrames 렌더 · 폴링 모드 배지
  phone-poll-spin2.png      — ③ 스피너 프레임 2
  phone-poll-spin3.png      — ③ 스피너 프레임 3
```

Playwright 로그: `16 passed, 6 skipped` (phone + desktop 각 8/3)

어설션 파일: `scripts/ci-watch-web/tests/ui.spec.mjs`

---

## 변경 요약

| 파일 | 변경 |
|------|------|
| `scripts/ci-watch-web/ui.js` | REQ 1 terminal→tui · REQ 2 pill id+SSE갱신 · REQ 3 폴링모드 · REQ 4 구서버배지 |
| `scripts/ci-watch-web/server.mjs` | REQ 2 pipelineCount SSE · REQ 3 tuiFrames+serverUiCompat · REQ 4 gitRefresh 자동재시작 |
| `scripts/ci-watch-web/tests/test-server.mjs` | SSE에 pipelineCount:5 추가 |
| `scripts/ci-watch-web/tests/fixture.json` | tuiFrames · serverUiCompat 추가 |
| `scripts/ci-watch-web/tests/ui.spec.mjs` | terminal→tui 테스트 수정 · REQ 2/3 테스트 추가 |
