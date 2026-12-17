R0-1217-AO · fork #367 APPROVE · relay #329 APPROVE · blocker 0 nit 3 · 지난 blocker 풀림 1/1 · fork #366 e2e-cd-pos case 1 빨강 · 본 head 86918459f80e6c1bb1e51df0f766d3a6f4f79444 / c6d6e6f8aa11c041ecd1a4ac97893a01cd873566

**쉬운 말 결론**
1. 틀린 은행은 이제 뜨지 않는다. 두 공개 목록을 직접 받아 따로 다시 셌다. 표 107개는 모두 두 목록이 같은 인도네시아 은행이라고 말한다. Wells Fargo 카드(414931) 같은 충돌 앞자리 8개는 모두 표에서 빠졌고, 이런 카드는 은행 버튼이 뜬다.
2. 카드 정보는 안전하다. 서버로는 지금처럼 `bank` · `approval_code` · `card_last4` 만 간다. 앞자리는 서버 · 로그 · 저장소로 가지 않고, 결제 중 외부 조회도 없다. 표를 만드는 스크립트는 앱 번들에 들어가지 않는다.
3. 두 PR(#367 · #329)은 함께 머지해도 된다. 시험은 모두 초록이다. 덧붙여 확인한 fork #366 의 e2e case 1 은 아직 빨강이다. 같은 실패가 fork master(05:37Z 짝 트리거)에서도 나서 #366 만의 문제는 아니다.

## PR 리뷰 주소 (리포 · 번호 두 번 확인 · 올리기 직전 head 재확인 = 발부 sha 와 같음)
- fork: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/367#pullrequestreview-6386671776 — COMMENTED · commit `8691845` · 첫 줄 `판정: APPROVE`
- relay: https://github.com/CuriocityDevAi/curiocity-relay/pull/329#pullrequestreview-6386671981 — COMMENTED · commit `c6d6e6f8a` · 첫 줄 `판정: APPROVE`
- `--approve` 는 같은 계정이라 "Can not approve your own pull request" 로 막혔다. 그래서 COMMENT 리뷰로 올렸다.

## REQ 1 — 지난 blocker 풀림 (1/1)
- 고정 커밋 CSV 를 curl 로 받았다(sha256 v `0583860…3e35` · i `f26cd77…544d` = 스크립트 값). PR 스크립트를 쓰지 않고 따로 짠 파이썬(`scratch/scripts/recount.py`)으로 셌다.
- 표 107개(BCA 18 · BNI 37 · Mandiri 39 · BRI 13): 두 목록의 모든 행(나라 무관)에서 발급사 이름은 그 은행 본사 표기뿐이고 나라도 모두 ID 다 → **다른 발급사를 말하는 앞자리 0**. 표 앞자리 아래의 7~8자리 행도 0이다.
- 표본 14개: 충돌 414931(Mandiri↔Wells Fargo US) · 407357 · 421313 · 451348 · 356280 · 403423 · 525744 · 379565 → 모두 표에 없음(버튼). 일치 455633 BCA · 461663 / 425945 / 524325 Mandiri · 410505 BNI → 그대로. 421405 CIMB Niaga → 표에 없음.
- `excluded-bins.json` 132개 ∩ 표 = 0. 까닭 표본 5개는 원본과 같다: 356280 BCA↔JCB(US) · 448731 BNI↔Banco Real de Argentina(AR) · 513718 BNI↔Ålandsbanken(FI) · 526417 Banque du Caire(EG)↔BNI · 559730 BNI↔Visalux(BE).

## 실제로 친 명령 · 종료 코드 · 합계 (pos-r0 에서 `8691845` 를 detach 해 실행 → 끝난 뒤 `b86a114` 로 되돌림 · 깨끗함)
| 명령 | exit | 합계 |
|---|---|---|
| `python3 -I recount.py` / `sample.py` (따로 다시 셈) | 0 | 107 · 충돌 0 · 표본 14 · 제외 표본 5 |
| `node lib/card-bin/build-bin-table.mjs --check` (실제로 받음) | 0 | SAME · 239/107/132/58 |
| `… --src <scratch csv> --check` | 0 | SAME |
| `… --src <scratch csv: v.csv 한 줄 BCA→MANDIRI> --check` | **2** | "sha256 다름" → 막힘 확인(커밋 없음) |
| `npx vitest run __tests__/m3-1217-m-card-bin.test.ts` | 0 | 62 passed |
| 망가뜨리기 `'414931': 'Mandiri'` 넣기(scratch · `git checkout --` 로 되돌림) | **1** | 3 failed / 59 passed (충돌 414931 · 건수 · 제외 ∩ 표) |
| `npx vitest run` | 0 | 118 files · 1670 passed · 6 expected fail · 3 todo |
| `npx tsc --noEmit` head / origin/master | 2 / 2 | 15건 = 15건 · 에러 집합 같음(diff 0) → 새 에러 0 |
| `node scripts/m2-1105-q-bundle-guard.mjs` | 0 | ✓ 전체 통과 (Metro iOS 번들 해석 포함) |
| `npx expo export -p web` · `grep` 스크립트 문자열 in dist | 0 | dist 0건 |
| `node scripts/m3-1105-p-playwright.mjs` | 0 | 21/21 |
| `gh pr checks 367` | — | assertions · flow-tests · lint · playwright · unit-tests · route×2 pass · sim-replay · heavy-cloud skipping |
| `gh pr checks 329` | — | charter · dup-gate · sim-unit pass |
| fork 충돌 | — | MERGEABLE · CLEAN · origin/master 가 head 의 조상 |
| relay `git merge-tree --write-tree origin/main c6d6e6f8a` | 0 | 충돌 없음 |
- 로그(scratch): `/private/tmp/claude-501/s/770261456188/scratchpad/{vt1,vtbreak,vtall,tsc,tsc-master,guard,export,pw,e366,e0537}.log` · 스크립트 `/private/tmp/claude-501/s/770261456188/scratchpad/scripts/{recount,sample}.py`
- 미검증: 실기 iPad 화면. "Picked by cashier" 와 414931 → 버튼 화면은 코드와 단위 시험으로만 확인했다.

## REQ 3 — 카드 정보 안전 · 서버 값 그대로
- 앱 코드 `+` 줄(빌드 스크립트 · json · png 제외)에 fetch · console · AsyncStorage · SecureStore · localStorage · axios 는 0건이다. 걸린 2줄은 시험의 "없어야 함" 정규식이다.
- `app/checkout/**` · `api/hooks/pos-loyalty.ts` 는 0줄이다. `CardTenderInput` 모양도 그대로다. Confirm 은 `onConfirm(buildCardTenderInput(…))` 만 부른다.
- `node:` 는 `nodeBuiltin` 동적 import(`main()` 안)뿐이고, 앱 코드가 `build-bin-table` 을 import 하는 곳은 0건이다(시험 + grep). bundle-guard ✓.
- CC BY 4.0 표기(`ATTRIBUTION.md` · `bin-data.ts` 머리말)가 있다.

## REQ 4 — 명세 #329
- 건수 107과 4개 은행 내역은 fork 와 같다. "196" 은 남아 있지 않다.
- 문구가 뜨는 때도 구현과 같다. "Changed by cashier" 는 `manualBank !== null` 이고 자동 결과가 있을 때(`pickBank` 가 자동과 같은 은행이면 null), "Picked by cashier" 는 `autoBank === null && manualBank !== null` 일 때다.
- 줄 번호 120-142 · 180-199 · 201-235 · 260-277 · index.ts:27,42 는 fork head 에서 확인했다.

## REQ 6 — fork #366 체크 (리뷰 아님 · 아무것도 쓰지 않음)
`gh pr checks 366 -R CuriocityDevAi/agilo-medusa-pos-fork` 전체:
```
e2e · case 1 (실서버)	fail	5m18s	…/actions/runs/49977421746/job/154062557061
sim-replay · 승인한 길	skipping	2s	…/runs/154056018140
assertions	pass	1m19s
flow-tests	pass	47s
lint	pass	1m3s
playwright	pass	7m6s
route	pass	19s
unit-tests	pass	51s
heavy-cloud	skipping	0
route	pass	32s
```
- **한 줄: 아직 빨강**. #366 head `db2af49` 의 e2e-cd-pos(run 49977421746)는 attempt 2(05:08Z)도 실패했다. 05:37Z storeport #609 짝 트리거(repository_dispatch · run 49985193848)는 #366 이 아니라 **fork master `db6d202`** 에서 돌았고 역시 실패했다. 같은 2건(m3-1129-c-handover · m3-1213-j-same-number)이다. #366 head 에서는 05:37Z 뒤에 다시 돌지 않았다. fork master 의 e2e-cd-pos 는 12-16 22:55Z 부터 계속 실패다 → #366 만의 원인이 아니다(storeport · 실서버 쪽).
- 실패 로그 첫 20줄(run 49977421746 · 타임스탬프 뺌):
```
  1) [cd-pos-chromium] › e2e/cd-pos/m3-1129-c-handover.spec.ts:51:3 › M3-1129-C · Hand over → 손님 화면 main-screen 복귀 › 결제 → 번호 → Correct → earned → Hand over → CD main-screen

    Error: Hand over 의 손님 화면 해제 응답

    expect(received).toMatchObject(expected)

    - Expected  - 1
    + Received  + 1

      Object {
        "ok": true,
    -   "state": "released",
    +   "state": "in_progress",
      }

       at helpers/hand-over.ts:17

      15 |     button.click({ timeout: T.action }),
      16 |   ]);
```
  (2번째 실패 m3-1213-j-same-number 도 같은 줄 `helpers/hand-over.ts:17` 에서 `state: in_progress` 다.)

## nit (fork #367 · 머지 막지 않음)
1. 빌드 스크립트는 iannuttall 의 앞 0 이 빠진 5자리 BIN 을 버린다(0을 채우지 않음). 지금 표에 0으로 시작하는 앞자리가 없어 영향은 0이다.
2. 7~8자리 행이 6자리 표 항목과 다른 발급사를 말해도 그 6자리를 빼지 않는다. 지금 원본에는 이런 행이 0건이다.
3. 망가뜨리기 결과가 M3 리포트(2 failed)와 이번 재현(3 failed)이 다르다. 넣은 위치에 따라 건수 시험도 같이 깨진 것이라 무해하다.
- relay #329: nit 0.

## 이연 순증감
- 새로 미룸 0 · 끝낸 미룸 0 → **0**. 기존 이연(운영 전 매입 은행 BIN 목록으로 다시 맞추기)은 그대로 남아 있다. #366 e2e-cd-pos 빨강은 확인만 했고 이연으로 잡지 않았다(오케 판단).
