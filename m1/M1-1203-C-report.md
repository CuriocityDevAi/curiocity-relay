relay PR #145 · remote=curiocity-relay ✓ · sample-toy READY ✓ · 정리 ✓ · meros 하드코드 0 ✓ · 테스트 4/4

## 작업 리포 확인
- remote: `https://github.com/CuriocityDevAi/curiocity-relay.git` (curiocity-relay) ✓
- worktree: `~/projects/curiocity-relay-wts/M1-1203-C` · 브랜치 `feat/sim-p3-boot`

## PR
- **#145** https://github.com/CuriocityDevAi/curiocity-relay/pull/145
- 커밋: `0b569defc` feat(sim-boot): M1-1203-C — teardown.on 동적 처리 · data_source/app_fixtures 전달 · bash 3.2 빈 배열 버그 수정 · sim-try 1줄 래퍼

## 변경 파일

### scripts/sim-boot.sh (+34/-10)
1. `teardown.on` JSON 배열 → bash 신호명 변환 (`_on_to_sigs`) → `trap _cleanup $TRAP_SIGS` 동적 등록
2. `data_source.select.rule` → `SIM_DATA_SELECT_RULE`, `app_fixtures` → `SIM_APP_FIXTURES` env export (boot.cmd 전)
3. bash 3.2 빈 배열 버그 수정: `${RESOLVE_ARGS+"${RESOLVE_ARGS[@]}"}` → 레인 올바르게 표시 (ca,la)

### scripts/sim-try.sh (1줄 래퍼로 교체)
```bash
exec "$(dirname "$0")/sim-boot.sh" "${1:-sample-toy}" "${@:2}"
```

## 실측 결과
| 항목 | 결과 |
|------|------|
| `sim-boot.sh sample-toy --port 8099 --no-shell` | READY 8099 · 레인 ca,la ✓ |
| teardown (SIGTERM) | 정리 완료 ✓ |
| `sim-try.sh sample-toy --port 8099 --no-shell` | READY ✓ |
| `sim-schema-check.sh` | 위반 0건 · exit 0 ✓ |
| 앱 이름 하드코드 | 0 ✓ |
