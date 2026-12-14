# 설계심 2차 — 같이 지키는 약속 (M3-1213-T · D1)

계획 = `plans/sim-flow2-20261213.md`. 이 문서는 D2 ~ D12 가 **큰 파일을 다시 열지 않고** 자기 파일만 고치게 하는 약속이다.
경로 앞의 `sim/core/` 는 줄였다.

## 1. 파일 주인

| 화면 | 화면 코드 · 모양 | 서버 주소 | 저장 | 주인 |
|---|---|---|---|---|
| 응답 | `shell/reply.js` · `reply.css` | `build/routes/reply.mjs` | `store/replies.mjs` | D5 |
| ✓ / ✕ | (reply.js 안) | `build/routes/verdict.mjs` | ✕ = `store/replies.mjs` · ✓ 승격 = `store/promote.mjs` | ✕ 는 D5 · ✓ 는 D6 |
| 제안 | `shell/proposal.js` · `proposal.css` | `build/routes/proposal.mjs` | `store/proposals.mjs` | D8 |
| 합치기 | `shell/merge.js` · `merge.css` | `build/routes/merge.mjs` | `store/merges.mjs` | D10 → D11 |
| 경로 목록 | `shell/library.js` · `library.css` | `build/routes/library.mjs` | `store/library.mjs` | D7a → D7b |
| 큰 파일 | `shell/{app,renderer,ui,flow,state}.js` · `index.html` | `build/serve.mjs` · `build/routes/{index,updates}.mjs` | `store/channel.mjs` | M3 만 (D2 → D9 → D12) |

- D2 는 `channel.mjs` 의 `saveFailure` · `listPaths`(재료가 모자란 케이스 줄에 `replay_gaps: ['이유']`)를 고친다. D7a 는 그 값을 줄에 보이기만 한다.
- 새 상태가 필요하면 `state.js` 를 열지 말고 자기 파일에 변수로 둔다.
- 새 js · css 파일은 `shell/` 에 두면 서버가 준다. 불러오는 줄(`index.html`)은 M3 가 넣는다.

## 2. 화면 자리 — `registerPart`

```js
registerPart({
  id: 'reply',
  header: () => 노드 | 노드[] | null,
  // …쓰는 자리만 적는다
});
```

| 이름 | 어디 · 언제 | 돌려주는 것 |
|---|---|---|
| `header()` | 맨 위 줄, [오케에게 보내기] 왼쪽 ("확인해줘 N") | 노드 |
| `timelineHead()` | 타임라인 머리, [경로 목록] 오른쪽 | 노드 |
| `banner()` | 맨 위 줄 바로 아래 띠 (노란 띠) | 노드 |
| `underBubble({ id, bubble, place })` | 말풍선 한 장 밑. `id` = 저장소 번호 `BB-…`. 아직 안 보낸 말풍선은 안 불린다. `place` = `card` 목록 카드 · `side` 옆 칸 · `case` 실패 팝업과 다시 보기 · `sent` 보낸 말풍선 | 노드 |
| `overlay()` | 화면을 덮는 창. 크게 보기(사진)보다는 아래 | 노드 |
| `escape()` | Esc. 닫을 것이 있으면 닫고 `true` (다시 그리기는 셸이 한다) | 참/거짓 |
| `paintFrame(appId, body)` | 앱 화면 칸 위에 직접 붙인다. **다시 그려도 칸이 유지되므로** 이미 붙였으면 그대로 둔다 (시안 iframe 이 매번 새로 열리지 않게) | 없음 |
| `pausesWalk()` | 참이면 앱에서 누른 것을 단계로 적지 않는다 (시안 보는 동안) | 참/거짓 |
| `refresh()` | 채널에 새것이 왔을 때와 화면을 처음 열었을 때. 자기 자료를 다시 읽고, 보이는 것이 바뀌었으면 `true`. 못 읽었으면 던진다 (30초 뒤 다시 불린다) | Promise<참/거짓> |

