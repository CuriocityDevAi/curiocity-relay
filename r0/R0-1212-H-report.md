R0-1212-H · #253 · APPROVE · blocker 0 · nit 2

머지해도 됩니다. 러너 설치 경로가 다시 막히거나 러너가 멈출 위험은 찾지 못했습니다. (코드는 고치지 않았고, 리뷰 전용 worktree 에서 읽고 돌려 봤습니다.)

### REQ 별 판정
1. **self-update 안전 — 통과.** launchd 와 같은 빈 환경(`env -i HOME·PATH` 만 · LANG 없음)에서 preflight 목록(DEFAULT_SELF_UPDATE_PREFLIGHT) selftest **32/32 통과**. v8.11.10 은 `node --check` 와 이 32개를 통과하므로 설치 조건을 넘습니다. 설치 실패 시 되돌림은 기존 경로 그대로입니다. preflight 가 실패하면 symlink 를 바꾸지 않고 `runner-selfupdate-blocked-*` 만 남기며(5716~5733행), 옛 버전은 계속 돕니다. 이번 PR 은 그 경로를 건드리지 않았습니다.
2. **paste-send 시험 — 결함을 가리지 않음.** 바뀐 건 시험용 tmux 서버의 로케일(LANG·LC_ALL=en_US.UTF-8)과 실패 메시지뿐입니다. 합격 조건 `^PASTE-42 시험$` 줄이 화면에 있어야 한다는 점은 그대로여서, Enter 가 실행되지 않으면 여전히 FAIL 입니다. 한글만 사라진 경우는 "한글이 사라짐(로케일)" 으로 따로 FAIL 합니다. 새 테스트(LANG 없음·`LC_ALL=C`)도 통과했습니다.
3. **peer-watch 막힘 경보 — 통과.** 같은 `버전|시험` 은 24시간에 한 번만 보내고, 기억은 실제로 `sent` 일 때만 남겨서 실패하면 다음 5분에 다시 시도합니다. 1시간 넘은 기록은 지난 일로 무시합니다. 토큰은 `~/.peer-watch/telegram.env` 에서만 읽고, 로그에는 시험 이름·버전·결과만 찍습니다. 토큰·chat id 는 어디에도 찍히지 않습니다. `--dry-run` 은 발송 전에 `'dry-run'` 을 반환합니다. 테스트 63/63 통과(tower-v4 · peer-watch-telegram · preflight-env). 텔레그램 실발송은 하지 않았습니다.
4. **tower — 통과.** 문제 섹션은 0건이면 화면에도 커서 이동에도 없고 ↑↓·Enter 상세가 됩니다. queue 자동 줄과 plan.json 은 `mergeQueueAdds` 로 중복이 제거되고, 닫힌 요구는 `hideClosedTodos` 로 숨겨집니다. "조건 이미 충족" 은 노랑이고 `계획 갱신 안 됨 N분` 도 나옵니다. 112/130/160 스냅샷 고정본이 테스트에 들어 있습니다. fetch 는 `plan-freshness.mjs` 가 로컬 git 읽기(log/show)뿐이라 주기 fetch 가 새로 생기지 않았습니다.
5. **"남은 위험"(hubs-tmux LANG 누락) — 머지를 막을 정도 아님.** 설치된 `com.curiocity.hubs-tmux.plist` 와 repo 템플릿 둘 다 `LANG=en_US.UTF-8` 이 이미 있습니다. 지금 떠 있는 운영 tmux 서버(12-11 16:33 기동)도 LANG 이 있습니다. 위험은 서버가 죽은 뒤 LANG 없는 러너가 먼저 다시 띄우는 경우뿐인데, 60초마다 도는 hubs-tmux launchd 가 LANG 과 함께 서버를 살립니다. 후속 일감으로 충분합니다(nit 1).
6. **바뀐 순서 46줄 — 의견: 첫 화면은 이대로 충분.** 첫 화면은 이미 3줄 + `+N (Enter 로 모두 보기)` 라 24시간 창이 길어도 화면은 늘지 않습니다. 다만 같은 항목의 올림/밀림이 쌍으로 쌓이니, 상세 화면에서 쌍을 한 줄로 묶거나 창을 12시간으로 줄이는 건 나중에 고려할 만합니다. 머지 조건은 아닙니다.

### nit
1. 시험이 이제 LANG 을 UTF-8 로 강제해서, 실제 운영에서 LANG 없이 뜬 tmux 서버의 한글 소실은 selftest 로 잡히지 않습니다. 후속으로 `scripts/hubs-tmux.mjs` 의 `tmux()` spawn env 에 LANG 을 고정하면 시험과 운영이 같아집니다(PR 본문의 "남은 위험" 과 같은 건).
2. 막힘 경보는 `--target imac` 일 때만 확인합니다. 그 경로가 의도(막힌 러너는 옛 코드라 Air 쪽 peer-watch 가 대신 보냄)와 맞지만, 다른 target 으로 돌리면 조용히 건너뛰니 docs/tower.md 나 peer-watch 머리 주석에 한 줄 적어 두면 좋습니다.
