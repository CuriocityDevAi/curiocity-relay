M3-1217-M · 착지 · relay PR #329 + POS PR #367 · 카드 은행 칸 시안 2 · BIN 196개 · 설계심 채택 기록 미검증

**쉬운 말 결론**
1. POS 카드 결제 화면에서 은행 이름 키보드 칸과 "끝 4자리" 칸이 없어졌다. 이제 승인 전표 모양 그대로 `455633 •••••• 1234` 를 숫자패드로 한 칸에 누른다. 13자리째 숫자는 들어가지 않는다.
2. 앞 6자리가 차면 앱에 넣은 공개 목록(196개)으로 BCA · BNI · Mandiri · BRI 가 크게 뜨고 글자 배지가 붙는다. 목록에 없으면 은행 버튼 5개가 바로 뜨고, 자동 결과도 눌러서 바꿀 수 있다("Changed by cashier"). 서버로 가는 값은 예전과 같고 앞자리는 보내지 않는다. fork CI 는 무거운 시험까지 모두 초록이다.
3. 설계심 [이걸로] 기록은 하지 못했다. 서버가 502 를 돌려줬고 8095 포트는 연결이 거부됐다 → **미검증 · 오케가 Kyu 에게 설계심에서 [이걸로] 한 번 요청**.

막힌 것: 설계심 채택 기록만 남았다(설계심 서버 `/sim/picks` 502). 설계심 서버를 살리는 사람(오케 또는 M2 설계심 담당)이 풀거나, Kyu 가 [이걸로]를 직접 누르면 된다. 코드 · 명세 쪽은 막힌 것이 없다.

## 1. 설계심 채택 기록 (REQ 1) — 미검증
- `curl -sS -X POST -H 'Content-Type: application/json' -d '{"n":2}' https://air-m1.taild09147.ts.net/sim/picks/BB-20261217-0254-ae3d` → 본문 없음 · exit 0 · HTTP **502** (두 번 더 다시 시도 → 502 · 30분 뒤에도 502)
- `http://air-m1:8095/sim/picks/BB-20261217-0254-ae3d` → exit 7 "Failed to connect … Couldn't connect to server" (HTTP 000)
- 채널 `CuriocityDevAi/curiocity-sim-channel` 최근 커밋: `beb40c4 proposal: BB-20261217-0254-ae3d 2` ← `9da770b` … → `pick:` 커밋 없음 · `picks/BB-20261217-0254-ae3d.json` 404. 채널 파일은 손으로 쓰지 않았다 · BB-20261217-0231-5e5e 는 고르지 않았다.

## 2. 명세 (relay PR #329 · 가지 `M3-1217-M` · 커밋 1개)
- `specs/screens/pos-payment-flow.md` "Cash/Card/QRIS payment 화면" 표에 줄 3개를 더했다: `TENDER-CARD-NUMBER` · `TENDER-CARD-BANK-AUTO` · `TENDER-CARD-BANK-PICK`(Kyu 원문 · 승인일 · 출처 · 시안 경로 · fork 파일:줄 · "일치(fork #367 · 머지 대기)").
- 표 아래 1줄: 기존 "Issuing bank" 키보드 칸 · "Card last 4" 칸은 Kyu 결정으로 대체.
- 그 절 보존 테스트에 `__tests__/m3-1217-m-card-bin.test.ts` 와 `scripts/m3-1105-p-playwright.mjs` 줄을 더했다. 다른 절과 다른 ID 줄은 그대로 두었다(+6줄 · 지운 줄 0).
- relay CI: charter · dup-gate · sim-unit pass.

## 3. 구현 (POS fork PR #367 · 가지 `M3-1217-M` · 커밋 `76b7ac9` · 워크트리 `~/curiocity-live/pos-wts/M3-1217-M`)
- `components/payment/CardTenderPanel.tsx`: 한 칸 Card number(10 = 6+4 · 12 = 8+4 · 그 밖 빨간 안내) + Approval code 를 탭으로 전환하고 `NumericKeypad` 를 그대로 쓴다. 키보드는 없다. 은행 표시는 자동 큰 글자 + 배지 · 버튼 · "Changed by cashier" · Others 순이다. props 와 `CardTenderInput` 모양은 바꾸지 않았다. 그래서 `tender-cash` · `checkout` · `pos-loyalty.ts` 는 고치지 않았다(0줄). 색은 토큰 클래스만 쓴다.
- `lib/card-bin/`: `bin-data.ts`(196개 · 머리에 출처 · 라이선스 · 날짜 · 건수) · `index.ts`(찾기는 앞 8 → 앞 6 → 없음 순 · 나누기 · 13자리 거부 · onConfirm 값 만들기) · `types.ts` · `ATTRIBUTION.md`.
- 새 testID: `card-number-input` · `card-number-field` · `card-number-error` · `card-bank-auto` · `card-bank-badge` · `card-bank-name` · `card-bank-source` · `card-bank-unknown` · `card-bank-options` · `card-bank-pick-{bca,bni,mandiri,bri,others}`. 기존 testID 5개는 그대로 두었다.
- 옛 testID 를 쓰던 시험 7개를 새 칸으로 옮겼다: `scripts/m3-1105-p-playwright.mjs`(CI · C-7b "앞자리 안 감" 추가) · `scripts/m3-1105-ar-assertions.mjs` · `scripts/m3-1105-an-assertions.mjs` · `scripts/m2-1105-ar-assertions.mjs` · `scripts/m3-1105-p-screenshots.mjs` · `scripts/m3-1105-an-screenshots.mjs` · `e2e/flows/02-split-cash-card.spec.ts`.
- BIN 데이터: venelinkochev/bin-list-data(023a4f6 · 2025-02-11) + iannuttall/binlist-data(e90a68a · 2020-12-24) · 둘 다 CC BY 4.0 · 내려받은 날 2026-12-17. 나라가 ID 인 행만 썼다(808 + 505행). 4개 은행 본사만 남기고 blu · BCA Finance · 시아리아 · BTN 은 뺐다. 두 목록이 다른 은행을 말하는 43개도 뺐다. 결과는 **196개**(BCA 29 · BNI 91 · Mandiri 56 · BRI 20 · 모두 6자리)다. 원본 CSV · 스크립트는 scratch 에만 두었다.

