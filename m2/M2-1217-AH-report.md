M2-1217-AH · 착지 · relay PR #336 · re-proposal 분류 됨 · ae3d 모양 re-proposal · 시험 69/69 · head 890bc89b3

쉬운 말 결론 3줄
1. Kyu 가 올라온 제안(시안) 위에 말풍선을 달면, 이제 감시 장치가 "제안 위 말풍선 · 다시 제안" 일감을 낸다. 일감에는 부모 말풍선 · 제안 번호 · 시안 경로 · 새 말이 들어가고, 할 일은 시안 2개를 다시 올리는 것이다.
2. 템플릿과 분류 코드에 앱 이름 · POS 경로 · 업무 용어가 없다. 앱은 기록의 `app` 이름표로만 구분하므로 Todoboss · CareAgent · Wing 도 그대로 쓸 수 있다.
3. 실채널은 안전하다. 실채널에 쓴 것은 0건이고, dry-run 은 "새 항목 없음"으로 끝났다. 이미 본 ae3d 도 다시 나가지 않았다.

## 바뀐 것 (relay 브랜치 M2-1217-AH · 커밋 890bc89b3)
- `scripts/sim-channel-watch.mjs`
  - `proposalOf(b)` 추가: `on_proposal`(새 모양) → `testid[]`/`targets[]` 의 `proposal`(옛 모양) 순으로 본다.
  - `newItems` 가 고르는 kind 에 `re-proposal` 을 넣었다.
  - `KIND_LABEL['re-proposal']` = "제안 위 말풍선 · 다시 제안".
  - 템플릿 고르기를 `TPL_OF` 표로 바꿨다.
  - 템플릿 값 도우미 `reProposalVars` 추가.
- 새 템플릿 `scripts/sim-watch-templates/re-proposal.md`
  - 부모 말풍선(`chain_from_bubble_id` → 없으면 `on_proposal.bubble`) · 제안 번호 n · `proposals/<부모>/<n>/index.html` · 새 말 원문 · fail-proposal 과 같은 올리는 법(`--on-top-of <부모>/<n>`). 모르는 값은 "(모름)".
- 시험 +8 · 고정물 `scripts/__tests__/fixtures/sim-watch/re-proposal-ae3d.json`(ae3d 채널 레코드 모양 그대로 · 글자만 중립 문구로 바꿈 · 개인정보 없음).
- 분류 우선순위: fail-proposal · fail-issue(실패 케이스에 묶인 말풍선) > re-proposal > bubble.

## 실제로 친 명령 · 종료 코드 · 합계
- `node --test scripts/__tests__/sim-channel-watch.test.mjs scripts/__tests__/sim-reply-intake.test.mjs` → exit 0 · 69/69 pass. main 기준선(origin/main archive) 61/61 이므로 +8.
- `node --test scripts/__tests__/sim-flow2-outbox/outbox.test.mjs` → exit 0 · 138/138.
- 망가뜨리기(scratch 복사본 · 커밋 안 함): re-proposal 분기를 빼면 63 중 5 fail(새 시험 5개 빨강).
- `SIM_WATCH_HOME=<scratch>(설치본 state.json 사본) SIM_WATCH_LAUNCHD=skip node scripts/sim-channel-watch.mjs run --dry-run` → exit 0 · "(dry-run) channel push 안 함 · 새 항목 없음".
  - 설치본 state.json 은 바뀌지 않았다(cmp 동일).
  - 실채널 스캔: seen 이 있으면 0건 · seen 을 빼면 ae3d 만 `re-proposal` 이고 나머지 옛 말풍선은 `bubble`.
- `bash scripts/sim-charter-check.sh --mode report` → exit 0 · 합계 36 (main 36 · 늘지 않음).
- `git merge-tree --write-tree origin/main HEAD` → exit 0 · 충돌 없음.
- `gh pr checks 336` → charter · dup-gate · sim-unit 모두 pass.

## 선택지 · 채택 · 이유
- 선택지:
  - A: 템플릿 고르기 줄만 바꾸고 값은 원문 인용(QUOTES)에 묻는다.
  - B: 도우미 `proposalOf` · `reProposalVars` 와 템플릿 전용 자리를 둔다.
- 채택: B
- 이유: 부모 id · n · 시안 경로가 본문에 명시돼야 받은 허브가 처음부터 다시 진단하지 않는다. 분류와 렌더가 같은 판정 함수를 쓴다. 손댄 곳은 파일 주인 범위(`sim-channel-watch.mjs`) 안이다. 다만 "kind 고르기 · KIND_LABEL · 템플릿 고르기 줄만" 이라는 지시보다 도우미 2개만큼 넓다.

## 범용 5항
1. intake app 필드: 기존 `intake/<app>/<id>.json` 길을 그대로 탄다. 시험으로 고정했다.
2. 레인 수 무관: 해당 없음.
3. whereOf 레인 3개: 해당 없음.
4. 단계 사진 레인 무관: 해당 없음.
5. 앱 이름 · 경로 금지: 템플릿 검사 시험이 있고, charter 합계 36 = main.

## 그 밖
- 화면 쪽 G 가 `on_proposal` 을 저장하면 바로 이 길을 탄다(새 모양 시험 있음).
- Air 설치본: launchd 는 `~/.peer-watch-relay/scripts/` 의 스크립트와 템플릿을 그대로 쓴다. 머지 뒤 peer-watch 가 main 으로 맞추면 끝이고 다시 설치할 필요가 없다. 스크립트가 바뀌어 `_watch.json` version 이 한 번 바뀐다.
- 미검증:
  - 머지 뒤 실제 Air 에서 re-proposal 일감이 발부되는지는 확인하지 못했다(새 제안 위 말풍선이 생겨야 확인된다).
  - 받은 허브가 `--on-top-of` 로 실제로 올리는 것도 확인하지 못했다.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0)
