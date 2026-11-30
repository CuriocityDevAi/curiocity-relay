크기 손잡이 됨 · 화면 맞춤 됨 · 손님 화면 원인 같은 Chrome 프로필에 남아 있던 stale `cd_device_token` · `cd_snap_mock` 때문 (셸 부팅 때 SHELL_BOOT_VER 표식으로 자동 초기화) · Kyu 경로 E2E 7/7 (기존 4 + 신규 3)

# M0-1130-AG — 프레임 크기 조절 · 화면을 프레임에 맞춰 축소 · 손님 화면 시작

## 1 요지

Kyu 가 밤중에 돌려 본 설계심 (`http://127.0.0.1:8095/`) 에서 세 가지 증상:

1. **오른쪽 아래 모서리로 크기 조절 불가** — CSS `resize:both` 는 iframe 이 마우스를 먹어 동작하지 않음.
2. **POS 화면이 프레임보다 커서 잘림** — 1194×834 로 렌더하는데 프레임을 820×520 안에 가둠.
3. **손님 화면이 노란 시작 화면에서 멈춤 (Kyu 브라우저)** — Playwright 새 컨텍스트에서는 Welcome 이 떴으므로, Kyu 의 평소 Chrome 프로필에 남아 있던 pair 상태를 의심.

QRIS 가짜 서버 (2 번) 는 M3-1130-AB 가 처리.

## 2 원인 (확정)

### 2.a 크기 조절 (문제 1)

`.frame { resize:both }` 는 CSS 가 모서리 레이어를 그려 주지만, **iframe 이 부모보다 위에 깔려 있으면 pointer 를 iframe 이 가로채** 모서리 드래그가 안 된다 (WebKit/Chromium 공통). → **커스텀 손잡이 필요**.

### 2.b 화면 맞춤 (문제 3)

이전 셸은 `iframe { width:100%; height:100% }` 로 **프레임 크기만큼** 앱을 리플로우 시켰다. React 앱이 breakpoints 로 lite/full 을 바꾸면서 레이아웃이 깨졌다. 요구는 **"기기 원본 크기로 렌더 · 프레임에 맞춰 통째로 축소"** (다른 해상도는 프리셋으로).

### 2.c 손님 화면 (문제 4)

CD app 번들 (`_expo/static/js/web/__common-*.js`) 이 `localStorage.getItem('cd_device_token')` · `'cd_snap_mock'` 를 참조. Kyu 가 브라우저를 여러 번 열며 남긴 이 두 키 (유효하지 않은 pair 상태) 때문에 CD 가 Welcome/스플래시에서 pair 로 가거나 그 전 단계에 멈춘다. 셸과 CD iframe 은 **같은 origin (127.0.0.1:8095)** 이므로 셸의 `window.localStorage` = CD 의 `window.localStorage`. → **셸 부팅 때 버전 표식과 함께 알려진 키 초기화**로 해결.

## 3 고친 것 (요구 1·2·3·4·5 매핑)

### 3.1 커스텀 손잡이 (요구 1)

`sim/core/shell/index.html`
- `.frame { resize:both }` 제거 → `position:relative`.
- `.resize-handle { position:absolute; right:0; bottom:0; width:22px; height:22px; cursor:nwse-resize; z-index:5 }` 로 모서리 손잡이.
- `.frame.dragging .frame-stage iframe { pointer-events:none }` — 드래그 중엔 iframe 이 마우스를 먹지 않게.

`sim/core/shell/app.js`
- `installResizeHandle(appId, handle, section)` — `mousedown` 에서 시작 좌표 + 현재 frame 크기를 저장, window `mousemove` · `mouseup` 로 크기 갱신. 드래그 중 `section.classList.add('dragging')`.
- 키보드 접근성/테스트용: 손잡이에 `tabindex="0"` + `Space`/`Enter` 로 20×15 씩 확대.

### 3.2 scale 로 맞춤 (요구 2)

`sim/core/shell/index.html`
- `.frame-body { position:relative; overflow:hidden; background:#EFEFEB }`.
- `.frame-stage { position:absolute; left:0; top:0; transform-origin:top left }` — stage 는 device 원본 크기 (POS 1194×834, CD 820×1180) 로 layout, scale 축소.

`sim/core/shell/app.js`
- `state.device[app.id]` = sim.config apps[].size · `state.frame[app.id]` = 보이는 프레임 크기.
- `computeScale(appId) = min(frame.w / device.w, (frame.h - head) / device.h)` — 비율 유지, 잘림 없음.
- `applyFrameSize(appId)` 이 section 에 frame 크기, stage 에 device 크기 + `transform: scale(k)` 를 쏜다.
- 기기 프리셋 드롭다운 (`.frame-preset-sel`) — `sim.config apps[].presets` 를 바로 사용 (POS iPad Pro 11 · iPad 10.2 / CD iPad 세로 · 가로 · 태블릿 세로 1280).
- bridge 좌표는 **iframe 안에서 계산** 되므로 (`getBoundingClientRect` · `ev.clientX/Y` 둘 다 iframe 로컬) scale 과 무관하게 일관. 오버레이 핀도 iframe 안에 그려져서 scale 과 함께 축소.