- 화면을 바꾸려면 자기 변수를 고치고 `render()` 를 부른다. `refresh` 안에서는 부르지 말고 `true` 를 돌려준다 — Kyu 가 글을 쓰는 중이면 셸이 다시 그리기를 미룬다.
- `render()` 는 자리의 노드를 매번 새로 만든다. 글을 적는 칸은 `oninput` 에서 자기 변수에 담아 두고 `render()` 를 부르지 않는다.
- 노드는 `h(태그, 속성, 자식)`, 서버는 `getJson(주소)` · `postJson(주소, 내용)` 을 쓴다 (토큰은 저절로 붙는다).
- 한 화면이 던진 오류는 콘솔에만 남고 나머지 화면은 계속 돈다. 예외는 `escape()` — 여기서 던지면 뒤 화면의 Esc 도 막히니 던지지 않는다.
- `paintFrame` 은 페이지를 연 뒤 두 번째로 그릴 때부터 불린다. 바로 붙여야 하면 `render()` 를 한 번 부른다.

## 3. 서버 주소 — `build/routes/<화면>.mjs`

```js
export default [
  { method: 'GET', path: '/sim/replies', handle: ({ query, ctx }) => ({ ok: true, replies: [] }) },
  { method: 'POST', path: /^\/sim\/verdicts\/([\w-]+)\/(\d+)$/, handle: async ({ params, body, ctx }) => ({ ok: true }) },
];
```

- 돌려준 값이 그대로 JSON 으로 간다. `status` 를 넣으면 그 번호로 답한다. 파일처럼 직접 답하면 `res` 를 쓰고 `undefined` 를 돌려준다 (`ctx.sendFile(res, 절대경로)` · `ctx.sendAttachment(res, 절대경로, { name, type })`).
- `ctx` = `channelOn`(꺼져 있으면 채널을 읽지 않는다) · `inboxDir` · `storeDir` · `appId` · `runningCode()`(지금 떠 있는 앱 코드 `{ <레인>: sha }`).
- 쓰는 요청은 **토큰 확인 · 전화번호 가리기가 저절로** 된다. 지우기도 `POST` 로 한다 (화면의 `postJson` 이 토큰을 붙인다).

### "사용"으로 세기 (1시간 자동 종료)
- 쓰는 요청이 성공하면(`ok` 가 `false` 가 아니면) 주소표가 `sim-inbox/last-use.json` 을 덮어쓴다. `ds-core.mjs` 의 `lastInboxWrite` 가 이 시각을 본다. **✓/✕ · 지우기 · 고르기는 POST 로 만들기만 하면 된다.**
- 사람이 누른 것이 아닌 쓰기는 그 줄에 `use: false`.
- `GET` 은 세지 않는다. 30초마다 오는 `GET /sim/updates` 도 세지 않는다.

## 4. 저장 — `store/<화면>.mjs`

```js
import { changeChannel, channelFile, channelRel, readJson } from './channel.mjs';

export const saveX = (id, data) => changeChannel(`verdict: ${id}`, () => {
  if (fs.existsSync(channelFile('verdicts', id + '.json'))) return { refuse: '이미 답했어요' };
  fs.mkdirSync(channelFile('verdicts'), { recursive: true });
  fs.writeFileSync(channelFile('verdicts', id + '.json'), JSON.stringify(data, null, 2));
  return [channelRel('verdicts', id + '.json')];       // 건드린 자리 — 지운 것도 적는다
});
```

- `changeChannel` 한 번 = 커밋 1개. 줄 서기 · 올리기 · 부딪힘 처리는 안에서 한다. 답 `{ ok, pushed, error? }` — `ok` 인데 `pushed` 가 거짓이면 이 컴퓨터에는 남았고 다음 저장 때 올라간다.
- `write` 안에서 `saveBubble` · `changeChannel` 을 또 부르지 않는다 (같은 줄에 서서 영원히 기다린다).
- 번호(말풍선 · 케이스)는 주소에서 온 글자라 `/^[\w-]{1,80}$/` 로 확인한 뒤 파일 이름에 쓴다.
- 시험은 반드시 `SIM_CHANNEL_DIR` 를 임시 폴더로 준다. 안 주면 실제 채널이 열린다.

## 5. 채널 자료의 모양

파일 하나는 한쪽만 쓴다. 상태는 저장하지 않고 파일이 있는지로 계산한다.

| 파일 | 쓰는 쪽 |
|---|---|
| `replies/<BB-번호>/<n>.json` · `<n>-before.webp` · `<n>-after.webp` | 오케 (D4 명령) |
| `verdicts/<BB-번호>-<n>.json` | 설계심 (D5 · D6) |
| `proposals/<BB-번호>/<n>/index.html` · `meta.json` | 오케 (D4) |
| `picks/<BB-번호>.json` | 설계심 (D8) |
| `merges/<id>/index.html` · `meta.json` | 오케 (D4) |
| `merges/<id>/answers.json` · `sent.json` | 설계심 (D10 · D11) |

