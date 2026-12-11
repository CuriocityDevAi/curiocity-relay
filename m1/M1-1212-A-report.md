M1-1212-A · tg 자동 복귀 · 테스트 5/5 · PR #240

- 신규: scripts/tg-session.sh (ensure / --status) · scripts/launchd/com.curiocity.tg-session.plist · scripts/tg-session-install.sh · scripts/__tests__/tg-session.test.mjs · docs/hub-runner.md 절
- REQ1 1분 주기(launchd StartInterval 60) · 세션 없음 또는 앞면이 셸뿐이면 기동, PATH 에 ~/.bun/bin ~/.local/bin /opt/homebrew/bin 포함
- REQ2 살아 있으면 무동작 · 10분 내 3회 기동 후 또 필요하면 30분 쉬고 로그 1줄
- REQ3 짝 맺기·allowlist 는 ~/.claude/channels/telegram/{.env,access.json} 파일 기반 → 재기동 후 유지 (access.json: dmPolicy allowlist, 1명 확인). Kyu 추가 단계 없음
- REQ4 기동 시 ~/.peer-watch/telegram.env 로 "조치 세션 다시 시작됨" 발송 (토큰은 curl stdin 으로 전달 · 출력·로그 없음 · 테스트로 확인)
- REQ5 --status: "tg: 세션 있음 · claude 있음 · 시작 <시각> · 재기동 N회"
- 검증: node --test 5/5 (격리 tmux 서버 -L · 실행 중 tg 세션 무영향, 끝에 tg 생존 확인) · bash -n · plutil -lint OK
- launchd load 안 함. 머지 후 Kyu(Air): `bash ~/projects/curiocity-relay/scripts/tg-session-install.sh` → 시험 `tmux kill-session -t tg` 1~2분 뒤 복귀 + 폰 알림
- 미실측: 실제 launchd 환경에서의 재기동 · claude 첫 실행 시 확인창 가능성(20:58 실기에서는 통과)
- 이연 순증감: 0