### 3.3 손님 화면 시작 (요구 3)

`sim/core/shell/app.js`
- `SHELL_BOOT_VER = 'M0-1130-AG'` · `CD_RESET_KEYS = ['cd_device_token','cd_snap_mock']`.
- 모듈 최상단에서 `resetCdStartState()` — `__shell_boot_ver__` 가 다르면 두 키 비우고 새 버전 쓰기. `window.__shell_boot__` 로 결과 노출 (E2E 검증용).
- CD 가 Welcome 이전에 6 초 지나도 요소가 < 5 개면 `state.cdStatus` 에 사유 세팅 (`토큰 없음` · `렌더 안 됨` 등) 하고 프레임에 오버레이로 노출 (`.frame-status-overlay`). bridge `sim:ready` 가 오면 오버레이 해제.

### 3.4 Kyu 경로 E2E 추가 (요구 4)

`sim/core/shell/__tests__/shell.m0-1130-ag.e2e.spec.mjs` · `playwright.config.mjs` 의 testMatch 확장.

| 테스트 | 검증 | 결과 |
| --- | --- | --- |
| (a) 두 번 연속 열기 · CD Welcome 10 초 | `addInitScript` 로 stale 토큰 2 개 심기 → 1 회차: `window.__shell_boot__.reset=true` + `cleared ⊃ [cd_device_token]` · CD 요소 수 ≥ 5 · 10 초 후에도 유지. 2 회차: 같은 context 에서 다시 열어도 CD 요소 ≥ 5 · 10 초 유지. | pass (20.8 s) |
| (b) 손잡이 드래그 → 프레임 크기 변경 · POS 통째 가시 | 큰 쪽 드래그 → section width/height ≥ before + 50/40. stage ⊂ body (4 변 모두). 작은 쪽 드래그 → section width/height ≤ before − 80/50. stage ⊂ body 유지. | pass (1.0 s) |
| (c) stage 가 device 원본 크기로 렌더 | `state.device.pos = {w:1194,h:834}` · `state.device.cd = {w:820,h:1180}` · stage DOM offsetWidth/Height = device 값. | pass (0.5 s) |

### 3.5 조립본 갱신 (요구 5)

- 로컬: `node sim/core/build/assemble.mjs apps/meros-pos-cd` → `~/curiocity-live/sim-out/meros-pos-cd/` 갱신 (셸/바리지/서버 포함).
- 아티팩트: `~/curiocity-live/sim-artifact/meros-pos-cd/` 로 그대로 복사.
- `curl http://127.0.0.1:8095/shell/app.js` 가 9 회 "M0-1130-AG" 일치 (셸 서빙 중).

## 4 테스트 결과

```
sim/core/shell/__tests__/shell.e2e.spec.mjs  (기존)       4/4 pass
sim/core/shell/__tests__/shell.m0-1130-ag.e2e.spec.mjs    3/3 pass
```

누적 7/7 통과. 보존 요구 (M0-AF iframe 재사용 · 127.0.0.1 · 기본 판매 6/6 · Kyu 경로 E2E 기존 4/4 · relay 번들 커밋 금지 · 러너 재시작 금지) 유지.

## 5 스샷

- 프레임 작게: [`evidence/M0-1130-AG/ag-handle-pos-small.png`](evidence/M0-1130-AG/ag-handle-pos-small.png)
- 프레임 크게: [`evidence/M0-1130-AG/ag-handle-pos-large.png`](evidence/M0-1130-AG/ag-handle-pos-large.png)
- 1 회차 open CD Welcome: [`evidence/M0-1130-AG/ag-open1-cd-welcome.png`](evidence/M0-1130-AG/ag-open1-cd-welcome.png)
- 2 회차 open CD Welcome (같은 context): [`evidence/M0-1130-AG/ag-open2-cd-welcome.png`](evidence/M0-1130-AG/ag-open2-cd-welcome.png)

## 6 건드린 파일

- `sim/core/shell/app.js` (M) — state.device/frame 분리 · 손잡이 설치 · scale · 부팅 CD 초기화 · 상태 오버레이.
- `sim/core/shell/index.html` (M) — `.frame-stage` · `.resize-handle` · `.frame-status-overlay` · `.frame-preset-sel`.
- `sim/core/shell/__tests__/shell.m0-1130-ag.e2e.spec.mjs` (A) — 3 신규 테스트.
- `sim/core/shell/__tests__/playwright.config.mjs` (M) — testMatch 에 `.m0-1130-ag` 추가 · timeout 60 s.

## 7 보류

- 가짜 서버 QRIS (요구 2 번은 M3-1130-AB 가 담당). 이 PR 과 무관.
- 프리셋 드롭다운은 기본값이 첫 프리셋(POS iPad Pro 11 · CD iPad 세로). "선택되지 않은" 중립 라벨은 추후 (사용자 피드백 뒤에).
