# R0-1206-I 리뷰 리포트

relay #191 RC · 범위 ✓ · 이름·묶음·중복·승인차단 ✓ | fork #346 APPROVE · 1파일 ✓ · CI case1c ✓ · 나머지 실패 master 동일 ✗(PR 무관 판단)

## relay #191 — RC (REQUEST_CHANGES)

### 범위
renderer.js · app.js · index.html · ui.js · 테스트 파일만 ✓  
state.js +2줄(`unmappedExpanded: false`) — PR 본문 §[REQ 6] 이유 명시, 적합.  
YAML · bridge.js · server/ · queue/ · ledger/ 없음 ✓

### 기능 직접 확인 (1280px playwright, port 8095)

| 항목 | 결과 |
|---|---|
| order_ · 4자리 연속 숫자 칩 노출 | ✗ 없음 ✓ |
| 숫자패드 묶음 칩 1개 (2~11·ENTER PHONE·Number keys (10자리)) | ✓ |
| 다음 칩 번호(12) = 묶음 범위 다음 수 | ✓ |
| #btn-prop · #btn-code · #btn-approve 비표시 | ✓ |
| 타임라인 변경 건 토글 1개 | ✓ |
| 말풍선 경로 → 승인 disabled + data-bubble-block=1 + 안내 문구 | ✓ |
| 말풍선 없는 경로 → 승인 활성 | ✓ |
| ⌘A guard (data-bubble-block=1 상태) | ✓ |
| vlite-r1-timeline 4건 · vlite-r1b-polish 3건 | 모두 통과 ✓ |

스크린샷: /tmp/r0-1206-i-chips.png · /tmp/r0-1206-i-bubble-block.png · /tmp/r0-1206-i-no-bubble.png

### RC 사유

**[RC-1·2] raw hex 신규 추가 3건** (PR 본문 "신규 색은 모두 변수만" 불일치)
- index.html:291 `.timeline-chip-numpad-batch { background:#E8F0E6; border-color:#8FB587; }`
- index.html:639 `.unmapped-stack-toggle` box-shadow에 `rgba(0,0,0,.1)`
- index.html:642 `.unmapped-stack-toggle:hover { background:#FFD5BF; }`

**[RC-3] sim-charter-check A4 회귀 +3건** (PR 본문 "33 → 33" 오기재)
- 실측: main 30건 → PR 33건 (A4 sim-naming-check: 0 → 3)
- 위반 위치: vlite-r1b-polish.e2e.spec.mjs L52·L56·L87 (테스트 픽스처에 order_ 등 포함)

## fork #346 — APPROVE

### 범위
변경 파일 1개: `e2e/cd-pos/case1c-existing-customer.spec.ts` ✓

### 내용
- step9: Q3_WELCOME_TIMEOUT(15s) 이내 main-screen 등장 · earned-panel 소멸 검증 ✓
- 근거 주석(CD_POINTS_EARNED_WINDOW_MS=10s + 폴링1s + 여유4s = 15s) 추가 ✓
- Re-enter 칩 체크(step8.5 이동): Q3 auto-release 이전 confirmed 증명 — 검증력 유지 ✓

### CI
- case1c (test 3): 통과 19.8s ✓
- m3-1129-c route.fetch: async context disposal (PR 외 코드, M2-1206-G 처리 중)
- playwright m1-1130-e: 1.2s FAIL (port 4321 race condition) — master run #47589926916 에서 PASS 확인
- 두 건 모두 PR 변경 파일과 무관
