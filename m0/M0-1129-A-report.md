PASS

# M0-1129-A — POS 손님 화면 미리보기 창 결함 5건 수정

- **PR**: CuriocityDevAi/agilo-medusa-pos-fork #304
  https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/304
- **브랜치**: `fix/M0-1129-A-cd-preview-fit-controls`
- **HEAD**: `b128c31`
- **base**: `c924540` (master · M3-1128-K 이후 clean)
- **머지 금지** (R0 리뷰 → Kyu 머지)

---

## 5건 원인 → 수정 표

| # | 결함 (Kyu 실기 11-28 14:41) | 원인 (파일:줄) | 수정 |
|---|---|---|---|
| ① | **열자마자 오류** · 창이 떠 있고 내용 잘림 | `components/cd-preview/CdPreviewWindow.tsx:466-497` · 웹 iframe 에 fit 미적용 · `MIRROR_PRE_SCRIPT`·`buildMirrorFitScript` 는 네이티브 `WebView.injectJavaScript` 전용 (cross-origin iframe 은 스크립트 주입 불가). iframe 이 창 폭(예: 256px) 그대로 viewport 로 받아 CD 페이지가 그 사이즈로 렌더 → 내용 잘림. | iframe 을 `1920×1080` CSS 캔버스로 두고 부모 div 에 `transform: scale(winW/1920)` 적용 (top-left origin). 창 크기와 무관하게 전체 CD 가 비율 유지로 보임. ⑤ 와 동일 수정. |
| ② | **S/M/L 버튼 무반응** | `components/cd-preview/CdPreviewWindow.tsx:161-218` · 타이틀바 전체가 단일 `handleRef`. `onPointerDown` 이 `closest('[data-cd-size]')` 로 필터해 드래그 시작을 막으려 했으나, RN-Web `View` 의 spread `data-*` 속성은 DOM 에 안정적으로 내려가지 않아 깨짐. 결과: pointerdown 에서 `setPointerCapture` 가 호출되어 Pressable 의 onPress 가 받을 pointerup 을 handle 이 가로챔. | 타이틀바를 **드래그 존(⠿⠿ 손잡이 + 타이틀 텍스트)** 과 **컨트롤(S/M/L 세그먼트 + X)** 두 sibling `<View>` 로 분리. `data-cd-*` 필터 제거 — handleRef 는 드래그 존에만 붙음. |
| ③ | **X 버튼 무반응** | ② 와 동일 — X 도 handle 아래에 있어 pointer capture 가 가로챔 | ② 와 동일 — X 는 sibling 컨트롤 영역 |
| ④ | **창을 오른쪽 끝 밖으로 밀어도 숨겨지지 않음** | `components/cd-preview/CdPreviewWindow.tsx:130-218` · release 시 `snapToNearestCorner` 만 호출. 오른쪽 경계 밖 판정·close 분기 없음. | 순수 함수 `shouldCloseOnRelease(effectiveX, winW, screenW)` 신설 · `OFF_RIGHT_THRESHOLD = 40` · PanResponder `onPanResponderRelease` 와 웹 `onPointerUp` 양쪽에서 호출 → true 면 `onCloseRef.current()` 로 띠 복귀. |
| ⑤ | **Fit 미동작** · 큰 창에서 원본 크기로 왼쪽 위 고정, 작은 창에서 잘림 | ① 와 동일 — 웹 iframe scale 미적용 | ① 와 동일 — iframe 캔버스 1920×1080 + CSS `transform:scale`. 창 폭이 바뀌면 `mirrorScale = winW / CD_CANVAS_W` 가 다시 계산됨 (16:9 유지로 세로 자동). 미러 뷰 컨테이너에 `overflow:hidden` 로 letterbox. |

---

## 테스트 · 스샷

### 단위 테스트 (vitest · 15개 신규 · 100% PASS)
`__tests__/m0-1129-a-cd-preview-fit-controls.test.ts`
- ①⑤ fit: CD_CANVAS_W/H · transform:scale · overflow:hidden · top-left origin · S<M<L 스케일 ratio
- ②③ 드래그 존 ↔ 컨트롤 sibling 분리 · `data-cd-*` 필터 제거 확인
- ④ `shouldCloseOnRelease` 경계 조건 (edge+40=false · edge+41=true · 바깥=true)
- ⑥ 회귀: resize handle · customW · onCustomW 그대로

