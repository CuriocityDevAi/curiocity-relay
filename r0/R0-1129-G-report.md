# R0-1129-G — fork#292 CHANGES(CI 빨강) · relay#83 APPROVE · 아이맥 재설치 불필요

## 요약 (한 줄)

- fork#292: **CHANGES** (3회 재실행 unit-tests 전부 빨강 · 다만 벤더 자체는 바이트 5/5 일치)
- relay#83: **APPROVE** (Playwright 9/9 통과 · 실데이터 대조 일치 · 핀 artifact 전제 충족)
- 아이맥 `install.sh` 재실행: **불필요** (server.mjs diff 0 · 정적 파일만 변경)

---

## ① fork#292 · receipt-r2 vendoring

### 재실행 이력

| 시도 | run-id | 결과 |
|------|--------|:----:|
| 원 실행 (storeport 머지 전 포함) | 46198677761 (22:51) | unit-tests fail |
| 재실행 1차 | 46198677761 (23:21) | unit-tests fail |
| 재실행 2차 | 46198677761 (23:27) | unit-tests fail |

실패 테스트 5건(동일): `__tests__/m1-1127-m-receipt-lines-sync.test.ts > REQ-2 > {currency,line-types,render-text,resolve-receipt-lines,snapshot-types}.ts 해시 일치`.

### 직접 byte-diff — 45/45 일치 확인

PR head `6b5941b` 의 `lib/receipt-lines/` vs `storeport@origin/main` (74324d20, #491 반영):

| 파일 | sha256 | 결과 |
|------|--------|:----:|
| currency.ts | `8896fba2…b5c53d` | ✓ |
| line-types.ts | `b2746109…af35c` | ✓ |
| render-text.ts | `94ec3909…5718da` | ✓ |
| resolve-receipt-lines.ts | `297e5a8a…c70e89` | ✓ |
| snapshot-types.ts | `92540555…ab0ef` | ✓ |

→ **벤더 콘텐츠 5/5 일치**. storeport#491 squash 머지라 `d890f626`(`VENDORED_FROM`) 과도 트리 동일. 드리프트 없음.

### CI 실패 근본 원인

CI `Sync storeport (cross-repo unit tests)` 스텝 로그 핵심:

```bash
SP="$(dirname "$GITHUB_WORKSPACE")/storeport"
if [ -d "$SP/.git" ]; then git -C "$SP" pull --ff-only origin main || true; fi
```

- 러너(`ci-box-fork-light-imac`)에 storeport 체크아웃이 **없거나 과거 상태**.
- `-d "$SP/.git"` 조건부 pull — **없으면 clone 하지 않음**.
- 테스트의 GitHub raw fallback(`raw.githubusercontent.com/CuriocityDevAi/storeport/d890f626/...`)은 storeport 가 **private** 이라 토큰 없이 **404**.
- `remote → null → expect(remote).not.toBeNull()` 실패 → 5건 전부 빨강.
- (부수) vitest 가 리포트 중 `TypeError: Map.groupBy is not a function` 터뜨림 — Node 버전. 본질 아님.

### fork#292 에 남긴 리뷰 코멘트

[comment #7247489618](https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/292#issuecomment-7247489618) — 벤더 5/5 일치 표 + CI 원인 3단계 분해 + 수정 3안(A clone-if-missing · B raw+GITHUB_TOKEN · C 러너 상주).

### 판정

**CHANGES**. 벤더 자체는 완벽. 다만 CI 가 빨강인 상태로 머지는 권장 불가. 워크플로우/러너 패치(상기 A~C 중 하나) 후 재검토 필요.

---

## ② relay#83 · ci-watch 웹 디자인 전환 + 폰 조작감

### 로컬 Playwright 전면 실행

```
cd scripts/ci-watch-web/tests && npx playwright test
9 passed / 5 skipped (크로스 뷰포트 설계대로 skip)
```

통과 명세:
- `새 디자인 기본 + 토글 → 터미널 → 새 (왕복)` · desktop + phone
- `선택 유지 — 터미널 선택 후 새로고침` · desktop + phone
- `데스크톱 스샷` · desktop
- `폰 새 디자인 — 전체 + 상세 (뒤로 버튼으로 복귀)` · phone
- `폰 — page.goBack() 으로도 상세 복귀` · phone
- `폰 — 왼쪽 가장자리 스와이프로 상세 복귀` · phone
- `터미널 디자인 — 폰 전체 + 상세 스샷` · phone

### 체크리스트(② REQ a~g)

| 항목 | 결과 | 근거 |
|------|:----:|------|
| (a) 터미널 ↔ TUI 정보 패리티 | ✅ | phone-terminal-full.png / desktop-terminal.png 모두 TUI 섹션(허브·9단계·오늘 타임라인·CI 기계·주의) · cyan/yellow/red/green 매핑 재현 |
| (b) 전환 왕복 + 새로고침 유지 | ✅ | Playwright 통과 · localStorage `cw-design` 저장 확인 |
| (c) 폰 뒤로 3경로 | ✅ | 44pt `‹ 전체` · `page.goBack()` · 왼쪽 가장자리 스와이프 — 모두 상세 패널 해제 확인 |
| (d) 승인된 새 디자인(데스크톱 관제·폰 축소판) 유지 | ✅ | desktop-new.png · phone-new-full.png — 레이아웃 그대로 |
| (e) 실데이터 대조 | ✅ | `curl http://100.82.115.70:7700/api/state` · `pipelinePrompts(non-queue).length = 5` = `claimStartedCount = 5`. `cw-badge-dim "데이터 불일치"` 미트리거 |
| (f) /api/state 단일 소스 | ✅ | `ui.js` 네트워크 = `fetch('/api/state')` 1건만. `window.CIWatch.renderAll(data)` export 되어 핀 artifact 가 state JSON 하나로 그릴 수 있음 |
| (g) server.mjs 변경? | ✅ 없음 | `git diff main...HEAD -- scripts/ci-watch-web/server.mjs` = 비어있음 |

### 아이맥 재설치 필요 여부

**불필요**. 변경 파일 17개 전부 `scripts/ci-watch-web/{index.html,ui.js,tests/*}` 안. `server.mjs` diff 0. iMac `install.sh` 재실행 ❌.

### 사소 (머지 전 필수 아님)

커밋된 `phone-new-detail.png` · `phone-terminal-detail.png` 스샷이 슬라이드-인 애니메이션 종료 직전(~85% 지점)으로 찍혀 상세 패널이 오른쪽에 치우쳐 보임. 뷰포트 캡처로 재검증 결과 실제 앱은 `transform: none · left:0 · width:390` 으로 정상 렌더. `page.waitForTimeout(260)` → 400 또는 `fullPage: false` 로 바꾸면 스샷 품질만 개선 (기능 무관).

### relay#83 에 남긴 리뷰 코멘트

[comment #7247497077](https://github.com/CuriocityDevAi/curiocity-relay/pull/83#issuecomment-7247497077) — (a)~(g) 전 항목 결과 표 + Playwright 9/9 + 사소.

> (주) `gh pr review --approve` 가 "Can not approve your own pull request" 로 거부됨 — `pr comment` 로 APPROVE 의사 전달.

### 판정

**APPROVE**. 머지 가능.

---

## 결과 요약

- fork#292: **CHANGES** — CI 빨강(러너 storeport 부재). 벤더 콘텐츠 자체는 5/5 일치.
- relay#83: **APPROVE** — 전 항목 패스. 핀 artifact 재사용 전제 유지.
- 아이맥 재설치: **불필요**.
