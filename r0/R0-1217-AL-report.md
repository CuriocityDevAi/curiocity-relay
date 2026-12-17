R0-1217-AL · relay #330 CHANGES · blocker 2 nit 3 · 범용 5항 통과 1/해당 1 (해당 없음 3) · 본 head c0dcd061de6e0e463c4f4debe181f0b60790e20c

쉬운 말 결론:
1. 접수 기록은 제때 정직하게 쓰인다. 일감이 relay 에 실제로 올라간 차례에만 "접수됨"을 쓰고, 답이 실제로 올라간 뒤에만 "답 옴"을 쓴다. 꺼져(OFF) 있으면 아무것도 안 쓴다.
2. 커밋이 쌓인다(blocker). "살아 있음" 파일이 30분이 아니라 약 5분마다 커밋된다. 버전 값이 설치본의 relay main sha 인데, 그 sha 가 5분마다 바뀌기 때문이다. 하루 약 288개.
3. 다른 앱은 아직 이 모양을 쓸 수 없다(blocker). 접수 기록에 앱 이름표(`app`)가 없고 자리도 `intake/<앱>/` 이 아니다. 채널 원본에는 이미 `app` 값이 있어서 고치기는 쉽다.

- 막힌 것: 없음(리뷰만 했다. 같은 계정이라 REQUEST_CHANGES 가 막혀서 COMMENT 리뷰 첫 줄에 `판정: CHANGES` 로 올림)
- PR 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/330#pullrequestreview-6385943421 (repo · PR 번호를 올리기 전에 두 번 확인 · 올린 뒤 리뷰 상태 COMMENTED · commit_id = c0dcd061d 확인)
- 워크트리: ~/projects/curiocity-relay-wts/R0-1217-AL (head 에서 detach · 코드 수정 · 커밋 없음)

## blocker
- **B1 intake `app` 필드 없음 · 자리가 평평한 `intake/<id>.json` 만 있음**: `scripts/sim-channel-watch.mjs` 의 `intakeRel` · `normIntake` 와 `scripts/sim-reply.mjs` 의 `intakeAnswered` 둘 다 해당. sim-reply 는 `--app` 을 받으면서도 그 값을 쓰지 않는다. 실채널의 bubbles · fails 레코드에는 이미 `"app":"meros-pos-cd"` 가 있다. 권장: `app = app_id ?? app` → 없으면 설정 기본값 · 자리는 `intake/<app>/<id>.json` · 읽을 때는 옛 자리도 본다 · 시험에 어설션을 넣는다.
- **B2 `_watch.json` 이 30분 규칙을 안 지킴**: `watchVersion()` = 설치 clone 의 `rev-parse HEAD` 이고 `watchDue` 는 version 이 바뀌면 바로 커밋한다. `~/.peer-watch-relay` reflog 를 보면 11:43~12:54 사이에 5분마다 sha 가 바뀌었고, relay main 에는 시간당 43~67개 커밋이 올라온다. 결과는 약 5분마다 커밋. 권장: version = 감시 장치 스크립트 자체의 마지막 커밋(`git log -1 -- scripts/sim-channel-watch.mjs scripts/sim-reply.mjs`) 또는 파일 해시 · 시험 추가.

## nit
1. relay push 가 실패한 차례에도 `issue()` 가 바꾼 `st.alerted` 가 channelSync 의 saveState 로 저장된다. 상한 경고가 올라가지 않았는데 '보냈음'으로 남는다.
2. `st.intake` 에서 blocked · working 항목이 정리되지 않는다(answered 만 7일 뒤 지움).
3. 주석 · PR 본문 · 커밋 제목에 `intake/<id>.json` 이 남아 있다. B1 과 함께 고치면 된다.

## [REQ] 판정
1. 쓰는 규칙: received ↔ relay push 같은 차례 ✅ (relayErr 면 갱신 블록을 건너뜀) · 바뀐 것만 커밋 ✅ (`intakeNext` 가 null 을 돌려줌) · `_watch.json` 30분 ❌ (B2) · OFF ✅ (시작할 때와 도는 중 둘 다) · 소급 없음 ✅ (init · migrateIntake) · sim-reply 는 `done.pushed` 뒤에만 answered ✅ · intake 만 실패하면 종료 0 + 경고 ✅ (중복 답 방지에 동의)
2. E 와 맞물림: 35분 문턱 넘김이 PR 본문에 있음 ✅ · 모양 = 계획 4(d) + `at.blocked` ✅ · 단 `app` 이 빠짐 (B1)
3. 시험: 아래 표
4. 범용 5항: 아래

## 실제로 친 명령 · 종료 코드 · 합계 (로그 = 이 폴더)
| 명령 | 종료 | 합계 | 로그 |
|---|---|---|---|
| `node --test scripts/__tests__/sim-channel-watch.test.mjs scripts/__tests__/sim-reply-intake.test.mjs` | 0 | 53/53 | (대화 출력) |
| `node --test scripts/__tests__/sim-flow2-outbox/outbox.test.mjs` | 0 | 138/138 | outbox.log |
| 망가뜨리기: received 줄 주석(sed · `git checkout --` 로 되돌림 · 커밋 없음) → watch 시험 | 1 | 48 중 4 실패 | break.log |
| `SIM_WATCH_HOME=<scratch> SIM_WATCH_LAUNCHD=skip node scripts/sim-channel-watch.mjs run --dry-run` | 0 | push 안 함 · 실채널 HEAD 전후 beb40c486 그대로 · state.json 없음 | dryrun.log |
| `bash scripts/sim-charter-check.sh --mode report` head / main | 0 / 0 | 36 / 36 | — |
| `gh pr checks 330` | — | charter · dup-gate · sim-unit pass | — |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 | — |
| `gh pr review 330 --request-changes` → 본인 PR 이라 거절 → `--comment` | 1 → 0 | 리뷰 6385943421 | review.md |

## 설계심 범용 5항
1. intake app 필드: **빠짐 (CHANGES)**: B1
2. 레인 수 무관: 해당 없음 (화면 없음)
3. whereOf 레인 3개: 해당 없음
4. 단계 사진 레인 무관: 해당 없음
5. 앱 이름 · 경로 금지: **통과**: 헌장 합계 36 = main 36 · 새 코드에 앱 이름이나 POS 경로가 없음

## 선택지 · 채택 · 이유
- 판정을 올리는 길: A REQUEST_CHANGES · B COMMENT + 첫 줄 판정 → A 가 본인 PR 이라 거절돼서 **B** (발부문 규칙대로)

## 이연 순증감
새로 미룬 것 0 − 끝낸 미룬 것 0 = **0** (blocker 2건은 #330 고침 일감으로 되돌아간다 · 미룬 것 아님)
