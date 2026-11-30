진행 숫자 원인: collectData()가 readAllJson()(파일시스템)로 읽은 allJson을 buildExtendedView에 전달하지 않아 내부 readAllJsonGit()이 git push 전 stale 데이터를 읽어 불일치 발생 · v1.31 · 테스트 4/4 · Kyu 손작업 불필요(서버 자동 재시작)

## 원인

`collectData()`가 `readAllJson()`(로컬 파일시스템 — `~/.hub-runner/status-wt/all.json`)으로 최신 allJson을 읽은 뒤, `buildExtendedView({repoRoot})`에 그 값을 전달하지 않았음.

`buildExtendedView` 내부에서 `readAllJsonGit(repoRoot)` → `git show runner-status:all.json`을 재호출하는데, 허브 작업 직후(git push 전) 로컬 파일은 최신 `hubs.m0.current='M0-1130-AC'`를 갖지만 git 오브젝트는 아직 null — 카드 미생성 → `pipelinePrompts` 누락.

결과:
- `d.allJson.hubs` → 로컬 파일 → 허브 카드 "작업 중" 표시 ✓
- `pipelinePrompts` → git stale → M0-AC·M2-Z 미포함 → "진행 1"

## 수정

`scripts/ci-watch.mjs` `collectData()` 내 `buildExtendedView` 호출에 `allJson` 직접 전달:

```js
// v1.31: allJson 을 직접 전달 — git 재읽기 stale 불일치 방지
const extView = buildExtendedView({
  repoRoot: REPO_ROOT,
  now: new Date(),
  skipFetch: true,
  skipGh: true,
  allJson,              // ← 추가
});
```

## 테스트

`scripts/test/ci-watch-w131.test.mjs` — 4개 모두 pass:
- `F131-inprog-no-pr`: started 2건(PR 없음) → buildExtendedView inProgress 포함
- `F131-render-3`: pipelinePrompts 3건(hub×2+pr×1) → ●진행 3 · 진행구역 3줄 · 허브큐 2줄 작업 중
- `F131-web-eq-term`: pipelinePrompts.length = 터미널 ●진행 N (동일 출처)
- `F131-w126-preserved`: v1.26 보존 회귀 방지

기존 v1.26 테스트 (ci-watch-w126.test.mjs) 5/5 pass.

## 웹 화면 검증

Playwright 미실행 — 미검증. 서버 자동 재시작(gitRefresh 30초 주기, scripts/ci-watch.mjs 변경 감지 시 launchctl kickstart) 후 화면 직접 확인 필요.

## Kyu 손작업

불필요 — 서버는 `scripts/ci-watch.mjs` 변경을 감지해 자동 재시작.

## 커밋

`47ada5307` — fix(ci-watch): v1.31 — 진행 숫자 불일치 수정(allJson 단일 출처)
