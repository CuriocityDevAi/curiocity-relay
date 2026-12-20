M3-1219-BG · storeport #695 APPROVE · blocker 0 nit 5 · 본 head c81a9fe9fbe477ca5eb019682c0147bf5eb061b6

쉬운 말 결론
1. 정말 되나: 된다. Wing 이 서명해 보낸 글을 가짜 AI 두뇌가 받아 답하고, 매니저 답도 같은 창으로 온다. 기존 시험 1273개와 내가 따로 짠 공격 시험 7개가 모두 초록이다.
2. 안전한가: 틀린 서명이나 오래된 서명, 남의 대화와 남의 주문, 스위치 꺼짐, 같은 글 두 번, 로그 누출을 모두 확인했고 막는다. 새 표 2개만 만들고, 바깥으로 나가는 부름은 0이다.
3. 머지해도 되나: 된다(남은 것은 nit 5개). 머지는 오케가 heavy-mac 두 검사가 초록인 것을 본 뒤에 한다(리뷰를 쓸 때 아직 도는 중이었다).

막힌 것: 없음. Kyu 확인 항목: 없음.

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/695#pullrequestreview-6432597071 (storeport/pull/695 맞음)
- 같은 계정이라 approve 가 막혔다("Can not approve your own pull request"). 그래서 COMMENT 리뷰로 올렸고, 본문 첫 줄은 `판정: APPROVE` 다. 리뷰가 본 commit_id 는 c81a9fe9 다.

## 실제로 친 명령 · 종료 코드 · 합계
- `gh pr view 695 -R CuriocityDevAi/storeport --json headRefOid,...` → head c81a9fe9fbe477ca5eb019682c0147bf5eb061b6 (시작과 끝 모두 같음)
- `git worktree add --detach ~/projects/storeport-wts/M3-1219-BG c81a9fe9` → `pnpm install --frozen-lockfile --offline` exit 0
- `npx vitest run` (apps/careagent-brain) → exit 0 · Test Files 22 · Tests 1273 passed (BN 리포트의 1273과 같음 = 전과 똑같이 초록)
- `npx tsc --noEmit` → exit 0
- 공격 시험 `tests/zz-probe-bg.test.ts`(임시, 커밋 안 하고 지움) → 7/7 passed
  - DB 죽음 → 500 server_error · 두뇌 0 · 로그에 손님 글 · 번호 0
  - 두뇌 미연결 → 500 · 서버 살아 있음
  - 스위치 꺼짐 → 403 · 다섯 칸 · 두뇌 0
  - 서명: 대문자 hex · 앞 공백 · 빈 문자열 · 다른 열쇠 · 본문 끝 공백 → 모두 401 · 두뇌 0
  - 같은 서명 본문 재전송 → 두뇌 1번 · 동시에 두 번 → 두뇌 1번
  - 켜졌지만 설정 없는 앱 → 거절
- 시각 ±301초 · 남의 방문자 · 남의 주문(order-2 · 서버가 다른 주문을 돌려줌 · 시간 지난 proof) · 늦은 답 버림은 기존 시험이 덮고 있어 그 결과를 읽었다.
- `gh pr review 695 --approve` → 실패(자기 PR) → `gh pr review 695 --comment -F review.md` exit 0
- GitHub CI: markers-and-forbidden · check · changes-filter · route SUCCESS · heavy-cloud SKIPPED · heavy-mac-pos/cd 도는 중(빨강 없음)
- 진짜 AI · 진짜 결제 · 진짜 WhatsApp · 바깥 호출 0. 8094/8095 · 실채널 · 러너 relay 폴더에는 쓰지 않았다. 워크트리는 지웠다.

## nit 5 (리뷰 본문에 적음)
1. `door.ts:250` `inbox.emit` 이 동기로 throw 하면 asked 만 남고, 같은 ask_id 로 다시 보내도 두뇌에 가지 않은 채 45초 뒤 failed 가 된다. 고칠 줄은 `Promise.resolve().then(() => inbox.emit(...))` 이다(리뷰에 그대로 적음).
2. 손님 주소 머리글이 서명 밖에 있다(BN 의 "다음 일감"과 같음).
3. Counter 는 5만 개를 넘으면 모든 한도를 비우고, languages Map 은 끝없이 자란다.
4. 서명 열쇠가 앱 전체에 하나다.
5. PG `all()` 이 대화 전체를 매번 읽는다. 시험 하나 더 있으면 좋겠는 것: 두뇌 미연결 뒤 재시도.

## 선택
- 판정 올리는 법: (A) approve / (B) COMMENT + 첫 줄 판정. A 가 같은 계정이라 막혀서 B 로 올렸다.

## 이연 순증감
새로 미룸 3(nit 1 · 3 · 4, BN 목록에 없던 것) − 끝낸 미룸 0 = **+3**

## 미검증
heavy-mac-pos/cd 결과(리뷰를 쓸 때 도는 중) · 실제 PG 서버를 띄운 HTTP 흐름(기존 web-chat-postgres 시험 1개가 1273 안에서 초록인 것만 봄) · 진짜 Wing 이 만든 서명.
