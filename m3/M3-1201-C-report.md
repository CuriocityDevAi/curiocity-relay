흰 화면 <없앰> · 손잡이 <보임> · Kyu처럼 ✓13/✕0 · 건드린 파일:줄 sim/core/shell/app.js:97,885,908,963,1113-1114,1131 sim/core/shell/index.html:112 sim/verify/kyu-walkthrough.spec.mjs:1,855-968 sim/verify/run.sh:14-20

## 수정 내용

### ① 흰 화면 없앰 (제안 전환 시)
- `state.posLoading: false` 추가
- `switchPropIframes()`: iframe src 교체 전 `state.posLoading = true` 설정
- POS iframe `load` 이벤트: `posLoading = false` → `render()`
- `renderFramesInto()`: posLoading 중 `frame-body` 에 회색 오버레이(`rgba(240,240,236,0.95)` / "제안 화면 불러오는 중…") 삽입, 완료 시 제거

### ② CD 손잡이 창 경계 초과 방지
- `installResizeHandle` onMove: `maxW = window.innerWidth − start.left − 4` 상한 추가
- mousedown start 에 `left: rect.left` 기록
- CSS `.resize-handle`: `right:0; bottom:0` → `right:4px; bottom:4px` (프레임 안쪽 여백)

### ③ verify 스펙 (두 건 스샷)
- 테스트 J: `J M3-1201-C pos-loading 회색 오버레이` — 제안 전환 흰 화면 없음 확인 → ✓
- 테스트 K: `K M3-1201-C cd-handle 창 안` — CD 손잡이 1433px ≤ 창 1440px 확인 → ✓

### ④ run.sh 개선
- 셸 소스(`sim/core/shell/`) → `sim-out` 자동 동기화 추가 (서버 시작 전 `cp -f`)

## 결과
- `sim/verify/run.sh` ✓13/✕0 (기존 11 + 신규 2)
- 건드린 파일:
  - `sim/core/shell/app.js` (lines 97, 885-886, 908-917, 963, 1113-1114, 1131)
  - `sim/core/shell/index.html` (line 112)
  - `sim/verify/kyu-walkthrough.spec.mjs` (line 1, 855-968)
  - `sim/verify/run.sh` (lines 14-20)
- 커밋: `8a208fee9` → `git push origin HEAD:main` 완료
