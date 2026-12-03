commit 08a29290e · remote ✓ · 원인 _reqsCursor 등 let 블록 선언 → ReferenceError → catch 삼킴 · 42줄 R001 보임 ✓ · 52줄 ✓ · 테스트 4/4

## git remote -v (worktree 첫 명령)

```
origin  https://github.com/CuriocityDevAi/curiocity-relay.git (fetch)
origin  https://github.com/CuriocityDevAi/curiocity-relay.git (push)
```

## 원인 확정

`scripts/tower.mjs:2249-2251` 에서 `_reqsCursor`, `_reqsDetailOpen`, `_reqsFilterCat` 를
`if (_argv1 && ...) {` 블록(:2201) **안에서 `let`** 으로 선언.
모듈 최상위 함수 `buildFinalLines()` (:1926) 에서 이 변수들을 참조하면 블록 범위 밖이므로
`ReferenceError` 발생 → `try {} catch {}` 가 조용히 삼켜 「요구」 줄 0건.
`--once` 경로는 이 변수를 사용하지 않아 M2-1202-L 리뷰가 버그를 못 잡음.

## 변경 내용

### scripts/tower.mjs

| REQ | 내용 |
|-----|------|
| 1 | `_reqsCursor=-1`, `_reqsDetailOpen=false`, `_reqsFilterCat=null` → 모듈 최상위(1584~1586줄)로 이동, `if` 블록 내 `let` 선언 삭제 |
| 2 | `buildFinalLines()` 빈 `catch {}` → `catch (e) { lines.splice(1, 0, \`요구 (렌더 오류: ${e?.message}\`); }` |

### scripts/test/reqs-view-finallines.test.mjs (신규)

| 케이스 | 내용 |
|--------|------|
| T-BUILDFINALLINES-REQS | cursor=-1/detailOpen=false/filterCat=null 초기값으로 요구 줄 ≥1 (폭 112) |
| T-BUILDFINALLINES-REQS 폭 52줄 | termW=111 에서도 R035~R038 요구 줄 ≥1 |
| T-BUILDFINALLINES-CATCH | reqs=null 주입 → TypeError → 「요구 (렌더 오류: …)」 줄 표시 |
| T-BUILDFINALLINES-CATCH 위치 | 오류 줄이 lines[1](레이아웃 바로 뒤)에 삽입됨 |

## 테스트 결과

```
# tests 4 / pass 4 / fail 0  (reqs-view-finallines.test.mjs)
# tests 41 / pass 41 / fail 0  (reqs-view.test.mjs — 기존 회귀 없음)
```

## 실측 캡처 — 112×42

```
─ 요구 (43건 · 미완 41 · 미발부 21 · 보류 3 · 🔴 8) · 원장 2f2e09d · 1시간 전 ⚠ 원장 지연
     R001 P0 🔴🔴     설계심   자유 테스트 / 시나리오 테스트 두 …  12-01  실기  ⚠issued·no-queue
     R002 P0 🔴🔴     설계심   맵 색 4단계(무채·노랑·초록·빨강) +… 12-01  실기  ⚠issued·no-queue
     R003 P0 🔴🔴     설계심   안 가본 길 / 테스트한 길 구분 (⑧)   12-01  실기  ⚠issued·no-queue
     R013 P0 🔴🔴     설계심   ⑦ 하단 단계 기록 → 맵 통합 · 말풍… 12-01  실기  ⚠issued·no-queue
```

→ R001 보임 ✓

## 실측 캡처 — 111×52

```
─ 요구 (43건 · 미완 41 · 미발부 21 · 보류 3 · 🔴 8) · 원장 2f2e09d · 1시간 전 ⚠ 원장 지연
     R001 P0 🔴🔴     설계심   자유 테스트 / 시나리오 테스트 두 …  12-01  실기  ⚠issued·no-queue
     R002 P0 🔴🔴     설계심   맵 색 4단계(무채·노랑·초록·빨강) +… 12-01  실기  ⚠issued·no-queue
     R003 P0 🔴🔴     설계심   안 가본 길 / 테스트한 길 구분 (⑧)   12-01  실기  ⚠issued·no-queue
```

→ R001 보임 ✓
