PR #167 · install TARGET scripts/hub-runner-v8.8.mjs · 버전 v8.8.1 ✓ · preflight ✓

## 작업 요약

- **변경 파일**: `scripts/hub-runner-v8.8.mjs`
- **변경 내용**: RUNNER_VERSION `v8.8.0` → `v8.8.1`, 헤더 주석에 "v8.8.1 = #165 watchdog lib 적용 재기동용(동작 변경 없음)" 추가
- **node --check**: OK
- **preflight selftest** (`--selftest-selfupdate-preflight`): 21개 모두 status=0 OK

## 머지 후 확인 방법

1. 러너 로그(`~/.hub-runner/*.log`)에서 `[hub-runner-v8.8.1` boot 메시지 등장 확인 → self-update가 v8.8.1을 받아 재기동된 것.
2. `partial-but-safe exec 실패` 로그 소멸 확인 → #165 watchdog lib 수정이 실제로 적용된 것.
