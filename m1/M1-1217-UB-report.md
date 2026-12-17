M1-1217-UB · relay #332 CHANGES · blocker 1 nit 6 · 범용 5항 통과 2/해당 없음 2 (빠짐 1) · sim-flow 103/103 · 본 head 62316c0c15f4edfb36587b3df7c7fd01e5a49eb5

**쉬운 말 결론**
1. **말풍선 없이 실패 저장 · 보내기**: 됩니다. 말풍선이 0개여도 실패 창의 [+ 여기서 바로 쓰기] → 단계 고르기 → 글 쓰기 → [실패로 저장하고 보내기] 로 끝까지 갑니다.
2. **저장 위치**: 맞습니다. 보낸 내용과 채널 `case.json` 의 단계 · 화면 · 위치가 고른 단계(1)와 같습니다. 그 단계 사진이 없으면 지금 화면 사진을 붙이지 않습니다(사진 없음). 다만 저장 직후 잠깐 카드 제목이 이전 단계로 보이는 화면 문제가 있습니다(nit).
3. **다른 앱에서도 쓸 수 있나**: 코드는 레인 수에 묶여 있지 않습니다. 하지만 시험이 POS 레인 하나만 돌고 "설정의 모든 레인이 보이는지"를 확인하지 않습니다. 범용 2항이 빠져서 CHANGES 입니다. 고칠 양은 작습니다(시험 3곳).

- PR 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/332#pullrequestreview-6386627100
  - COMMENT 리뷰이고 본문 첫 줄은 `판정: CHANGES` 입니다(PR 이 같은 계정이라 COMMENT 로 올림).
  - 리뷰가 달린 커밋은 62316c0c1 입니다.
  - 리포 · 번호를 올리기 전후로 확인했습니다: `CuriocityDevAi/curiocity-relay` #332.
- 본 head: 시작 때와 올리기 직전 모두 `62316c0c15f4edfb36587b3df7c7fd01e5a49eb5` 로 바뀌지 않았습니다.
- 작업 자리: `~/projects/curiocity-relay-wts/M1-1217-UB` (detached).
  - e2e 는 own-stack(임시 DB · 임시 채널 · 자체 포트)으로 돌렸습니다. 8094/8095 · 실채널 · 러너 폴더에는 쓰지 않았습니다.
  - node_modules 는 M0-1217-N 것을 잠깐 링크했다가 지웠습니다.
  - 코드 수정 · 커밋 없음.

## blocker (1)
1. **범용 2항 — 시험이 설정의 "모든 레인"을 돌지 않습니다.**
   - 1024/1440 e2e 는 가로 넘침 0 만 확인하고, `config.apps` 레인이 전부 보이는지는 보지 않습니다.
   - 걷기와 기대값이 `pos` 에 묶여 있습니다.
   - 단위 시험은 레인 2개뿐입니다.
   - 고칠 것:
     - (a) 폭 시험에서 레인마다 프레임이 보이고 뷰포트 안인지 확인
     - (b) 단위 시험에 레인 3개 예시 추가
     - (c) `app:'pos'` 기대값을 설정에서 읽기

## nit (6)
1. 저장 직후 첫 그림의 카드 제목이 `단계 2 · POS · 판매 · 상품 목록 패널` 로 나옵니다.
   - 원인: renderBubbleCase 가 failDirectSync 보다 먼저 평가됩니다.
   - 다음 render 에서 `단계 1 · … Add product` 로 바로잡히고, 저장 데이터는 맞습니다.
2. `bubbleShots` 에 no-op setter(defineProperty)를 거는 방식은 숨은 함정입니다.
3. 단계 사진이 있는 경로는 단위 시험으로만 확인했습니다.
4. e2e 가 레인 id(`pos`/`#frame-pos`/`#frame-cd`)를 하드코딩합니다.
5. C 없이 머지하면 팝업 대상 문구가 testid 이름으로 나옵니다(알려진 것). 저장 · 보내기는 됩니다.
6. #333 과 `sim-unit-floor.txt` · `index.html` 이 충돌합니다(flow.js 는 충돌 없음). 판정에는 넣지 않았습니다.

