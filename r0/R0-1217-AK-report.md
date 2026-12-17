R0-1217-AK · relay #329 APPROVE · fork #367 CHANGES · blocker 1 nit 5 · 본 head 781ca5a6faeed6d0708556429a9f04fec0704c6e / 76b7ac9da9a56886efed04b7c1581fc3c0d5cf29

**쉬운 말 결론**
1. 카드번호는 새지 않는다. 13자리째는 들어가지 않는다. 앞자리는 서버 · 로그 · 저장소 어디로도 가지 않는다. 외부 조회도 없다.
2. **은행이 틀리게 뜰 수 있다(blocker)**. BIN 표 196개 가운데 89개는 한 목록이 인도네시아 은행이라고 하고, 다른 목록은 외국 발급사라고 말한다. 원인은 나라 = ID 인 행끼리만 비교한 것이다. 예를 들어 Wells Fargo 카드(414931)를 넣으면 "Mandiri"가 자동으로 뜬다. 나라 조건을 빼고 다시 거르면 약 107개가 남는다.
3. 서버로 가는 값(`bank` · `approval_code` · `card_last4`)은 main 과 같다. 기존 Playwright 21/21(C-7 BCA · 123456 · 1234)도 그대로다.

## PR 리뷰 주소 (리포 · 번호 두 번 확인)
- fork: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/367#pullrequestreview-6385811553 — COMMENT · 첫 줄 `판정: CHANGES`
- relay: https://github.com/CuriocityDevAi/curiocity-relay/pull/329#pullrequestreview-6385811722 — COMMENT · 첫 줄 `판정: APPROVE` (nit: fork 를 고친 뒤 "196개"와 줄 번호를 맞추고 같이 머지)
- 두 head 는 시작할 때와 올리기 직전에 다시 확인했고, 발부 sha 와 같다.

## blocker (fork #367)
- 같은 커밋(venelinkochev `023a4f6` · iannuttall `e90a68a`)을 scratch 에 받아 다시 계산했다.
  - ID 행끼리만 비교하면 후보 239 · 충돌 43 · 남는 것 196 → PR 의 표와 **정확히 같다**.
  - 나라와 관계없이 비교하면 196개 중 **89개**는 다른 목록이 다른 발급사를 말한다.
  - 두 목록이 같은 은행을 말하는 것은 58개 · 한쪽에만 있는 것은 49개다.
- 대조 표본 12개(두 목록 일치)는 모두 맞았다: 461663 · 425945 · 483545 · 524325 · 410505 · 410506 · 518828 · 413719 · 463199 · 522990 · 547582 · 512676. 455633 은 두 목록 모두 BCA, 421405 는 두 목록 모두 CIMB Niaga(표에 없음 → 버튼).
- 충돌 예: 414931 Mandiri↔Wells Fargo(US) · 407357 BRI↔Golomt(MN) · 421313 Mandiri↔China Minsheng(CN) · 451348 BCA↔Bancolombia(CO) · 356280 BCA↔JCB(US) · 403423 BNI↔IAA Credit Union(US).
- 이 표는 PR 이 스스로 적은 선택지 B("다른 어떤 은행이라도 말하면 뺀다")와도, 고정 머리 blocker "두 목록이 다르게 말하는 앞자리가 들어감"과도 맞지 않는다.

## 통과한 항목
- 10자리에서 찾을 때는 앞 6만 쓰고 뒤 4자리를 섞지 않는다(`splitCardSlip`). 찾기 순서는 앞 8 → 앞 6. 목록에 없으면 버튼 5개가 뜬다. 자동 결과를 바꾸면 "Changed by cashier"가 뜨고, 바꾼 은행이 `buildCardTenderInput` 를 거쳐 서버 `bank` 로 간다.
- 바뀐 코드 `+` 줄에 `fetch` · `console.` · `AsyncStorage` · `SecureStore` · `localStorage` 는 0건이다(binlist 는 출처 주석에만 나온다).
- `tender-cash` · `checkout` · `api/hooks/pos-loyalty.ts` 는 고치지 않았다(0줄). `CardTenderInput` 모양도 그대로다.
- CC BY 4.0 표기는 `lib/card-bin/ATTRIBUTION.md` 와 `bin-data.ts` 머리말에 있다.
- 명세 #329 문구는 구현 · 시안(relay #315 `m1/M1-1217-B-sian2.html`)과 같다. fork #366(M0-1217-J: pos-loyalty · checkout · tender-cash · 시험 1개)과 겹치는 파일이 없다.
- `e2e/flows/02-split-cash-card.spec.ts` 의 master 고장은 이 PR 전부터 있었다. master 에서 `split-first-amount-input` 은 `<View>` 라 `.fill()` 이 될 수 없다(정적 확인 · 실행은 미검증). 판정에는 넣지 않았다.

## 실제로 친 명령 · 종료 코드 · 합계 (pos-r0 에서 fork head 를 detach 해 실행 → 끝난 뒤 b86a114 로 되돌림 · 깨끗함)
| 명령 | exit | 합계 |
|---|---|---|
| `npx vitest run __tests__/m3-1217-m-card-bin.test.ts` | 0 | 39 passed |
| 망가뜨리기: `lookupCardBank` 첫 줄 `return null`(scratch · `git checkout --` 로 되돌림 · 커밋 없음) | 1 | 4 failed / 35 passed |
| `npx vitest run` (전체 · `../storeport` 이미 있음 · 임시 링크 안 만듦) | 0 | 118 files · 1647 passed · 6 expected fail · 3 todo |
| `npx tsc --noEmit` (head) | 2 | 15건 |
| `npx tsc --noEmit` (origin/master) | 2 | 15건 · head 와 같은 에러 집합 → 새 에러 0 |
| `npx expo export -p web` | 0 | dist |
| `node scripts/m3-1105-p-playwright.mjs` | 0 | 21/21 (C-7 · C-7b 통과) |
| `python3 -I scratch/bincheck2.py` (두 CSV 대조) | 0 | 239 / 43 / 196 재현 · 충돌 남음 89 · 일치 58 |
| `gh pr checks 367` | — | assertions · flow-tests · lint · playwright · route · unit-tests pass · sim-replay · heavy-cloud skipping |
| `gh pr checks 329` | — | charter · dup-gate · sim-unit pass |
| fork 충돌 | — | MERGEABLE · CLEAN (origin/master 가 head 의 조상) |
| relay 충돌 `git merge-tree --write-tree origin/main 781ca5a` | 0 | 충돌 없음 |
- 로그 · 스크립트(scratch): `/private/tmp/claude-501/s/374748054057/scratchpad/{vt1,vtall,vtbreak,tsc,tsc-master,export,pw}.log` · `/private/tmp/claude-501/s/374748054057/scratchpad/scripts/bincheck2.py`
- 미검증: 실기 iPad · `e2e/flows/02` 실행(master 고장이라 정적 확인만 함).

## nit
- fork ① 목록에 없어 처음 고른 은행에도 "Changed by cashier"가 뜬다. ② 표를 만드는 스크립트나 제외 목록이 리포에 없어 다시 만들어 볼 수 없다. ③ `splitCardSlip` 를 두 번 부른다(무해).
- relay ① fork 를 고치면 "196개"와 줄 번호를 맞춘 뒤 같이 머지해야 한다. ② "Changed by cashier"가 언제 뜨는지 명세에 한 줄 적어 두면 좋겠다.

## 이연 순증감
- 새로 미룸 0 · 끝낸 미룸 0 → **0**. M3 미룸 2건은 판정에 넣지 않았고, 그대로 남아 있다. e2e 02 master 고장이 원래부터라는 것만 확인했다.
