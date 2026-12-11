M1-1212-C · 실패 기억 정리 · tg 전용 활성 · 테스트 10/10 · PR #242

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/242 (브랜치 M1-1212-C · 머지 안 함)
- 실패 기억 위치: `~/.claude/mcp-needs-auth-cache.json` 의 `plugin:telegram:telegram` {timestamp,id} → 재기동 직전 그 항목만 삭제
- tg 전용: 전역 settings.json enabledPlugins telegram=false (`--enable-only`, 설치 스크립트가 자동) · tg 세션만 `--settings ~/.hub-runner/tg-session/tg-settings.json`(true) · 되돌리기 `tg-session.sh --revert`
- allowlist(access.json) 미접촉 → 짝 맺기 유지
- 변경 파일: scripts/tg-session.sh · tg-session-install.sh · scripts/__tests__/tg-session.test.mjs · docs/hub-runner.md · bash -n OK
- 미검증: 실제 claude 에서 `--settings`(true)가 전역 false 를 덮는지(플러그인 연결 시 봇 polling 충돌 위험이라 실행 안 함) → 머지 후 Air 에서 kill-session → 폰 `hi` 답으로 확인 필요
- 이연 순증감: 0
