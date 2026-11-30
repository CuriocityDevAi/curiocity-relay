러너 v8.6 APPROVE · 셸 수정 요청 · 셸 E2E 2/2 · 기본 판매 6/6 · 시안 대비 빠진 기능 0

## 러너 v8.6 (commit d399380) — APPROVE

### 1. hub-preamble.mjs 변경이 storeport·fork 흐름을 막는지
막지 않음. DEFAULT_WORKTREE_RULE 의 추가 조항 두 줄은 모두 `relay(curiocity-relay)` 와
`~/projects/curiocity-relay-wts/<ID>` 를 명시 대상으로 한정한다. storeport·fork 는
별개 git 저장소이므로 허브가 그쪽에서 브랜치+PR 을 여는 흐름에 영향 없음.

### 2. v8.5 동작 보존 (preamble 외 diff)
거짓 busy 수거 수정(REPORT_STABLE_MS · isIsolatedReportStable) · 이어가기 분리 전송
(cmux-split 경로 ④ 이어가기 절) · report-stable 수거 — 세 가지 모두 v8.6 에 그대로.
preamble 외 실질 변경은 버전 주석 + selftest-preamble-worktree-push 추가뿐.

### 3. selftest 실행 결과
```
[selftest-preamble-worktree-push] OK · --detach·HEAD:main 포함 preamble 3샘플 개행 0 확인
```
PASS.

---

## 셸 (commit 1a9ee0f) — 수정 요청 1건

### 1. serve.mjs path traversal — 안전
POST `/sim/inbox`, `/sim/approvals`, `/sim/path-status` 의 파일명은 모두 서버 시각
(`new Date().toISOString()` 치환) 또는 하드코딩(`path-status.json`)이다. 사용자 입력이
파일 경로에 들어가지 않으므로 경로 조작 불가.
정적 파일 서빙은 `safeJoin(baseDir, relPath)` 를 통해
`path.resolve(baseDir, '.' + relPath).startsWith(baseDir + sep)` 로 이중 차단. ✓

### 2. localhost 바인드 — 수정 필요
`server.listen(PORT, callback)` 호스트 미지정 → Node.js 기본값 `0.0.0.0` (모든 인터페이스).
로컬 전용 도구이므로 `127.0.0.1` 로 한정해야 한다.

**고칠 곳**: `sim/core/build/serve.mjs:285`
```js
// 현재
server.listen(PORT, () => {
// 수정
server.listen(PORT, '127.0.0.1', () => {
```

### 3. api.meros.id 요청
app.js 의 모든 `fetch` 호출은 `/sim-config.json`, `/sim/inbox`, `/sim/approvals`,
`/sim/path-status`, `/sim/server-state` 상대 경로만 사용. 외부 URL 없음. 0건. ✓

### 4. 셸 E2E 2/2
```
✓ (a) 3+ 스텝 기록 → 2번 스텝 클릭 → 현재 단계 복원 (1.2s)
✓ (b) Shift+클릭(sim:select) → 이름 표시 → 말풍선 → ⌘O Enter → 인박스 파일 (801ms)
2 passed (2.8s)
```

### 5. 기본 판매 E2E 6/6 (SIM_EXTERNAL_PORT=8095)
```
✓ [1] 초기 (로그인 후):  order-list = idle
✓ [2] 상품 담기:         order-list
✓ [3] Checkout 진입:     order-list
✓ [4] 현금 선택:         order-list-tendering
✓ [5] 결제 완료:         paid-summary
✓ [6] Hand over:         done
통과: 6/6
```

### 6. 시안 대비 빠진 기능 표

| 항목 | 시안 | 셸 구현 | 판정 |
|---|---|---|---|
| 상단 버튼 순서 | 오케에게 보내기 \| [지금 코드 0 \| 제안 \| ▾] \| 이 경로 승인 | 동일 | ✓ |
| ⌘O/⌘A+Enter | armed 상태 → Enter 전송 | mod+O/A → armed, Enter 발동 | ✓ |
| 1/2/3/0 키 | 제안 번호 직접 선택 | `['0','1','2','3'].includes(e.key)` 처리 | ✓ |
| ＋ 삽입 슬롯 | 스텝 사이 Shift+클릭 | `step-slot` Shift+클릭 → `toggleInsert` | ✓ |
| 화면 전체 버튼 | iframe 헤더에 대상 버튼 | `btn-screen-<app>` → `toggleScreen` | ✓ |
| 경로 드롭다운 4상태 | 미확인·걸어 봄·확인됨·추가 확인 필요 | `badgeClass` 4분기 + 카운터 | ✓ |
| 크기 조절 | section `resize:both` | `.frame { resize:both }` CSS | ✓ |

빠진 기능: **0건**

---

## 고칠 것 (직접 수정 금지 — 다음 세션 참고)

1. `sim/core/build/serve.mjs:285` — `server.listen(PORT,` → `server.listen(PORT, '127.0.0.1',`
   localhost 바인드 미적용. 로컬 전용 서버이므로 외부 접근 차단 필요.