## 범용 5항
1. intake app — **해당 없음**: intake 를 쓰지 않습니다. 참고로 `failDirectTarget.app` 은 걸은 단계 레코드에서 오고 앱 이름을 박지 않았습니다(통과).
2. 레인 수 무관 — **빠짐(CHANGES)**: 코드는 통과, 시험이 빠졌습니다.
3. whereOf 레인 3개 — **해당 없음**: C 몫입니다.
4. 단계 사진 레인 무관 — **통과**: `failDirectPick(panel, walk, n)` · `failDirectSync(panel, walk)`, 키 `step:app`, iframe · pos · cd 단어 없음.
5. 앱 이름 · 경로 금지 — **통과**: charter PR 36 = main 36.

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | exit | 결과 |
|---|---|---|
| `cd sim && npm run test:unit` | 0 | 파일 35 · 돈 시험 352 · 바닥 352 일치 · 문제 0 |
| `node --test sim/core/shell/__tests__/fail-direct.test.mjs` | 0 | 9 pass / 0 fail |
| `npx playwright test -c scripts/__tests__/sim-flow2-fail-direct` (1) | 0 | 4 passed (1.0m) |
| 같은 명령 (2) | 0 | 4 passed (58.4s) |
| `… -c scripts/__tests__/sim-flow2-sidebar` | 0 | 8 passed |
| `… -c scripts/__tests__/sim-flow2-popover` | 0 | 6 passed |
| `… -c scripts/__tests__/sim-flow2-reply` | 0 | 13 passed |
| `… -c scripts/__tests__/sim-flow` | 0 | 103 passed (14.4m) · ⌘A 흔들림 없음 → 재돌림 안 함 |
| 망가뜨리기: flow.js 의 `renderFailDirect(...)` → `null` 후 fail-direct e2e | 1 | 4 failed → `git checkout` 으로 되돌림 · 커밋 안 함 |
| scratch e2e(커밋 안 함 · 지움): payload · case.json 의 step/screen_id/where/shot | 0 | 1 passed · step 1 / `pos.sell` / `POS · 판매 · Add product` / shot null |
| `bash scripts/sim-charter-check.sh --mode report` (PR / main) | 0 / 0 | TOTAL 36 / 36 |
| `gh pr checks 332` | 0 | charter · dup-gate · sim-unit pass |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 |
| `git merge-tree --write-tree <#333 head> HEAD` | 1 | 충돌: sim-unit-floor.txt · index.html (판정 제외) |

- 로그(러너 로컬 scratch): `/private/tmp/claude-501/s/804502894386/scratchpad/` 아래 `unit.log` · `fd.log` · `e2e-*.log` · `e2e-summary.txt` · `ub-check.log` · `charter-pr.log` · `charter-main.log` · `review.md`
- 스샷: `/private/tmp/claude-501/s/804502894386/scratchpad/shots/` 아래 `fail-direct-*.png`
- 실기(Air) 확인: 미검증(리뷰 범위 밖).

## 선택지 · 채택 · 이유
- 2항 시험 누락을 nit 로 볼지 CHANGES 로 볼지 → **CHANGES** 로 정했습니다.
- 이유: 진단 5절이 "(2) 시험 쪽 = D 리뷰 체크"로 지정했고, 발부문 blocker 정의에 "범용 5항 중 PR 범위 안 항목이 빠짐"이 들어 있습니다. 고칠 양도 작습니다.

## 이연 순증감
- 0 (새로 미룬 것 0 − 끝낸 미룬 것 0). nit 2(bubbleShots setter → app.js 쪽 정리)는 리뷰에 적은 제안이고, 새 이연으로 세지 않았습니다.
