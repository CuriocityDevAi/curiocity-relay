relay PR #92 · 뿌리: `getLastCiByRepo`가 JSONL 레코드 존재 시 GH API를 호출하지 않아 허브 러너가 JSONL 쓰기를 멈춘 뒤 stale 타임스탬프로 ci_stall 오경보 발생.

## REQ 1 — 뿌리 분석

**파일:줄**: `scripts/ci-watch.mjs:931` (`getLastCiByRepo`)

**원인**: 함수는 `readLastCiFromJsonl(dateStr)`로 JSONL(`status/ci/2026-11-29.jsonl`)을 먼저 읽는다.
레코드가 있으면 `if (r)` 분기에서 즉시 반환하고 `fetchLastCiGh()` 를 호출하지 않는다.

```
오늘 JSONL 최종 레코드 (python 손계산):
  storeport: 2026-11-29T07:02:50Z (job: post)
  fork:      2026-11-29T07:06:13Z (job: e2e · case 1)
```

이 타임스탬프가 계속 반환되므로 실제 run 46275507161 · 46282388714 · 46276763926 · 46275522465가 있어도 `minSinceCompleted > 30` 조건이 충족되어 ci_stall 경보가 반복 발생했다.

**입력 데이터 증거**:
- JSONL 경로: `REPO_ROOT/status/ci/2026-11-29.jsonl` (CI 이력은 허브 러너 push로 append)
- GH 폴백: `fetchLastCiGh(repo)` 는 `gh run list --status completed --limit 1` — 2분 캐시 (`CI_LAST_CACHE_MS = 120_000`)
- JSONL 레코드가 없는 날(새 날짜 00:00~)에만 GH 폴백이 동작하던 구조

## REQ 2 — 수정 내용

### `scripts/ci-watch.mjs:931` — `getLastCiByRepo` 수정

JSONL 유무와 무관하게 항상 `fetchLastCiGh` 호출.
`max(JSONL.completed_at, GH.updatedAt)` 를 선택해 반환.
`fetchLastCiGh`는 기존 2분 캐시를 그대로 유지하므로 rate-limit 추가 부담 없음.

### `scripts/ci-watch.mjs:946` — `computeCiSummaryAlerts` export

단위 테스트가 직접 접근할 수 있도록 `export function`으로 변경.

### `scripts/test/ci-watch-stall.test.mjs` — 단위 테스트 (신규, 10케이스)

| 케이스 | 조건 | 기대 |
|--------|------|------|
| STALL-recent | 10분 전 완료 + active | ci_stall 없음 |
| STALL-stale  | 60분 전 완료 + active | ci_stall 발생 |
| STALL-no-active | 120분 전 완료 + idle | ci_stall 없음 |
| STALL-no-completed | completed_at=null + active | ci_stall 없음 |
| STALL-boundary 30분 | 30분 전 완료 + active | ci_stall 없음 (경계값) |
| STALL-boundary 31분 | 31분 전 완료 + active | ci_stall 발생 |
| HEAVY-MAC-label × 4 | heavy-mac / heavy-mac-pos / heavy-mac-cd / HEAVY-MAC-POS | 레이블 반환 확인 |

## REQ 3 — heavy-mac 이름 대응

`scripts/watch/collect-view.mjs:237` `JOB_LABEL`에 추가:
- `'heavy-mac-pos': '전체 검사 (POS)'`
- `'heavy-mac-cd':  '전체 검사 (CD)'`

기존 `'heavy-mac': '전체 검사'` 유지 → storeport#500 머지 전후 양쪽 동작.
`classifyItemPool`의 `jl.includes('heavy')` 판정은 세 이름 모두 통과하므로 풀 분류 별도 수정 불필요.

## REQ 4 — 로컬 실행 로그

### 단위 테스트

```
$ node --test test/ci-watch-stall.test.mjs
# tests 10 / pass 10 / fail 0 / duration_ms 132.6
```

### 기존 테스트 regression

```
$ node --test test/ci-watch-w115.test.mjs test/ci-watch-w113.test.mjs test/ci-watch-w126.test.mjs
# tests 31 / pass 31 / fail 0
```

### collectData() 실행 — lastCiByRepo 최신화 확인

```
# 수정 전 (JSONL stale):
storeport: 2026-11-29T07:02:50Z (~500분 전)
fork:      2026-11-29T07:06:13Z (~500분 전)
ci_stall alerts: 1 ["CI 멈춤 의심 (마지막 완료 503분 전)"]

# 수정 후 (GH API 반영):
storeport: 2026-11-29T16:36:27Z (0분 전) conclusion=success
fork:      2026-11-29T16:30:44Z (6분 전) conclusion=success
ci_stall alerts: 0 []
```

## PR · 커밋

- **PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/92
- **브랜치**: `feat/M2-1129-N-ci-watch-stall-fix`
- **커밋**: `ca796870e`
- **CI_WATCH_VERSION**: 1.29 → 1.30
- **머지**: 금지 (Kyu 소관)