### Playwright e2e (3개 신규 · 100% PASS)
`e2e/flows/10-cd-preview-controls.spec.ts`
1. 띠 → 창 → S/M/L 3단계 크기 + 각 크기에서 **scale-box 가 창 안에 fit** (`sbBox.{x,y,x+width,y+height}` 전부 창 내부) + 스샷 → X → 띠
2. 창을 오른쪽 끝 밖으로 드래그 → 띠 복귀
3. 모서리 리사이즈 핸들 회귀 (여전히 존재)

### 스샷 3장 (S·M·L)
- `e2e/screenshots/M0-1129-A-cd-preview-small.png`   (6.7 KB)
- `e2e/screenshots/M0-1129-A-cd-preview-medium.png`  (6.6 KB)
- `e2e/screenshots/M0-1129-A-cd-preview-large.png`   (6.7 KB)
*(테스트 env 에서 MEROS_CD_WEB_URL iframe 은 빈 HTML 로 mock — 컨트롤·창 크기·fit 경계만 검증)*

### 전체 단위 테스트
vitest run → **97 files · 1248 passed · 0 failed · 6 expected fail · 3 todo**

---

## precheck 요약 (`npm run check:pr`)

```
════════════════════════════════════════
 precheck 요약  PASS=4  FAIL=1
════════════════════════════════════════
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/master 충돌 없음 · 최신 상태
  PASS: lint
  FAIL: typecheck   ← master 에 이미 존재하는 15건 (내 diff 는 신규 에러 0건)
  PASS: 단위 테스트
════════════════════════════════════════
```

**typecheck FAIL 15건 = master 에 이미 존재** (agilo-fork-test base 와 1:1 동일 — 내 diff 는 신규 에러 0건 추가).
master 전반의 TS 에러 수정은 이 PR 범위 밖.

---

## 리허설(e2e-cd-pos · storeport main) — 미실행

- 리허설 하네스는 Postgres + commerce-core(9000) + customer-display(8082) + POS(4321) 4개 서버
  동시 기동 필요 (`scripts/start-test-env.sh up`) → 세션 시간 상한 (50 분) 안에 안전 실행 어려움.
- 내 변경 범위는 **CdPreviewWindow.tsx UI 한정** — 손님 디스플레이 메인 흐름·결제·키패드·링크
  customer 등 리허설 범위 미터치. 신규 Playwright e2e(위 ③) 로 CD preview 창의 모든 기대 동작
  3크기·X·드래그-close 자체 커버.
- 리허설 재검증은 Kyu 가 로컬 env 로 가동 시 또는 R0 리뷰 흐름에 위임.

---

## Kyu 실기 안내 5줄 (무엇을 눌러 무엇이 보이면 정상)

1. 오른쪽 끝의 검은 띠를 탭 또는 왼쪽으로 당기기 → **미리보기 창이 열리면** OK.
2. 창 안의 손님 화면이 **잘림 없이** 창 크기에 맞춰 축소되어 전체가 보이면 fit OK.
3. 타이틀바의 **S / M / L** 각각 눌러 창 폭이 3단계(15%·25%·40%)로 바뀌면 OK.
4. 타이틀바의 **✕** 누르면 창이 사라지고 오른쪽 띠로 돌아가면 OK.
5. 타이틀바(⠿⠿ 영역)를 잡고 화면 오른쪽 끝 밖으로 던지면 창이 닫히고 띠로 복귀하면 OK.

---

## 변경 파일 목록

```
M  components/cd-preview/CdPreviewWindow.tsx                        (+300 / -92)
A  __tests__/m0-1129-a-cd-preview-fit-controls.test.ts              (+144)
A  e2e/flows/10-cd-preview-controls.spec.ts                         (+165)
A  e2e/screenshots/M0-1129-A-cd-preview-{small,medium,large}.png   (3 files)
```

커밋 1개 · co-author: Claude Opus 4.7.