`n` 은 1 부터. 사진 이름에 `n` 이 붙는 것은 응답 2 가 응답 1 의 사진을 덮지 않게 하려는 것이다 (계획서 2절의 `before.webp` 를 고쳐 적음).

**답** `replies/<BB>/<n>.json` — `color` · `compare` · `seen` · `why` 의 값은 D3 재생기(`replay/fail-case.mjs`)와 같다.
```json
{ "bubble": "BB-20261213-1200-abcd", "n": 1, "at": "2026-12-13T10:00:00.000Z",
  "cause": "원인 한 줄", "case_id": "FC-20261213-1201-ef01", "step": 17, "steps": 17,
  "color": "green", "compare": "same", "expected": "Rp 2.800", "seen": "Rp 2.800", "why": null,
  "before": "1-before.webp", "after": "1-after.webp",
  "code": { "pos": "<sha>", "cd": "<sha>", "server": "<sha>" } }
```
- `color`: `green` 끝까지 걸었고 정답과 같음 · `red` 다르거나 길이 끊김 · `human` 사람이 봐야 함 · `null` 재생 안 함 (도구 문제 · 재생 불가, 이유는 `why`).
  `color` 는 **길 전체**의 색이다. 이 말풍선 자리는 맞아도 같은 길의 다른 곳이 틀렸으면 `red` + `same` 이고 이유가 `why` 에 있다. ✓ 로 정답지에 올릴 수 있는 것은 `green` 뿐이다.
- `compare`: `same` · `different` · `human` · `lost`(거기까지 못 감) · `null`.
- 재생을 안 했으면 `case_id` · `step` · `steps` · `seen` · `code` 도 `null` 일 수 있다.
- `before` · `after` 는 같은 폴더의 파일 이름(webp 또는 png)이거나 `null`. 화면은 이름을 짐작하지 말고 이 칸을 읽는다.

**✓ / ✕** `verdicts/<BB>-<n>.json`: `{ "bubble", "n", "at", "ok": true | false, "text": "더한 말 또는 null" }`
✓ 에는 `by` · `confirmed`(기계가 확인 못 한 것을 보고도 누름) · `not_promoted`(정답지로 안 올라간 이유)가 더 붙을 수 있다. 되돌린 ✓ 는 `verdicts/undone/<BB>-<n>-<시각>.json` 으로 옮긴다 — 없는 것과 같아서 다시 "확인해줘"가 된다.

**✓ 로 올린 정답지 (D6)** `paths/<길>/` — 1차 [승인]과 같은 다섯 파일. `path.json` 에 `promoted: [{ case_id, at, by, replies: [{ bubble, n, step, seen }], code, version, prev, created }]` 가 더 있다.
**같은 길** = 누른 순서와 조건이 모두 같은 것. 조건 = 손님 상태 · 시작 상태(지역 · 통화 · 계산대 · 로그인) · 시드인지 개발 DB 복사본인지 · 칸에 친 값(가린 칸 제외) · 고른 손님. 순서만 같고 조건이 다르면 이미 있는 정답지는 **건드리지 않고** `paths/<길>-c<조건>/` 에 따로 올린다. ✓ 기록의 `apart: [{ what, was, is }]` 로 무엇이 달랐는지 알리고 화면은 "조건이 달라 따로 올렸어요"를 보인다.
되돌리면 `status: "withdrawn"` + `expected.json` 의 `void: true` (목록과 재생에서 빠지고 파일은 남는다). 이미 있던 정답지에 값을 더한 것이면 옛 값으로 다음 판을 만든다. 같은 정답지에 ✓ 가 여럿이면 뒤의 것부터 되돌린다.
이미 있는 정답지에서는 **짚은 단계 · 짚은 자리의 값 하나만** 바뀐다. 바로 뒤 단계에 옛 값이 이어져 있으면 바꾸지 않고 ✓ 기록의 `old_after: [단계, …]` 로 알린다.
✓ 는 답의 판정(아래 "판정")을 본다: 고쳐짐 = 바로 · 안 고쳐짐 · 재현 안 됨 = **막힘**(화면의 버튼과 저장 쪽 `store/replies.mjs` 둘 다 · `confirmed` 여도) · 사람이 봐야 함 · 견주지 않음 = 까닭을 보이고 한 번 더 묻는다(`confirmed`). 정답지에는 그 뒤에도 `color` 가 `green` 인 것만 올라간다.

