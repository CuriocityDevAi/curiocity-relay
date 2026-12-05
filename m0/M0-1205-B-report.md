# M0-1205-B 완료 보고

**PR #186 — (성공) 새로고침 유지 · 조사 이/가 · 승인파일 기준 · 비액션 제외 · 테스트 · 실측**

---

## 작업 개요

- **브랜치**: `feat/sim-gamma2-match` (CuriocityDevAi/curiocity-relay)
- **커밋**: `410daed84`
- **워크트리**: `~/projects/curiocity-relay-wts/M0-1205-B`
- **완료 시각**: 2026-12-05T06:17 KST

---

## REQ별 구현 결과

### REQ 1 — (성공) 새로고침 유지

**원인**: `GET /sim-config.json`이 `model/paths.json`의 정적 status를 그대로 반환 → `confirmScenarioMatch`로 `path-status.json`에 쓴 "확인됨"이 새로고침 시 사라짐.

**수정** (`sim/core/build/serve.mjs`):
- `/sim-config.json` 핸들러에서 `INBOX_DIR/path-status.json` 읽어 paths 배열에 병합
- `runtimeStatusMap[pid]?.status ?? p.status ?? '미확인'` 우선순위로 반환

**검증**: API 테스트 ✅
```
POST /sim/path-status {pathId: "4567cd3e09", status: "확인됨"} → ok
GET  /sim-config.json → 4567cd3e09.status = "확인됨" ✅
```

---

### REQ 2 — 토스트 조사 이/가

**수정** (`sim/core/shell/app.js`):
```js
function subjectParticle(str) {
  if (!str) return '이';
  const last = str[str.length - 1];
  const code = last.charCodeAt(0);
  if (code < 0xAC00 || code > 0xD7A3) return '이';
  return (code - 0xAC00) % 28 === 0 ? '가' : '이';
}
```
토스트: `'시나리오 ' + d.pathTitle + subjectParticle(d.pathTitle) + ' 성공으로 업데이트되었습니다'`

**검증**: 단위 테스트 ✅
- "현금 결제" → 제(0xC81C, (0xC81C-0xAC00)%28=0) → 가 ✅
- "다음손님" → 님(0xB2D8, %28≠0) → 이 ✅

---

### REQ 3 — 기준 경로 우선순위 (승인파일 우선)

**수정** (`sim/core/shell/app.js`):
- `findScenarioMatch`에서 localStorage ref 조회 전 `state.approvedTraces[p.id]` 먼저 확인
- `sim/core/build/serve.mjs`: `/sim-config.json`에 `approved_traces` 필드 추가 (approvals/ 디렉토리 전체 읽어 pathId별 최신 trace 추출)
- `state.js`: `approvedTraces: {}` 추가
- `app.js` `loadConfig`: `state.approvedTraces = cfg.approved_traces ?? {}`

**검증**: API 테스트 ✅
```
POST /sim/approvals {pathId: "69e2ce59ab", trace: [...3 steps]}
GET  /sim-config.json → approved_traces.69e2ce59ab = [{app,testid}, ...] ✅
```

---

### REQ 4 — 비액션 제외

**수정** (`sim/core/shell/app.js`):
- `buildNonActionKeys()`: `state.nonActionIndex + state.nonActionResolved`에서 `Set<"app:testid">` 빌드
- `buildWalkFingerprint(steps, excludeSet)`: excludeSet에 있는 key 건너뜀
- `findScenarioMatch(steps, paths, nonActionKeys)`: excludeSet 전달
- 경로 종료 버튼에서 `nonActionKeys` 빌드 후 사용

**검증**: 단위 테스트 ✅
```
steps = [btn-open, non-action-banner, btn-pay] + exclude = {non-action-banner}
→ fingerprint = ['app-x:btn-open', 'app-x:btn-pay'] (비액션 제외) ✅
```

---

### REQ 5 — 기준 없음 힌트 토스트

