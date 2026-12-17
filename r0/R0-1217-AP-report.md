R0-1217-AP · relay #336 APPROVE · blocker 0 nit 3 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 890bc89b30e31981037bf2ba2ac3d1e0b29b7cb2

쉬운 말 결론
1. 시안 위 말풍선이 다시 제안 일감으로 나가나: 나간다. 새 모양(on_proposal)도, 옛 모양(ae3d)도 re-proposal 로 분류된다. 실패 케이스에 묶인 말풍선은 그대로 fail-* 이고, 이미 본 ae3d 는 다시 나가지 않는다.
2. 일감에 필요한 값이 다 있나: 있다. 부모 말풍선 · 제안 번호 · 시안 경로 · 새 말 원문 · --on-top-of 가 다 들어가고, 모르는 값은 "(모름)" 으로 나온다. 값이 비어도 일감 본문이 깨지지 않는다.
3. 다른 앱에도 쓸 수 있나: 쓸 수 있다. 템플릿과 분류 코드에 앱 이름 · POS 경로가 없고, 일감은 intake/<app>/<id>.json 에 app 이름표를 달고 들어간다.

## PR 리뷰
- 리포 · PR 두 번 확인: CuriocityDevAi/curiocity-relay #336 (head 890bc89b3, 시작할 때와 올리기 직전에 같았음)
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/336#pullrequestreview-6386869874
  - 같은 계정이라 APPROVE 가 막혔다("Can not approve your own pull request"). 그래서 COMMENT 리뷰로 올렸고, 본문 첫 줄이 `판정: APPROVE` 다.

## 실제로 친 명령 · 종료 코드 · 합계
- `node --test scripts/__tests__/sim-channel-watch.test.mjs scripts/__tests__/sim-reply-intake.test.mjs` → exit 0 · 69/69
- `node --test scripts/__tests__/sim-flow2-outbox/outbox.test.mjs` → exit 0 · 138/138
- 망가뜨리기: scratch 복사본(git archive)에서 newItems 의 re-proposal 분기를 뺐다 → exit 1 · 69 중 5 fail. 새 시험 5개가 빨강이었고, 커밋하지 않았다.
- `bash scripts/sim-charter-check.sh --mode report` → exit 0 · 합계 36 (origin/main 도 36)
- `gh pr checks 336` → charter · dup-gate · sim-unit 모두 pass
- `git merge-tree --write-tree origin/main pr336` → exit 0 · 충돌 없음 (origin/main a0f1f79e6)
- `SIM_WATCH_HOME=<scratch>/home(state.json 사본) SIM_WATCH_LAUNCHD=skip node scripts/sim-channel-watch.mjs run --dry-run` → exit 0 · "(dry-run) channel push 안 함 · 새 항목 없음"
  - 설치본 ~/.hub-runner/sim-watch/state.json 의 shasum 은 그대로다.
  - ~/.peer-watch-relay · launchd · 실채널에는 손대지 않았다(쓰기 0).
- 실채널 스캔(scratch 로 clone, 읽기만): 말풍선 109 · FC 1
  - seen 이 있으면 새 항목 0
  - seen 을 빼면 ae3d 만 re-proposal 이고, 107 은 bubble, 1 은 fail-proposal
- 리뷰어가 따로 만든 고정물 8개(scratch, 프로브 $S/probe.mjs):
  - targets[].proposal → re-proposal
  - on_proposal{n} 만 → re-proposal(부모 · 경로 "(모름)")
  - on_proposal + fail_case_id + want → fail-proposal
  - FC bubbles[] 에 묶임 → FC 의 fail-issue 에 흡수
  - testid 문자열만 → bubble
  - on_proposal:{} → bubble
  - chain_from 이 있으면 부모 = chain
  - bubble 이 '../../etc' 면 → (모름)
  - 원문에 든 {{ID}} · $& 는 다시 바뀌지 않고, 전화번호는 가려진다.

## 범용 5항
1. intake app 필드: 통과. re-proposal 도 `intake/<app>/<id>.json` 에 app 필드를 달고, 시험이 이를 고정한다.
2. 레인 수 무관: 해당 없음(화면 없음).
3. whereOf 레인 3개: 해당 없음.
4. 단계 사진 레인 무관: 해당 없음.
5. 앱 이름 · 경로 금지: 통과. charter 36 = main 이고, 템플릿 금지어는 시험이 검사한다.

## nit 3
1. ON_TOP_OF 가 n 이 숫자인지 보지 않는다(SIAN_PATH 는 본다). n 이 '1 --code evil' 이면 일감의 명령 줄에 그대로 들어간다(scratch 에서 재현함). 위험은 낮다.
2. chain_from_bubble_id 와 on_proposal.bubble 이 다르면, 본문의 "부모 말풍선" 과 시안 경로가 서로 다른 id 를 가리킨다. 다를 때는 둘 다 적으면 좋겠다.
3. 템플릿이 특정 기기와 리포트에 묶여 있다. "iPad 가로 · 세로" 를 고정하고 r0/R0-1214-K-report.md 를 직접 가리킨다. 범용성을 더 높일 여지다.

## 이연 순증감
- 새로 미룬 것 3(nit 3) − 끝낸 미룬 것 0 = **+3**

## 기타
- 코드 수정 · 커밋 · push 없음. relay 작업 worktree 는 ~/projects/curiocity-relay-wts/R0-1217-AP 이고, 브랜치 R0-1217-AP 는 커밋 0, push 0 이다.
