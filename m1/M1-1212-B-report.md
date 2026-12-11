M1-1212-B · tg PATH 수정 · bun 감시 · 문구 4종 · 테스트 18/18 · PR #241

## 한 일
- tg-session.sh: 기동 명령 `exec env PATH=<~/.bun/bin:~/.local/bin:/opt/homebrew/bin:…> claude …` (tmux 전역 PATH 의존 제거)
- ensure: claude 있어도 bun 자식 2분 넘게 없으면 재기동 (반복 실패 가드 유지)
- 기동 후 60초 안에 bun 확인 → 성공/실패 알림 + 로그
- `--status`: 시작 시각 1970 수정(list-sessions 로 조회) · `bun 있음/없음` 표시
- peer-watch.mjs 문구: 경보·복구 × Air/iMac (기기·장소·무엇이·의심 원인). 시각은 기존 WIB 유지
- docs/hub-runner.md 해당 절 갱신
- 문구 4종: tg 성공 · tg 실패 · peer-watch 경보 · peer-watch 복구

## 테스트
- tg-session.test.mjs 6건 + peer-watch-telegram.test.mjs 12건 = 18/18 통과 · bash -n 통과 · peer-watch --selftest OK
- 신규: PATH 가 명령에 포함됨 · bun 없음→실패 알림→2분 전 무동작→2분 후 재기동 · 문구 정규식 · status 1970 없음

## PR
https://github.com/CuriocityDevAi/curiocity-relay/pull/241 (브랜치 M1-1212-B · 머지 안 함)
머지 후 Air: `bash scripts/tg-session-install.sh` → `tmux kill-session -t tg` → 폰에 새 문구 → 봇에 `hi` 답 확인

## 이연
순증감 0 (신규 이연 없음). 실기(Air) 검증은 머지 후 Kyu 확인 항목.
