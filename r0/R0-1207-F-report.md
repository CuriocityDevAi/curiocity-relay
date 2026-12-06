PR #200 · APPROVE · force ✓ · 포트 ✓ · 절차 ✓

## 판정

자기 PR로 GitHub approve 불가 → 코멘트로 제출
https://github.com/CuriocityDevAi/curiocity-relay/pull/200#issuecomment-7462856189

## REQ 1 · force 차단 main 한정 ✓

`hub-runner.mjs` `ensureGuards()` 래퍼 직접 호출로 확인:

- `git push origin main` → exit 1 차단 ✓
- `git push --force origin HEAD:main` → exit 1 차단 ✓
- `git push --force origin feat/x` → exit 0 허용 ✓
- `git push origin feat/my-branch` → exit 0 허용 ✓

논리: `_FORCE && _MAIN` 조합만 차단, `_FORCE` 단독(브랜치)은 통과. 의도 정확.

## REQ 2 · sim-try.sh 포트 충돌 없음 ✓

- `sim-try.sh` L34: `STOREPORT_PORT="${SIM_SP_PORT:-8094}"` → Kyu 기본 storeport 8094 ✓
- `sim-try.sh` L35: `SIM_PORT="${SIM_PORT:-8095}"` → 설계심 기본 8095 ✓
- `sim-boot-storeport.sh` L80: `ALLOWED_SP_PORTS=(8089 8090 8091 8092 8093 8094 8096 8097)` → 8094 포함 ✓
- 8095는 storeport에서 명시적 거절("설계심 셸 전용") → 충돌 없음 ✓
- PR #198 머지 완료(2026-12-06) · PR #200 브랜치에 반영 ✓

## REQ 3 · 아침 교체 절차 ✓

PR 본문 4단계: 허브 휴식 확인 → `git pull origin main` → `bash scripts/hub-runner-install.sh` → `tail launchd.err.log`

- launchd 기반 (`hub-runner-install.sh` → plist 재설치 · launchctl bootout 내부 처리) ✓
- kill / nohup 없음 (install.sh 내부 `kill -TERM`은 자동 처리, 사용자 절차에 미노출) ✓
- 처음 하는 사람 기준 — 명령 복붙 4줄로 완결 ✓

## 테스트

```
node --test scripts/__tests__/hub-runner-guards.test.mjs
# tests 18  pass 18  fail 0
```
