M1-1219-BJ · storeport #691 APPROVE · blocker 0 nit 8 · 본 head 598dbe9359e3c34c9ebce382f1df89bbc87d09f6

## 쉬운 말 결론
1. **정말 되나:** 된다. 시안의 묻기 칸 · 질문 3줄 · 답 · 사람에게 넘김 · 최소화 · 넓은 화면(5장)의 모든 상태를 이 약속으로 그릴 수 있다. 아직은 약속(자료의 모양)일 뿐이라, Wing 안에서 실제로 대화가 되려면 W2(서버)와 W3(화면)가 있어야 한다.
2. **전과 똑같은가 · 안전한가:** 옛 판 자료는 모두 그대로 받는다. 화면이 적은 값만으로 남의 주문이나 남의 대화를 볼 수 있는 칸은 없다. 기존 시험은 410개 모두 초록이고, CI 9개도 모두 초록이다.
3. **머지해도 되나:** 된다. nit 8개는 W2 와 W3 가 만들 때 보면 된다. #689 와 합치는 차례는 PR 본문대로 오케가 챙긴다.

- PR 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/691#pullrequestreview-6432266229 (`CuriocityDevAi/storeport` #691 맞음 · 리뷰가 붙은 커밋 598dbe93 · 첫 줄 `판정: APPROVE`)
- 같은 계정이라 APPROVE 는 막혔다("Can not approve your own pull request"). 그래서 COMMENT 리뷰로 올렸다.
- Kyu 확인 항목: 없음.

## 본 것
- head 를 시작할 때 다시 확인했다: `598dbe9359e3c34c9ebce382f1df89bbc87d09f6` (바뀌지 않음).
- 읽은 것: `queue/m0/M0-1219-BJ.md` · `m0/M0-1219-BJ-report.md` · PR 본문 · `packages/careagent-contracts` 의 바뀐 것 전부(web-chat · message · connector · check · decision · app-config · lock) · 시안 `wing-design-20261220` 의 CAsk · CAnswer · CHandoff · CMin · WAsk와 README 의 "묻기 칸" · 설계서의 "Wing 안 상담봇" · "같은 사람인지 아는 세 길" · "안전 규칙" 절 · Wing 의 `src/wing/pickup/server.ts`.

## REQ 별 결과
1. **시안의 상태 대기:** 못 그리는 상태 0. 질문 3줄 = `prepared`(3까지) · 답 = `lead`+`more`+`source_label` · 픽업 카드 = `use_pickup_time` · 이어 물을 질문 = `ask` · 사람에게 = `handed_off`+`continue_whatsapp`+`reply_when` · 최소화 = 마지막 `lead` · 기다림 = `waiting` · 오류 = `ok:false` / `failed` / `chat_off`. Wing 의 픽업 고르기 `{storeId, date, window}` 가 약속의 `PickupChoice` 와 그대로 맞는다. "Keep browsing"(창 닫기) 칩은 화면에 늘 붙는 칩으로 그리면 된다(nit 8).
2. **남의 주문 · 남의 대화:** 화면이 적을 수 있는 칸을 하나씩 봤다. `app_id`(서명된 `app_id` 와 같아야 함) · `language` · `after` · `ask_id` · `text` · `prepared_id` · `view`. 어느 칸으로도 다른 대화나 다른 주문을 고를 수 없다. 대화는 서버가 쿠키 방문자 / `user_id` 로 고르고, 주문은 서명된 `own_order` 로만 읽는다. 구멍은 아니지만 더 막을 곳은 두 군데다: `checkOwnOrderFor` 가 시간이 지난 뒤 읽은 답을 통과시킴(nit 1), 앞날의 `proven_at` 을 받음(nit 2). 고칠 한 줄은 리뷰에 적었다.
3. **새로고침 · 두 탭 · 서버가 늦음 · 끊겼다 돌아옴:** 새로고침과 새 탭은 `after:0` 으로 열고, 대화가 바뀌면 `conversation_id` 로 알아챈다. 같은 `ask_id` 로 다시 보내면 한 번만 처리된다. 늦으면 `waiting.bot` 과 `poll` 로 기다린다. 모자란 곳: 사람이 답한 뒤 `poll_after_seconds: null` 이라 사람의 다음 글이나 다른 탭의 글을 다음에 열 때까지 못 본다(nit 3). 서버가 죽었을 때 Wing 서버가 `server_error` 를 스스로 만들고, 시간이 지나면 `failed` 를 쌓는 줄이 없다(nit 4). 실제 브라우저는 **미검증**이다(화면이 아직 없다).
4. 시작 03:09 → 리뷰를 올림 03:14 WIB 무렵 → 리포트. 30분 안.

