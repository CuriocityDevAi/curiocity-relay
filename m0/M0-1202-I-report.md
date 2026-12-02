# M0-1202-I · tower(ci-watch) R7 — 반영 지연 실측 + 운용 가이드

PR #137 · 반영 8초/4초/3초 · r 키 <1초 · 30초 이내 ✓

---

## 실측 결과

| 회차 | push SHA (bench) | revert SHA | push→--once | 표시 "N초 전" | ≤30초? |
|------|-----------------|------------|-------------|--------------|--------|
| 1 | `71a57a2a0` | `6abfb304d` | 8s | 14초 | ✓ |
| 2 | `b88bfcda7` | `6e240f7f4` | 4s | 10초 | ✓ |
| 3 | `47717f584` | `67f7575a7` | 3s | 15초 | ✓ |

`r` 키: `forceRefresh()` → `resetFetchGuard()` + 즉시 `tick()` → `readFileSync` → **< 1초** ✓

## bench 커밋 쌍 (main 직접 push · 즉시 revert)

bench 커밋은 `ledger/reqs.jsonl` 끝에 `# bench-N UNIX` 주석 1줄 추가 (파서 무시). 각 push 직후 revert push 로 origin/main 에서 제거 완료.

## 산출물

1. **`ledger/ci-watch-reqs-latency-20261203.md`** (신규): 실측 로그 · 경로 분석 · 30초 초과 시 조사 위치
2. **`README.md`**: 「요구」 구역 운용 가이드 1절 추가 — 머리줄·목록 읽는 법 · 단축키 · 색 뜻 · 숫자 출처 · 반영 속도

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/137

## 반영 속도 요약

- 정상 경로 (러너 가동 중): 러너 sync(≤5s) + ci-watch 틱(3s) = ≤8s
- 최악 경로 (러너 미동작): FETCH_INTERVAL_MS 30s + 틱 3s = ≤33s
- `r` 키 경로: < 1s