**판정 (M2-1213-AO)** 답에 세 칸이 더 있다. 재생기를 `--before` 로 걸었을 때만 값이 있고, 옛 답에는 칸이 없다.
`"outcome": "fixed" | "not_reproduced" | "not_fixed" | "human" | null`, `"outcome_why": "이유 또는 null"`, `"before_run": { "compare": "different", "seen": "Rp 0", "why": null } | null` (고치기 전 화면 = `before` 사진)
- 길 전체(`color`)가 아니라 **이 말풍선 자리**의 판정이다. `color` 가 `human` 이어도 이 자리는 `fixed` · `not_reproduced` 일 수 있다. `red` 면 늘 `not_fixed` 다.
- 화면 · ✓ 문 · 올리는 명령은 `store/judged.mjs` 의 `judgedOf` 하나로 읽는다: `red` → 안 고쳐짐 · 그다음 `outcome` · 없으면 `human` 색은 사람이 봐야 함, 나머지는 견주지 않음.
- 안 고쳐짐은 올리는 명령이 거절한다. 그래도 올리려면 `--post-not-fixed`.

**제안** `proposals/<BB>/<n>/meta.json`: `{ "bubble", "n", "at", "title", "base": { "code": { "pos": "<sha>" }, "at" }, "changes": [{ "app": "pos", "screen": "<화면 id>", "testid": "<부품>" }], "on_top_of": { "bubble", "n" } 또는 null }`
`testid` 는 앱의 부품 목록(`names/<앱>.json`)에 있는 이름 그대로 적는다. 화면 전체는 `(screen)`. 올리는 명령이 testid 모양이 아닌 글("결제 버튼")은 거절하고 `[data-testid="…"]` 는 안의 이름만 남긴다. `screen` 은 화면 지도의 id 나 이름이다. 겹침은 아래 "부딪힘 · 낡음".

**고른 제안** `picks/<BB>.json`: `{ "bubble", "n", "at", "by": "kyu" }` — 다시 고르면 덮어쓴다 (앞의 것은 채널 git 기록에).
읽기는 `store/proposals.mjs` 의 `listProposals()` → `[{ bubble, proposals: [meta…], pick, state }]`. `state` = `choosing`(고르는 중 · 파일 없음) · `picked`(고름). 고른 제안이 바꾸는 화면 · 부품 = `proposals.find((p) => p.n === pick.n).changes`.
시안은 `changes` 에 적힌 앱의 자리마다 뜬다. 두 앱을 같이 바꾸는 시안은 주소의 `?app=pos` · `?app=cd` 를 보고 자기 자리만 그린다. 시안 위에 단 말풍선은 `targets[].proposal = { bubble, n }` 을 가진다.
시안은 갇혀 있다: 안에서 누르고 화면이 바뀌는 것(`#둘째` · `?screen=2` · 스크립트)은 되고, 설계심 주소로 보내는 요청 · 설계심 주소의 그림 · 다른 페이지로 이동 · 새 창은 안 된다. 그림은 파일 안에 넣고(`data:`), 밖에서 받는 글꼴 · 스크립트는 `build/routes/proposal.mjs` 의 `LIBS` 에 적힌 곳만 된다.
올린 제안을 고치면 `meta.json` 의 `at` 도 새로 적는다 — 보고 있던 Kyu 에게 "이 제안이 바뀌었어요"가 이것으로 뜬다.

**합본** `merges/<id>/meta.json`: `{ "id", "at", "base": { "code", "at" }, "from": [{ "bubble", "n" }] }`
`answers.json`: `{ "at", "answers": [{ "app", "testid", "choice": { "bubble", "n" } 또는 "both", "at", "between": [{ "bubble", "n", "at" }], "asked" }] }`
- `choice` = `"both"` 는 "둘 다 살려서 다시 그려줘"다. 오케는 `between` 의 한 말풍선에 새 제안을 올리되 `--on-top-of` 로 다른 쪽을 밑에 깐다.
- 답은 합본보다 먼저 온다: 아직 안 보낸 합본이 없으면 설계심이 번호 `MG-<날짜>-<시각>-<글자 넷>` 을 만든다. 오케는 합본을 그 번호로 올린다(`sim-reply.mjs merge --id`).
- `asked` = 무엇을 보고 답했는지의 지문. 지금 고른 시안과 다르면 그 답은 없는 것이고 다시 묻는다. **답은 파일을 직접 읽지 말고 `store/merges.mjs` 의 `mergeBoard()` 로 읽는다** (D11).