## 4. 실제로 친 명령 · 종료 코드 · 합계
| 명령 | exit | 합계 |
|---|---|---|
| `npx vitest run __tests__/m3-1217-m-card-bin.test.ts` | 0 | 39 passed |
| 망가뜨리기: `lookupCardBank` 첫 줄을 `return null` 로(scratch · 커밋 안 함) | 1 | 4 failed / 35 passed → 되돌린 뒤 39 passed |
| `npx vitest run` (전체 · 워크트리 위치 그대로) | 1 | 1642 passed · 5 failed = `m1-1127-m-receipt-lines-sync`(`../storeport` 없음 · 해시 5개는 `~/projects/storeport` 와 같음을 `shasum` 으로 확인) |
| `npm run check:pr` (임시 `../storeport` 링크 → 돌린 뒤 지움) | 0 | PASS=5 FAIL=0 · 118 files · 1647 passed |
| `npx tsc --noEmit` | 2 | 기존 15건만 · 바꾼 파일 0건 |
| `npx eslint` 바꾼 파일 | 0 | 0 error · 1 warning(기존 ConfirmButton) |
| `npx expo export -p web` | 0 | dist |
| `node scripts/m3-1105-p-playwright.mjs` | 0 | 21/21 |
| scratch `m3-1217-m-shots.mjs`(Playwright · 1194×834 · 834×1194) | 0 | 26/26 |
| `node scripts/run-all.mjs assertions` | 1 | 48/49 · 실패 `m0-1103-c`(로컬에 `magick` 없음 · 무관 · CI pass) |
| `npx playwright test e2e/flows/02-split-cash-card.spec.ts` | 1 | 2 failed. 원인: 37 · 49줄 `split-first-amount-input`(카드 단계 전 · master 에서도 같음). 고친 카드 줄은 이 spec 에서 **미검증** |
| fork CI (`gh pr checks 367`) | — | assertions · flow-tests · lint · unit-tests · route · **playwright(7m22s) 모두 pass** |
| relay CI (`gh pr checks 329`) | — | charter · dup-gate · sim-unit pass |

- 로그(scratch): `/private/tmp/claude-501/s/043608113244/scratchpad/{vitest,tsc,lint,checkpr2,p-pw,shots,assert,e2e02}.log`
- 스샷(fork PR #367 에 포함): `e2e/screenshots/M3-1217-M-01-auto-bca-{land,port}.png` · `M3-1217-M-02-unknown-buttons-{land,port}.png` · `M3-1217-M-03-changed-by-cashier-{land,port}.png`
- 미검증: Kyu 실제 iPad 실기 · 개발 서버 배포 뒤 영수증 · 주문의 은행 이름 · 설계심 채택 기록.

## 선택지 · 채택 · 이유
- 충돌 판정: (A) 4개 은행끼리 다를 때만 뺀다(239개) (B) 다른 어떤 은행이라도 말하면 뺀다 → **B 채택(196개)**. 발부 문구 그대로이고, 잘못 뜬 자동 은행보다 버튼이 안전하다.
- 10자리에서 앞 8 찾기: (A) 칸 숫자 앞 8 그대로 (B) 자리 수로 나눈 앞자리만 → **B 채택**. 10자리의 7~8번째 숫자는 뒤 4자리라서 섞으면 엉뚱한 BIN 이 맞을 수 있다.
- 스샷: gitignore 된 `e2e/screenshots/` 에 `-f` 로 넣었다(이전 커밋 4a84ccb 와 같은 관행). 고정 머리 파일 목록 밖이지만 새 파일이라 다른 일감과 충돌할 일이 없다.

## 고정 머리 지킴
- 카드번호 전체를 받거나 저장하지 않는다. 앞자리는 서버로 보내지 않는다(Playwright 로 요청 본문을 확인했다). storeport 수정 0 · 외부 조회 0 · 로고 0 · `--no-verify` 0 · 머지 0. 예시는 공개 앞자리 + 가짜 뒤 4자리뿐이다.
- 러너 relay 폴더는 쓰지 않았다(작업은 `~/projects/curiocity-relay-wts/M3-1217-M` 에서만). relay 에는 리포트를 넣지 않았다.

## 이연 순증감
- 새로 미룸 2: ① 설계심 채택 기록(서버 502) ② `e2e/flows/02-split-cash-card.spec.ts` 의 master 고장(split 1차 금액 fill)
- 끝낸 미룸 1: M1-1216-B · M1-1217-B "시안 채택 뒤 구현"
- 순증감 **+1**. 운영 전 매입 은행 BIN 목록 보강(M1-1217-B 의 +1)은 그대로 남아 있다.
