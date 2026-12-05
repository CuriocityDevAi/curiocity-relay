PR #186 · 일치 팝업 ✓ · 성공 저장 ✓ · 실측 ✗

## 작업 요약

**브랜치**: `feat/sim-gamma2-match`  
**PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/186  
**커밋**: `3a0597f03`

## 구현 내용

### 비교 단위·일치 규칙 (권장안)
1. **비교 단위**: 연속 중복 제거 `app:testid` 순서열 (전체 step · kind 무관)
2. **레퍼런스 생성**: 시나리오 모드 [경로 종료] 시 `localStorage '__sim_scenario_ref__<pathId>'` 저장
3. **일치 규칙**: 완전 일치(ordered array) — 중간 비-액션 포함

### 수정 파일
- `sim/core/shell/state.js` — `scenarioMatchDialog`, `scenarioMatchToast` 필드 추가
- `sim/core/shell/app.js` — `buildWalkFingerprint` / `saveScenarioRef` / `loadScenarioRef` / `findScenarioMatch` / `confirmScenarioMatch` 함수 + scenarioMatch 슬롯
- `sim/core/shell/renderer.js` — [경로 종료] onClick: 시나리오 모드 → 레퍼런스 저장, 자유 모드 → 일치 비교
- `sim/core/shell/ui.js` — `renderScenarioMatchDialog` / `renderScenarioMatchToast` + 드롭다운 `(성공)` 접미
- `sim/core/shell/index.html` — `.scenario-match-overlay` / `.scenario-match-dialog` / `.scenario-match-toast` CSS
- `sim/core/shell/__tests__/scenario-match.test.mjs` — 신규 (일치/불일치/빈 steps 3건)

## 테스트 결과

```
✔ 일치 — 같은 testid 순서열이면 첫 번째 경로 반환
✔ 불일치 — 다른 testid 순서열이면 null 반환
✔ No 응답 — 빈 steps 는 null 반환 (경로 없음)
pass 3 / fail 0
```

## Charter check

```
CHARTER_VIOLATIONS: 4 30 0 0 0 TOTAL:34 MODE:report
```
main 기준 34건 — 변동 없음.

## 실측

실측 미검증 — 실 앱 서버(port 8093)가 이 환경에 없어 iframe 로딩 불가.
셸 UI 조작(click → sim:ui postMessage) 경로까지 도달 못 함.
PR #186 Kyu 확인 항목으로 실기 검증 위임.
