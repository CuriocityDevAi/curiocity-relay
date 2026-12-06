relay #191 APPROVE · 2파일 ✓ · raw hex 0 ✓ · charter 30 ✓ · spec 통과 ✓

## R0-1206-K 재리뷰 결과

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/191  
수정 커밋: 6991481f2 (fix(sim): M0-1206-F · RC #191 — 색 변수 승격 + 설계심 이름 규칙 회귀 해소)

### ① 마지막 커밋 변경 파일 2개 ✅
- `sim/core/shell/__tests__/vlite-r1b-polish.e2e.spec.mjs`
- `sim/core/shell/index.html`

### ② :root 밖 raw hex/rgba 0건 ✅
추가된 hex/rgba 3건 모두 :root { } 블록(line 522–539) 내부 변수 선언:
```
+    --sim-chip-batch-bg: #E8F0E6; --sim-chip-batch-border: #8FB587;   ← :root 내부
+    --sim-stack-toggle-hover-bg: #FFD5BF;                              ← :root 내부
+    --sim-stack-toggle-shadow: 0 2px 6px rgba(0,0,0,.1);              ← :root 내부
```
사용 측은 전부 var(--sim-*). :root 밖 raw hex/rgba 추가 0건.

### ③ charter 30 (A4 0) ✅
```
① sim-naming-check    (A4)   0   PASS
② sim-adapter-check   (A5)  30   FAIL  ← 기존 허용 위반
③ sim-fake-server-check(A1)  0   PASS
④ sim-schema-check    (B2)   0   PASS
⑤ sim-model-check     (B1)   0   PASS
합계                         30
CHARTER_VIOLATIONS: 0 30 0 0 0  TOTAL:30  MODE:report
```
main 과 동일 (A4 0, 합계 30).

### ④ vlite spec 전부 통과 · 검증력 유지 ✅
| spec | 결과 |
|---|---|
| vlite-r1-timeline.e2e.spec.mjs (R1) | 4/4 passed |
| vlite-r1b-polish.e2e.spec.mjs (R1b) | 3/3 passed |

수정된 R1b spec 어설션 수: 16 → 16 (불변).  
변경 내용: 하드코딩 레인 id(pos, cd)·testid(key-0~key-9) → 매니페스트(st.config.apps)·액션 지도(st.actionMap.screens) 동적 선택으로 교체. A4 위반 해소, 검증 범위 동일.

### ⑤ main 충돌 없음 ✅
git merge-tree → conflict markers 0건.

## 판정
모든 RC 지적 사항 해소 확인. APPROVE.

PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/191#issuecomment-7452310739
