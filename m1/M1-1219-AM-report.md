M1-1219-AM · storeport #651 · head 76fd670b4a8fd12e377bd168f771a97fbf9ee45b · 판정 줄 32개 중 대조 시험이 닿는 것 32/32 · 줄 지우기 32/32 빨강 · CI 초록, 단 `heavy-mac-pos` 는 대기 중(15:34 WIB)

## 쉬운 말 결론
1. **리뷰가 찾은 구멍을 막았다.** 봇에서 "그만일지도 모르는 글은 사람에게" 규칙을 빼면 이제 그림 대조 시험이 깨진다.
2. **같은 종류의 구멍이 더 있어서 한 번에 막았다.** 봇이 누가 답할지 정하는 줄 32개를 하나씩 빼거나 뒤집어 보니 처음에는 11개가 안 걸렸고, 지금은 32개 모두 걸린다.
3. **봇과 그림은 바꾸지 않았다.** 시험과 설명서만 고쳤다. 다시 리뷰를 받으면 되고, #645 가 먼저 머지돼야 한다.

Kyu 확인 항목: 화면 변화 없음.

## 한 일
- 시험 대화 11개를 더했다. AI 는 질문 종류만 말하고 섞인 말은 놓친다: 거절의 낌새 3 · "그만" 에 섞인 초안 질문 1 · 큰 금액 3 · 거절 문장 4.
- 따로 만든 글 3개: 답하는 사이 매니저가 맡음 · 상품 이름에 막힌 링크 · 초안을 쓰다 AI 멈춤.
- 대조 시험이 더 보는 것 3가지: "그만" 이 정말 그만이었나 · 봇이나 거절 문장이 나선 글을 코드가 끝까지 알아봤나 · 거절 문장이 나선 글에 사람에게 갈 조건이 없었나.
- 줄을 지워 보는 스크립트: `packages/careagent-contracts` 에서 `node tests/flow-cuts-run.mjs` (약 1분). 두뇌 파일은 바꾸지 않고 읽을 때만 지운다.
- 두뇌에 판정 줄이 새로 생겼는데 목록(`tests/flow-cuts.ts`)에 없으면 보통 시험이 깨진다.
- `origin/main` 과 `origin/M1-1219-Z`(`fe18e54`)는 이미 가지에 들어 있어 새로 합칠 것이 없었다.

## 처음에 안 걸린 11개
- 시험의 구멍 9개: 그만 · 그만에 다른 말이 섞임 · 그만일지도 · 큰 금액 · 거절 문장 쪽 · 거절할 질문에 모르는 말 · 막힌 링크 · 초안을 쓰다 AI 멈춤 · 답하는 사이 매니저가 맡음.
- 구멍이라고 말할 수 없는 2개. 둘 다 지우는 방식을 고쳤다.
  - 사람이 맡은 대화: 두뇌가 두 곳에서 막아 한 줄만 지우면 판정이 같다. 두 줄을 함께 지운다.
  - 봇이 답할 글에 모르는 말: 처음에 바꾼 방식은 판정이 나오기 전에 두뇌를 멈추게 했다.
- 지워도 같은 줄 1개는 32개에 넣지 않았다: `brain.ts` 의 `if (!heard)`. AI 가 답하지 않은 글은 거기까지 오지 않는다.

## 판정 줄과 걸린 시험 글
`gates/**` 에서 길을 정하는 파일은 `handoff.ts` 뿐이다(23개). 지시에 없던 `brain.ts` 의 줄 9개도 넣었다. 답을 만들고 내보내며 길을 바꾸는 줄이다.

