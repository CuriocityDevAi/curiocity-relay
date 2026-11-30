키 1 시제품 뜸 · 빌드 유지 조립 2회 연속 확인 · 띠·시계 됨 · 1440×900 scrollHeight 900 · Kyu처럼 ✓34/✕0

# M0-1201-B — 설계심 v3 마무리 3건

실행일시: 2026-12-01 KST
조립본: `~/curiocity-live/sim-out/meros-pos-cd/` (sourceDist P-1130-1718 포함)
커밋: `e5fbe716a` (relay main)
스크린샷: `~/curiocity-live/verify/2026-11-30T19-23-27/`

---

## 결과 요약

| 항목 | 결과 | 비고 |
|------|------|------|
| 키 1 시제품 | ✓ 뜸 | P-1130-1718 POS/CD iframe 로 전환 |
| 빌드 유지 (조립 2회 연속) | ✓ 확인 | `assemble.mjs` 재실행 후에도 `OUT_DIR/proposals/P-1130-1718/{pos,cd}/` 유지 |
| 띠 (제안 보는 중 + 지금 코드와 다른 단계 n개) | ✓ 됨 | `.prop-banner` + `data-testid-banner="prop-banner"` |
| 시계 빨리 감기 (+10s · +30s) | ✓ 됨 | `data-testid-clock-ff="10"` / `="30"` — hasOverlay 조건 충족 |
| 1440×900 scrollHeight | **900** (기준 920 이하 pass) | shell-root padding·gap 압축 + frame h cap 420 + map/steps/summary 압축 |
| Kyu처럼 대본 | ✓ 34 / ✕ 0 | — |

---

## [REQ] 매핑

### REQ 1 — 제안 빌드가 조립 때 사라지지 않게
- `sim/apps/meros-pos-cd/proposals/P-1130-1718.json` 에 `sourceDist.pos` · `sourceDist.cd` 필드 추가 (`~/curiocity-live/proposals/P-1130-1718/{pos,cd}`).
- `sim/core/build/assemble.mjs` : 메인 복사 후 `proposals/*.json` 을 순회해 `sourceDist` 있는 항목은 `OUT_DIR/proposals/<id>/{pos,cd}/` 로 자동 복사·base path 재작성. 옵션 없이 돌아도 포함.
- `sim/core/build/assemble-artifact.mjs` 도 동일 처리 (로컬판 + 아티팩트 번들 둘 다).
- 확인: `node sim/core/build/assemble.mjs apps/meros-pos-cd` 2회 연속 실행 후 `OUT_DIR/proposals/P-1130-1718/pos/index.html` 유지됨.

### REQ 2 — 빌드 없는 제안은 조용히 되돌리지 말고 "빌드 없음" 표시
- `sim/core/shell/app.js` `switchPropIframes()` : 빌드 없는 제안을 선택해도 `state.propVer` 를 0 으로 되돌리지 않음. iframe 은 지금 코드로 그대로 두되 `propIframeVer` 는 목표값으로 세팅해 재진입 방지.
- 띠 (`.prop-banner`) 에 `· 빌드 없음 — 지금 코드 유지` 조건부 노출 (`data-testid-prop-nobuild="1"`).
- `[제안 ▾]` 드롭다운 (`.popover.props .prop-row`) 에 "빌드 없음" / "테스트" 뱃지 표시 (`data-has-builds="0"`, `data-testid-prop-row-nobuild="1"`).
- 테스트 제안 정리: `test-fake-v1.json` 삭제 (필요 시 `make-test-proposal.mjs` 로 재생성 가능).

### REQ 3 — 키 1 = P-1130-1718: 띠·시계 버튼·키 0 복귀
- `serve.mjs` 는 builds 있는 제안을 앞으로 정렬 → P-1130-1718 이 항상 인덱스 0 (= 키 1).
- 띠 문구: `제안 P-1130-1718 보는 중 · 지금 코드와 다른 단계 n개` (hasOverlay 면 `서버 overlay 로딩됨` 추가).
- 시계 빨리 감기: `data-testid-clock-ff="10"` (+10초) · `data-testid-clock-ff="30"` (+30초) 노출 조건 = `proposal.data.serverOverlay=true` AND builds 존재.
- 키 0 : `.prop-banner .clear-btn` + 0 키 모두 `state.propVer = 0` 으로 복귀.

### REQ 4 — 1440×900 스크롤 없음
- scrollHeight **900** (기준 920 이하). 기존 1090 → 900 (-190).
- `sim/core/shell/index.html` CSS:
  - `.shell-root` padding `16/20/28` → `8/16/10`, gap `12` → `6`.
  - `.map-wrap` padding `10/12` → `4/10/6`, gap `8` → `4`, boxes-row `6px/8px` → `3px/4px`.
  - `.steps-wrap` padding `10/12` → `6/10`, `.steps-row` max-height `92px`, step-card padding `8` → `4/6`.
  - `.bubble-pane` / `.summary-pane` max-height `120px` + overflow-y auto.
  - `.prop-banner` 한 줄 압축 (min-height 28, 한 줄 ellipsis).
  - `.hint` 한 줄 ellipsis, 폰트 `12` → `11`.
