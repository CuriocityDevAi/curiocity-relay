R0-1217-B · relay #305 · APPROVE · blocker 0 · nit 3 · 본 head fb706f17c2a6

**쉬운 말 결론**
1. 합본 보내기가 됩니다. 화면 시험에서 답하기 → 합본 눌러보기 → 한 번에 보내기가 끝까지 초록이고, 시안 위에 단 말(글 · 사진만)도 합치기 창에 보이고 보낸 묶음에 실립니다.
2. 이전 리뷰(R0-1214-S · M2-1214-N)의 blocker 가 모두 닫혔습니다. 낡은 코드 판정은 서버가 직접 하고, 붙인 사진과 시안 위에 단 말이 묶음에 들어갑니다.
3. main 을 합치면서 고친 시험 4줄은 맞게 고쳤습니다. 합본의 가둠 규칙을 일부러 망가뜨리면 고친 시험도 빨강이 되므로, 시험이 지키는 뜻은 그대로입니다.

PR 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/305#pullrequestreview-6380403047
- 리포 · 번호를 올리기 전에 두 번, 올린 뒤에 한 번 확인했습니다(`curiocity-relay/pull/305` · 상태 COMMENTED · commit_id `fb706f17c2a6` · 첫 줄 `판정: APPROVE`).
- 같은 계정이라 `--approve` 는 거절됨("Can not approve your own pull request") → COMMENT 리뷰로 올림.
- 중간 결과 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/305#issuecomment-7784759029

## 1. 이전 blocker 닫힘 대사표
| blocker | 닫힘? | 근거 |
|---|---|---|
| R0-1214-S B1 · M2-1214-N 3 — 낡은 코드를 주소의 sha 로만 판정 | 닫힘 | `sim/core/build/routes/merge.mjs` `runningOf(ctx)` 는 주소를 안 보고 `ctx.runningCode()` 만 씀 · `sim/core/build/serve.mjs:651` 이 부를 때마다 사이드카 `p<PORT>-fork.json` 을 다시 읽음 · 모르면 `unknown` 으로 거절(`store/merges.mjs` `codeCheck` · `blockersOf`) · 시험 `serve-merge-send.test.mjs` "지금 코드는 서버가 읽는다" 4경우 409 + "지금 코드를 서버도 모르면 → 거절" |
| R0-1214-S B2 · M2-1214-N 1 — 첨부가 묶음에 없음 · 사진만 = 409 | 닫힘 | `merges.mjs` `spoken()` 에 `attachments` · `hasWords` 가 첨부만 있어도 참 · 시험 "묶음에 자리와 지문이 실린다 · 사진만 있는 말풍선도 보낸다" · "붙인 파일이 사라졌으면 거절" |
| M2-1214-N 2 — 고른 시안 위에 단 말이 빠짐 | 닫힘 | `mergeBoard` `remarksOn` → `bubbles[].remarks` · 합본 뒤에 단 말은 'edited' 로 거절 · 시험 "고른 시안 위에 단 말풍선은 그 말풍선 밑에 실린다" · "합본을 그린 뒤 시안 위에 말을 더함 → 409" · 화면 시험 M3-1216-A |

## 2. M3-1216-A
- 화면 시험 `merge-send.e2e.spec.mjs:164`(글 1 · 사진만 1 → 창에 보이고 sent.json remarks 와 같음 · 합본 뒤 말은 따로) 초록.
- 두 번 들어가지 않음: `remarksOn` 은 items 에 없는 말풍선만 본다. 창의 늦은 말 표시는 서버 'edited' 와 같은 식.
- 시안 없는 일반 흐름: remarks 가 없으면 새 칩 · 칸 · 개수가 안 그려짐. `sim-flow2-merge` · `sim-flow2-proposal` 초록.

