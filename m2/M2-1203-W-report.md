#167 APPROVE · diff 버전만 ✓ · preflight ✓

## 검증 결과

### [REQ1] diff 버전·주석만 ✓
변경 3줄: 헤더 주석 v8.8.0→v8.8.1 · v8.8.1 목적 주석 1줄 추가 · RUNNER_VERSION 상수 v8.8.1. 동작 코드 변경 없음.

### [REQ2] install TARGET + preflight selftest ✓
- `scripts/hub-runner-install.sh` line 23: `TARGET_RUNNER="${TARGET:-hub-runner-v8.8.mjs}"` → PR 대상 파일 일치
- DEFAULT_SELF_UPDATE_PREFLIGHT 20개 + node --check = 21 항목
- 동작 미변경으로 v8.8.0 통과 preflight 그대로 유지

### [REQ3] 재기동 후 확인 2줄 ✓
1. `[hub-runner-v8.8.1` boot 메시지 — line 653 패턴 근거 맞음
2. `partial-but-safe exec 실패` 로그 소멸 — gh-runner-watchdog.mjs line 525 warn 경로 · #165 오판 차단 fix 적용 증거 맞음

## 결론
APPROVE. PR 코멘트 등록 완료. 머지 가능.
