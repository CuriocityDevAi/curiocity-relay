R0-1219-AY · storeport #651 CHANGES · blocker 2 nit 1 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 76fd670b4a8fd12e377bd168f771a97fbf9ee45b

## 쉬운 말 결론
1. **M1 이 말한 32개는 정말 다 잡힌다.** 스크립트를 직접 돌려 32/32 빨강을 확인했고, 그림은 지금 봇과 맞다(판정 71,400건, 어긋남 0).
2. **그래도 놓치는 곳이 남았다.** 줄 안의 조건 하나를 빼거나 차례를 바꾸면 판정은 바뀌는데 그림 대조 시험은 초록이다. 예: "stop" 을 "그만" 으로 받지 않고 사람에게 넘기게 바꿔도 안 걸린다. 지금 봇이 틀린 것은 아니다.
3. **아직 머지하면 안 된다.** 시험 글 4개와 검사 한 줄을 더하면 잡히는 것까지 확인했다. 줄 지우기 스크립트도 CI 에 넣어야 한다. #645 도 먼저 머지돼야 한다(아직 열려 있음).

Kyu 확인 항목: 화면 변화 없음.

리뷰: https://github.com/CuriocityDevAi/storeport/pull/651#pullrequestreview-6429354100 (올리기 전 리포와 번호 확인 · 올린 뒤 주소가 `storeport/pull/651` 인 것 확인 · 같은 계정이라 COMMENT 로 올림)

CI: 16:10(WIB)에 실패 없음. 전에 대기 중이던 `heavy-mac-pos` 도 초록이다.

---

아래는 올린 리뷰 본문이다.

그림(`flow.ts`)은 지금 두뇌와 맞다(판정 71,400/71,400). `node tests/flow-cuts-run.mjs` 도 직접 돌려 32/32 빨강 · 종료 코드 0 · 61초를 확인했다. 남은 것은 시험의 구멍이다. 두뇌 파일은 시험이 읽을 때만 바꿨다.

## blocker 1. 판정 줄의 **조건 하나**를 빼거나 차례를 바꾸면 대조 시험이 초록이다

스크립트는 줄을 통째로 지우거나 결과를 바꾼다. 줄 안의 조건은 보지 않는다. 아래 다섯은 대조 시험이 모두 초록이고(원래 · 바꾼 · 무작위 설정 20가지), 실제 판정은 바뀐다.

| 두뇌에서 바꾼 것 | 손님 글 | 지금 판정 → 바뀐 판정 | 두뇌 자체 시험 |
| --- | --- | --- | --- |
| `handoff.ts` 39줄 `k !== "unknown" &&` 뺌 | `stop` (AI 는 `unknown`) | `opt_out` → `human/unclear` | 초록 |
| `handoff.ts` 42줄 `&& !forHuman` 뺌 | `stop` (AI 는 `complaint`) | `human/human_by_setting` → `opt_out` | 초록 |
| `handoff.ts` 60 · 61줄 차례 바꿈 | `refund` (한 달 한도를 다 씀) | `human_by_setting` → `budget_spent` | 초록 |
| `handoff.ts` 55줄을 `!seen.kinds.length` 로 | 1분 한도를 넘긴 사진 | `silent/too_many_messages` → `human/non_text` | 빨강 1 |
| `handoff.ts` 70줄을 사람 → 봇으로 | `blokir nomor saya aja` (주문 `KB-1`) | `unclear` → `no_source` | 빨강 1 |

**고침 (임시 워크트리에서 확인함).** `EXTRA` 에 글 4개를 넣으면 지금 두뇌로는 초록, 사진을 뺀 넷은 빨강이다.

```ts
extra(APPS[0], "그만-AI모름", ["stop"], ["unknown"], "und"),
extra(APPS[0], "그만-AI불만", ["stop"], ["complaint"], "id"),
extra(APPS[1], "거절낌새-있는주문", ["blokir nomor saya aja"], ["order_status"], "id", [["order_server", "KB-1"]]),
// 아래 글은 vars.fault = "budget_spent" 로
extra(APPS[0], "한도다씀-환불", ["refund"], ["refund"], "en"),
```

