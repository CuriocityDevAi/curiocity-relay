러너 정리 · 파일 8개 격리 · 반복 멈춤 ✓ · PR #192 · 재시작 필요 ✓

## 근본 원인

`safePull` v8.7 Bug 5 수정 코드 (`hub-runner-v8.8.mjs` 구 L1218–1253):  
`git stash push --include-untracked` → `git merge` → **`git stash pop`**  
pop 이 untracked 파일을 복원하여 36초마다 같은 파일 8개가 재등장 → 무한 루프.

## REQ1: 파일 목록 · 추정 출처

| 경로 | 크기 | 수정 시각 | 추정 출처 |
|------|------|-----------|----------|
| `customer-display@0.1.0` | 0 B | Dec 6 11:52 | pnpm/npm workspace 링크 아티팩트 |
| `expo` | 0 B | Dec 6 11:52 | 위 동일 |
| `sim/verify/m0-1205-d-debug.spec.mjs` | 4.5 KB | Dec 6 11:52 | M0-1205-D 허브 세션 임시 파일 |
| `sim/verify/m0-1205-d-scenario-path.spec.mjs` | 11 KB | Dec 6 11:52 | 위 동일 |
| `sim/verify/m1-1205-f-measure.mjs` | 3.5 KB | Dec 6 11:52 | M1-1205-F 허브 세션 임시 파일 |
| `sim/verify/pw-debug.mjs` | 333 B | Dec 6 11:52 | playwright 디버그 파일 |
| `sim/verify/pw-m0-1205-d.mjs` | 421 B | Dec 6 11:52 | playwright 헬퍼 파일 |
| `sim/verify/test-results/` | - | Dec 6 11:52 | playwright 테스트 결과 디렉토리 |

격리 경로: `~/.hub-runner/untracked-quarantine/20261206/` (경로 구조 유지)

## REQ2: 반복 멈춤 확인

- 마지막 `blocked` 로그: `2026-12-06T04:57:23.241Z`
- 격리 완료 후 로그: gh-watchdog 만 출력 · `blocked/untracked` 없음 → **멈춤 ✓**
- 같은 파일 재생성: 없음 (2분+ 관찰)

## REQ3: hub-runner-v8.8.mjs 수정 내용

### (가) untracked quarantine 이동 (루프 수정)

```
stash→merge→pop 제거
→ 파일을 ~/.hub-runner/untracked-quarantine/DATE/ 로 직접 이동
→ 이동 후 scope 클린이면 merge 진행 (삭제 금지 준수)
```

### (나) blocked 3회 연속 → needs_human 에스컬레이션

```javascript
let lastBlockedCount = 0;
let lastBlockedEscalated = false;
// key 변경: count 1 / 같은 key: count++ / count>=3: needs_human=true
```

### (다) claim_push_alert 자동 해제

`clearClaimPushAlertIfResolved()` 추가 — `writeHeartbeat` 첫 줄에서 호출.  
`claim-push-failed.json` 의 claim 이 `done|cancelled` 이면 파일 삭제 · 로그 출력.  
R0-1130-T (상태: blocked → 이미 done 처리됨) → 다음 heartbeat tick 에 자동 해제됨.

### (라) .gitignore 추가

```
sim/verify/test-results/
customer-display@*/
expo
```

## REQ4: 자기 검증

```
$ node scripts/hub-runner-v8.8.mjs --selftest-bug5-untracked-pull
[selftest-bug5-untracked-pull] OK · untracked-only quarantine 이동 코드 확인 (M1-1206-C)

$ node scripts/hub-runner-v8.8.mjs --selftest-m1206c-untracked-quarantine
[selftest-m1206c-untracked-quarantine] OK · untracked 2건 quarantine 이동 → pull 성공 · 파일 보존 확인
```

재현 테스트 (`--selftest-m1206c-untracked-quarantine`) 절차:
1. 임시 bare origin 저장소 초기화
2. local clone + untracked 파일 2개 생성
3. origin 에 upstream 커밋 추가
4. quarantine 이동 (파일 보존 확인)
5. `git status --porcelain` → 비어 있어야 통과
6. `git merge origin/main` 성공 확인
7. quarantine 파일 존재 확인 (삭제 금지 검증)
8. upstream new.md 도착 확인

## REQ5: 재시작

PR #192 머지 후 M2-1206-G claim done 확인 뒤 실행:

```bash
launchctl unload ~/Library/LaunchAgents/com.curiocity.hub-runner.plist
launchctl load  ~/Library/LaunchAgents/com.curiocity.hub-runner.plist
```

현재 상태: M2-1206-G still started (04:38 KST) → 완료 전 재시작 보류.
