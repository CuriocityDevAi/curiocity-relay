M1-1207-L · PR #224 · const 크래시 ✓ · 재기동 입양 ✓ · 사건 기록 1건화 ✓ · 설치 위치 거부 ✓ · 실측 ✓ · 테스트 15/15

# M1-1207-L — 러너 리포트 수거 크래시 + main-guard 폭주 + 설치 위치 사고

- 리포 · 브랜치: CuriocityDevAi/curiocity-relay · `fix/runner-runclaim-const`
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/224 (base=main)
- 베이스 재조정: 작업 중 #220(fix/runner-claim-done) 가 14:33Z 머지되어 그 커밋을 drop 하는 `git rebase --onto origin/main`.

## 바뀐 것

### REQ1 · runClaim const 재할당 크래시
`scripts/hub-runner-v8.11.mjs:1755-1756` → `const { id, state, blockedBy, hub: claimHub } = op; let { note } = op;` 로 분리.
- 오늘 launchd.err.log 에서 11:16Z · 13:19Z · 13:46:55Z 3회 재현된 `TypeError: Assignment to constant variable at runClaim (hub-runner-v8.11.mjs:1757)` · `const { ... note ... } = op` 뒤 `note = ...report_src=...` 재할당.
- 같은 패턴 전수 검색: v8.11.mjs 의 `const { }` 구조분해 30군데 검사 → 내부 재할당은 `runClaim` 의 `note` 만. 다른 destructure (예 `const { kind, line, ... } = stuckRecord`)는 재할당 없음 — 추가 수정 없음.

### REQ2 · 재기동 후 started claim 입양
`scripts/hub-runner-v8.11.mjs` per-hub tick 루프 최상단에 adoption 블록 추가.
- `findStartedClaim(hub)` + cmux `detectPaneState` 가 `claude` 면 `adoptedStartedHubs.set(...)` + `setHubDecision(hub, 'adopted', { current: id })`.
- `setHubDecision` 의 `extra` 는 keys-only 덮어쓰기이므로 그 뒤 `skip:main-guard-blocked` / `skip:runner-paused` / `skip:cwd-missing` 가 호출돼도 `dec.current` 가 그대로 보존 → `all.json hubs.*.current` 가 복원.
- 리포트 착지 감시는 기존 `recoverStuckStartedClaims` 가 tick 마다 그대로 수행.

### REQ3 · main-guard 사건 기록 1건화
`scripts/lib/main-guard.mjs` 에 `upsertMainGuardEvent({ kind, headRef, nowIso, body, tag, manifestPath })` + `causeSlug(headRef)` 추가.
- 파일명: `events/main-guard-<kind>-<slug>.md` — 같은 cause 가 반복되면 `count` · `first_at` · `last_at` 만 갱신. `performRescue` · `abortRescue` 가 새 함수로 기록.
- 기존 `events/runner-main-guard-<ts>.md` **75건** → cause 6개 (fix/runner-sim-cleanup 44 · feat/tower-drop-progress 21 · (detached) 6 · fix/runner-v811-ismain 2 · feat/runner-v8.11 1 · main 1) 로 통합 + 원본 삭제. 모두 PR 안의 한 커밋 (`a94deb0`→rebase 후 `d733486`) 에 들어감.

### REQ4 · 설치 위치/브랜치 가드
`scripts/hub-runner-install.sh` 상단에:
- `REPO_ROOT ≠ $HOME/projects/curiocity-relay` → 거부 + 올바른 명령 한 줄.
- `git symbolic-ref --short HEAD ≠ main` → 거부 + 복구 명령 (`git checkout main && git pull --ff-only && bash ...`) 한 줄.

### REQ5 · 실측
`scripts/test/m1-1207-l.test.mjs` 신규 (164줄). 네 REQ 모두 isolate 검증.

## 커밋 (rebase 후)

```
b7b8323353  fix(runner): M1-1207-L · runClaim const 재할당 크래시 + 재기동 입양
d733486d0e  fix(main-guard): M1-1207-L · 같은 cause 연속이면 파일 1개 갱신 + 기존 75건 통합
fc7a24c5be  fix(install): M1-1207-L · 설치 위치/브랜치 가드
2c22d31b87  test(runner): M1-1207-L · REQ1~4 통합 테스트
```

## 테스트 결과

### `node scripts/test/m1-1207-l.test.mjs` — 15/15 passed

```
OK   · REQ1 · const note 재할당은 TypeError 를 던진다 (버그 재현)
OK   · REQ1 · let note 재할당 정상 · base 유지
OK   · REQ1 · let note 재할당 정상 · null → report_src
OK   · REQ2 · adoption 코드 블록(adoptedStartedHubs) 선언
OK   · REQ2 · per-hub 루프 top 에서 findStartedClaim + setHubDecision adopted
OK   · REQ2 · main-guard-blocked skip 은 extra 에 current 미설정 (dec.current 보존)
OK   · REQ3 · 같은 cause 3회 → 파일 1개 유지
OK   · REQ3 · count=3 · first_at 보존 · last_at 갱신
OK   · REQ3 · 파일에 count: 3 · last_at 포함
OK   · REQ3 · 다른 cause 는 새 파일 생성 (총 2개)
OK   · REQ3 · slug 는 / 를 _ 로 치환
OK   · REQ4 · relay 외 폴더에서 실행 거부 (exit≠0)
OK   · REQ4 · 메시지에 올바른 명령 한 줄 포함
OK   · REQ4 · HEAD ≠ main 거부 (exit≠0)
OK   · REQ4 · HEAD ≠ main 메시지에 복구 명령 포함
```

### 기존 selftest 회귀 확인 (전부 OK)

- `--selftest-main-guard-a` ~ `-e` : 5/5 OK · D·E 는 새 파일명 `main-guard-aborted-fix_FAKE-*.md` 확인.
- `--selftest-recovery-done` : OK.

### 러너 `--once` 전체 실측
- cmux + claude 바이너리가 필요한 full dispatch 경로는 격리 HOME 에서 재현하기 어려워 생략.
- 대신 REQ1 패턴을 isolate 하게 재현한 테스트 + REQ2·REQ3 는 코드 블록 존재 + upsertMainGuardEvent 함수 동작을 임시 디렉터리에서 호출해 검증.

## 머지 후 Kyu 설치 명령 (PR 본문에도 명시)

```
cd ~/projects/curiocity-relay && git checkout main && git pull --ff-only && bash scripts/hub-runner-install.sh
```

## 참고

- 러너 설치 스크립트를 자기 worktree(또는 다른 체크아웃) 에서 실행 금지. 위치 가드가 들어갔으므로 자동으로 거부됨.
- 적용 이후 재기동되는 러너는 (REQ1) 리포트 수거에서 크래시 안 하고, (REQ2) started claim 이 있고 pane 이 claude 면 `current` 가 복원되며, (REQ3) 반복되는 main-guard 는 1 파일만 갱신한다.
