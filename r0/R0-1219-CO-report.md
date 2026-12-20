R0-1219-CO · storeport #693 APPROVE · blocker 0 nit 7 · 본 head a87e49c6161a2c823c7fc6fc5755ab3069aa35b5

**쉬운 말 결론**
1. 정말 되나: 매니저가 질문마다 네 단 가운데 하나를 고르고 저장할 수 있다. 다시 열면 고른 그대로 보인다. 다만 봇이 그대로 움직이려면 두뇌 PR #689 가 먼저 들어가야 한다. "사람 먼저" 에서 시간이 지나면 봇이 나서는 동작은 아직 없다.
2. 전과 똑같은가 · 안전한가: 옛 설정은 열기만 해서는 바뀌지 않는다. 잠긴 네 종류는 화면에서도 서버 검사에서도 풀리지 않는다(14/14 거절). 다른 창에서 먼저 저장한 것을 덮어쓰지 않는다. 기존 시험도 전과 같이 초록이다.
3. 머지해도 되나: 된다. 순서는 #689 다음에 #693 을 권한다. 요약에서 쉬운 말이 지워지는 것이 빠진 점과 헷갈리는 글 다섯은 다음 일감으로 넘긴다.

Kyu 확인 항목: 상담봇 관리자의 "누가 답하나". `pnpm --filter @storeport/careagent-admin dev` → http://localhost:4320/who 에서 "할인" 을 사람 먼저 · 15분으로 바꾸고, 요약을 읽은 뒤 적용한다.

## PR 리뷰
- 리포 · 번호를 두 번 확인했다: `CuriocityDevAi/storeport` #693, 가지 M1-1219-BH, head a87e49c6.
- APPROVE 는 같은 계정이라 막혔다("Can not approve your own pull request"). 그래서 COMMENT 리뷰로 올렸고 본문 첫 줄이 `판정: APPROVE` 다.
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/693#pullrequestreview-6432341937 (`storeport/pull/693` 맞음, commit_id a87e49c6)

## 막는 것 다섯 가지 (모두 없음)
| 항목 | 해 본 것 | 결과 |
| --- | --- | --- |
| 열기만 했는데 바뀜 | 판 5 앱 2개를 열기, `linesOf(saved, saved)` | 바뀐 것 0 |
| 잠긴 네 종류 풀기 | 판 6 에서 환불 · 알레르기 · 큰 주문을 빠른 봇 · 똑똑한 봇 · 사람 먼저로, 다른 질문 이름을 "환불"로 바꿔서 `check("app_config")` 에 넣음 | 14/14 거절 |
| 적용 전에 안 보인 변경 | 옛 설정 → (네 단만 켜기 / 봇→사람만 / 섞어 바꾸기) → 저장 → 다시 열기. 저장된 칸의 차이와 요약 줄을 칸마다 견줌 | 칸은 모두 요약에 나옴. 쉬운 말이 지워지는 것만 요약에 없고, 그 줄의 안내에는 보임(nit) |
| 다른 창을 덮어씀 | 기존 시험(판 번호를 견줌) | 통과 |
| 옛 설정이 안 열림 | 판 5 앱 2개 | 열림. 다시 열면 요약 0줄 |

## 375 폭에서 헷갈리는 글 다섯
1. 사람 먼저: "정한 시간 안에 답이 없으면 똑똑한 봇이 나서요" 라고 하지만 그 동작은 아직 없다.
2. "사람 먼저 · 구경만": 위에는 "봇이 나서요", 아래에는 "봇의 답은 기록에만" 이 같이 보여 서로 부딪힌다.
3. 질문 하나만 바꿨는데 "바꾼 것 5개" 로 나온다(알려진 것).
4. 요약에 나오는 `claude-haiku-5-5` 같은 모델 이름. 그리고 "빠른 봇이 모르는 질문과 목록에 없는 가게 질문: 사람 → 똑똑한 봇이 먼저 봄" 은 한 번에 읽기 어렵다.
5. 늘 떠 있는 요약 상자가 줄의 안내("자료가 없어…")를 가린다. "관련 있는 주제" 의 첫 값에 환불 · 큰 주문이 들어 있어 봇이 그것도 답한다고 오해할 수 있다.

## 실제로 친 명령
- `gh pr view 693 -R CuriocityDevAi/storeport --json headRefOid,...` → head a87e49c6, CI 초록(check · route · heavy-mac-pos · heavy-mac-cd). heavy-cloud 는 건너뜀
- `git worktree add --detach ~/projects/storeport-wts/R0-1219-CO origin/pr693` 다음 `pnpm install --frozen-lockfile --offline` → 종료 코드 0
- `npx vitest run` (apps/careagent-admin) → 종료 코드 0, 6 파일, **95/95**
- `npx tsc --noEmit` → 종료 코드 0
- 임시 시험 `tests/_r0/roundtrip.test.ts`(1/1) · `tests/_r0/locked.test.ts`(1/1) → 통과. 돌린 뒤 지웠고, worktree 는 깨끗하다(`git status` 빈칸)
- `gh pr review 693 --approve` → 같은 계정이라 거절. `gh pr review 693 --comment --body-file …` → 성공
- 시험 합계: 기존 95/95 + 임시 2/2. 브라우저 시험은 새로 돌리지 않았고 CI 의 heavy-mac 초록을 그대로 믿었다. VoiceOver · 진짜 폰은 **미검증**
- 진짜 AI · WhatsApp · 결제 · 바깥 호출 0(가짜 API 만 씀). 시험 서버를 켜지 않았다. 코드 수정 · push 0

## 이연 순증감
새로 미룬 것 2(요약에 쉬운 말 지움 넣기 · 헷갈리는 글 다섯 다듬기) − 끝낸 것 0 = **+2**
