M3-1207-L · PR #221 · claim 폴백 ✓ · 잔존 표시 ✓ · 진행 숫자 일치 ✓ · f·검색 회귀 0 ✓ · 테스트 9/9

## 작업 요약

**PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/221
**브랜치**: `fix/tower-hubqueue-claims`
**커밋**: `271573d74`

## 근본 원인

허브 큐 줄이 `all.json hubs.<hub>.current` 하나만 보고 렌더했기 때문. 러너 크래시(오늘 13:46 UTC `TypeError: Assignment to constant variable`) 후 재기동하면 이 값이 null로 초기화 → 작업 중인 허브가 모두 `—`(idle)로 표시됨.

## 수정 파일

- `scripts/tower.mjs`: `loadStartedClaimsPerHub()` 함수 추가 · `collectData()` `hubClaimFallback` 반환 · `--once` 허브 큐 섹션 추가
- `scripts/watch/ci-watch-render.mjs`: `renderLayout()` `hubClaimFallback` 파라미터 · hub else 브랜치에 claim 폴백 렌더 로직
- `scripts/test/ci-watch-hubqueue-claim.test.mjs`: 신규 테스트 9건

## REQ 체크리스트

| REQ | 내용 | 결과 |
|-----|------|------|
| 1 | current 없으면 started claim 최신 1건으로 폴백 · `(claim)` 흐린 태그 | ✓ |
| 2 | 여러 started claim → 최신 1건 + `+N` | ✓ |
| 3 | 잔존 claim (리포트 착지 · started) → 노랑 "리포트 착지 · claim 미정리" · 진행 미산입 | ✓ |
| 4 | `●진행 N` 출처 = `pipelinePrompts.length` (buildExtendedView, v1.31부터 started claim 포함) · 허브 줄도 같은 claim 출처 → 일치 | ✓ |
| 5 | f(실기 대기만): `tower.mjs:3096` 에서 `_reqsFilterWaiting` 만 토글 · `renderLayout`에 미전달 → 허브 큐 섹션 완전 독립 · 회귀 없음 | ✓ |
| 6 | 테스트: current 있음 / current null+started claim / 잔존 claim / 둘 다 없음 · 폭 112/130 | 9/9 |
| 7 | `--once` 실측 캡처 첨부 (아래) | ✓ |

## `--once` 실측 (all.json current null · claim started 조건, 2026-12-07 21:07 WIB)

```
─ 허브 큐 (claim 폴백 실측)
  m0  M0-1207-S  23분 +19 (claim)
  m1  M1-1207-K  23분 +17 (claim)
  m2  M2-1207-M  23분 +17 (claim)
  m3  M3-1207-L  6분
  r0  R0-1207-AD  리포트 착지 · claim 미정리
```

- m0/m1/m2: `all.json current=null` + started claim → ID·경과·`(claim)` ✓
- m3: `all.json current='M3-1207-L'` → current 있으면 기존 렌더(폴백 무시) ✓
- r0: 리포트 착지됐는데 claim started → 잔존 노랑 표시 ✓

## 테스트 결과

`scripts/test/ci-watch-hubqueue-claim.test.mjs`: **9/9 pass**

기존 테스트 회귀: `scripts/test/ci-watch-*.test.mjs` 345건 중 341 pass, 4 fail — 4건 모두 내 변경 전 선행 실패(git stash 확인).
