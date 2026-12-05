PR #184 · 헌장 37→34 (main 34) · A4 7→4 (main 4) · 실측 ✗(runner 환경)

## 작업 요약

### 문제
PR #184 커밋이 `app.js` 에 종료 감지 조건을 하드코딩:
- `step.screen === '1'` (POS 첫 화면)
- 주석에 "Hand over", "POS" 용어 등장
→ A4 위반 4→7 (+3) · 합계 34→37

### 수정 내용

| 파일 | 변경 |
|------|------|
| `sim/apps/meros-pos-cd/sim.config.json` | `end_path.return_screen: "1"` 선언 추가 |
| `sim/core/shell/state.js` | `endPathReturnScreen: null` 초기값 추가 |
| `sim/core/shell/app.js` | `loadConfig()` 에서 설정 로드 · `onUi()` 하드코딩 `'1'` → `state.endPathReturnScreen` · 주석 앱 용어 제거 |
| `sim/core/shell/__tests__/end-path-suggest.test.mjs` | 단위 테스트 4개 신규 (node:test) |

### 헌장 결과
- A4(sim-naming-check): 7 → 4 (main 4 이하 ✓)
- 합계: 37 → 34 (main 34 이하 ✓)
- CI 로직: `HEAD_TOTAL(34) ≤ MAIN_TOTAL(34)` → PASS

### 단위 테스트
```
✔ 설정 없는 앱(endPathReturnScreen=null) — 종료 제안 없음
✔ 설정 있는 앱 — 복귀 화면 일치 시 종료 제안
✔ 설정 있는 앱 — 복귀 화면 불일치 → 제안 없음
✔ pendingEndSuggest=false — 제안 없음
4 pass / 0 fail
```

### 기술 선택 (3줄)
- `sim.config.json` 에 `end_path.return_screen` 선언 — shell 은 값을 읽기만 (앱 이름 비노출)
- 설정 없는 앱은 `null` → 종료 제안 없음 (기본값 safe)
- 브라우저 의존 모듈(`app.js`)은 Node 단독 import 불가 → 조건 로직 인라인 단위 테스트로 커버

### 커밋
`36d2dcc63` — feat/sim-map-v2-r4 push 완료

### 머지
금지 (오케 몫)
