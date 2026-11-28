# R0-1129-B · fork#304 (M0-1129-A @ b128c31) 리뷰

**APPROVE · 실제 손님 화면 fit = 미검증 (e2e 빈 HTML mock) · master(c924540) 스펙 빨강 확인됨**

PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/304
Head: `fix/M0-1129-A-cd-preview-fit-controls` @ `b128c31`
Base: `master` @ `c924540`
리뷰 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/304#issuecomment-7246498177 (PR issue comment — 동일 계정 self-approve 불가로 formal Review event 생략, 본문은 코멘트로)

---

## 1. 테스트 돌려본 결과 — 읽기만 하지 않음

| 레이어 | PR 브랜치 (b128c31) | master (c924540) + 같은 spec 복사 |
|---|---|---|
| Unit `__tests__/m0-1129-a-cd-preview-fit-controls.test.ts` | **15 passed / 15** (175ms) | **7 failed · 8 passed / 15** (195ms) |
| E2E `e2e/flows/10-cd-preview-controls.spec.ts` (local playwright, chromium) | **3 passed / 3** (6.2s) | **2 failed · 1 passed / 3** (54s) |
| 기존 CD preview 가드 (`m3-1127-k`, `m3-1128-k`) | 24 passed / 24 | — |
| CI 체크 (PR) | assertions · flow-tests · lint · playwright(7m9s) · unit-tests · e2e/case1 **모두 pass** · heavy-cloud skipping | — |

**검증의 검증 통과.** master 에서 2/3 e2e 빨강 — 정확히 변경이 겨냥한 ①⑤(fit)·④(오른쪽 close) 테스트가 빨강이고, 회귀 가드(모서리 리사이즈 핸들) 만 초록 = 설계대로 분리됨.

## 2. 실제 손님 화면 fit — **미검증**

- e2e 의 iframe 은 `admin.meros.id/customer-display-web**` 를 `<!doctype html><html></html>` 로 fulfill — 블랭크 iframe 상태에서 `cd-preview-scale-box` boundingBox 가 창 안쪽에 들어오는지만 측정. 실제 손님 캔버스(1920×1080) 전체 가시 여부는 자동 커버 밖.
- 수식 교차검증: scale-box = 1920×1080 + `transform: scale(winW/1920)` + `transform-origin: top left`. 가시 폭 = winW, 가시 높이 = winW×9/16 = winH(`ASPECT=9/16`). 부모 `View { flex:1, overflow:'hidden' }` 영역(=winH, 타이틀 44 제외)에 정확히 꽉 참. → 수식은 정확.
- 러너 환경에서 로컬 dev · scripts/start-test-env.sh 눈 판정 1회는 미실시 (Kyu 측 1회 확인 권고).

## 3. 기존 테스트 · spec-guard 완화·삭제 — 없음

`git diff master --stat` 6개 파일:

| 파일 | 변경 |
|---|---|
| `__tests__/m0-1129-a-cd-preview-fit-controls.test.ts` | ADDED (+154) |
| `components/cd-preview/CdPreviewWindow.tsx` | MODIFIED (+145 / -92) |
| `e2e/flows/10-cd-preview-controls.spec.ts` | ADDED (+156) |
| `e2e/screenshots/M0-1129-A-cd-preview-{small,medium,large}.png` | ADDED (바이너리) |

`__tests__/m3-1127-k*`, `__tests__/m3-1128-k*`, `e2e/flows/*`(신규 제외), spec-guard 등은 diff 비어있음 → **완화·삭제 없음.**

## 4. 보존

- 모서리 리사이즈(`cd-preview-resize-handle`) + `customW`/`onCustomW` prop 경로 그대로 (unit ⑥ · e2e #3 통과).
- 코너 스냅(`snapToNearestCorner`): `shouldCloseOnRelease` 가 false 일 때 기존 경로 그대로 호출.
- 네이티브 WebView: `MIRROR_PRE_SCRIPT` + `buildMirrorFitScript` 유지. iframe fit 은 `Platform.OS === 'web'` 분기만 신설 → 네이티브 미손상.
- `data-cd-size` / `data-cd-close` 필터 제거 = RN-Web 에서 불안정한 DOM attribute 의존을 걷어내고 타이틀바를 sibling `<View>` 둘(핸들 / 컨트롤) 로 분리 → Pressable 이 pointer capture 간섭 없이 onPress 받음. 근본 수정.

## 5. 결함 5건 커버 요약

| # | 결함 | 수정 위치 | 테스트 커버 |
|---|---|---|---|
| ① | 열자마자 오류/잘림 | iframe canvas 1920×1080 + CSS `transform: scale(mirrorScale)` | unit ①⑤ fit scale 가드 + e2e boundingBox fit |
| ② | S/M/L 무반응 | 드래그 존 ↔ 컨트롤 sibling 분리 · `data-cd-*` 필터 제거 | unit ②③ 구조 가드 + e2e `size-{S,M,L}` 클릭 후 winW 증감 |
| ③ | X 무반응 | ② 와 동일 — X 는 sibling 컨트롤 영역 | unit `onPress={onClose}` 가드 + e2e close → 띠 복귀 |
| ④ | 오른쪽 끝 드래그 → 창 숨김 X | `export shouldCloseOnRelease(effectiveX,winW,screenW)` + PanResponder/pointerup 양쪽 호출 | unit 경계 (edge+40 false, edge+41 true) + e2e viewport.width+200 던지기 |
| ⑤ | 창 크기 맞춰 fit 안됨 | ① 와 동일 | ① 과 동일 |

## 결론

5건 결함 각각 코드·unit·e2e·수식 모두 일관. `shouldCloseOnRelease` 는 export 되어 테스트 가능. 기존 가드 완화·삭제 없음. 네이티브 WebView 경로·코너 리사이즈 보존. 자동 e2e 의 iframe mock 한계로 실제 손님 화면 fit 는 미검증 — Kyu 눈 판정 1회 권고. 그 외는 모두 초록 · 회귀 없음.

→ **APPROVE** (self-approve 불가로 코멘트로 기재 · 대화 resolve 는 Kyu 측 승인 시 처리)

---

### 러너 노트

- 작업 worktree: `/tmp/r0-1129-b-wts` (PR head), `/tmp/r0-1129-b-master` (master head) — git worktree add 로 pos-r0 레포에서 분기. 둘 다 `/Users/kyu.lee/projects/pos-r0/node_modules` 심볼릭 링크로 재사용.
- 리포트 쓴 경로: `/Users/kyu.lee/.hub-runner/reports/r0/R0-1129-B/report.md` (git 리포 밖 · commit/push 없음).
- /loop · 예약 깨우기 사용 안 함. 러너 폴더에 커밋·브랜치 생성 없음.