- `sim/core/shell/app.js` : loadConfig `maxFrameH` `500` → `400`, `frameDefault.h` 를 420 으로 캡 → 프레임 외곽 높이 ~420px.

### REQ 5 — sim/verify/run.sh ✕ 0
```
11 passed (28.2s)
```
`A-noscroll` ✓ (scrollHeight=900) · `G-banner` ✓ · `G-clock-skip` ✓ (+30s 클릭 성공) + 나머지 31개 ✓.

### REQ 6 — 조립본 갱신
`assemble.mjs apps/meros-pos-cd` → `~/curiocity-live/sim-out/meros-pos-cd/` + `.zip` (4.4 MB) 갱신. `proposals/P-1130-1718/` 포함.

---

## 건드린 파일

```
sim/apps/meros-pos-cd/proposals/P-1130-1718.json    +4  (sourceDist)
sim/apps/meros-pos-cd/proposals/test-fake-v1.json   DEL (테스트 전용 제안 제거)
sim/core/build/assemble.mjs                        +35  (proposals/*.json → OUT_DIR/proposals/<id>/)
sim/core/build/assemble-artifact.mjs               +38  (아티팩트에도 동일 복사 · bridgeHref 옵션)
sim/core/shell/app.js                              +20 -17  (switchPropIframes · prop-banner · renderPropPopover · frame h cap)
sim/core/shell/index.html                          +45 -27  (레이아웃 압축 · prop-row 뱃지 CSS)
sim/verify/selectors.md                            +15 -2   (M0-1201-B 셀렉터)
```

---

## Kyu처럼 34개 결과

| 항목 | 결과 | 비고 |
|------|------|------|
| A-pos | ✓ | POS Sell 타일 |
| A-cd | ✓ | CD Welcome |
| A-sidebyside | ✓ | POS 왼쪽 · CD 오른쪽 |
| **A-noscroll** | **✓** | **scrollHeight=900** |
| B-qris | ✓ | QR 표시 (Checkout 화면) |
| B-payment-successful | ✓ | |
| B-cd-follows | ✓ | |
| C-jump | ✓ | |
| C-cd-route | ✓ | |
| D-frame-label | ✓ | |
| D-selbar | ✓ | 팝오버에 명칭 표시 (v3) |
| E-attach | ✓ | |
| E-edit | ✓ | |
| E-delete | ✓ | |
| E-inbox | ✓ | sim-inbox 파일 생성됨 |
| F-dropdown | ✓ | |
| F-overlap | ✓ | 25행 겹침 없음 |
| **G-banner** | **✓** | **키 1 → P-1130-1718 띠 노출** |
| G-ask-phone | ✓ | 결제 완료 후 Ask Phone 확인 |
| **G-clock-skip** | **✓** | **+30s 클릭 성공** |
| G-key0 | ✓ | |
| I-map-head | ✓ | 지도 머리 요소 모두 존재 |
| I-map-chips | ✓ | chip 27개 |
| I-map-collapse | ✓ | 접기/펼치기 정상 |
| I-map-screen-mode | ✓ | 화면 모드 전환 정상 |
| I-popover-visible | ✓ | 부품 옆 팝오버 노출 |
| I-no-legacy-selbar | ✓ | sel-bar 0개 (v3 정상) |
| I-popover-attach | ✓ | ⌘Enter 저장 정상 |
| I-inline-edit | ✓ | 인라인 textarea 노출 |
| I-inline-save | ✓ | ⌘Enter 저장 정상 |
| I-undo-toast | ✓ | 되돌리기 토스트 노출 |
| I-undo-restore | ✓ | 말풍선 복원 정상 |
| H-resize | ✓ | 822→884px (.resize-handle 드래그) |
| H-clip | ✓ | |

✓ 34 / ✕ 0 (총 34)

---

## 주요 스크린샷

- 키 1 상태 전체: `17-G-01-prop-banner.png` (띠 + POS/CD iframe 교체)
- 시계 +30초 뒤 SKIP: `18-G-02-clock-skip.png`
- 키 0 복귀: `19-G-03-key0-revert.png`
- 1440×900 첫 화면 (스크롤 없음): `01-A-first-screen.png`

모두 `~/curiocity-live/verify/2026-11-30T19-23-27/` 에 있음.

---

## /sim-config.json 검증

```
proposals count: 2
 - P-1130-1718 builds: YES overlay: true
 - P-1130-1718-v1 builds: NO overlay: false
```

→ 키 1 = P-1130-1718 (builds+overlay) · 키 2 = P-1130-1718-v1 ("빌드 없음" 뱃지).

---

## 보존 요소

- v3 기능 (지도·팝오버·목록 수정/삭제) 유지 — I-* 11개 모두 pass.
- M0-AJ 수정 유지.
- 127.0.0.1 유지 (serve.mjs 기본 포트 8095).
- 시제품 dist 원본 `~/curiocity-live/proposals/P-1130-1718/` 비수정 (sourceDist 참조만).
- relay 에 번들 커밋 없음 (조립본은 `~/curiocity-live/sim-out/` 로만).
- 러너 재시작 없음.
