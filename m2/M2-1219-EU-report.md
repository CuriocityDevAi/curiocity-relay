M2-1219-EU · storeport #797 APPROVE · blocker 0 nit 3 · 본 head eaecb1b1f102cc00adc2c06f440e41c45e27a3f4

**쉬운 말 결론**
1. 정말 된다. 손님이 고른 날의 빵이 다 찼으면 봇이 "없다", 남았으면 "있다" 고 한다. "그거 있어요?" 로 물어도 같다.
2. 전보다 나빠진 것은 못 찾았다. 옛 Wing 화면도 새 봇이 받고, 상품 서버가 조금 느릴 때(답마다 1.5초)도 진짜 AI 와 같은 길에서는 답한다. 3초씩 걸리면 사람에게 가는데 전에도 그랬고, 이제 6초가 아니라 4초 만에 간다.
3. 머지해도 된다. 단 **지금 main 과 한 곳이 부딪혀 그것부터 풀어야 한다**(두 줄 · 리뷰에 적음).

- Kyu 확인: 상담봇 — `ds wing on` 뒤 상품 화면에서 픽업 날을 고르고 "Is this available?" 를 물어 화면의 그날 수량과 맞는지.
- 리뷰: https://github.com/CuriocityDevAi/storeport/pull/797#pullrequestreview-6507401665 (`storeport/pull/797` 확인함 · 같은 계정이라 승인이 막혀 COMMENT 리뷰 첫 줄에 `판정: APPROVE`)

## 머지 전에 할 일 (M1)
- `packages/careagent-contracts/src/common.ts` 충돌: `inbox: 6,` 와 `ai: 5,` 를 남긴다. 이렇게 합친 나무로 아래를 돌렸다.

## [REQ] 결과
1. 네 경우: 옛 Wing+옛 봇 200 · 옛 Wing+새 봇 200 · 새+새 200 · 새 Wing+옛 봇은 **날을 고른 물음만 400**. `ds wing on` 은 `sim/apps/wing/boot.json` 의 source 하나에서 둘을 같이 띄운다(코드로 확인).
2. 이름표: 없는 매장 → 사람 · 다른 매장 → 그 매장의 수 · 남은 수를 끼우거나 2월 31일 → 400 · **지난 날 · 먼 날 → "있다"**(nit 1 · 전에도 그랬음).
3. 느림: 1.5초 → 진짜 AI 와 같은 길 답함 4.1초(main 4.6초) · 가짜 AI + 고른 날은 사람 4.1초(main 도 사람 11.6초). 3초 → 사람 4.1초(main 6.1초). 멈춤 → 사람 4.0초(가짜 AI 로만 잼).
4. main cb87b589(#793)과 합친 뒤 "is that one available?" + 고른 날: 찬 날 없다 · 남은 날 있다.

## nit
1. 받을 수 없는 날(지남 · 너무 멂 · 쉬는 날)에 "있다" 고 한다. 고칠 줄을 리뷰에 적었다. 지난 날 · 먼 날은 넣어 보고 사람에게 가는 것을 봤고, 쉬는 날은 코드로만 봤다.
2. PR 본문의 "약 2초를 넘으면 사람" 은 진짜 AI 길에서만 맞다. 가짜 AI + 고른 날은 1.3 ~ 1.5초 사이에서 이미 간다.
3. 값 답도 끝에 상품 하나를 더 읽어 느릴 때 4초를 다 쓴다(main 도 같다).

## 돌린 것 (hub-m2 워크트리 · vitest 는 한 번에 하나 · FORKS=1)
- `npx vitest run tests/zz-versions.test.ts tests/shop-products.test.ts tests/talk-before.test.ts tests/talk-before-break.test.ts tests/web-chat` → 종료 0 · 6파일 182 통과(1개는 내 탐침)
- 약속 `npx vitest run tests/web-chat.test.ts tests/lock.test.ts` → 종료 0 · 38 통과
- Wing `node --test src/modules/ask/*.test.mjs src/wing/stock/*.test.mjs` → 종료 0 · 79 통과
- typecheck 봇 · 약속 → 통과
- 이름표 탐침 → 종료 0 · 3 통과 / 느림 탐침(합친 나무) → 종료 0 · 1 통과
- main 에서 느림 + 판 탐침 → **종료 1** · 1 통과 1 실패: 느림 탐침이 끝난 뒤 늦은 읽기 하나가 시험의 바깥 통신 막이에 걸렸다. 막혀서 나가지 않았고 잰 값은 그대로 나왔다. PR 과 무관.
- main 측정은 한 번 다시 했다: 처음 것은 합친 나무가 덜 치워진 채 돌아 버렸다.
- 로그: /private/tmp/claude-501/s/372690397627/scratchpad (임시 폴더)
- 진짜 AI · WhatsApp · 결제 · 바깥 호출 0. PR 가지에 push 없음. 탐침 파일은 치웠고 워크트리는 M2-1219-ER 로 되돌렸다.

## 미검증
- 진짜 상품 서버 · 브라우저로 걷기 · 진짜 AI 의 시간 · 전체 시험 · 충돌을 푼 뒤의 CI.

**이연 순증감: +1** (새로 미룸 1: 받을 수 없는 날에 "있다" · 끝냄 0)
