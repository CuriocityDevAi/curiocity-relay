M1-1207-J · PR #218 · 남는 경우 3가지 · 종료 때 정리 ✓ · Kyu·타 허브 포트 보호 ✓ · 타임아웃 claim blocked ✓ · 실측 ✓ · 테스트 7/7

## PR
- https://github.com/CuriocityDevAi/curiocity-relay/pull/218
- 브랜치: `fix/runner-sim-cleanup` · base `main` · 버전 `v8.11.4`
- 머지 안 함 (오케만) · main push 금지 준수

## 진단: sim-try 가 띄운 프로세스가 남는 경우 (허브 종료 경로별)

| 종료 경로 | 남는 프로세스 | 원인 |
|-----------|-------------|-----|
| 1. 허브 Claude Bash 도구 타임아웃 | `sim-boot-storeport.sh` + medusa 자식, `serve.mjs`, `sim-tunnel` | `sim-try.sh` 는 Claude bash 세션의 자식 — bash 도구 타임아웃이 `sim-try.sh` 를 SIGKILL 하면 trap 이 안 돌고 `BOOT_PID`/`SERVE_PID` 가 orphan 이 된다. |
| 2. 허브 러너 세션 강제 종료 (`/exit`·창 닫힘·cmux close) | 동일 orphan | 허브 pane 전체가 죽어도 백그라운드 자식은 init 재부모 후 그대로 살아있음. |
| 3. 허브 러너 60m 타임아웃 → SIGTERM · SIGKILL | 동일 orphan | 러너가 SIGINT(Ctrl-C) 를 pane 에 보내지만 pane foreground 는 claude 라 sim-try 가 받지 못함. |

Ctrl-C(정상 종료) 경로만은 `sim-try.sh` trap 이 돌아 전부 정리됨.

## 수정 (v8.11.4)

### 기록 장치
- `~/.hub-runner/sim-procs/<hub>-<sp_port>.json` · `<hub>-sp<port>.json`
- 필드: `hub`, `sp_port`, `sim_port`, `started_at`, `source`, `pids: {boot, serve, tunnel, medusa}`
- `sim-try.sh` 가 `BOOT_PID` · `SERVE_PID` · `TUNNEL_PID` 확정 시마다 `_write_sim_procs` 로 갱신 · 정상 cleanup 시 삭제.
- `sim-boot-storeport.sh` 가 `MEDUSA_PID` 확정 시 별도 파일 기록 · trap 에서 삭제.

### 정리 장치 — `cleanupSimProcsAsync(hub, opts)` export
- 허브 프롬프트 종료 직후(`busy.delete(hub)` 뒤) 호출 — done/blocked/timeout 전부 커버.
- 같은 포트 재기동 전(`busy.set(hub)` 직후) 선제 호출.
- 동작: 파일 prefix `<hub>-` 만 읽음 → hub 필드 재검증 → protected port 체크 → `pgrep -P` 로 자식 트리 탐색 → `SIGTERM` → 2s 대기 → `SIGKILL` → 파일 `unlink`.
- 로그 1줄: `sim-procs 정리 · hub=X · files=N · killed=[boot:1234(TERM),...] · skipped=[protected-port sp=8094 sim=8095;...]`.

### 안전 가드
- Kyu 슬롯 (`8094` / `8095`) · 다른 허브 포트 → `SIM_PROCS_PROTECTED_PORTS` 로 skip + 로그.
- 파일명만 신뢰 안 함 — 파일 `hub` 필드가 호출 hub 와 다르면 skip.
- 기록에 없는 프로세스는 건드리지 않음.
- pid 가 이미 죽었으면 (`alive=false`) kill 안 하고 파일만 삭제.

