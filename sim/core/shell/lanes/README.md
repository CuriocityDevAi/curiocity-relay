# 새 앱에서 채팅 · 이벤트 칸 켜기
1. `sim/apps/<id>/sim.config.json` 의 `apps[]` 에 한 칸을 더한다: `{ "id", "label", "kind": "chat" | "events", "frameDefault": { "w", "h" }, "feed": "/…" }` — `kind` 가 없으면 웹 화면, `min_width` 는 선택(사이드바 자동 닫힘 셈).
2. 같은 칸에 `chat`(참가자 · 말풍선) 또는 `events`(출처 · 줄 칸)를 적는다 — 모양은 `docs/plans/sim-contract-v3/` 견본과 같다. 이벤트 설정 검사: `node sim/core/shell/lanes/events/check.mjs <manifest.json>`.
3. `feed` 는 늘 전체 목록(`[...]` 또는 `{ "items": [...] }`)을 주는 주소다. 1초마다 읽고, [새 길 시작] 뒤에는 그 뒤에 온 줄만 보인다.
4. 사진은 레인이 스스로 그리며 번호 · 토큰을 가린다(`snapshot.mask` 로 더 가림). 못 하는 것은 칸 위에 까닭이 한 줄 뜬다. 동작 예: `../__tests__/fixtures/three-lanes/`.
5. 단계로 되돌아갈 때 레인이 `rewind(그때 떠 있던 줄)` 를 내놓으면 그때 모습을 보이고, 안 내놓으면 칸 위에 까닭이 뜬다(지금 `chat` 은 되돌리고 `events` 는 까닭).
