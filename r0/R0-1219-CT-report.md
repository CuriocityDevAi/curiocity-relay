R0-1219-CT · storeport #699 APPROVE · blocker 0 nit 5 · 본 head 1eb3ae8151a89f06da0128b6073a4be6f9e049aa

쉬운 말 결론
1. 정말 된다: 시험해 보기 카드에 "처음 맡은 단 · 답한 단 · 위로 넘긴 까닭 · 단마다 비용(가짜 · 0원)"이 나오고, 세 언어 글 10개 모두 맞게 나왔다. 대화는 메뉴를 다녀와도 남고 앱마다 따로다.
2. 전과 같고 안전하다: 시험 비용은 모두 "시험" 장부로만 가고 같은 글 두 번에도 비용이 더해지지 않는다. 판 5 설정은 단 칸 없이 그대로. 기존 시험 전부 초록. 진짜 AI · 결제 · 메시지 · 바깥 호출 0.
3. 머지해도 된다 — 단, #694 가 main 에 들어간 뒤 이 PR 을 main 위로 옮기고 CI 초록을 본 다음(지금 CI 는 아직 안 돎 = 미검증).

## Kyu 확인 항목
- 상담봇 관리자 [시험해 보기] → 글을 넣고 카드의 "처음 맡은 단 · 답한 단 · 위로 넘긴 까닭 · 가짜 · 0원"을 보고, 다른 메뉴에 갔다 와서 대화가 남는지 본다.

## PR 리뷰
- 리포 · PR 두 번 확인: CuriocityDevAi/storeport #699 (가지 M3-1219-BI · head 1eb3ae81 시작 때와 올릴 때 같음)
- APPROVE 는 "자기 PR 승인 불가"로 막혀 COMMENT 리뷰 · 본문 첫 줄 `판정: APPROVE`
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/699#pullrequestreview-6433053458 (storeport/pull/699 확인)

## blocker 확인
- 시험 비용 ↔ 손님 비용 섞임: 없음(시험마다 새 TrialStore · 장부 줄 전부 purpose=test, 20/20)
- 같은 글에 비용 두 번: 없음(같은 글 2번 → cost 동일)
- 앱 바꾸면 남의 대화: 없음(saved.ts 가 appId 마다 · key={appId})
- 판 5 설정 화면: 같음(ladder null → 단 칸 안 그림)
- 375 글 깨짐: 없음(사진 3장 봄 · flex-wrap + overflow-wrap)
- CI 빨강: 아님 · 안 돎(base = M3-1219-BE) → 미검증

## 세 언어 10개 글 결과 (요약)
- id: 가격 → 빠른 봇 답 / 보관 → 똑똑한 봇 답 / 알레르기 → 사람만 / 주문 확인 → 빠른 봇 시작 · 봇 안 답 · 사람에게
- en: 가격 → 빠른 봇 / 보관 → 똑똑한 봇 → 사람("가게 자료에서 답을 찾지 못했어요") / 두 번 결제 환불 → 사람만
- ko: 가격 · 보관 → 똑똑한 봇 → 사람(같은 까닭) / 알레르기 → 사람만
- 비용 칸 모두 "가짜 · 0원"

## 매니저가 까닭을 이해하나 (5줄)
1. 세 줄 순서가 일의 흐름 그대로라 읽힌다.
2. 까닭 글은 기술 말 없는 쉬운 말이다.
3. 주문 확인처럼 "빠른 봇에서 시작 → 봇 안 답 → 사람" 인데 "넘기지 않고 처음 단에서 끝났어요" 가 나와 헷갈린다(nit 1, 고칠 줄 리뷰에 적음).
4. 가짜 AI 동안 "가짜 · 0원" 이 세 번 되풀이되지만 돈으로 오해할 일은 없다.
5. 단마다 비용 이름(글 알아듣기 · 빠른 봇 답 · 똑똑한 봇 답)은 진짜 AI 때 돈이 어디 드는지 바로 보여 준다.

## nit 5
1. 봇 시작 · 봇 안 답 · 사람 간 경우 "넘기지 않고…" 문구 부딪힘 — 2줄 고침 리뷰에 적음
2. watched_by(구경만 봇) 안 보임
3. #699 가 #694 옛 head(ca1ccbf6) 위 — #694 는 main 을 들여 72c2ac26. rebase 필요
4. 서버 없는 화면은 판 5 라 단 칸 안 보임(M3 가 이미 다음 일감으로 적음)
5. 같은 글 두 번 → 비용 따로를 e2e 로도 한 번

## 실제로 친 명령 · 종료 코드 · 합계
- `git worktree add --detach ~/projects/storeport-wts/R0-1219-CT 1eb3ae81` → 성공(코드 수정 · push 없음)
- `pnpm install --frozen-lockfile --prefer-offline` → exit 0
- brain `pnpm vitest run` → exit 0 · 20 files · 1300 passed
- admin `pnpm vitest run` → exit 0 · 6 files · 94 passed
- brain · admin `tsc --noEmit` → exit 0 · exit 0
- 10개 글 탐침(임시 시험 파일, 돌린 뒤 지움) `pnpm vitest run tests/zz-probe-r0.test.ts` → exit 0 · 1 passed
- `gh pr review 699 --approve` → 거부(자기 PR) · `gh pr review 699 --comment` → exit 0
- e2e · check:pr 다시 안 돌림(무거운 검사 새로 걸지 않음) → 미검증(M3 리포트 값: e2e 24 passed · check:pr FAIL 1 = main 뒤처짐)
- 실채널 · 8094/8095 · relay 러너 폴더 · Air 설치본 안 건드림. 진짜 LLM · WhatsApp · 결제 호출 0.

## 이연 순증감: +0 (새로 미룸 0 — nit 5 는 리뷰에만 적고 일감으로 미루지 않음 − 끝낸 미룸 0)
