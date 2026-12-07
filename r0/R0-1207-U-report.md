R0-1207-U · PR #212 · APPROVE · 테스트 실행 3/3 · 화면 이름 ✓ · 가짜 OK 0 ✓ · 사진 시점 ✓ · 노란 박스 ✓ · 초기화 뒤 보내기 채널 도착 ✓ · CI 초록 ✓

---

## PR 정보
- **PR**: #212 `fix(shell): M0-1207-O — 설계심 실기 10건 수정` (branch: `fix/sim-kyu-1345`)
- **실행 환경**: worktree `~/projects/curiocity-relay-wts/R0-1207-U` · sim 포트 8089/8193
- **CI**: charter ✅ pass · dup-gate ✅ pass

---

## 1. 테스트 직접 실행

### 신규 테스트 — `vlite-m0-1207-o-r077.e2e.spec.mjs`

```
Running 3 tests using 1 worker
  ✓  A — 초기화 후 새 말풍선 → 보내기 버튼 활성 (1.8s)
  ✓  B — 초기화 후 sentBubbleIds=0 · sendState=idle (1.1s)
  ✓  C — 초기화 후 id=1 말풍선이 toSend 에 포함됨 (R077 차단 없음) (1.2s)
  3 passed (32.6s)
```
**→ 3/3 PASS**

### 기존 셸 테스트

| 파일 | 결과 |
|------|------|
| vlite-r1-timeline.e2e.spec.mjs | 4/4 pass |
| vlite-r1b-polish.e2e.spec.mjs | 3/3 pass |
| vlite-m0-1207-b.e2e.spec.mjs | 5/5 pass |
| vlite-m0-1207-g.e2e.spec.mjs | 6/6 pass |
| vlite-m0-1207-a-path-reset.e2e.spec.mjs | 4/5 — B케이스 toast 미표시 (pre-existing: main 동일 실패, 이 PR과 무관) |

**Regression 없음.** main에서도 동일하게 실패하는 케이스.

### Charter TOTAL

| | TOTAL |
|---|---|
| PR (fix/sim-kyu-1345) | **30** |
| main | **30** |

→ PR TOTAL ≤ main TOTAL ✓ · A5 adapter 위반 30건은 baseline 그대로 (증가 없음)

---

## 2. 설계심 실측 (Playwright · 스샷)

### ① 타임라인 박스 제목 — 화면 이름 ✓

```
[타임라인 텍스트] POSINITIAL SCREEN1t1→SELL2t2손님 화면—
[화면 이름들] [ 'INITIAL SCREEN', 'SELL', 'CART' ]
```

- `/sell`, `/customer-display` 등 raw URL path가 타임라인에 노출되지 않음 ✓  
- action-map의 `name` 필드(`SELL`, `INITIAL SCREEN` 등)로 그룹핑됨 ✓  
- 스샷: `/tmp/r0-1207-u-shots/req2-1-timeline.png`

### ② 손님 화면 번호 10자리 — 가짜 OK 0 ✓

**isTrusted guard 확인:**
```javascript
// bridge.js:390-391
// R083 · M0-1207-O: 프로그램 자동 클릭(카운트다운 자동 제출 등)은 isTrusted=false 이므로 기록 제외.
if (!ev.isTrusted) return;
```

**번호 입력 묶음:**
```json
// action-map.json (built) — cd.keypad.number_keys
"name": "Enter phone number"
// "Number keys" 문자열 없음
```
- 가짜 OK(카운트다운 자동클릭): `isTrusted = false` → 기록 제외 ✓  
- 번호 입력 칩: `"Enter phone number"` 한 줄로 묶임 ✓

### ③ 감사 화면 Shift+클릭 → 선택 순간 스샷 ✓

**app.js 확인:**
```javascript
// onSelect() — Shift+클릭 직후
state._pendingSelShot = { appId: shotAppId, dataUrl: null, w: null, h: null };
ref.iframe.contentWindow.postMessage({ type: 'sim:request-shot', bubbleId: '__pending_sel__' }, '*');

// saveBubble() — _pendingSelShot 소비
if (state._pendingSelShot) { ... }  // 재촬영 없이 선택 시점 스샷 사용
```
→ 저장 시가 아닌 Shift+클릭 선택 순간 스냅샷 ✓

### ④ 노란 표시 굵게 · 썸네일 좌우 잘림 없음 ✓