## 3. M3-1216-B 시험 4줄 판정표 (`sim/core/store/__tests__/merge-send.test.mjs` "시안과 똑같이 가둔다")
| 줄 | 전 → 후 | main 쪽 뜻 | PR 쪽 뜻 | 판정 |
|---|---|---|---|---|
| 주석 1 | 없음 → 레인 한 칸만 맞춘다는 설명 | — | 까닭 | 맞음 |
| 주석 2 | 없음 → 합본도 옮기면 `/left` 지운다 | — | 되돌릴 때 | 맞음 |
| 요청 | `/2/${last}` → `/2/${last && 'left/'+last}` | #306: 시안 page 주소에 레인(옛 `/2/page` 는 404) | 같은 시안 페이지를 받는다 | 맞음 |
| 견줄 값 | `…/2/`→`/X/` → `…/2/left/`→`/X/` 후 `…/2/`→`/X/` | frame-src 가 `…/2/left/page` | 합본 frame-src 와 경로 앞만 빼고 견줌 | 맞음 |

변이 시험(로컬 · 되돌림): 옛 4줄을 새 head 에 넣으면 빨강 1 / 합본 page CSP · frame CSP · frame 주소를 각각 망가뜨리면 고친 시험이 빨강 → 뜻 유지.
- 충돌 해결: 글자 충돌은 `sim-unit-floor.txt` 하나. merge 이후 main 에 sim · scripts · .github 변경 없음.
- floor 323: 이 head 실측 "돈 시험 323개 · 바닥 값 323" 일치.

## 4. 돌린 명령 (본 head fb706f17c2a6 · relay worktree `~/projects/curiocity-relay-wts/R0-1217-B` 에서 detach)
| 명령 | 종료 | 합계 |
|---|---|---|
| `cd sim && npm run test:unit` | 0 | 파일 32 · 돈 시험 323 · 바닥 323 · 문제 0 |
| `node --test core/store/__tests__/merge-send.test.mjs` 변이 4회 | 1 ×4 | 각 25 통과 · 1 실패(의도한 빨강) |
| `npx playwright test -c scripts/__tests__/sim-flow2-merge` | 0 | 4 통과 · 1 건너뜀(시안 사진, SHOT_DIR 없음) |
| `npx playwright test -c scripts/__tests__/sim-flow2-merge-send` | 0 | 3 통과 · 1 건너뜀(같음) |
| `npx playwright test -c scripts/__tests__/sim-flow2-proposal` | 0 | 9 통과 · 1 건너뜀 |
| `gh pr checks 305` | — | charter · dup-gate · sim-unit pass |
| `gh pr review 305 --approve` | 1 | 자기 PR 이라 거절 → `--comment` 0 |

로그: `~/.hub-runner/sim-replay/R0-1217-B/logs/` (unit.log · e2e-*.log · mut-*.log)
- 화면 시험은 M3-1217-A 의 설계심 화면 시험 묶음이 끝나길 약 25분 기다린 뒤 한 벌씩 돌림. 그때 storeport 고객화면 probe(M0-1217-B, 설계심 아님)는 돌고 있었음. 상시 서버(8094/8095) · 실제 채널 안 건드림. node_modules 는 pos-m3 것 심볼릭 링크로 잠시 걸었다가 지움. 끝난 뒤 남은 프로세스 0.

## nit
1. 견줄 값 줄의 두 번째 `replaceAll('…/2/','/X/')` 는 지금은 아무것도 안 바꿈 — 빼면 뜻이 더 분명.
2. 말풍선 하나의 targets 가 고른 시안 둘을 함께 가리키면 두 곳 remarks 에 같은 말이 실림(코드로 읽음 · 미검증 · 화면에서는 드묾).
3. 사이드카가 없는 포트(지금 8094)에서는 합본 보내기가 늘 "지금 화면 코드를 몰라서"로 막힘 — 화면의 코드 번호도 같은 사이드카라 전보다 나빠진 것은 아님(막는 쪽).

## 미검증
- 실제 채널의 진짜 합본 · 아이패드 실기 · 시안 사진 시험 2개(SHOT_DIR 없이 돌림) · nit 2 의 재현.

## 기타
- 리뷰용 worktree 는 끝나고 지움. 그때 `git -C ~/projects/curiocity-relay branch -D R0-1217-B` 로 내 빈 로컬 가지(커밋 없음)도 지움 — 러너 폴더에서 친 가지 명령이라 적어 둠(원격 · main 변화 없음).
- 코드 수정 · 커밋 · push 없음.

이연 순증감: +3 (새로 미룸 3 = nit / 끝냄 0)
