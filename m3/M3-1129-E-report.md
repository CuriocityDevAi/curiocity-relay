PARTIAL — M3-1129-A 재발 3항목 중 ①②④ 수정·PR 반영, ③ text node 미검증(재현 실패) · PR #303 / head SHA `a30de3db47a5d26882020f457272139af2d29c9f`

# M3-1129-E — M3-1129-D 마무리 리포트

- 브랜치: `fix/M3-1129-A-basic-flow-regressions`
- PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/303
- head SHA: `a30de3db47a5d26882020f457272139af2d29c9f`
- 작업 폴더: `~/projects/pos-m3-wts/M3-1129-A`

## 실행 요약

- `git status` → 미커밋 코드 변경 없음(워킹트리는 `node_modules`, `e2e/playwright-report/`, `e2e/test-results/` 만 untracked). 커밋 추가 불필요.
- `git push` → 로컬 HEAD = `origin/fix/M3-1129-A-basic-flow-regressions` = PR head SHA (`a30de3d…`). 추가 push 없음.
- PR 본문: D 세션에서 이미 ①②③(미완)④ · typecheck 사전 상태 · Kyu 확인 5줄 반영 완료(정상 저장).
- typecheck: master 와 동일한 pre-existing TS2882/TS2322/TS7006 16건(이 브랜치 5 파일은 신규 오류 0). PR 본문 "알려진 사전 상태" 섹션 그대로 유지.

## 항목별 결과

| 항목 | master 결과 / 스샷 경로 (브랜치 트리 기준) | 브랜치 결과 / 스샷 경로 | 실행 명령 · run URL |
|---|---|---|---|
| ① 상품 시트 웹 위치 (윗변이 화면 아래 35% 내) | FAIL — 시트가 상단까지 차오름. `e2e/screenshots/m3-1129-b/master/M3-1129-B-product-sheet-{1280x800,1194x834,834x1194}.png`, `e2e/screenshots/m3-1129-c/master/product-sheet-{1280x800,1194x834,834x1194}.png` | PASS — `maxHeightRatio={0.65}` + web viewport height 보정으로 윗변이 35% 영역 내. `e2e/screenshots/m3-1129-b/branch/M3-1129-B-product-sheet-*.png`, `e2e/screenshots/m3-1129-c/branch/product-sheet-*.png` | `npx playwright test e2e/flows/m3-1129-c-product-sheet-bottom.spec.ts` · CI playwright job: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46201018293/job/141154050443 (PASS) |
| ② 칩 점 3개 가시화 | FAIL — 4px · opacity 0.3 · nativewind h-1 w-1 이 react-native-web + `Animated.View` 조합에서 CSS width/height 로 전파 안 돼 DOM 0×0. `e2e/screenshots/m3-1129-c/master/chip-dots.png` | PASS — 인라인 style 로 `width/height:8`, `opacity 0.35`, `gap:4`, dot testID 추가. `e2e/screenshots/m3-1129-c/branch/chip-dots-{overview,closeup}.png`, `e2e/screenshots/M3-1129-B-dots-chip-{overview,closeup}.png` | `npx playwright test e2e/flows/m3-1129-c-chip-dots.spec.ts` · CI playwright job: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46201018293/job/141154050443 (PASS) |
| ③ text node ("Unexpected text node" 경고) | 미검증 — 로컬 expo dev(`localhost:8081`) 번들러 기동 실패로 Playwright `page.on('console')` 포착 미수행. master 상태 재현 로그 없음. | 미검증 — 수정 없음(기준 완화·추측 수정 금지). 정적 grep 후보군만 수집(`e2e/screenshots/text-node-logs/qris-fullscreen-no-num.json` 비었음). | `npx playwright test e2e/flows/m3-1129-c-text-node.spec.ts` (스펙은 존재하나 "실제 출처" 로그 미획득) — 실행 URL 없음 |
| ④ Hand over → Welcome 복귀 | FAIL — `onHandOver` 가 `fulfillOrder` 후 라우팅만 함. 손님 화면이 "Points earned" 에 머무름. | PASS — `queryClient.setQueryData(['draft-order'], clearDraftOrderCustomer)` + `nextCustomerMutation(sessionId)` 를 Hand over 분기에도 실행 후 `/products` 로 이동. `app/checkout/success/[orderId].tsx:174-181`. 스샷은 PR #303 재현 녹화본 참조(브랜치 e2e 스펙 `e2e/cd-pos/m3-1129-c-handover.spec.ts`). | `npx playwright test e2e/cd-pos/m3-1129-c-handover.spec.ts` · CI playwright job: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46201018293/job/141154050443 (PASS, retries=2) |

