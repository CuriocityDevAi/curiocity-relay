M2-1217-J · 착지 · relay #318 charter 초록 · 위반 41 (main 41 → head 41 · 증가 0) · 시험 283/283 · head 9cfb378b9b9b

## 쉬운 말 결론
1. charter 가 초록이 됐다 — 새 시험이 쓰던 POS 앱 이름을 일반 이름으로 바꿔 위반이 main 과 같은 41(로컬 36=36)로 돌아왔다.
2. 동작은 그대로다 — 코드 줄은 하나도 안 바꿨고, 시험 이름·주석만 바꾸고 시험 1개(changeAnswer after 짝)를 더했다.
3. 이제 머지해도 된다 — CI 셋(sim-unit · charter · dup-gate) 모두 초록. 머지는 오케 몫(나는 안 함).

## 한 일
- 가지 `M2-1217-G` (PR #318) 에 커밋 1개 이어 붙임 · 새 PR 없음 · 머지 없음.
  - 작업 worktree `~/projects/curiocity-relay-wts/M2-1217-J` (origin/M2-1217-G ce0920fb2 에서 분기, 로컬 가지 M2-1217-J) → `git push origin M2-1217-J:M2-1217-G` (ce0920fb2..9cfb378b9)
- nit 1: `sim/core/replay/__tests__/replay.test.mjs` 새 시험 2건 — `qris-amount`·`qris-qr-svg`·`qris-generate-btn`·`checkout-pay-qris`·`qris-simulate-btn`·앱 `cd`/`pos` → `b/sum`·`b/qr`·`a/t2`(step() 기본값) · 둘째 시험 제목/경로 id 에서 QRIS·Generate QR 제거. 어설션 내용(after 짝: 누르기 전 false · 누른 단계부터 true · 기록 없으면 안 채움 · after 없는 짝은 전부 · 다른 앱 같은 이름 버튼 무시)은 그대로.
- nit 3: `sim/core/replay/select.mjs` addAlsoSee 주석 2줄 — 'Generate QR'·QR·금액 → 일반 말(그림·합계). 코드 줄 무변경.
- nit 2: `sim/core/store/__tests__/library.test.mjs` 에 시험 1개 — after 짝으로 changeAnswer 호출: 누르기 전 단계(2)의 짝 항목은 after 짝이면 뺄 수 있고(after 없는 짝이면 거절) · 누른 단계(3)에서는 거절. (rec.trace 를 안 넘기면 깨지는 시험)
- PR #318 본문 끝에 "R0-1217-J nit 1·2·3 고침 · 커밋 9cfb378b9" 3줄 추가.

## 실측 (친 명령 · 종료 코드)
- `node --test sim/core/replay/__tests__ sim/core/store/__tests__ sim/core/build/__tests__` → exit 0 · tests 283 · pass 283 · fail 0 · skipped 0
- `bash scripts/sim-charter-check.sh --mode report` (CI 와 같은 명령)
  - 고치기 전 head(ce0920fb2) 로컬: TOTAL:39 (replay.test.mjs:55,56,71 3건)
  - 고친 뒤 head: TOTAL:36 · origin/main 로컬: TOTAL:36 → 증가 0 (로컬 기준선이 CI 41 보다 5 낮은 건 환경 차 · 둘 다 같은 차이)
- `gh pr checks 318` (push 후 약 4분): charter pass · dup-gate pass · sim-unit pass
- CI charter 댓글: "main 기준: 41 → PR: 41 · 증가 없음"

## 선택지 기록
- 선택지: (A) relay 지시대로 새 가지 M2-1217-J 로 push + 새 PR / (B) 기존 가지 M2-1217-G 에 이어 push. 채택: B(로컬 가지명 M2-1217-J, 원격 refspec 으로 M2-1217-G 에 push).
- 이유: 발부서 고정 머리가 "#318 가지에 이어서 · 새 PR 금지" 를 명시 · worktree 규약(전용 worktree · 러너 폴더 무변경)은 그대로 지킴.

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 3 (R0-1217-J nit 1·2·3) = **−3**

## 건드리지 않은 것
- 러너 파일 · fork · 채널 저장소 · storeport · 러너 폴더(~/projects/curiocity-relay 에서는 fetch·worktree add/remove 만)