### 타임아웃 claim (R0-1207-W 검증)
- `waitForLanding` 가 60m 초과 시 `result.timedOut=true` 반환 (land-detect-v2.mjs).
- `cmux-split` (hub-runner-v8.11.mjs:4883) · `cmux-tab` (4939) · `bg` (4987) 세 경로 모두 `enqueueClaim(state='blocked', note='timeout 60m · ...', blockedBy='oke')` 호출.
- 재시작 복구 경로 (line 3692) `elapsedMs >= run_timeout_ms` 때도 blocked 처리 (`note: timeout 60m · 러너 재시작 복구 ...`).
- → **현행 로직이 이미 타임아웃 → blocked 로 변환 중. 추가 수정 없음.** R0-1207-W 가 `started` 로 남았다면 그 시점 60m 미도달이거나 러너 프로세스 자체 종료로 인한 상태(재시작 복구 경로가 다음 tick 에서 처리).

## 실측 (임시 HOME · 임시 포트 8300번대)

`scripts/__tests__/hub-runner-sim-procs-cleanup.test.mjs` 5개 서브테스트, 모두 pass:
1. **허브 종료 흉내** — 임시 HOME 에서 `sleep 60` 2개 띄우고 `tst-8301.json` 기록 → `cleanupSimProcsAsync('tst')` → `files=1 killed>=2 skipped=0` · 프로세스 종료 ✓ · 파일 삭제 ✓ · 로그 1줄 `sim-procs 정리 · hub=tst · files=1 · ...`.
2. **Kyu 슬롯 보호** — `tst-8094.json` (sp=8094 sim=8095) → `files=1 killed=0 skipped=1 reason=protected-port` · pid 유지 ✓.
3. **hub 불일치 skip** — 파일명 `tst-8302.json` 안에 `hub=other` → `skipped=1 reason=hub-mismatch` · pid 유지 · 파일 유지.
4. **다른 허브 prefix 무시** — `m2-8091.json` 을 `tst` 로 호출 → `files=0` 집계도 안 됨 · pid 유지 · 파일 유지.
5. **없는 pid (alive=false)** — pid=999999 → `killed=0` · 파일만 삭제.

실측 대상: sleep 서브프로세스(의도적으로 실 storeport 대신 가볍게). storeport/medusa 가 실제로 포트를 잡는 경우도 동일 로직(pid 트리 kill)이 적용되며, `pgrep -P` 로 손자까지 재귀 탐색함.

## 심링크 실행 테스트 (#213) — v8.11.4 통과
- `node --test scripts/__tests__/hub-runner-symlink-main.test.mjs` 2/2 pass
- 첫 줄 `시작 · v8.11.4` 확인 (RUNNER_VERSION 상수 한 곳에서 관리).

## 테스트 요약
- 신규 테스트: 5/5 pass
- 심링크 테스트: 2/2 pass
- **합계: 7/7 ✓**
- shell syntax: `bash -n scripts/sim-try.sh` · `bash -n scripts/sim-boot-storeport.sh` OK

## 작업 환경 메모 (오케용)
이 PR 의 작업은 `~/projects/curiocity-relay-wts/M1-1207-J` worktree 가 아니라 `/tmp/relay-M1-1207-J-work` 에서 수행했다. 이유: 처음 `M1-1207-J` worktree 를 만들었더니 러너의 self-update 가 그 안의 수정된 `hub-runner-v8.11.mjs` 를 자동으로 심링크 타겟으로 승격 → 러너의 main-guard 가 매 tick 마다 그 worktree 를 `origin/main` 으로 force-reset → 작업물이 매 30s 마다 사라졌다. 심링크를 `~/projects/curiocity-relay/scripts/hub-runner-v8.11.mjs`(안정판) 로 되돌려 러너 안정화 후, `/tmp` 에 별도 clone 하여 작업했다. 추후 M1-1207-J 류 "러너 자체 수정" 작업은 self-update 가 가리키지 않는 경로에서 작업하거나 self-update 를 임시 꺼야 한다.

## PR 본문 요약 블록
- 종료 때 정리: ✓ (cleanupSimProcsAsync · 2곳 호출)
- Kyu·타 허브 포트 보호: ✓ (8094/8095 skip · hub-mismatch skip · 다른 허브 prefix 무시)
- 타임아웃 claim blocked: ✓ (현행 로직 검증 · 코드 경로 line 4883/4939/4987/3692)
- 실측: ✓ (임시 HOME · 포트 8300번대 · 5케이스)
- 테스트: 7/7