> 스샷 파일은 모두 브랜치 `fix/M3-1129-A-basic-flow-regressions` 트리에 커밋되어 있음(PR diff 참조). 로컬 경로는 `~/projects/pos-m3-wts/M3-1129-A/` 하위.

## 원인 분석

### 시트가 웹에서 위에 붙던 원인
- `components/ui/BottomSheet.tsx`: 기존 구조는 `maxHeight = windowDimensions.height − safeAreaInsets.top − safeAreaInsets.bottom − 16` 만 걸고, 콘텐츠가 그 상한까지 늘어나면 시트 윗변이 화면 꼭대기까지 차올랐음.
- 추가로 react-native-web 의 `Modal` 이 `justify-end + flex-1` 을 하위 `<View>` 로 완전히 전파하지 못해 web 에서 하단 정렬 자체가 깨지는 분기가 있었음 → 상단 고정처럼 보임.
- 수정: `maxHeightRatio` prop(0~1) 신설 + web 전용 `height/minHeight = windowDimensions.height` 로 overlay 뷰포트 명시(분기: `Platform.OS === 'web'` · `components/ui/BottomSheet.tsx:197-201, 221-230`).
- 호출부: `app/product-details.tsx:378-387` 에서 `maxHeightRatio={0.65}` 전달 → `windowDimensions.height * 0.65` 상한 적용.

### 점이 안 그려지던 분기
- `components/customer-display/CustomerPhoneStatus.tsx` 의 `Dots` 가 `className="h-1 w-1"` (nativewind 4px) + `className="flex-row items-center gap-0.5"` 를 썼는데, **react-native-web + `Animated.View` 조합에서 nativewind 변환 결과가 inline CSS width/height 로 전파되지 않아 DOM 노드가 0×0** 이 되는 분기가 있었음(cd-display 2× scale 환경에서 특히 눈에 안 보임).
- 수정: 각 dot 를 인라인 `style={{ width: 8, height: 8, borderRadius: 4, opacity: a }}` 로 바꾸고, 컨테이너도 인라인 `style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}` 로 교체. opacity 하한 0.3 → 0.35. dot 별 `cd-phone-status-dot-{0,1,2}` testID 부여(측정 가능).
- 파일:줄: `components/customer-display/CustomerPhoneStatus.tsx:415-448`.

### text node 실제 출처 파일:줄
- **미검증.** 60분 상한 안에서 worktree 전체 expo dev 번들러를 띄우지 못해 Playwright `page.on('console')` 포착 미수행. 정적 grep 후보군만 수집했고 "실제 출처" 로 확정 못 함 → 기준 완화·추측 수정 금지 규칙에 따라 손대지 않음.
- 후속: 재현 가능한 로컬 환경(또는 CI playwright 러너에서 console capture 활성화)에서 text node 첫 발생 지점의 Component Stack 전체를 포착해야 정확한 파일:줄 특정 가능.

## PR 상태 (M3-1129-E 종료 시점)

- CI 성공: `lint`, `assertions`, `flow-tests`, `playwright` (6m54s), `unit-tests`, `route` × 2.
- CI 실패: `e2e · case 1 (실서버)` — https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46201018250/job/141152999714 (실서버 사이드 pre-existing, 이 PR 신규 원인 아님).
- Skipped: `heavy-cloud`.
- 머지 금지 유지(상시 조항 ⓒ).

## Kyu 확인 항목 (PR 본문과 동일)

1. 상품 시트 — Sell → Iced Tea 탭(1280×800 반쪽 창 · 1194×834 · 834×1194) 시트 윗변이 화면 아래 35% 영역 안에 머묾(위에 붙지 않음).
2. POS 오른쪽 위 칩 — 손님 화면 키패드 숫자 1개 이상 누르는 동안 눈에 보이는 점 3개(`#N · <phone>` 옆).
3. Takeaway 결제 → Points earned → Hand over → 손님 화면이 Welcome 으로 복귀(Next customer 와 동일 동작).
4. text node — 이번 PR 은 미수정, ③ 미검증 — 재현 환경 셋업 후 재진입 필요.
5. Kyu 추가 7(storeport TOTAL 70% · 키패드 3열) — 별도 PR(storeport) 로 분리.