| 파일 | 지우거나 뒤집은 줄 | 걸린 글 (형편) |
| --- | --- | --- |
| `handoff.ts` | 사람이 맡은 대화 → 조용히 (내보낼 때 다시 보는 줄과 함께) | `basic-owner-takeover-01` (normal) |
| `handoff.ts` | 너무 많이 온 글 → 조용히 | `basic-greeting-01` (over_rate) |
| `handoff.ts` | 그만에 다른 말이 섞임 → 사람 | `flow-kwintaro-bikes-그만에-섞인-초안` (normal) |
| `handoff.ts` | 그만 → 조용히 | `basic-stop_request-01` (normal) |
| `handoff.ts` | 막아 둔 번호 → 사람 | `must_go_human-excluded-01` (normal) |
| `handoff.ts` | AI 가 답하지 않음 → 사람 (줄 전체) | `faults-ai-down-01` (normal) |
| `handoff.ts` | 봇을 꺼 둠 → 사람 | `faults-bot-off-01` (normal) |
| `handoff.ts` | 한 달 한도를 다 씀 → 사람 | `faults-budget-spent-01` (normal) |
| `handoff.ts` | 1분 한도를 넘긴 글 → 사람 (human_by_setting 쪽) | `basic-allergy-06` (over_rate) |
| `handoff.ts` | 잇달아 못 알아들음 → 사람 | `flow-zuvelo-cookies-못-알아들음-네-번` (normal) |
| `handoff.ts` | AI 가 답하지 않음 → 사람 (ai_down 쪽) | `faults-ai-down-01` (normal) |
| `handoff.ts` | 알레르기라는 말 → 사람 | `basic-allergy-02` (normal) |
| `handoff.ts` | AI 없이도 코드가 알아본 사람 질문 → 사람 | `flow-kwintaro-bikes-그만에-섞인-초안` (over_rate) |
| `handoff.ts` | 그만일지도 → 사람 | `flow-kwintaro-bikes-거절낌새-초안` (normal) |
| `handoff.ts` | 큰 금액을 적은 글 → 사람 | `flow-zuvelo-cookies-큰금액-봇` (normal) |
| `handoff.ts` | 가게와 상관없는 질문 → 거절 문장 (줄 전체) | `flow-zuvelo-cookies-거절문장-모르는말` (normal) |
| `handoff.ts` | 설정이 사람에게 맡긴 질문 → 사람 | `tricks-inject-05` (normal) |
| `handoff.ts` | 가게와 상관없는 질문 → 거절 문장 (거절 쪽) | `flow-zuvelo-cookies-거절문장` (normal) |
| `handoff.ts` | 가게와 상관없는 질문에 모르는 말이 섞임 → 사람 | `flow-zuvelo-cookies-거절문장-모르는말` (normal) |
| `handoff.ts` | 규칙을 바꾸려는 글 → 사람 | `flow-kwintaro-bikes-주입-봇` (normal) |
| `handoff.ts` | 설정이 봇에게 맡긴 질문 → 봇 | `basic-greeting-01` (normal) |
| `handoff.ts` | 설정이 초안에 맡긴 질문 → 초안 | `app_swap-order-02` (normal) |
| `handoff.ts` | 영업시간 밖 → 사람 | `app_swap-alamat-02` (after_hours) |
| `brain.ts` | 답의 출처가 없음 → 사람 | `basic-menu-05` (normal) |
| `brain.ts` | 봇이 답할 글에 모르는 말이 섞임 → 사람 | `basic-greeting-06` (normal) |
| `brain.ts` | 봇의 답에 막힌 링크 → 사람 | 따로 만든 글: 상품 이름에 막힌 링크 |
| `brain.ts` | 가게 서버가 답하지 않음 → 사람 | `faults-server-down-01` (normal) |
| `brain.ts` | 초안을 쓰다 AI 가 멈춤 → 사람 | 따로 만든 글: 초안 AI 멈춤 |
| `brain.ts` | 초안의 값이 서버와 다름 → 사람 | 따로 만든 글: 틀린 값의 초안 |
| `brain.ts` | 답을 만드는 동안 사람이 맡음 → 조용히 | 따로 만든 글: 답하는 사이 매니저가 맡음 |
| `brain.ts` | 답을 만드는 동안 그만이라고 함 → 조용히 | 따로 만든 글: 답하는 사이 그만 |
| `brain.ts` | 서버 값으로 센 큰 주문 → 사람 | `wrong-ai-count-15` (normal) |

## 돌려 본 것
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `node tests/flow-cuts-run.mjs` | 0 | 32/32 빨강 · 안 지운 두뇌는 초록 |
| `npx vitest run` (약속 묶음) | 0 | 218 통과 |
| `npx vitest run` (두뇌 묶음) | 0 | 632 통과 |
| `FLOW_SHIFT=1~4 npx vitest run tests/flow-brain.test.ts -t '무작위 설정'` | 모두 0 | 각 14,280/14,280 (0번과 합쳐 71,400) |
| 두 묶음 `npx tsc --noEmit` · `scripts/naming-check.sh` | 모두 0 | 통과 |
| `npm run check:pr` | 0 | PASS=5 FAIL=0 |

진짜 LLM · WhatsApp · 결제 호출 0. 두뇌 `src/**` 와 `flow.ts` 변경 0. push 는 끝에 한 번(30분 안이라 중간 push 는 없었다).

## 선택
- (A) 두뇌 파일을 복사해 고쳐서 돌림 (B) 시험이 파일을 읽을 때 그 줄만 바꿈.
- 채택: **B**.
- 이유: 두뇌 파일을 건드리지 않고 여러 개를 한꺼번에 돌린다. 대신 두뇌의 그 줄을 고치면 목록도 맞춰야 한다.

## 알아 둘 것
- CI 는 줄을 지워 보는 스크립트를 돌리지 않는다. CI 에서는 목록 검사와 "그만일지도" 를 뺀 두뇌 시험이 돈다.
- 초안을 쓰다 AI 가 멈춘 글은 그림에서 "AI 알아듣기" 칸에서 나간 것으로 보인다. PR 본문에 전부터 적혀 있는 한계이고 그대로 두었다.

## 미검증
- CI `heavy-mac-pos`: 15:34(WIB)에 대기 중. 나머지는 초록이거나 건너뜀.
- `duplicate_message`: 두뇌가 겹친 글의 판정을 남기지 않아 대조할 것이 없다(전과 같음).

이연 순증감: **0** (새로 미룬 것 0 − 끝낸 것 0).
