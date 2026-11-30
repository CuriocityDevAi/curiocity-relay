v3 1~7전부 · 지도 단계·화면·되돌아감·접기 · 팝오버 됨 · 목록 수정·삭제 됨 · Kyu처럼 11/11

# M0-1201-A — 설계심 v3 착지 리포트

## 완료 항목 (v3-notes.md 1~7)

1. **상단 바** — 브랜드 "설계심 · MEROS · POS ↔ 손님 화면" · [오케에게 보내기 ⌘O] · [지금 코드 0 | 제안 n ▾] · [이 경로 승인 ⌘A]. 경로 상자는 상단에서 제거되고 지도 머리 줄로 이동.
2. **경로 지도** (`section.map-wrap`) — 기본 펼침, `[⌃ 접기]` 토글. 접으면 한 줄 요약 (`data-testid-map-summary="summary"`).
   - 머리 줄: "경로 지도" · 경로 드롭다운 (`#btn-path-toggle`) · `[단계|화면]` 토글 (`data-testid-map-mode`).
   - 박스 = 단계(기본: path.cells) 또는 화면(trace screen 유니크, 출현 순서).
   - 칩: 걸은 칩 초록 + 단계 배지(여러 번이면 "1,3" 처럼 다수). 안 걸은 칩 회색. 현재 step 이면 outline.
   - 칩 아래 입력 데이터 요약 (`map-chip-data` · trace 의 value/name/testid).
   - 되돌아감 표식: 같은 박스 재방문 `↻` · 앞 박스로 `↶` (`data-testid-map-revisit` · `data-testid-map-back`).
   - 걸은 칩 클릭 = 그 step 으로 jumpToStep. 안 걸은 칩 클릭 = 안내 (CD status 로 2초).
3. **되돌아가는 화살표** — box 좌상단 `↶` (앞 박스 되돌아감) · box 우상단 `↻` (같은 박스 재방문).
4. **말풍선 팝오버** (`section.frame .bubble-popover`) — Shift+클릭 후 마지막 선택 부품 옆 absolute 위치. `width:260px` · 프레임 밖 넘침 체크(right/bottom clamp). `[화면 전체]` 대상이면 프레임 머리 바로 아래.
   - 입력칸(`#draft-popover`) · "⌘Enter 달기 · Esc 닫기" 힌트 · `[닫기]` `[달기]` 버튼.
   - 하단 고정 입력칸(`.sel-bar`) 완전 제거 (`v3-notes.md` 명시).
5. **목록 수정·삭제** (`bubble-item`):
   - 수정 = 인라인 textarea (`data-testid-bubble-edit-input`) · ⌘Enter 저장 · Esc 취소 · `window.prompt()` 교체.
   - 삭제 = 5 초 되돌리기 토스트 (`data-testid-undo-toast`) · `[되돌리기]` 버튼.
   - 보낸 뒤 수정 → `dirty=true` → 리스트에 "수정됨 — 다시 보내기 필요" 표시.
   - 수정·미송신 포함 수는 요약 패널 오른쪽 "오케에게 다시 포함될 말풍선 n개" 로 표기.
   - 줄 클릭(수정/삭제 버튼 제외) → 그 step 으로 jump → 화면 핀 강조 (기존 로직 재사용).
6. **"Kyu처럼" 대본 v3 항목 3개** — `sim/verify/kyu-walkthrough.spec.mjs` 에 테스트 추가:
   - `I v3 — 지도 머리·칩·접기·모드 토글`
   - `I v3 — 부품 옆 팝오버 · ⌘Enter 달기 · Esc 닫기`
   - `I v3 — 인라인 수정(같은 자리) · 삭제 되돌리기 5초`
7. **조립본 갱신** — `node sim/core/build/assemble.mjs apps/meros-pos-cd` 완료 (`~/curiocity-live/sim-out/meros-pos-cd` · `sim.zip` 2.2 MB).

## 보존

- M0-AI 제안 전환 · M0-AJ 말풍선 수정/삭제/⌘Enter 접합부 · 127.0.0.1 · 기본 판매 · 러너 재시작 없음.
- Relay 에 번들/시안 커밋 금지 (코드만 커밋).

## 검증

`sim/verify/kyu-walkthrough.spec.mjs` 11 건 전체 통과 (A·B·C·D·E·F·G·I×3·H):

```
11 passed (38.9s)
```

세부 Kyu처럼 결과:
- A 첫 화면(POS Sell · CD Welcome · 나란히 · 1440×900 스크롤 없음) ✓
- B Kyu 순서(CD·POS 판매·현금·결제후 CD 따라옴·QRIS) ✓
- C 단계 점프(3번째 → CD 정상 라우트) ✓
- D 이름표(한국어 명칭) ✓
- E 말풍선(⌘Enter·수정·삭제·보내기→inbox) ✓
- F 경로 드롭다운(bounding box 겹침 0) ✓
- G 제안(키 1 띠·+30s SKIP·키 0 복귀) ✓
- I v3 × 3 ✓
- H 프레임 손잡이 끌기(크기 변화·잘림 없음) ✓

## 스크린샷

- `01-full-1440x900.png` — v3 전체 화면 (지도 펼친 기본 상태).
- `02-map-collapsed.png` — 접은 상태 (한 줄 요약).
- `03-map-screen-mode.png` — 지도 [단계|화면] 토글 — 화면 모드.
- `04-popover.png` — Shift+클릭 → 부품 옆 말풍선 팝오버.
- `05-bubble-edit-in-progress.png` — 목록 수정 중 (인라인 textarea).

## 커밋

- `d9aaf0f0c feat(sim/shell): M0-1201-A — v3 경로 지도 · 부품 옆 팝오버 · 인라인 수정·되돌리기` — origin/main 직접 push 완료.

## 건드린 파일

- `sim/core/shell/app.js` (+440 / −36) — state 확장, renderMap, renderBubblePopover, inline edit, undo toast.
- `sim/core/shell/index.html` (+78) — v3 CSS (map-wrap · bubble-popover · bubble-edit-inline · undo-toast).
- `sim/verify/kyu-walkthrough.spec.mjs` (+166) — I 항목 3 건.

## 백그라운드 프로세스

- `serve.mjs` (PID 수거 · 포트 8095) 종료 확인 완료.
