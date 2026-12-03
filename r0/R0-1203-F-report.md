08a29290e APPROVE · 요구 줄 ✓ · 키 5종 ✓ · --once ✓

## 버그 원인 확인

`_reqsCursor` · `_reqsDetailOpen` · `_reqsFilterCat` 세 변수가 `if(_argv1)` 블록 안 `let`으로 선언되어, 모듈 최상위 `buildFinalLines()`에서 참조 시 `ReferenceError` 발생 → 기존 `catch { /* fail-safe */ }`가 조용히 삼켜 요구 줄 0건으로 보였던 원인 맞음.

## 수정 검증

- `scripts/tower.mjs` diff: 세 변수 모듈 최상위(L1584-1586)로 이동 확인.
- `catch(e)`: 오류 삼킴 → `\x1b[31m요구 (렌더 오류: <msg>)\x1b[0m` 한 줄 splice로 변경.
  - catch 범위가 `renderReqsSection` splice 만 감싸고 `renderLayout(data)` 는 try 밖 → 다른 구역 렌더 실패를 덮지 않음.

## 키 5종

`stdin.on('data')` 핸들러에서 직접 모듈 최상위 변수 참조 후 `buildFinalLines()` 재호출:
- `/`: `enterSearchMode()` (검색 모드)
- `f`/`F`: `_reqsFilterCat` 순환 → `buildFinalLines` 재렌더
- `d`/`D`: `_reqsDetailOpen` 토글 → `buildFinalLines` 재렌더
- `↑`(`\x1b[A`)/`↓`(`\x1b[B`): `_reqsCursor` 증감 → `buildFinalLines` 재렌더
- `Esc`(`\x1b`): `_reqsDetailOpen = false` → `buildFinalLines` 재렌더

`spinnerTickRender` / `exitSearchMode` / `tick` 세 경로도 모두 `buildFinalLines()` 경유 확인(L1562, L2270, L1955).

## --once 경로

```
[ci-watch:once] imports ok
─ 요구 (53건 · 미완 49 · 미발부 28 · 보류 4 · 🔴 10) ─
  R001 P0 🔴🔴  ...
  R002 P0 🔴🔴  ...
  ... (8줄 이상 출력)
```

요구 줄 정상 출력, 종료 정상.

## 테스트

```
node --test scripts/test/reqs-view-finallines.test.mjs scripts/test/reqs-view.test.mjs
# tests 45 · pass 45 · fail 0
```

4개 신규 케이스(T-BUILDFINALLINES-REQS×2, T-BUILDFINALLINES-CATCH×2) 포함 전체 45/45 통과.

## 결론

APPROVE — 버그 원인 정확, 수정 범위 최소, catch가 다른 구역을 덮지 않음, 테스트 전부 통과.