**보낸 묶음 (D11)** `merges/<id>/sent.json` — Kyu 가 [이 합본으로 구현 보내기]를 누르면 생긴다. 커밋 글 = `merge: 보냄 <id>`. **구현하는 쪽은 이 파일과 옆의 `index.html`(합본) 둘만 보면 된다.**
`{ "id", "at": 보낸 시각, "page": "index.html", "drawn_at", "base": { "code", "at": 기준 시각 }, "bubbles": [말풍선], "answers": [{ "app", "testid", "screen", "overlap", "choice", "at", "between", "asked", "redrawn"? }], "waiting": [{ "bubble", "no" }] }`

| 말풍선의 칸 | 뜻 |
|---|---|
| `bubble` · `no` · `at` · `edited_at` · `kind` | 번호 · 화면에 보인 순서 · 처음 단 시각 · 고친 시각(안 고쳤으면 `null`) · 종류 |
| `text` · `expected` | Kyu 가 쓴 글자 그대로(저장할 때 가린 전화번호만 •). 사진만 붙인 말풍선은 `text` 가 빈다 — `attachments` 가 원문이다 |
| `attachments` | 붙인 사진 · 파일 `[{ "name", "type", "file": "bubbles/files/<BB>/<파일>", "sha256" }]`. `file` 은 **채널 맨 위에서부터**의 자리. 없으면 `[]`. **꼭 열어 본다.** |
| `remarks` | **고른 시안 위에 단 말풍선**("이건 좋은데 색은 파란색으로") `[{ "bubble", "at", "edited_at", "kind", "text", "expected", "where", "targets", "attachments" }]`. 같이 구현한다. 안 고른 제안 위에 단 것 · 해결됨 · 자기 제안이 따로 온 것은 안 실린다 |
| `added` | 응답에 ✕ 하며 더한 말 `[{ "n", "at", "text" }]` |
| `n` · `title` · `changes` · `on_top_of` · `base` | 고른 제안과 그것이 바꾸는 곳 · 밑에 깐 제안 · 그린 코드 |
| `unsure` | 견주지 못한 것: `parts` 무엇을 바꾸는지 다 안 적힘 · `names` 부품 목록에 없는 이름 · `code` 제안을 그린 코드를 모름. 없으면 `[]` |
| `targets` · `where` | 짚은 자리. `where` 는 글로 적은 자리인데 화면에서 저장한 말풍선은 늘 `null` 이다 — 자리는 `targets` 와 `changes` 로 안다 |

- 붙인 파일은 복사하지 않고 자리와 지문만 싣는다(말풍선과 함께 이미 채널에 있다). 보낸 뒤 말풍선을 지워 파일이 없으면 채널의 git 기록에서 꺼내고 `sha256` 으로 맞춰 본다.
- `waiting` = 고르는 중이라 **안 보낸** 말풍선 — 구현하지 않는다.
- `answers` 가 비어 있고 `unsure` 에 `parts` · `names` 가 없으면 부딪힌 곳이 없었다는 뜻이다. `unsure` 가 있으면 다 보지 못한 것이다. `redrawn: true` = "둘 다 살려서"로 답했고 새 제안이 이미 그것을 품었다.
- **낡음은 서버가 스스로 판정한다.** 보낼 때마다 채널을 한 번 받고(못 받으면 있는 것으로), 지금 떠 있는 코드를 `/sim-config.json` 의 `app_build` 와 같은 파일에서 새로 읽는다(`ctx.runningCode()`). 요청 주소에 적혀 온 코드는 안 본다. 지금 코드를 모르면 보내지 않는다.
- 못 보내는 까닭은 `mergeBoard().blocked` 의 `why`: `page` 합본 없음 · `words` 원문 없음(글도 첨부도 없음) · `files` 붙인 파일이 사라짐 · `answer` 답 없음 · `base` 기준 시각이나 바꾸는 앱의 기준 코드가 없음 · `stale` 낡은 시안 · `code` 합본을 그린 뒤 코드가 바뀜(무엇에서 무엇으로) · `unknown` 지금 코드를 모름 · `old` 합본을 그린 뒤 고른 것이 바뀜 · `edited` 합본을 그린 뒤 글을 고치거나 시안 위에 말을 더함 · `left` 고른 시안이 합본에 빠짐 · `redraw` 둘 다 살린 새 제안을 기다림. 화면과 서버가 같은 것을 본다.
- `sent.json` 은 다 쓴 뒤에 이름을 바꿔 놓는다. 못 읽는 `sent.json` 은 안 보낸 것으로 보고 다시 쓴다. 채널에 기록하지 못하면 거둔다.
- 합본은 덮어쓸 수 없다. 다시 그리면 **새 번호로** 올린다 — 가장 나중에 올린 것이 보낼 차례이고 앞의 것은 밀려난다. 답은 어느 번호에 있든 읽힌다.
- 보낸 시안은 `items[].sent` 가 붙고 낡음을 안 따진다(구현이 들어가면 코드가 바뀐다). 다음 합본에는 새로 고른 것만 넣으면 된다.
- 합본은 `GET /sim/merges/<id>/?app=<레인>` 으로 시안처럼 가둬서 띄운다. 두 앱을 같이 바꾸면 `?app=` 을 보고 자기 자리만 그린다.

