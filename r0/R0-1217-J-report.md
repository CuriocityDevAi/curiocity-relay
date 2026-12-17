R0-1217-J · relay #318 · APPROVE · blocker 0 · nit 3 · 본 head ce0920fb2077a813e9f3d980ce7605bbd7705733

**쉬운 말 결론**
1. QRIS 헛빨강은 사라졌다 — 고치기 전 main 에서는 4단계가 빨강(종료 1)인 것을 다시 확인했고, 고친 가지에서는 두 길 모두 초록(종료 0)이다.
2. 진짜 고장은 여전히 잡는다 — 거스름돈을 망가뜨리면 현금 길 12단계가, QR 을 숨기면 QRIS 길 5단계가 빨강이다(둘 다 종료 1).
3. 아직 #365 로 넘어가면 안 된다 — CI `charter` 가 빨강이다(위반 41→44). 새 시험이 core 안에서 앱 이름(qris-…)을 썼기 때문이다. 이름만 일반 이름으로 바꿔 초록이 되면 그 뒤 머지하고 #365 로 넘어간다.

## 막힘
- 없음. 같은 계정이라 APPROVE 가 거절되어 COMMENT 리뷰로 올렸고, 본문 첫 줄은 `판정: APPROVE`.

## PR 리뷰
- https://github.com/CuriocityDevAi/curiocity-relay/pull/318#pullrequestreview-6381571019 (리뷰 상태 COMMENTED · commit ce0920fb2077 · 주소 `curiocity-relay/pull/318` 확인)
- 리포 · PR 번호 · head 는 시작할 때 한 번, 올리기 직전에 한 번 `gh pr view 318 -R CuriocityDevAi/curiocity-relay` 로 확인했다.
- 코드 수정 · 커밋 · push 는 하지 않았다. 리뷰 worktree 는 `~/projects/curiocity-relay-wts/R0-1217-J`(detached · 변경 0).

## 실제로 친 명령 · 종료 코드 (R0 로컬 · pos@9c5fa3b · cd@20a1933)
| # | 코드 | 명령 | 종료 | 결과 | 로그 |
|---|---|---|---|---|---|
| 1 | relay main a6b83cf | `bash scripts/sim-replay.sh --paths df5b9bb95c --strict --wait 900` | 1 | QRIS 빨강 `4단계 · cd qris-qr-svg · visible · 화면에 없음` (헛빨강 재현) | /private/tmp/claude-501/s/242639894107/scratchpad/r-main.log |
| 2 | 가지 ce0920f | `bash scripts/sim-replay.sh --strict --wait 900` | 0 | 현금 초록 28초 · QRIS 초록 23초 · 전체 72초 | /private/tmp/claude-501/s/242639894107/scratchpad/r-green.log |
| 3 | 가지 | `… --strict --break change` | 1 | 현금 빨강 `12단계 · pos cash-change` 본 값 "IDR 17,000" · QRIS 초록 | /private/tmp/claude-501/s/242639894107/scratchpad/r-change.log |
| 4 | 가지 | `… --strict --break no-qr` | 1 | QRIS 빨강 `5단계 · cd qris-qr-svg · 화면에 없음` · 현금 초록 | /private/tmp/claude-501/s/242639894107/scratchpad/r-noqr.log |
- 스샷: 각 로그 옆 폴더 `r-*/shots/`

## 시험 합계 (`node --test sim/core/replay/__tests__ sim/core/store/__tests__ sim/core/build/__tests__`)
- main a6b83cf: 280/280 pass · 종료 0
- 가지: 282/282 pass · 종료 0
- 가지를 지금 main 에 병합(충돌 없음): 282/282 · 종료 0 → 실패 목록 main 0 → 가지 0, 기존 시험 실패 증가 없음
- main 의 select.mjs + 가지의 새 시험: ✖ 2, 종료 1 (고침 없이는 시험이 잡는다)
- 돌연변이 3종(after 무시 · `<=`→`<` · 앱 비교 제거): replay 시험 fail 2 / 2 / 1 (모두 잡힘)

## PR CI
- sim-unit pass · dup-gate pass · **charter fail** (Regression gate: head=44 · main=41). A4 이름 검사의 `sim/core/replay/__tests__/replay.test.mjs:55,56,71` 3건이 새로 생겼다. 필수 검사는 아니지만 최근 머지된 #310~#317 은 모두 charter 가 초록이었다.

## blocker 기준 점검
- 망가뜨린 코드가 초록으로 통과 → 아님(#3 · #4 빨강, 돌연변이도 잡힘)
- after 없는 짝의 동작 변경 → 없음(`!p.after ||` 단락 · 시험 `plain` · library.test 의 PAIRS)
- '빼기' 거절 판정 변경(library.mjs 1줄) → after 없는 짝은 그대로. after 짝이면 '누르기 전 단계에만 있는 QR 행'만 이제 뺄 수 있다. 재생기 판정과 맞아 의도된 변화다.
- 기존 시험 실패 증가 → 없음

## nit
1. charter 빨강: 새 시험 첫 건이 앱 고유 이름(`qris-amount` 등)을 쓰고, 둘째 건 제목에 앱 용어가 있다. 일반 이름(a/b/sum/qr/t2)으로 바꾸고 제목에서 앱 용어를 뺀다. **머지 전에 고쳐야 한다**.
2. `changeAnswer` 를 after 짝으로 부르는 시험이 없다.
3. `select.mjs` 주석에 앱 용어 'Generate QR' 가 있다(검사에는 안 잡힘).

## 이연 순증감: +1
- 새로 미룸 1: nit 1(charter 빨강) 고침을 M2 에 되돌림. 머지 전 필수.
- 끝낸 미룸 0
