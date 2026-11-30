PR #96 충돌 해소 예 · 소급 4건 · 테스트 6/6 · mergeable 예

## 작업 내역

### 1. 충돌 분석
`fix/M1-1130-O-token-meter` 브랜치가 `origin/main`과 `status/tokens/2026-11-30.jsonl`에서 충돌.
- main: 83줄 (auto-updater가 계속 추가)
- PR: 75줄 (구버전 main 기준) + 5줄 추가 = 75줄

PR이 추가한 5개 ID:
- M0-1130-L, M0-1130-M, M2-1130-M, M3-1130-N — main에 없음 → 추가 (4건)
- M0-1130-O — main에 이미 존재 (null/blocked 플레이스홀더) → 중복 금지, 추가 안 함

### 2. M0-1130-O 소급 확인 (REQ #2)
main의 M0-1130-O 항목: `{"model":null,...,"note":"oke-cloud: 측정 불가"}` — 이미 포함됨.
추가 소급 불필요.

### 3. 충돌 해소 방법
`~/projects/curiocity-relay-wts/M1-1130-Q` 워크트리에서 `git rebase origin/main` 수행.
- 첫 번째 충돌(커밋 189231b5b): main 83줄 전체 유지 + PR 고유 4줄 추가 → 87줄로 해결
- 두 번째 충돌(커밋 6f54906b7, M0-O 소급): M0-O가 이미 main에 있어 HEAD(변경 없음) 선택 → 빈 커밋으로 드롭됨

최종 jsonl: 87줄 (main 83줄 + PR 고유 4줄)

### 4. 테스트 결과
```
node scripts/token-meter/extract.test.mjs
[1] extractLogPath regex
  PASS: 로그: (colon+space) format — done claim
  PASS: 로그  (space only) format — started claim
  PASS: returns null when no log path
  PASS: returns null for null note
[2] integration: started claim with pane-exit-final is backfilled
  PASS: extractLogPath extracts from started-claim note
  PASS: pane-exit-final detected in log
Results: 6 passed, 0 failed
```

### 5. Push 및 Mergeable 확인
- `git push origin wts/M1-1130-Q:fix/M1-1130-O-token-meter --force-with-lease` → 성공
- `gh pr view 96 --json mergeable,mergeStateStatus` → `MERGEABLE` / `CLEAN`

## 다음 허브가 알아야 할 것

- PR #96 `fix/M1-1130-O-token-meter`는 현재 `MERGEABLE/CLEAN` 상태. 오케가 머지 가능.
- M0-1130-O는 main에 `model:null, note:"oke-cloud: 측정 불가"` 플레이스홀더로 존재. 실제 토큰 데이터(PR 버전: claude-sonnet-4-6, 03:31~03:37)는 충돌 규칙에 따라 보존되지 않았음. 필요 시 별도 backfill 작업 고려.
- M2-1130-M, M3-1130-N 등 소급 4건은 정상 반영됨.
- scripts/token-meter/ 파일들 (`extract.mjs`, `extract.test.mjs`, `run.mjs`)은 PR을 통해 머지될 예정.
- 리베이스로 M0-O 소급 커밋(R4)은 빈 커밋으로 드롭되어 최종 커밋은 1개(소급 4건)임.