## nit 8 (전부 리뷰 본문에 있음)
1. `checkOwnOrderFor` 가 `read_at ≥ valid_until` 인 답을 통과시킴 (한 줄 고침 적음)
2. `web_chat_request` 가 앞날의 `proven_at` 을 받음 (한 줄 고침 적음)
3. 사람이 답한 뒤 다시 묻지 않아 사람의 다음 글이나 다른 탭의 글을 놓침 → W2 는 다시 물을 시간을 계속 주고, W3 는 창을 열 때와 탭이 다시 보일 때 묻는다
4. 서버가 죽거나 늦을 때 Wing 서버가 만드는 `server_error` 와 시간이 지나면 쌓는 `failed` 를 README 에 적기
5. 한 번만 처리하는 `ask_id` 는 대화 안에서 세기 (W2)
6. 방문자 쿠키의 수명과 로그아웃 때 지우는지 정하기 · 주문 답이 24시간 뒤에도 `lines` 에 남음
7. 상품 카드에 고른 크기(variant)가 없음 · `open_product` 는 id 를 주는데 Wing 주소는 handle 을 씀
8. "Keep browsing" 칩은 화면에 고정으로 붙이기 (W3)

## 실제로 친 명령
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| `gh pr view 691 -R CuriocityDevAi/storeport --json …` | 0 | head 598dbe93 · CI 9개 모두 SUCCESS(heavy-cloud-shard 는 SKIPPED) · MERGEABLE |
| `git worktree add --detach ~/projects/storeport-wts/M1-1219-BJ 598dbe93` + `pnpm install --frozen-lockfile --prefer-offline --ignore-scripts` (약속 · 두뇌만) | 0 | - |
| `packages/careagent-contracts` 에서 `npx vitest run` | 0 | 11 파일 · 410 통과 · 실패 0 |
| `packages/careagent-contracts` 에서 `npx tsc --noEmit` | 0 | 오류 0 |
| 임시 시험 `tests/zz-probe.test.ts` (돌린 뒤 지움 · git status 깨끗함) | 0 | 끝을 찔러 본 9건 → nit 1 · 2 를 찾음. 옛 판 `orders_query` v2 · v3 모두 받음 |
| `gh pr review 691 --approve` | 실패(같은 계정) | - |
| `gh pr review 691 -R CuriocityDevAi/storeport --comment --body-file review.md` | 0 | 리뷰 6432266229 · COMMENTED · commit 598dbe93 |
| `git worktree remove --force ~/projects/storeport-wts/M1-1219-BJ` | 0 | 지움 |

- 두뇌(1001)와 관리자 화면 시험은 새로 돌리지 않았다. "무거운 검사는 새로 걸지 않는다"에 따라 CI 초록(heavy-cloud · heavy-mac-*)으로 갈음했다.
- #689 와 합친 시험은 **미검증**이다(PR 본문의 결과를 그대로 믿음).
- 코드 수정 0 · PR 가지 push 0 · 진짜 AI · 결제 · 메시지 · 바깥 호출 0 · 실채널 · 8094/8095 · 러너 relay 폴더 · Air 설치본에 쓴 것 0.

## 이연 순증감
+0 (새로 미룬 것 0: nit 8 은 리뷰에 남겨 W2 · W3 에 넘겼고, 새 일감으로 미룬 것은 없다 − 끝낸 미룬 것 0)
