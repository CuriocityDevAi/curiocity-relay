M1-1211-C · 읽기 전용 보기 중 투입 OK · selftest 4/4 · preflight ok(31/31) · PR #227

# M1-1211-D (= M1-1211-C 재투입) 리포트

- 리포: CuriocityDevAi/curiocity-relay · worktree `~/projects/curiocity-relay-wts/M1-1211-D` · 브랜치 `M1-1211-D` (main push 없음 · 머지 안 함)
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/227 · RUNNER_VERSION v8.11.7

## REQ 결과
1. **글자 보내기 교체 OK**: `scripts/hubs-tmux.mjs` send/send-key = `load-buffer -b <고유이름> -` + `paste-buffer -S -d -t <pane>`.
   - `-S` 필수: 없으면 vis(3) 치환 때문에 `\x03` 이 `^C` 글자로 들어가 `sleep` 이 중단되지 않음(실측).
   - 줄바꿈: 글자 조각을 붙이고 150ms 뒤 `\r` 을 따로 붙임. `-p` 안 씀.
   - 제어 키는 바이트로 보냄: ctrl-c `\x03` · ctrl-u `\x15` · esc `\x1b` · enter `\r`.
2. **보내기 실패 사유 OK**: 어댑터 stderr 첫 줄을 허브별로 기억함. ensurePaneShell 단계, 명령 송신, Enter 재전송, resume 프롬프트 중 어디서 실패해도 `dispatch=send-failed:<사유>` 로 claim note(blocked·kyu)와 로그 `[dispatch-send-failed]`·`[dispatch-fail]` 에 남김. pane busy 재시도 경로와는 분리함.
3. **push 지시 모순 제거 OK**: DEFAULT_WORKTREE_RULE 을 "worktree add --detach … origin/main 후 git switch -c <ID> · 자기 작업 브랜치로 push 하고 PR 을 연다 · main push 금지(가드가 차단) · PR 머지 금지" 로 바꿈. selftest-preamble-worktree-push 는 기준을 반전함(HEAD:main 이 남아 있으면 FAIL). 러너 자신의 HEAD:main push 경로는 그대로 둠.
   - ⚠ 범위 이탈 1건: 상수 정의 위치가 `scripts/lib/hub-preamble.mjs`([BUILD] 목록 밖)라서 상수와 주석만 수정함.
4. **stale started 자동 정리 OK**: 투입할 일(pickNext)이 있는 허브에서 같은 허브 started claim 이 48h 넘게 갱신 없으면(at 파싱 불가 포함) blocked 로 닫고 진행함. note 는 `stale-auto · started Nh 갱신 없음 · 원 at · 원 note: …`, 로그는 `stale-auto · <ID> …` 1줄.
5. **hubview**: 직접 `attach -r` 그대로 둠(grouped view 불필요 · 아래 실측). `TERM=xterm-256color` 를 강제함(hubview.sh·hubview-live.sh).

## 실행 로그 (Air · tmux 3.8a · 격리 소켓, 운영 hub-* 세션 무접촉)
- 수정 전 재현: `script -q /dev/null tmux -L m1t attach -r -t t1` 를 붙인 상태 → `list-clients` 에 `read-only` → `send-keys -l 'echo hi'` = `client is read-only` rc=1. paste-buffer 는 rc=0 이고 실행됨.
- 수정 후 어댑터: `send 'sleep 20\n'` → `send-key ctrl-c` → `send 'echo 시험\n'` → 화면에 `시험` 출력 · 없는 칸 = `tmux paste-buffer 실패: can't find pane: %9999` rc=1 · 버퍼 잔존 0.
- 클로드코드: 같은 읽기 전용 client 가 붙은 칸에서 `claude --model haiku` 를 띄우고 `도구 쓰지 말고 PASTE-OK 라고만 답해` + Enter 투입 → `⏺ PASTE-OK` 응답(실행됨). `HUBS_TMUX_ENTER_GAP_MS=0` 에서도 실행됨(`GAP0-OK`). 기본값 150ms 는 안전 여유로 유지.
- selftest: `--selftest-m1211c-paste-send` OK(`send-keys 거절(client is read-only)` 재현 + paste 로 send·ctrl-c·Enter 성공 + send-failed 사유 기록) · `--selftest-m1211c-stale-claim` OK · `--selftest-preamble-worktree-push` OK · `--selftest-m1211b-tmux-backend` OK → 4/4.
- preflight(DEFAULT_SELF_UPDATE_PREFLIGHT 31개 · 신규 2개 포함) 31/31 통과.
- **미검증**: MBP 에서 ssh 를 거친 hubview 상태의 실투입(Air 로컬 직접 attach -r 로만 실측함). 러너 v8.11.7 self-update 이후 실제 큐 투입도 미검증.

## Kyu 실기 (PR 본문에 체크박스 있음)
- MBP cmux 5칸을 hubview 로 보는 상태에서, 오케가 큐에 넣은 일감이 그 칸에 들어가는지 확인.

## 참고
- 지금 Air 에는 `view-m0~r0` grouped 세션에 attach -r client 5개가 붙어 있음(MBP 보기로 추정). v8.11.7 이 반영되면 이 상태에서도 투입됨. grouped 세션은 이제 필요 없으니 hubview 를 직접 attach -r 로 다시 띄우면 됨.
- 이 세션의 preamble(HEAD:main push 지시)과 큐 지시(main push 금지)가 서로 달라 큐 지시와 가드를 따름 → 브랜치 push + PR.

## 이연 순증감
- 해소 2: push 지시 모순 · stale started 수동 종결
- 신규 1: Kyu 실기(MBP hubview 상태 실투입)
- 순 −1
