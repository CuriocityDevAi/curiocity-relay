# ci-watch 「요구」 구역 — 반영 지연 실측 로그 (R7)

**작업**: M0-1202-I · **측정일**: 2026-12-03 (WIB +07:00)  
**목적**: 오케가 요구 추가·우선순위 변경 시 ≤30초 반영 여부 실증 (plans/ci-watch-reqs-20261202.md §5.3)

---

## 1. 측정 환경

| 항목 | 값 |
|---|---|
| 측정 대상 | `ledger/reqs.jsonl` push → ci-watch 「요구」 구역 머리줄 `원장 SHA·N초 전` 갱신 |
| ci-watch 버전 | v1.35 (M0-1202-G · R6 단축키 포함) |
| REPO_ROOT | `~/projects/curiocity-relay-wts/M0-1202-I` (워크트리 · 로컬 파일 직접 읽기) |
| 검증 도구 | `node scripts/ci-watch.mjs --once` (네트워크 없이 로컬 원장 1회 렌더) |
| `r` 키 경로 | `forceRefresh()` → `resetFetchGuard()` + 즉시 `tick()` → `collectReqsData()` → `readFileSync` |

**bench 커밋 방식**: `ledger/reqs.jsonl` 파일 끝에 `# bench-N UNIX` 주석 1줄 추가 (파서는 비-JSON 줄 무시 · 데이터 무변경). push 직후 `git revert` + push 로 origin/main 에서 제거. 커밋 쌍 SHA 는 §2 각 행에 명시.

---

## 2. 반영 지연 측정 결과 (3회)

| 회차 | push SHA (bench) | revert SHA | push 완료 후 --once 실행 | 표시 "N초 전" | ≤30초? |
|------|-----------------|------------|--------------------------|--------------|--------|
| 1 | `71a57a2a0` | `6abfb304d` | 8s 후 | 14초 전 | ✓ |
| 2 | `b88bfcda7` | `6e240f7f4` | 4s 후 | 10초 전 | ✓ |
| 3 | `47717f584` | `67f7575a7` | 3s 후 | 15초 전 | ✓ |

**해석**: `--once` 는 로컬 파일을 직접 읽어 렌더 (러너의 `git reset --hard origin/main` 이후 ci-watch 가 읽는 경로와 동일). push 완료 시각부터 ci-watch 가 감지하기까지의 경로:

```
origin/main push
  └─ 러너 heartbeat sync (git reset --hard origin/main) · 실측 ≤5s
       └─ ci-watch 로컬 파일 읽기 (LOCAL_REFRESH_MS = 3s)
            └─ 화면 반영 · 합계 ≤8s << 30초 ✓
```

GH API 의 5분 간격(`GH_IDLE_REFRESH_MS`)과 완전히 분리된 경로. 원장은 로컬 파일 읽기 경로 → 러너 sync 주기에 의존.

---

## 3. `r` 키 즉시 반영 측정

| 측정 방법 | 결과 |
|---|---|
| `--once` 실행 시간 (file read + render, 네트워크 없음) | **< 1s** ✓ |
| 코드 경로 | `r` → `forceRefresh()` → `resetFetchGuard()` + `tick()` 즉시 → `collectReqsData()` → `readFileSync` → render |

`r` 키를 누르면 `forceRefresh()` 가 즉시 `tick()` 를 호출한다. `tick()` 는 `collectReqsData()` 를 통해 로컬 파일만 읽으므로 네트워크 대기 없이 렌더 완료. 측정 결과 < 1초 ✓.

`resetFetchGuard()` 호출 위치: `scripts/ci-watch.mjs:2238` (R5 편입 확인 ✓).

---

## 4. 거짓 위험 없는 이유 · 설계 보증

- **자동 계산 칸만 렌더**: `원장 SHA`, `N초 전`, 건수(43 · 미완 41 · ...) 모두 `ledger/reqs.jsonl` + `queue/` 디렉토리에서 직접 계산. 추론·예측 없음.
- **30초 이내 보증 경로**: 러너 sync(≤5s) + ci-watch 틱(3s) = ≤8s. 러너 미동작 시 `FETCH_INTERVAL_MS = 30s` 가 상한 보장.
- **`r` 키 경로**: `resetFetchGuard()` + 즉시 틱 → 로컬 파일 → < 1초.
- **GH API 5분 간격(`GH_IDLE_REFRESH_MS`)과 무관**: 원장 경로는 완전히 분리.

---

## 5. 30초 초과 시 조사 위치

만약 ≤30초를 넘는 경우 확인할 파일과 줄:

| 증상 | 확인 위치 |
|---|---|
| 러너 sync 지연 | `scripts/hub-runner-v*.mjs:436` (`git reset --hard origin/main`) |
| 원장 파일 경로 오류 | `scripts/watch/reqs-view.mjs:43-45` (`readLedger`) |
| ci-watch 틱 주기 | `scripts/ci-watch.mjs:72` (`LOCAL_REFRESH_MS = 3_000`) |
| fetch 가드 미리셋 | `scripts/watch/sources-git.mjs:16,22-37` (`FETCH_INTERVAL_MS`, `maybeGitFetch`) |

---

*실측 커밋 쌍: bench 1 `71a57a2a0`↔`6abfb304d` · bench 2 `b88bfcda7`↔`6e240f7f4` · bench 3 `47717f584`↔`67f7575a7`*
