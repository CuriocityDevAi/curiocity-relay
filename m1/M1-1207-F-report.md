M1-1207-F · PR #208 · v8.11 dry-run 버전 줄 ✓ · 가드 ✓ · max-turns ✓ · install 대상 v8.11 ✓ · 테스트 29/29

## 계보 확인

| 버전 | 변경 | 설치 여부 |
|------|------|----------|
| v8.8.3 | 프롬프트 파일 전달 · 이어쓰기 복구 (M3-1130-AC) | **현재 설치** |
| v8.9.x | claim push 재시도 · exit 파일 보류 해제 · 자동 이어가기 (M1-1201~1202) | 미설치 — install.sh TARGET 이 v8.8 하드코딩이었음 |
| v8.10.0 | GitHub API rate-limit 초과 방지 · CI 호출 5분 간격 · gh-rate-guard.mjs (M1-1207-E) | 미설치 — 동일 이유 |
| **v8.11.0** | v8.10 + #200 가드 실 적용 (이 PR) | PR #208 |

v8.9 미설치 이유: `hub-runner-install.sh` 가 `TARGET_RUNNER="hub-runner-v8.8.mjs"` 로 하드코딩. #200(M1-1207-A) 의 모든 수정이 미사용 `scripts/hub-runner.mjs` 에만 들어가 재설치 후에도 v8.8.3 이 기동됨.

빠진 수정: #192 stash 무한 루프는 v8.5~v8.6(M3-1130-W·Z)에서 처리됨 — v8.11 에 포함.

## 작업 내역

### 파일 주인: `scripts/hub-runner-v8.11.mjs` (신규 · 8102줄)

v8.10 기반 + 아래 추가:

1. **가드 스크립트** (`ensureGuards()`): `~/.hub-runner/guards/git`, `gh` 생성. 허브 세션 spawn 시 `PATH=GUARD_DIR:...` 주입. `git push origin main`, `git push --force … main`, `gh pr merge` 차단. 러너 자신의 `execFileSync('git', …)` 는 이 PATH 를 쓰지 않으므로 무영향.
2. **max-turns** (`parseMaxTurns()`): 프롬프트 첫 10줄 `왕복: N` 파싱 → 기본 150 · 상한 200. bg · cmux-split · cmux-tab 세 경로 모두 `--max-turns N` 전달.
3. **기본 모델 sonnet**: `loadConfig` 기본값 `'opus'` → `'sonnet'`. runner-config.json 명시 시 우선.
4. **허브별 포트 env**: `PORT_MAP` → 허브 세션에 `SIM_SP_PORT`/`SIM_PORT` 자동 주입.
5. **pick 로그**: 실제 모델(prompt/config 출처) + max-turns 함께 출력.
6. **셀프테스트 3개 추가**: `--selftest-guard-git-block`, `--selftest-guard-gh-block`, `--selftest-max-turns-parse` → `DEFAULT_SELF_UPDATE_PREFLIGHT` 포함.
7. `RUNNER_VERSION = 'v8.11.0'` · `SELF_UPDATE_FALLBACK_RUNNER = 'hub-runner-v8.10.mjs'`.

### `scripts/hub-runner-install.sh`

`TARGET_RUNNER="${TARGET:-hub-runner-v8.11.mjs}"` · `FALLBACK_RUNNER="${FALLBACK:-hub-runner-v8.10.mjs}"`

### `scripts/__tests__/hub-runner-guards.test.mjs`

import `hub-runner.mjs` → `hub-runner-v8.11.mjs`

### `scripts/hub-runner.mjs`

맨 위에 "사용 안 함 · 실제 러너 = hub-runner-v8.11.mjs" 경고 주석 추가.

## 증명

```
node --check scripts/hub-runner-v8.11.mjs             → PASS
node --test scripts/__tests__/hub-runner-guards.test.mjs  → 18/18 pass
node --test scripts/test/gh-rate-guard.test.mjs            → 11/11 pass

dry-run 첫 줄:
[hub-runner-v8.11.0 2026-12-07T03:54:29.163Z] 시작 · v8.11.0 · script=hub-runner-v8.11.mjs · …

가드 래퍼 직접 호출:
$ ~/.hub-runner/guards/git push origin main
[guard] git push to main blocked in hub session — 브랜치를 써서 PR 을 열어주세요
exit 1
```

## Kyu 설치 절차 (PR #208 머지 후)

허브 전부 쉴 때 (`all.json` current=null):

```bash
git pull
bash scripts/hub-runner-install.sh
tail -n 5 ~/.hub-runner/launchd.err.log
# 마지막 줄에 v8.11.0 확인
```

## 이전 버전 되돌리기

```bash
TARGET=hub-runner-v8.8.mjs FALLBACK=hub-runner-v8.7.mjs bash scripts/hub-runner-install.sh
```
