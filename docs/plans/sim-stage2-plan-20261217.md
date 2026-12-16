# 설계심 2단계 화면 계획서 — 타임라인 말풍선 · 떠 있는 팝업 · 사이드바 · 진짜 상태 · 제안 위 말풍선

- 일감: M2-1216-B · 2026-12-17 · **계획서만 (코드 없음)**
- 시안: [`sim-stage2-wire-20261217.html`](./sim-stage2-wire-20261217.html) (브라우저로 열면 4장면: 사이드바 열림 · 닫힘 · 팝업 · 타임라인 선택)
- 맞물림: M1-1216-C 감시 장치 (relay #309 · 2단계 `intake/` 자리 제안) · 겹침: relay #305 (`M3-1214-K` · 합본 보내기)
- 읽은 코드 기준: relay `origin/main` `22b0c4117` 의 `sim/core/shell/*` · `sim/core/build/serve.mjs` · `sim/core/store/channel.mjs` · 채널 커밋 `93a285e`

## 0. 쉬운 말 요약

다섯 가지를 **일감 7개**로 나눈다. 순서는 "자리 만들기(사이드바·팝업) → 그 자리에 기능 넣기(타임라인 선택·실패 저장) → 진짜 상태 → 제안 위 말풍선" 이다.
가장 큰 결정: **말풍선 입력칸을 화면 흐름에서 빼서 `position:fixed` 떠 있는 층 하나로 통일**하고, 앱 화면·타임라인·실패 저장 창이 모두 같은 팝업을 연다. 그래야 (a)(b)(라)가 한 번에 맞는다.
상태 표시는 **화면이 지어내지 않고** 채널의 `intake/<id>.json`(감시 장치가 씀)만 읽어 보여준다. 파일이 없으면 "아직 아무도 안 봄" 이다.

## 1. 지금 모습 (코드에서 읽은 사실)

| 무엇 | 지금 | 어디 |
|---|---|---|
| 말풍선 입력칸 | 화면들 오른쪽 `stage-row` 안의 `aside.bubble-panel` — 폭을 먹고, 고르면 내용이 바뀐다 | `app.js` `ensureShell()` 의 `bubblePanel` 슬롯 · `flow.js` `renderBubblePanel()` |
| "기대 동작" 칸 | **이미 있음** — `draft-expected` "여기 뭐가 나와야 해? (정답)" · 채널 json `expected` | `flow.js` 103~170 |
| 말풍선 대상 | `state.sel[]` = 앱 iframe 안 Shift+클릭/드래그만 (`kind: 'el' | 'screen'`) | bridge → `app.js` `onSelect()` |
| 타임라인 | 레인(POS·손님) × 화면 박스 × 액션 칩. **Shift 선택 없음** · 말풍선 있으면 칩에 표시만 | `renderer.js` `renderTimeline()` · `renderTimelineBoxLane()` · `renderTimelineChip()` |
| 경로 목록 · 보낸 말풍선 | 타임라인 머리줄 버튼 → 가운데 모달 | `renderer.js` 1480~1483 · `library.js` `openPathList()` · `app.js` `openSentBubbles()` · `ui.js` `renderSentBubbles()` |
| 보낸 뒤 상태 | `sendState==='sent'` 이면 무조건 "보냄 ✓ HH:MM · 오케 작업 중" — **근거 없는 문구** · `acks/<id>.json` 을 15초×12회(3분)만 물어보고 끝 | `renderer.js` `renderSendStateBar()` · `app.js` `_startAckPoll()` · `serve.mjs` `/sim/bubble-acks` |
| 실패 저장 창 | 판정 말풍선 0개면 "말풍선이 없어요" + 저장 단추 꺼짐 | `flow.js` `renderFailPanel()` 408 · 427 |
| 제안 위 말풍선 | 시안 iframe 에서 단 말풍선은 `targets[].proposal={bubble,n}` 만 붙고, 위쪽 `chain_from_bubble_id` 는 **늘 null** | `proposal.js` 51 · `serve.mjs` 1013 · 1210 |

## 2. (e) `BB-20261217-0254-ae3d` 가 멈춘 이유

채널 커밋 `93a285e` "bubble: BB-20261217-0254-ae3d 1" (12-17 02:54 WIB) 는 **채널에 잘 들어갔다**. 그 뒤 아무도 집지 않았다. 빠진 곳 세 군데:

1. **감시 장치 쪽 (직접 원인)** — 그 시각 채널을 지켜보는 장치가 없었다. M1-1216-C(#309)는 아직 OPEN · 미설치. `acks/BB-20261217-0254-ae3d.json` 도 없다.
2. **화면 쪽** — 이 말풍선은 제안 2(`BB-20261217-0231-5e5e` 의 시안 2) 위에 달렸는데, 그 사실이 `testid[0].proposal={bubble:"…5e5e",n:2}` 에만 묻혀 있고 맨 위 `chain_from_bubble_id: null`. 그래서 받는 쪽이 "제안에 대한 되물음"인지 "새 말풍선"인지 머리 필드만 보고는 모른다.
3. **채널/감시 장치 분류 쪽** — #309 는 말풍선만 들어오면 **"진단"** 일감을 만든다. 이 말풍선은 `kind: change` · `want_proposal: true` · "다시 제안해 줘"에 해당하므로 **"제안 2 를 바탕으로 다시 시안"** 일감이 맞다. 지금 #309 에는 그 종류가 없다.

→ 한 줄: **감시 장치가 없었고(1), 화면이 "제안 위 말풍선" 표시를 머리 필드에 안 올렸고(2), 감시 장치에 "다시 제안" 종류가 없다(3).** 1 은 #309 설치로, 2·3 은 이 계획의 일감 G 로 푼다.

## 3. 화면 구획 (텍스트 와이어 · 자세한 모습은 HTML 시안)

### 3-1. 사이드바 열림 (기본)
```
┌─[≡]────────────┬───────────────────────────────────────────────────────────┐
│ 설계심           │ 헤더: 구성 배지 · 빌드 배지 ·············· [오케에게 보내기 (2)] │
│ ─────────────── │ 타임라인 ▸ POS  [결제화면 💬2][카드화면][영수증]               │
│ 경로 목록   12   │          손님  [대기][금액표시 💬1]                           │
│  ● 확인됨 4     │ ──────────────────────────────────────────────────────────── │
│  ● 걸어 봄 3    │  ┌── POS (폭 전체 나눠 씀) ──┐ ┌── 손님 화면 ──┐               │
│  ○ 미확인 5     │  │                          │ │               │               │
│ ─────────────── │  └──────────────────────────┘ └───────────────┘               │
│ 보낸 말풍선  7  │ ▸ 말풍선 3개 (접힘 · 누르면 아래로 펼침)                        │
│  BB-…ae3d 🟠    │                                                              │
│   아직 아무도 안 봄                                                            │
│ ─────────────── │                                                              │
│ 제안  2         │                                                              │
│  5e5e · 제안1·2 │                                                              │
│ ─────────────── │                                                              │
│ 접수 상태        │                                                              │
│  감시 장치 🟢 2분전│                                                            │
└─────────────────┴───────────────────────────────────────────────────────────┘
```
- 폭 260px · 왼쪽 위 `[≡]` (닫힌 상태에서도 같은 자리에 남음) · 단축키 `⌘\` (Claude 앱의 Hide Sidebar 와 같은 버릇)
- 사이드바는 **밀어내기(push)** — 열면 본문이 260px 오른쪽으로. 위에 덮으면(overlay) 앱 화면 일부가 가려져 Shift+클릭이 어렵다.

### 3-2. 사이드바 닫힘
```
[≡] 헤더 ····························································· [보내기]
타임라인 …
┌──────── POS ────────┐ ┌──── 손님 화면 ────┐   ← 두 화면이 폭 전체
▸ 말풍선 3개
```

### 3-3. 떠 있는 말풍선 팝업 (앱 화면 Shift+클릭 / 타임라인 Shift+클릭 / 실패 저장 창 [+ 말 쓰기])
```
                     ┌ 말풍선 ─────────────── ⠿ 끌기 ─ ✕ ┐
                     │ 대상: POS · 결제화면 · 455633 박스   │
   (본문은 그대로,    │ 종류 [틀림][바꾸고 싶음][도구]        │
    밀리지 않음)      │ 무엇이 이상해? [______________]      │
                     │ 이렇게 됐어야 함   [______________]   │
                     │ ⌘V 사진       [닫기 Esc][달기 ⌘Enter]│
                     └──────────────────────────────────────┘
```
- 처음 자리 = 고른 대상 바로 옆(오른쪽 아래 · 화면 밖이면 안쪽으로 접음). 끌어서 옮긴 자리는 **이번 열림 동안만** 기억(닫으면 다음엔 다시 대상 옆).
- Esc = 닫기(쓰던 글은 `state.draft` 에 남음 — 지금 동작 유지) · 팝업 바깥 클릭은 닫지 않음(Shift+클릭으로 대상 더 고르기 때문).
- `z-index` 150 (라이트박스 200 · 모달 backdrop 보다 아래, 실패 저장 창 위에서 열 때는 210).

### 3-4. 타임라인 선택 모습
```
POS   [결제화면 ▣ 선택됨][카드화면 (카드번호 입력 ▣)(확인)][영수증]
손님  [금액표시 ▣ 선택됨]
                     ⤷ 3개 고름 · Shift+클릭 더 고르기 · Enter=말풍선 · Esc=해제
```
- Shift+클릭 박스 머리 = 화면 단위 · Shift+클릭 칩 = 액션 단위 · Shift+드래그 = 사각형 안 박스·칩 모두(레인 걸침 OK → 가.)
- 박스 머리에 `💬N` = 그 화면에 달린 말풍선 수 (지금은 칩 단위 점만 있음)

## 4. 다섯 요구 → 설계

### (a) 타임라인 말풍선
- **대상 모양 확장**: `state.sel[]` 원소에 새 `kind` 두 개 — `tl-screen` `{kind,app,screen_id,steps:[n…]}` · `tl-action` `{kind,app,screen_id,step:n,action_id,testid}`. 기존 `el`/`screen` 과 한 배열에 섞일 수 있다(가. 레인 걸침 = 원소 여러 개 · `app` 이 서로 다름).
- `targetLabel` · `whereOf` · `targetScreenId` 가 새 kind 를 읽도록 (`flow.js`). `whereOf` 는 원소가 여러 레인이면 `POS · 결제화면 + 손님 · 금액표시` 처럼 레인별로 묶어 적는다.
- 채널 json 은 **그대로** `testid[]` 에 실린다 → 새 필드 `kind:'tl-screen'|'tl-action'` 와 `steps` 가 붙을 뿐 받는 쪽 스키마 깨짐 없음(추가 필드).
- 사진: 타임라인 대상은 iframe 사진을 찍지 않고, 그 단계의 `__step__` 사진(이미 있는 `_requestStepShots`)을 붙인다.
- **나. 기대 동작 칸**: 이미 있음 → 제목만 "이렇게 됐어야 함 (기대 동작)" 으로 바꾸고 타임라인 대상일 때 `placeholder` 를 "다음 화면은 ~ 가 떠야 함" 으로.
- **라. 말풍선 없이 실패 저장**: `renderFailPanel` 의 빈 문구 대신 **[+ 여기서 바로 쓰기]** → 같은 팝업이 실패 창 위에서 열리고, 대상 고르기 칸은 "단계 고르기" 드롭다운(걸은 단계 목록 · `timelineActionLabel`)으로 바뀐다. 저장하면 `tl-action` 대상 말풍선 1개가 생기고 저장 단추가 켜진다.
- **다(지난 화면 사진 위에 달기)** = **미룸** (3단계).

### (b) 떠 있는 팝업
- `ensureShell()` 에서 `stage-row` 의 `bubblePanel` 슬롯을 빼고 `bubblePopover` 슬롯을 `lightbox` 옆 최상위에 둔다 (`display:contents` 슬롯 · 내용은 `position:fixed`).
- `renderBubblePanel()` → `renderBubblePopover()` 로 이름만 바꾸고 **안쪽 입력 로직·`_panelSig` 다시그리기 방지·포커스 복원은 그대로**. 바뀌는 것은 겉 `aside` 의 자리(고정 좌표)와 머리줄 끌기 손잡이뿐.
- 아무것도 안 골랐을 때의 안내 칸("화면에서 이상한 곳을 Shift + 클릭하면…")은 없앤다 → 힌트 줄(`slots.hint`)이 이미 같은 말을 한다.
- **말풍선 목록 = 두 화면 아래 접히는 줄**: 지금 `bubbleCards` 슬롯(`renderBubbleCardSection`)을 접힘 기본의 `<details>` 한 줄 "▸ 말풍선 N개"로 감싼다. 열림 여부 `localStorage['sim.bubbleList.open']`.
- **박스 말풍선 개수**: `renderTimelineBoxLane` 박스 머리에 `💬N` (그 화면 `screen_id` 또는 그 화면 단계 칩에 달린 말풍선 합).

### (c) 사이드바
- 담을 것 (케이스 하나를 넘는 것 = 집계): ① 경로 목록 (상태별 개수 + 목록 · 지금 `openPathList` 모달 내용을 그대로 사이드바 몸통으로) ② 보낸 말풍선 (+ 각 줄에 (d) 상태 점) ③ 제안 목록 (`proposal.js` `ppItems` · 제안 n 개 · 눌러보기 링크) ④ 접수 상태 (감시 장치가 살아 있는지 = `intake/_watch.json` 마지막 시각).
- 남길 것: 타임라인 머리줄의 종료 단추 3개 · 말풍선 켜짐/꺼짐 · 접기. "보낸 말풍선" · "경로 목록" 단추는 머리줄에서 **뺀다**(사이드바로).
- **열림 상태 기억**: `localStorage['sim.sidebar.open']` · 기본 = 열림 · 창 폭 < 1280px 이면 처음엔 닫힘(두 화면이 좁아지므로).
- 경로 고르기 동작(`library.js` 의 연결 · 되돌리기)은 그대로 재사용, 겉만 모달 → 사이드바 칸.

### (d) 진짜 상태 표시
- **근거 데이터 = 채널 `intake/<FC|BB id>.json`** (M1-1216-C #309 PR 본문 2단계 자리 제안 그대로):
  `{ id, task, hub, state: received|working|answered|blocked, at:{received,working,answered}, answer:{kind,ref} }`
  - 추가 제안 1개: 감시 장치가 돌 때마다 `intake/_watch.json` `{at, ok, version}` 을 덮어씀 → 사이드바 "접수 상태"에 "감시 장치 🟢 N분 전 / 🔴 멈춤".
  - 덮어쓰기 커밋이 2분마다 쌓이지 않도록 `_watch.json` 은 **값이 바뀌었거나 30분 지났을 때만** 커밋.
- **화면 상태 사다리** (말풍선/실패 케이스마다):

| 상태 | 조건 | 문구 | 점 |
|---|---|---|---|
| 보내는 중 | POST 중 | 보내는 중… | 회색 |
| 보냄 | 채널 push 성공 · intake 없음 · 보낸 지 < 6분 | 보냄 ✓ HH:MM · 접수 기다리는 중 | 회색 |
| **아직 아무도 안 봄** | intake 없음 · 보낸 지 ≥ 6분 | 아직 아무도 안 봄 · 6분째 | 주황 |
| 감시 장치 멈춤 | `_watch.json` 이 10분 넘게 안 바뀜 | 감시 장치가 멈춰 있어요 — 오케가 직접 봐야 해요 | 빨강 |
| 접수됨 | intake.state=received | 접수됨 · M1-1217-A (m1) | 파랑 |
| 작업 중 | intake.state=working | 작업 중 · M1-1217-A · 12분째 | 파랑(움직임) |
| 막힘 | intake.state=blocked | 막힘 · M1-1217-A — 리포트 보기 | 빨강 |
| 답 옴 | intake.state=answered | 답 옴 · 제안 2개 / 답 보기 | 초록 |

- **"아직 아무도 안 봄" 6분 근거**: 감시 장치 주기 2분(#309) × 2회 놓침 + 채널 pull·relay push 여유 ~1분 + 화면 폴링 주기 1분 = 약 6분. 1번 놓침(4분)은 정상 흔들림이라 띄우지 않는다.
- **"감시 장치 멈춤" 10분 근거**: 2분 주기 × 5회 연속 무소식. launchd 가 잠자기 깬 뒤 밀린 실행을 하나로 합치는 것까지 감안.
- **폴링**: 지금 `_startAckPoll` (15초×12 = 3분에 끝) 을 대신하는 `intakePoll` — 보낸 항목 중 `answered` 아닌 것이 있으면 **60초마다 계속**, 탭이 안 보이면(`document.hidden`) 멈춤. 서버는 채널 체크아웃을 매번 pull 하지 않고 **60초 캐시**.
- 서버 길: 새 `GET /sim/intake?ids=…` → `channel.mjs` 에 `readIntake(ids)` (지금 `bubble-acks` 의 `acks/` 읽기 옆). `acks/` 는 옛 확인으로 남기고, `intake` 가 있으면 우선.
- **거짓 문구 삭제**: `renderSendStateBar` 의 "· 오케 작업 중" 고정 문구는 지운다. 작업 중은 `intake.state==='working'` 일 때만.

### (e) 제안 위 말풍선 → 다시 제안
- **화면 쪽**: 말풍선의 대상 중 하나라도 `proposal` 이 붙어 있으면 저장 시 맨 위에 `on_proposal: {bubble, n}` 을 올리고 `chain_from_bubble_id` 에 부모 말풍선 id 를 채운다 (`serve.mjs` 1013 · 1210 의 `null` 고정을 값으로).
- 팝업 머리에 "제안 2 위에 다는 말 — 보내면 이걸 바탕으로 다시 제안해요" 표시. 종류 기본값 = `change`, `want_proposal` = true.
- **감시 장치 쪽 (#309 다음 판)**: 분류에 `kind: 're-proposal'` 추가 — 조건 `on_proposal` 있음(또는 `testid[].proposal` 있음 · 옛 말풍선 호환). 템플릿 `re-proposal.md` = "부모 말풍선 + 고른 제안 n 의 시안 경로 + 새 말풍선 원문 → 시안 2개 다시 올리기". 이 템플릿은 **scripts/ 소관이므로 이 계획의 일감 G 가 아닌 M1 후속(G')로 분리**.
- **사이드바 제안 목록**: 부모 말풍선 아래에 "제안 1 · 제안 2 → 되물음 1 (아직 아무도 안 봄)" 처럼 줄기로 보인다.
- **ae3d 구제**: 새 장치를 기다리지 않고, #309 설치 일감에서 첫 실행 '본 것' 목록에서 **ae3d 만 빼고** 돌리거나 오케가 손으로 1건 발부. (이 계획은 결정만 적음 — 권장 = 손 발부 1건, 지금 바로.)

## 5. 기존 기능 재사용 대사표

| 필요한 것 | 판정 | 근거 / 방법 |
|---|---|---|
| 말풍선 입력 로직(종류·글·사진·⌘V·⌘Enter) | **있음** | `flow.js` `renderBubblePanel` 안쪽 그대로 |
| 기대 동작 칸 (나.) | **있음** | `draft-expected` · 채널 `expected` · 문구만 바꿈 |
| 넓히기/좁히기 | 있음 | `resizeSelection` — 타임라인 대상엔 숨김 |
| 타임라인 단계 사진 | 있음 | `_requestStepShots` · `__step__` 사진 |
| 박스·칩 렌더 | 우회 | `renderTimelineBoxLane`/`renderTimelineChip` 에 `onClick(e.shiftKey)` 와 `data-tl-sel` 만 덧붙임 |
| Shift+드래그 사각형 선택 | **신규** | 타임라인 `rows` 위 pointer 이벤트 + 사각형 겹침 계산 (iframe 쪽 bridge 드래그는 재사용 불가 — 다른 문서) |
| 떠 있는 팝업 · 끌기 | **신규** | 고정 좌표 + 머리 손잡이 pointer 끌기 (작은 함수 1개) |
| 접히는 말풍선 줄 | 우회 | `renderBubbleCardSection` 을 `<details>` 로 감쌈 |
| 사이드바 껍데기 | **신규** | `ensureShell` 에 `sidebar` 슬롯 · `[≡]` · `⌘\` |
| 경로 목록 내용 | 우회 | `library.js` `openPathList` 렌더를 모달/사이드바 공용 함수로 분리 |
| 보낸 말풍선 내용 | 우회 | `ui.js` `renderSentBubbles` 목록부를 공용으로 분리 |
| 제안 목록 | 우회 | `proposal.js` `ppItems` 를 읽어 줄기 목록 |
| 상태 폴링 | 우회 | `_startAckPoll` 을 `intakePoll` 로 교체(상한 없앰 · 60초 · hidden 정지) |
| 서버 상태 읽기 | 우회 | `serve.mjs` `/sim/bubble-acks` 옆 `/sim/intake` · `channel.mjs` `readIntake` |
| 채널 `intake/` 쓰기 | **신규(scripts · M1 소관)** | #309 2단계 — 이 계획 밖 |
| 실패 저장 창 바로 쓰기 (라.) | 우회 | 팝업 재사용 + 단계 드롭다운(신규 작은 칸) |
| 제안 위 말풍선 표시 | 우회 | `targets[].proposal` 이미 있음 → 머리 필드로 올림 |

## 6. 건드릴 파일과 주인 (파일 하나 = 주인 하나)

| 파일 | 주인 일감 | 겹치면 순서 |
|---|---|---|
| `sim/core/shell/app.js` (`ensureShell` · 슬롯 · 단축키 · `_startAckPoll` 교체) | **A** | B·D·E 는 app.js 를 직접 고치지 않고 A 가 열어 둔 슬롯/훅만 씀. E 의 폴링 교체는 A 머지 뒤 E 가 **app.js 한 함수만** — 순서 A → E |
| `sim/core/shell/index.html` (사이드바·팝업·접힘 줄 CSS) | **A** | 다른 일감은 각자 새 css 파일 (`sidebar.css` 는 A, 나머지 없음) |
| `sim/core/shell/sidebar.js` (신규) · `sidebar.css` (신규) | **A** | E·G 는 A 가 만든 칸 등록 함수 `sidebarSection(id, render)` 로만 칸을 더함 |
| `sim/core/shell/flow.js` (`renderBubblePopover` · `targetLabel`/`whereOf` · 실패 창) | **B** | C 가 새 kind 를 쓰므로 B → C. D(라.)는 flow.js 의 `renderFailPanel` → **B → D** |
| `sim/core/shell/renderer.js` (타임라인 선택 · 박스 💬N · 머리줄 단추 정리 · 상태 줄) | **C** | 머리줄 단추 빼기는 A 가 사이드바를 연 뒤 C 가 함께 · 상태 줄(`renderSendStateBar`)은 **E** → C → E |
| `sim/core/shell/ui.js` (`renderSentBubbles` 공용 분리) | **A** | — |
| `sim/core/shell/library.js` (`openPathList` 공용 분리) | **A** | — |
| `sim/core/shell/proposal.js` (on_proposal 머리 · 제안 줄기 칸) | **G** | A 뒤 |
| `sim/core/build/serve.mjs` (`/sim/intake` · `chain_from_bubble_id`) | **E** (intake) → **G** (chain) | **#305 머지 뒤** · E → G |
| `sim/core/store/channel.mjs` (`readIntake`) | **E** | — |
| `scripts/sim-channel-watch.mjs` · `scripts/sim-watch-templates/re-proposal.md` | **F (M1)** · **G' (M1)** | #309 머지 뒤 |

## 7. 일감 나누기 (30~45분)

| 일감 | 내용 | 크기 | 주인 허브 권장 | 의존 |
|---|---|---|---|---|
| **A** 사이드바 껍데기 + 슬롯 재배치 | `[≡]`·`⌘\`·localStorage · 경로 목록/보낸 말풍선을 사이드바 칸으로(모달 내용 공용화) · `bubblePanel` 슬롯 빼고 `bubblePopover` 최상위 슬롯만 만들어 둠 | 45분 | M3 | #305 머지 (app.js 는 안 겹치지만 index.html 모달 CSS 정리가 같은 때 몰리지 않게) |
| **B** 떠 있는 팝업 | `renderBubblePopover` · 대상 옆 자리 · 끌기 · Esc · 접히는 말풍선 줄 · 문구 "이렇게 됐어야 함" | 40분 | M3 | A |
| **C** 타임라인 선택 | Shift+클릭(박스/칩) · Shift+드래그 사각형 · 레인 걸침 · 새 kind `tl-screen`/`tl-action` · 박스 `💬N` · 단계 사진 붙이기 | 45분 | M2 | B |
| **D** 실패 창 바로 쓰기 (라.) | 빈 문구 → [+ 여기서 바로 쓰기] · 팝업 재사용 · 단계 드롭다운 | 30분 | M2 | B (C 와 병렬 가능 · 파일 겹침 flow.js → C 먼저 머지가 안전) |
| **E** 진짜 상태 | `/sim/intake` · `readIntake` · `intakePoll` · 상태 사다리 · "오케 작업 중" 거짓 문구 삭제 · 사이드바 접수 상태 칸 | 45분 | M1 | A · **F(채널 쓰기) 없이도 착지 가능**(intake 없음 = "아직 아무도 안 봄"이 정직한 값) |
| **F** (M1 · scripts) 감시 장치 2단계 | 채널 `intake/<id>.json` · `_watch.json` 쓰기 · claim 보고 working/blocked · sim-reply 에서 answered | 45분 | M1 | #309 머지 · 설치 |
| **G** 제안 위 말풍선 | 화면: `on_proposal`·`chain_from_bubble_id` · 팝업 머리 표시 · 사이드바 제안 줄기 / (G' · M1) 감시 장치 `re-proposal` 종류·템플릿 | 35분 + 25분 | M2 / M1 | A · E(serve.mjs 순서) · G' 는 F 뒤 |

**순서 그림**: `#305 머지` → A → B → (C ∥ D) / A → E → G ; `#309 머지·설치` → F → G'
**지금 바로 (계획 승인과 무관)**: ae3d 손 발부 1건 · #309 설치 일감.

## 8. 시험 계획

### 단위 (`node --test` · sim-unit 바닥 288 에 더함)
| 시험 파일 | 어설션 대상 |
|---|---|
| `sim/core/shell/__tests__/target-kinds.test.mjs` (C) | `targetLabel({kind:'tl-screen'})` = 화면 이름 · `whereOf` 레인 2개 묶음 문자열 · `targetScreenId` 가 `tl-*` 에서 `screen_id` 그대로 |
| `sim/core/shell/__tests__/intake-status.test.mjs` (E) | 상태 사다리 순수 함수 `intakeLabel(intake, sentAt, watchAt, now)` — 5분59초 = "접수 기다리는 중" · 6분 = "아직 아무도 안 봄" · watch 10분 초과 = "멈춤" · received/working/blocked/answered 각각 문구 · **intake 없으면 "작업 중" 이 절대 안 나옴** |
| `sim/core/store/__tests__/intake.test.mjs` (E) | `readIntake` — 없음/깨진 json/여러 id · `_test/` 무시 |
| `sim/core/build/__tests__/serve-intake.test.mjs` (E) | `/sim/intake?ids=` 60초 캐시 · 없는 id 빈값 |
| `sim/core/build/__tests__/serve-chain.test.mjs` (G) | 대상에 `proposal` 있으면 채널 json `on_proposal`·`chain_from_bubble_id` 채움 · 없으면 null 유지 |
| `scripts/__tests__/sim-channel-watch.test.mjs` 추가 (G') | `testid[].proposal` 있는 말풍선 → `re-proposal` 일감 · ae3d 모양 그대로 고정물로 |

### 화면 시험 (Playwright · `sim/core/shell/__tests__/`)
| 이름 | 어설션 |
|---|---|
| `stage2-sidebar.e2e.spec.mjs` (A) | `[≡]` 클릭 → `[data-testid-sidebar]` `aria-expanded=false` · 새로고침 뒤 유지 · `⌘\` 토글 · 닫힘 때 두 iframe 폭 합 ≥ 본문 폭 − 40px · 머리줄에 `data-testid-path-list-open` **없음** |
| `stage2-popover.e2e.spec.mjs` (B) | Shift+클릭 → `[data-testid-bubble-popover]` `position:fixed` · **열기 전후 `.stage-row` 의 `getBoundingClientRect().top` 같음(밀지 않음)** · 머리 끌기 → 좌표 바뀜 · Esc → 사라짐, 글 남음 · `bubble-panel` 오른쪽 칸 **없음** |
| `stage2-timeline-select.e2e.spec.mjs` (C) | 박스 Shift+클릭 → 대상 문구에 화면 이름 · 칩 Shift+클릭 → 액션 이름 · POS 박스 + 손님 박스 → 말풍선 1개 · `targets.length=2` 서로 다른 app · Shift+드래그 → 사각형 안 칩 수 · 박스 머리 `💬1` |
| `stage2-fail-direct.e2e.spec.mjs` (D) | 말풍선 0개로 실패 창 → `[data-testid-fp-write]` → 단계 고르고 글 → 저장 단추 켜짐 · 채널 payload 에 `tl-action` 대상 |
| `stage2-intake.e2e.spec.mjs` (E) | 가짜 시계 + 가짜 `/sim/intake`: 보낸 직후 "접수 기다리는 중" · 6분 → "아직 아무도 안 봄" · received → 일감 ID 보임 · **화면 어디에도 "오케 작업 중" 문자열 없음(intake 없을 때)** |
| `stage2-reproposal.e2e.spec.mjs` (G) | 제안 2 눌러보기 → Shift+클릭 → 팝업 머리 "제안 2 위에" · 보낸 payload `on_proposal.n=2` |

## 9. relay #305 (`M3-1214-K`) 겹침

- #305 가 고치는 sim 파일: `sim/core/build/serve.mjs` · `sim/core/build/routes/merge.mjs` · `sim/core/shell/merge.{js,css}` · `sim/core/store/merges.mjs` (+ 시험들).
- 이 계획과 **겹치는 파일 = `sim/core/build/serve.mjs` 하나** (E · G). shell 쪽(app/flow/renderer/ui/library/index.html)은 겹치지 않음.
- 다만 #305 의 합본 화면(`merge.js`)이 띄우는 모달·단추가 사이드바 자리와 같이 보이므로 **A 는 #305 머지 뒤 시작**(합본 단추를 사이드바 "제안" 칸에 둘지 A 에서 같이 판단).
- 제안 순서: **#305 머지 → A → … · E/G 의 serve.mjs 는 #305 가 나눈 `routes/` 방식을 따라 `routes/intake.mjs` 로 새 파일** — 그러면 serve.mjs 는 길 등록 1줄만 고쳐 충돌이 최소.
- #309 (M1-1216-C): `scripts/**` 만 · 이 계획의 F·G' 가 그 위에 쌓인다 → #309 머지 뒤.

## 10. 미룸 · 이 계획 밖

- (a)-다 지난 화면 사진 위에 말풍선 달기 → 3단계로 **미룸**.
- 텔레그램 `ds watch off` (#309 리포트에 이미 미룸) — 변동 없음.

## 11. 선택지 · 채택 · 이유

| 문제 | 선택지 | 채택 | 이유 |
|---|---|---|---|
| 사이드바 열 때 본문 | A 밀어내기 · B 위에 덮기 | **A** | 덮으면 왼쪽 POS 화면이 가려져 Shift+클릭이 막힘. Claude 앱도 밀어내기 |
| 팝업 자리 | A 대상 옆 · B 화면 오른쪽 아래 고정 · C 지난번 끈 자리 | **A (+이번 열림만 끈 자리 기억)** | 무엇에 다는지 눈으로 이어짐. 지난 자리를 영구 기억하면 다른 대상에서 엉뚱한 곳에 뜸 |
| 상태 근거 | A 화면이 relay claim 을 직접 읽음 · B 채널 `intake/` 만 읽음 | **B** | 설계심 서버는 채널만 알고 relay 자격이 없다. #309 자리 제안과 한 길 |
| "아직 아무도 안 봄" 기준 | 4분 · 6분 · 10분 | **6분** | 감시 주기 2분 × 2회 놓침 + 여유. 4분은 한 번 놓침에도 뜸 |
| 타임라인 대상 저장 | A 새 필드(`timeline_targets`) · B 기존 `testid[]` 에 kind 추가 | **B** | 받는 쪽(감시 장치·오케) 수정 없이 읽힘 |
