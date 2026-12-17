M1-1217-TA · 착지 · relay PR #330 · 설계심 감시 장치 2단계 intake 쓰기

쉬운 말 결론:
1. 감시 장치가 말풍선을 일감으로 넘기는 순간 채널에 "접수됨"을 적고, 허브가 시작 · 막힘 · 끝내면 2분 안에 "작업 중 · 막힘 · 답 옴"으로 바꿔 적는다.
2. 오케가 sim-reply 로 답 · 제안을 올리면 그 말풍선이 "답 옴"이 된다. 감시 장치가 살아 있다는 표시(_watch.json)는 30분마다(값이 바뀌면 바로) 남는다.
3. 시험 53개 모두 통과 · CI 3개 초록 · 실채널에는 아무것도 안 썼다(읽기만 하는 dry-run). 머지되면 Air 설치본은 5분 안에 저절로 바뀐다.

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/330 (가지 M1-1217-TA · 커밋 c0dcd061d · 머지 안 함)
- 워크트리: ~/projects/curiocity-relay-wts/M1-1217-TA
- 리포트 경로: 러너 지시에 따라 이 파일(~/.hub-runner/reports/m1/M1-1217-TA/report.md)에만 씀 · 큐의 `m1/M1-1217-TA-report.md` 는 러너가 올림

## 실제로 친 명령 · 종료 코드 · 합계 (로그 = 이 폴더)
| 명령 | 종료 | 합계 | 로그 |
|---|---|---|---|
| `node --test scripts/__tests__/sim-channel-watch.test.mjs scripts/__tests__/sim-reply-intake.test.mjs` | 0 | 53/53 (기존 34 + 새 19) | final.log |
| `node --test scripts/__tests__/sim-flow2-outbox/outbox.test.mjs` | 0 | 138/138 | outbox.log |
| 망가뜨리기: received 기록 줄 주석(커밋 안 함 · `git checkout --` 로 되돌림) | 1 | 48 중 4 실패 | break.log |
| `SIM_WATCH_HOME=<scratch> node scripts/sim-channel-watch.mjs run --dry-run` (설치본 state 사본 · 실채널 읽기만) | 0 | `_watch` 쓰기 1건(로컬만) · 실채널 main 그대로 beb40c4 | dryrun.log |
| `gh api repos/CuriocityDevAi/curiocity-sim-channel -q .permissions.push` / `git push --dry-run origin HEAD:main` | 0 / 0 | true / 인증 통과 | — |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 | — |
| `gh pr checks` (#330) | — | charter · dup-gate · sim-unit 모두 pass | — |

## 선택지 · 채택 · 이유
- "같은 값" 판정: 상태 기억 vs 매 차례 채널 파일과 견줌 → **채널과 견줌** (push 실패 뒤 저절로 다시 씀 · sim-reply 의 answered 를 덮지 않음).
- sim-reply 의 intake 올리기: 새 git 코드 vs `outbox.publish()` 재사용 → **재사용** (재시도 · `_test/` 규칙 그대로 · `sim/**` 무수정).
- intake 만 실패한 sim-reply: 종료 2 vs 0+경고 → **0+경고** (답은 이미 올라감 · 중복 답 방지).

## 넘겨줄 것
- E(M0-1217-PA) 쪽: `_watch.json` 은 30분마다 커밋되므로 "감시 장치 멈춤 = 10분" 문턱은 **35분 정도로** 맞춰야 거짓 빨강이 안 남 (PR 본문에 적음).
- 머지 뒤 오케: plist 그대로 · peer-watch 가 5분 안에 갱신. 바로 하려면 PR 본문의 `git -C ~/.peer-watch-relay fetch … reset --hard origin/main` 3줄.
- 미검증: 실채널 실제 push(시험 규칙상 안 함) · E 화면과의 실연동 · Kyu 실기(말풍선 → 2~4분 안 "접수됨").

## 이연 순증감
새로 미룬 것 1 (E 의 감시 장치 멈춤 문턱 맞추기 — E 몫) − 끝낸 미룬 것 1 (#309 "2단계 자리 제안" 구현) = **0**
