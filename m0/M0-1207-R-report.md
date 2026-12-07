M0-1207-R · PR #217 · 확인창 ✓ · 보내고 계속 → 채널 도착 ✓ · 기존 규칙 순서 ✓ · 정답 값 패널 순서 ✓ · 실측 ✓ · 테스트 6/6

## 작업 요약

**브랜치**: `feat/sim-approve-unsent-bubbles`  
**커밋**: ec237465e  
**PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/217

## 구현 내용

### app.js
- `lastHistoryHasBubbles()` → unsent-only 체크로 변경 (`last.bubbles.some(b => !b.sent)`)
  - sent=true 말풍선은 오케에게 전달됐으므로 승인 차단 안 함
- `openUnsentApproveConfirm()`: [이 경로 승인] 진입점. 미보냄 0이면 바로 패널, 1+ 이면 확인창
- `_sendHistoryBubblesForApprove()`: endPath 뒤 state.bubbles 비어 있어서 lastHist.bubbles 에서 직접 POST
- `confirmSendAndApprove()` / `confirmSkipAndApprove()` / `cancelUnsentApprove()`: 버튼 핸들러
- window exports: `__shell_open_unsent_confirm__` 등 4개 추가

### renderer.js
- `bubbleBlock` 제거 → 버튼 항상 활성화 (unsentCount 뱃지용으로만 `data-bubble-block` 유지)
- `renderUnsentConfirmModal()`: 확인창 컴포넌트
- renderMap 출력에 `unsentConfirm` 포함

### index.html
- `.unsent-confirm-backdrop / modal / head / error / actions / cancel / skip / send` CSS 추가

### 테스트
- `vlite-m0-1207-r.e2e.spec.mjs` (A–F, 6/6 pass)
- `vlite-m0-1207-r.playwright.config.mjs`

## 테스트 결과

```
✓ A — 미보냄 0 → 확인창 없이 승인 패널 바로 열림 (1.1s)
✓ B — 미보냄 2개 → 확인창 표시 · 카운트 맞음 (694ms)
✓ C — [취소] → 확인창 닫힘 (1.1s)
✓ D — [안 보내고 계속] → 확인창 닫힘 · 미보냄 남아 승인 패널 차단 (829ms)
✓ E — [보내고 계속] → POST /sim/inbox · 확인창 닫힘 · 승인 패널 열림 (878ms)
✓ F — [보내고 계속] 실패 → 오류 표시 · 승인 미진행 (1.0s)
6 passed (16.2s)

기존 M0-1207-P 4/4 regression 없음
```

## 실측

포트 8197에서 말풍선 2개(미보냄) 주입 후 [이 경로 승인] 클릭 →  
"오케에게 보낼 코멘트 2개가 있어. 지금 보낼까?" 확인창 표시 확인 (스크린샷: /tmp/sim-unsent-confirm-dialog.png).  
테스트 E에서 [보내고 계속] → POST /sim/inbox (bubbles 2개 포함) → 채널 push → 승인 패널 열림 검증.