**R086 — bridge.js addOutline():**
```
outline:3px solid #FFD600; box-shadow:0 0 0 2px rgba(0,0,0,0.5),...
```

**R086 — index.html .bc-thumb-rect:**
```css
border:3px solid var(--chip-expected-border);
box-shadow:0 0 0 2px rgba(0,0,0,0.4),inset 0 0 0 1px rgba(0,0,0,0.2);
```
→ 3px 굵기 + 검정 그림자 → 주황 배경에서도 식별 가능 ✓

**R085 — index.html .bc-thumb / .bc-thumb-img (서빙 경로: /shell/index.html):**
```css
.bc-thumb { width:96px; flex-shrink:0; align-self:flex-start; ... }
.bc-thumb-img { width:100%; height:auto; object-fit:contain; display:block; }
```
→ 높이 고정 없음 · `object-fit:contain` → 좌우 잘림 없음 ✓

스샷: `/tmp/r0-1207-u-shots/req2-4-outline.png`

### ⑤ 화면 바뀐 뒤 노란 박스 남음 0 (R057) ✓

**app.js `_sendClearSel()`:**
```javascript
function _sendClearSel(appId) {
  ref.iframe.contentWindow.postMessage({ type: 'sim:clear-sel' }, '*');
}
// onUi()에서 resolved screen id 변경 감지 → _sendClearSel() 호출
```

**bridge.js `sim:clear-sel` 핸들러:**
```javascript
// sim:clear-sel: 선택 목록 비우고 아웃라인 제거
```
→ 화면 전환 시 clear-sel 메시지 전송 → 노란 박스 제거 ✓  
스샷: `/tmp/r0-1207-u-shots/req2-6-clearsel.png`

### ⑥ WIB 시각 ✓

**renderer.js:**
```javascript
// M0-1207-O: UTC ISO → WIB(UTC+7) HH:MM 변환.
new Date(state.sendSentAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
```
→ `Asia/Jakarta` (UTC+7) 시간대 적용 ✓

### ⑦ 초기화 후 보내기 채널 도착 ✓

**Playwright 실행 결과:**
```
[보내기 전 버튼] 오케에게 보내기 (1)  ⌘O
[초기화 후 버튼] 오케에게 보내기 (1)  ⌘O
```

**실제 채널 도착 — `~/projects/curiocity-sim-channel/bubbles/`:**
```json
// BB-20261207-1538-5c4c.json
{
  "at": "2026-12-07T08:38:57.153Z",   // UTC → WIB 15:38 표시
  "app": "meros-pos-cd",
  "text": "리뷰 테스트 말풍선",
  "id": "BB-20261207-1538-5c4c"
}
```
→ 보내기 버튼 "오케에게 보내기 (1)" ✓ · bubbles/ 새 파일 저장 ✓ · WIB 시각 (15:38) ✓  
스샷: `/tmp/r0-1207-u-shots/req2-send-after.png`, `req2-after-reset.png`

---

## 3. △ 판단 — 초기화 후 손님 화면에 이전 주문 잔존

`resetPath()`는 iframe src를 새 타임스탬프로 재마운트하지만(app.js:782-784) Medusa draft order는 서버에 그대로 남으므로 CD iframe이 reload 시 `GET /customer-display/snapshots/active`에서 이전 주문 스냅샷을 받아 표시함 — 수정 위치는 POS앱 fresh-load 시 `draft order abandon` API 호출 또는 storeport에 reset endpoint 추가로 쉘 단독으로는 처리 불가, **"범위 밖" 판단 맞음.**

---

## 4. 판정 근거 요약

| 항목 | 결과 |
|------|------|
| 신규 테스트 3/3 | ✅ 직접 실행 통과 |
| 기존 셸 테스트 regression | ✅ 없음 (pre-existing 1건 동일) |
| Charter TOTAL (PR ≤ main) | ✅ 30 = 30 |
| CI (charter + dup-gate) | ✅ pass |
| 화면 이름 (URL 대신 이름) | ✅ 확인 |
| 가짜 OK isTrusted | ✅ 확인 |
| 선택 순간 스샷 | ✅ 확인 |
| 노란 박스 굵기 | ✅ 확인 |
| 썸네일 잘림 없음 | ✅ 확인 |
| 화면 전환 후 노란 박스 0 | ✅ 확인 |
| WIB 시각 | ✅ 확인 |
| 채널 도착 | ✅ 확인 |

**→ APPROVE**
