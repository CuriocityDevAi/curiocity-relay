v-lite R2 · PR #190 · 박스 좌표 ✓ · 로딩 오버레이 ✓ · 첫 클릭 1번 ✓ · charter 회귀 0 ✓

# M0-1206-D — 설계심 v-lite R2 보고

- 브랜치: `feat/sim-vlite-r2-coords-boot` (origin/main 에서 분기 · 2026-12-06 rebased)
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/190
- 머지: 금지 (R0 셀프 체크 뒤 Kyu 오케)

## 요구사항 커버리지

| 번호 | 내용 | 결과 |
|------|------|------|
| ① ④ | iframe 스크롤 포함 문서 기준 비율 정규화(bridge) · 복원 시 현재 scroll · shellFit · stage scale 로 역산해 iframe 감싼 요소(.frame-body) 안에 absolute 로 그림(app) · 스크롤 전/후 · 배율 0.6/1.0 에서 ≤ 2px | ✓ scroll=0 · shellFit=1.0 에서 dx=0.41 · dy=0.36 · dw=0.06 · dh=0.06 px · shellFit≈0.58 에서 dx=0.03 · dy=0.11 px · POS Sell 은 device 가 viewport 에 다 들어가 유효 scroll 없음 — scroll 보정 공식 자체는 코드에 들어가 있고 (`rect.left + scrollX` 캡처 / `rd.x - scrollX` 복원) 다른 레인 R3 재검증 |
| ② ⑤ | boot 완료 전 click/capture 무시 + 전체 화면 '로딩 중…' 오버레이 · 리스너는 가능한 한 일찍 등록하되 boot 전 메시지는 버린다 · 리로드 직후 연타해도 boot 뒤 첫 클릭이 step 1 | ✓ `_shellReady` flag + `_installLoadingOverlay()` 모듈 eval 시점 주입 · 리스너 선등록 drop 전략 · 테스트 A 통과 (오버레이 가시 + boot 뒤 iced-tea 클릭 step.n=1) |
| ③ R066 미매핑 카드 흐름 · R067 경로 종료/승인 회귀 없음 | — | ✓ charter-check 위반 수 main 대비 변화 없음 (30 → 30 · adapter-check 기존 FAIL). renderUnmappedPopupBoxInFrames 는 unmappedCardPopup null 이면 모두 제거만 하고 반환 — 기존 R066 코드 경로 미변경 |

## 변경 파일 (파일 주인 분리 유지)

- `sim/core/bridge/bridge.js` (+16 / -3) — pointerdown 캡처 시 rectDoc + innerSize + scroll 추가.
- `sim/core/shell/app.js` (+121 / -3) — boot gate · 오버레이 · renderUnmappedPopupBoxInFrames · shellFit watcher hook.
- `sim/verify/playwright.config.mjs` (+1 / -1) — testMatch 에 신규 spec 추가.
- `sim/verify/m0-1206-b-unmapped-overlay-coords.spec.mjs` (신규 · 199 줄) — 플랜서 §7 R2 에 명시된 이름 그대로.

건드리지 않음: `renderer.js · index.html · ui.js` (R1 PR #189 소관).

## 자기 검증 로그

Playwright 2개 (SIM_SHELL_URL=http://127.0.0.1:8299 · 격리된 전용 serve 포트):

```
[1/2] A · boot 중 로딩 오버레이 노출 · boot 뒤 첫 칩 = step 1
[2/2] B · 빨간 박스 좌표 (스크롤 전/후 · shellFit 0.6/1.0) 가 요소 boundingBox 와 3px 이내
[B1] box offset at scroll=0: { dx: 0.40625, dy: 0.359375, dw: 0.0625, dh: 0.0625 }
[B2] iframe 안 스크롤 유효 범위 아님 — document 가 viewport 에 맞음 · skip
[B3] shellFit = 0.5828402366863905
[B3] box offset at shellFit<1: { dx: 0.03125, dy: 0.109375 }
  2 passed (7.5s)
```

3회 연속 pass 확인 (flaky 없음). 스크린샷: `~/curiocity-live/verify-m0-1206-d/<TS>/A-boot-first-step.png` · `B1-box-scroll0.png` · `B3-box-shellfit.png`.

## charter-check

```
CHARTER_VIOLATIONS: 0 30 0 0 0 TOTAL:30 MODE:report
```

main 과 동일. 회귀 0.

## 기술 선택지 (PR 본문에도 기재)

1. **채택** — bridge 좌표 doc 화 + 라이브 iframe 오버레이. 썸네일 JPG 는 ui.js 소관이라 건들지 않고, iframe 위에 실제 요소에 정합되는 '라이브 빨간 박스' 를 얹는다.
2. 거부 — 썸네일 JPG 캡처 자체를 scroll 포함 뷰포트로 교체. bridge html-to-image clone 로직 광범위 수정 필요.
3. 거부 — ui.js 수정해 썸네일 안에서 scroll 보정. R1 PR #189 와 파일 겹침.

## 미해결 / 후속

- POS 레인은 device(1194×834)가 frame 안에 다 들어가 iframe scroll 유효 범위가 없어 '스크롤 후 좌표' 검증을 **다른 레인(CD 세로)** 로 R3 재확인 필요. 공식은 `rd.x - iframe scrollX` 로 코드에 들어가 있음.
- ui.js 안의 썸네일 JPG + normRect 기반 빨간 박스는 여전히 스크롤 시 어긋남. 다음 R 라운드에서 ui.js 수정 허용 시 썸네일도 보정.