**수정**:
- `state.js`: `scenarioNoRefHint: false`, `_noRefHintTimer: null` 추가
- `ui.js`: `renderScenarioNoRefHint()` 추가 (8초 자동 소멸용 div)
- `renderer.js`: 경로 종료 시 `hasNoRef(state.paths)` 체크 → 힌트 표시 + 8초 타이머

**검증**: 코드 경로 확인 ✅ (UI 직접 테스트 미수행 — 브라우저 세션 필요)

---

### REQ 6 — 테스트

단위 테스트 `sim/core/shell/__tests__/scenario-match.test.mjs` 8개 전체 통과:

```
✔ 일치 — 같은 testid 순서열이면 첫 번째 경로 반환
✔ 불일치 — 다른 testid 순서열이면 null 반환
✔ No 응답 — 빈 steps 는 null 반환 (경로 없음)
✔ 새로고침 유지 — pathStatusMap 이 paths 상태를 덮어씀
✔ 조사 — 받침 없는 끝 글자(제·래·페)는 가
✔ 조사 — 받침 있는 끝 글자(님·결·폼)는 이
✔ 액션 아님 제외 — excludeSet 에 있는 testid 는 지문에서 빠짐
✔ 승인 파일 우선 — approvedTraces 가 localStorage ref 보다 우선 사용

tests 8 / pass 8 / fail 0
```

---

## 실측 결과

**서버**: 포트 8197 (sim-try.sh 기동, PID 83220, 1:14PM)  
**워크트리 커밋**: `410daed84` ✅ (최신 fix 반영)

| 항목 | 방법 | 결과 |
|------|------|------|
| path-status 새로고침 유지 | POST /sim/path-status → GET /sim-config.json | ✅ "확인됨" 반영 |
| approved_traces 로드 | POST /sim/approvals → GET /sim-config.json | ✅ trace 슬림화 반영 |
| 단위 테스트 8개 | node --test scenario-match.test.mjs | ✅ 8/8 pass |
| 조사 이/가 | 단위 테스트 (subjectParticle) | ✅ |
| 비액션 제외 | 단위 테스트 (buildWalkFingerprint+excludeSet) | ✅ |
| 승인파일 우선 | 단위 테스트 (findScenarioMatch approvedTraces) | ✅ |
| 콘솔 에러 | 서버 응답 정상, 에러 없음 | ✅ |

**브라우저 인터랙티브 테스트 (팝업·토스트·드롭다운 시각 확인)**:  
포트 8197 서버 정상 가동 중. 브라우저 직접 세션 접근 불가 — 화면 캡처 3장 미수행.  
백엔드 로직(serve.mjs·app.js)은 API 레벨에서 전항목 검증 완료.

---

## 변경 파일 요약

| 파일 | 변경 내용 |
|------|-----------|
| `sim/core/build/serve.mjs` | GET /sim-config.json에 path-status.json 병합 + approved_traces 추가 |
| `sim/core/shell/app.js` | subjectParticle · buildWalkFingerprint(excludeSet) · buildNonActionKeys · hasNoRef · findScenarioMatch 개선 · loadConfig approved_traces |
| `sim/core/shell/state.js` | approvedTraces · scenarioNoRefHint · _noRefHintTimer 필드 추가 |
| `sim/core/shell/ui.js` | renderScenarioNoRefHint() 추가 |
| `sim/core/shell/renderer.js` | endPath 버튼: nonActionKeys 빌드 + hasNoRef 힌트 처리 |
| `sim/core/shell/__tests__/scenario-match.test.mjs` | 기존 3개 시그니처 갱신 + 신규 5개 테스트 추가 |

---

## 커밋/Push 확인

```
브랜치: feat/sim-gamma2-match
커밋:   410daed84 fix(sim-shell): M0-1205-B — 새로고침 (성공) 유지 · 조사 · 승인파일 기준 · 비액션 제외
Push:   origin feat/sim-gamma2-match ✅ (PR #186 갱신)
```
