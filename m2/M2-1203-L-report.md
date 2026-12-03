PR #156 · 고아 0 ✓ · PID 재사용 ✓ · nit ✓ · 테스트 5/5

## 작업 요약

### 브랜치: `feat/sim-w6-tunnel` (PR #156)
커밋: a8be4096b (HEAD)

### [REQ 1] sim-tunnel.sh 백그라운드 모드 + PID 파일
- `--background`: `~/.hub-runner/sim-boot/tunnel.pid` 에 PID 기록 · 기존 PID 살아 있으면 재사용(exit 0) · 죽어 있으면 PID 파일 정리 후 재시작
- `--stop`: PID 파일로 프로세스 종료 + 고아 0 출력
- `docs/sim-tunnel.md` §7 전면 재작성: PID 파일 경로 · 재사용/정리 규칙 · 호출 측 `trap EXIT INT TERM` 예시 · `pgrep -f cloudflared` 고아 확인 방법

### [REQ 2] nit — `✗ 권한 600 아님` >&2 + QRIS 비활성 메시지
- `scripts/sim-boot-storeport.sh`: W-5 Xendit 키 로드 블록이 이 브랜치에서 의도치 않게 삭제되어 있었음 → 복원
- `echo "✗ 권한 600 아님"` → `echo "✗ ${_XENDIT_ENV_FILE} 권한 600 아님 — QRIS 비활성 (chmod 600 필요)" >&2`
- `XENDIT_SECRET_KEY` / `XENDIT_WEBHOOK_TOKEN` MEDUSA_ENV 재추가

### [REQ 3] 가짜 바이너리 테스트
`scripts/test/sim-tunnel.test.sh` 신규 — cloudflared 미설치 환경에서 실행 가능
결과: PASS=5 FAIL=0

### 추가 (non-blocking nit)
`docs/sim-tunnel.md` §3-4 오타 수정: `tunelUUID` → `tunnelUUID`

## PR 댓글
https://github.com/CuriocityDevAi/curiocity-relay/pull/156#issuecomment-7372680220