사진은 시험 글이 이미 있다. `untrue` 가 "버려야 할 글인데 버리지 않음" 을 보지 않을 뿐이다. `if (excluded) return null;` 다음에 넣는다(지금 두뇌 3,570/3,570 · 바꾼 두뇌 14개 어긋남).

```ts
const s = lookIn(message, config);
if (over && !s.maybeStop && !s.refuses && s.kinds.every((k) => k === "non_text"))
  return "버려야 할 글인데 다른 까닭";
```

같은 바꿈을 `flow-cuts.ts` 에도 넣어 달라. `find` · `put` 꼴이라 그대로 들어간다.

## blocker 2. 줄 지우기 스크립트가 CI 에 없다

`.github` · `scripts` · `package.json` 어디에서도 부르지 않는다. PR 본문에도 그렇게 적혀 있다. CI 의 목록 검사는 줄의 **글자가 목록에 있는지**만 본다. 시험 글이 빠지거나 바뀌어 그 줄에 더는 닿지 않아도 CI 는 초록이다. 약 1분이니 이 묶음이 바뀐 PR 에서 돌리면 된다.

## nit. 같은 종류지만 `handoff.ts` 밖인 곳

모두 대조 시험은 초록이고 판정이 바뀐다.

- `brain.ts` 291줄에서 `"decline"` 을 뺌: "그만" 보다 먼저 쓴 `harga bitcoin` 이 늦게 오면 `silent/opted_out` 이 `decline` 이 되어, 그만이라고 한 손님에게 글이 간다. 두뇌 시험도 초록이다.
- `brain.ts` 의 `kindsOf` 가 코드가 본 종류를 더하지 않음: 대조 시험이 종류를 판정 기록(`d.kinds`)에서 가져와 함께 틀린다. 두뇌 시험은 빨강 18.
- `facts.ts` 의 출처 없음 까닭을 바꾸거나 성분표 조건을 뺌: 대조 시험이 같은 `readFacts` 를 불러 함께 틀린다. 두뇌 시험은 각각 빨강 1.
- 목록 검사는 `brain.ts` 에서 `human(` 과 `choice = {` 만 찾는다. `return { choice: { route: "human", … } }` 로 쓴 새 줄은 지나친다(코드를 읽고 본 것 · 돌려 보지 않음).

## 바꿔 본 것 39가지

빨강 26 · 초록 12 · 판정 못 함 1. 결과를 바꾸는 10가지 중 9가지가 빨강이다.
초록 12 중 판정이 바뀌는 것은 9(위의 다섯과 nit 의 넷). 나머지 셋: 많이 온 글의 `!seen.maybeStop` 을 뺀 것과 AI 혼자 말한 "그만" 을 남긴 것은 시험해 본 글에서 길과 까닭이 같았고, AI 가 없을 때도 못 알아들은 횟수를 세는 것은 판정이 바뀌는지 확인하지 않았다.

## 돌려 본 것

| 확인 | 종료 코드 | 결과 |
| --- | --- | --- |
| `node tests/flow-cuts-run.mjs` | 0 | 32/32 빨강 |
| `flow-brain.test.ts` 전부 | 0 | 21 통과 |
| `FLOW_SHIFT=1~4` 무작위 설정 | 모두 0 | 각 14,280/14,280 |
| 약속 묶음의 나머지 / 두뇌 묶음 | 0 / 0 | 197 / 632 통과 |
| 두 묶음 `tsc --noEmit` · `naming-check.sh` | 모두 0 | 통과 |

미검증: 사진을 AI 에게 보내도록 바꾼 두뇌는 무작위 설정 시험이 300초를 넘겨 멈췄다(두 번). 시간 초과라 빨강으로 세지 않았다.

진짜 LLM · WhatsApp · 결제 호출 0. PR 가지에 push 0 · 코드 수정 0. 임시 워크트리는 지웠다.
범용 5항은 설계심 화면용 목록이라 해당 없음.

이연 순증감: **0** (새로 미룬 것 0 − 끝낸 것 0). blocker 2개는 이 PR 에서 고칠 것이라 미룬 것으로 세지 않았다.