**부딪힘 · 낡음 (D10)** `mergeBoard({ <앱>: <지금 떠 있는 sha> }, ctx.appId)` → `{ items, conflicts, merge, blocked, sent }`. `appId` 를 빼면 부품 목록 없이 견주므로 물음이 달라진다. 저장하지 않고 매번 계산한다.
- 부딪힘의 까닭 = `conflicts[].overlap`: `same` 같은 부품(선택자 · 대소문자 · 한글 이름으로 적어도 · 화면이 달라도) · `inside` 하나가 다른 하나 안에 있음 · `screen` 한쪽이 같은 화면의 화면 전체 · `unsure` 같은 화면인데 안팎을 모름. 규칙 = `store/parts.mjs`. 화면 지도에는 따로 있어도 같이 보이는 화면은 앱의 `sim.config.json` `screens_together` 에 묶어 적고 같은 화면으로 본다 — 새 화면을 지도에 넣으면 여기에도 넣는다(안 넣으면 단위 시험이 빨강). **모르면 묻는다.**
- 안팎은 말풍선의 `targets[].within`(짚은 부품의 바깥 testid 들)에서 안다. 두 부품 다 짚인 적이 있고 서로 밖이면 안 묻는다. 둘 다 목록에 없는 이름이면 그래도 묻는다.
- `same` 은 시안 여럿을 한 번에, 나머지는 시안 둘씩 묻는다. 어느 시안이 무엇을 바꾸는지 = `sides[].parts`. `answers.json` 의 답에도 `overlap` · `between[].parts` 가 있다. `same` 이 아니면 `testid` 하나만 보고 쓰지 않는다 (D11). 한 제안이 다른 고른 제안을 `on_top_of` 로 밑에 깔았으면 이미 품고 있으므로 안 묻는다.
- 낡음 = 고른 시안이 거둬짐(`gone`) · 고른 뒤 시안이 바뀜(`proposal`) · 밑에 깐 시안이 바뀌거나 다른 것으로 바꿔 고름(`under`) · `base.code` 가 지금 떠 있는 코드와 다름(`code`). 기준 코드를 모르면 낡음이 아니라 `unsure` 로 알린다.
- 해결됨(마지막 응답이 ✓)이 된 말풍선은 빠진다.

**실패 케이스** `fails/<FC>/case.json` 에 D2 가 더할 것 (D3 가 읽는 모양):
`replay: { seed, start, customer, fake_phone }` — `paths/<id>/path.json` 의 `replay` 와 같은 모양 · `bubbles[].targets: [{ app, testid, … }]` — 정답을 견줄 자리는 target 이 하나일 때 그 `app` · `testid`.

상태 계산: 보냄 → (`acks/` 확인 파일) 고치는 중 → (✓/✕ 없는 마지막 응답) 확인해줘 → (✓) 해결됨. 이름은 `library.js` 의 `FAIL_STATES` (`sent` · `fixing` · `check` · `solved`).

## 6. 받아 오기

- 화면이 30초마다, 그리고 탭으로 돌아올 때 `GET /sim/updates` 를 부른다. 탭이 안 보이면 쉰다.
- 서버는 `channel.mjs` 의 `pullLatest` 로 채널을 받는다. 내려받기는 저장 줄 밖에서 하므로 네트워크가 느려도 저장이 기다리지 않는다.
- 답의 `head` 가 바뀌면 각 화면의 `refresh()` 가 불린다.
