M1-1207-B · PR #200 · force main 한정 ✓ · 기본 포트 8094 ✓ · launchd 절차 ✓ · 테스트 18/18

## 작업 요약

### REQ 1 — force push 차단 범위 수정 ✓

`scripts/hub-runner.mjs` guard 스크립트를 `--force`/`-f`/`--force-with-lease` + 목적지 `main`/`HEAD:main` 조합일 때만 차단하도록 변경.
`git push --force origin feat/x` → 통과, `git push --force origin HEAD:main` → exit 1.

### REQ 2 — SIM_SP_PORT 기본값 8094 ✓

`scripts/sim-try.sh` line 34: `${SIM_SP_PORT:-8093}` → `${SIM_SP_PORT:-8094}`.
`docs/ports.md` Kyu 슬롯(8094/8095)과 일치.

### REQ 3 — PR 본문 launchd 교체 절차 ✓

기존 `ps aux | grep hub-runner` + `kill <PID>` + `nohup node ...` 삭제.
새 절차:
1. `ls ~/.hub-runner/*/` 로 허브 전부 쉬는지 확인
2. `cd ~/projects/curiocity-relay && git pull origin main`
3. `bash scripts/hub-runner-install.sh`
4. `tail -n 5 ~/.hub-runner/launchd.err.log` 로 heartbeat 확인

### REQ 4 — 테스트 ✓

기존 "git push --force 차단" 테스트(line 112) → "feat/x force push 허용(exit 0)" + "HEAD:main force push 차단(exit 1)" 2개로 교체.
모든 테스트 guard 스크립트를 새 logic(force+main AND 조건)으로 갱신.

## 커밋

- rebase: origin/main 위로 리베이스 (087c642 이후 · sim-boot-storeport 허용 목록 자동 수용)
- `fix(runner-guards): M1-1207-B — force main 한정 · 기본 포트 8094 · 테스트 갱신` (0657ba174)
- force push to `feat/runner-guards-1207`
- PR #200 본문 업데이트 완료

## 테스트 결과

```
tests 18  pass 18  fail 0
```
