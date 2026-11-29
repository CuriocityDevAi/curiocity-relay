# M2-1129-H 리포트 — claim push 거절 시 자가 복구

판정: **완료** · PR #89 · v8.3.9

## 원인 확정 (REQ 1)

### 사고 A — M0-1129-F claim push 53분 미push

| 위치 | 코드 | 증상 |
|------|------|------|
| `scripts/claim.mjs:118-121` | `rebase --abort` 후 `process.exit(0)` | 러너가 성공으로 오인 (`claimOk=true`) |
| `hub-runner-v8.3.mjs:1294-1296` | `execFileSync` → exit 0 → `claimOk=true` 세팅 | "다음 tick 재push" 주석은 구현 없음 |

**rebase 실패 원인**: `status/hubs.json` 충돌. 여러 claim이 동시에 rebuild하는 hot file이므로 origin이 20커밋 앞선 상태에서 충돌 발생.

**53분 지연 이유**: `claim.mjs`가 exit 0 → 러너 `claimOk=true` → 재시도 없음. `autoRecoverDivergence`는 매 tick 실행되지만 복구 후 commit만 하고 push하지 않음. `pushHeartbeatIfDue`의 ci-health 경로도 ci 파일 없으면 commit/push 없음.

### 사고 B — ci-health push 실패 34회 (11-27 이후)

`pushHeartbeatIfDue`에서 `git fetch` 없이 stale `origin/main` 기준으로 커밋 → push 시 origin이 이미 앞서 있어 non-fast-forward 거절. 다음 tick도 동일.

## 수정 내용 (REQ 2)

### `scripts/claim.mjs` — push 거절 시 자가 복구

기존: `pull --rebase --autostash` 실패 → `rebase --abort` → `process.exit(0)` (복구 없음)

신규: 최대 3회 재시도 루프:
1. `git fetch origin main` — 최신 origin/main 확보
2. `git reset --hard origin/main` — 로컬 commit 버림 (untracked 파일 보존)
3. claim JSON 재작성 (메모리의 `payload`)
4. `build-hubs.mjs` 재실행
5. `git add + commit + push`
6. 성공 → break · 실패(non-fast-forward) → 2초 대기 후 retry
7. 3회 모두 실패 → 경보 + exit 1

### `scripts/hub-runner-v8.3.mjs` — ci-health push 전 fetch 추가

`pushHeartbeatIfDue` ci-health 섹션 `reset --soft origin/main` 직전에 `git fetch origin main` 추가. stale ref로 인한 반복 push 실패 차단.

### 경보 경로 (REQ 3)

최종 실패 시 2개 경로:
- `events/runner-claim-push-failed-<ts>.md` — relay events/ (러너 다음 tick 커밋+push)
- `~/.hub-runner/claim-push-failed.json` — ci-watch 로컬 상태
- `all.json` `claim_push_alert` 필드 — heartbeat 노출

## 테스트 (REQ 4)

파일: `scripts/test/claim-push-recover.test.mjs`

```
ok 1 - claim push 정상 경로 — ahead=0 · 직접 push 성공
ok 2 - claim push 복구 — ahead 1 · behind 3 · untracked 파일 보존
ok 3 - claim push 3회 실패 → claim-push-failed.json + events/ 경보 생성
# tests 3 / pass 3 / fail 0 / duration 9684ms
```

bare repo + clone 2개 실환경 격리. 운영 클론·러너 실험 없음.

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/89

## 버전

v8.3.9 (`RUNNER_VERSION`) · 파일명 유지 → self-update SHA 비교로 자동 배포 (허브 busy 중 보류 기존 동작 유지)
