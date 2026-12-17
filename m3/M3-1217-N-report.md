M3-1217-N · 착지 · fork #367 + relay #329 고침 · BIN 107개 · 충돌 앞자리 0

쉬운 말 결론
1. 틀린 은행이 뜨지 않는다: 두 공개 목록 중 하나라도 다른 발급사라고 말하는 앞자리는 표에서 모두 뺐다(196 → 107). Wells Fargo 414931 같은 카드는 이제 "Mandiri" 대신 은행 버튼이 뜬다.
2. 표를 다시 만들 수 있다: `node lib/card-bin/build-bin-table.mjs --check` 로 실제로 다시 받아 만든 결과가 리포 표와 같다(SAME). 뺀 앞자리 132개는 `lib/card-bin/excluded-bins.json` 에 까닭과 함께 있다.
3. 서버로 가는 값은 그대로다: `bank` · `approval_code` · `card_last4` 만 보낸다. 앞자리는 은행 찾기에만 쓴다. 기존 카드 결제 실 브라우저 시험 21/21.

## 링크 · 커밋
- fork PR #367 (가지 `M3-1217-M`): https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/367 — `30aa2f2` (고침) + `8691845` (bundle-guard 대응). 본문에 "고침 1 (R0-1217-AK)" 절 추가.
- relay PR #329 (가지 `M3-1217-M`): https://github.com/CuriocityDevAi/curiocity-relay/pull/329 — `c6d6e6f8a` (명세 4줄: 건수 107 · 줄 번호 +1 · Changed/Picked by cashier 뜨는 때 · 보존 테스트 줄). 본문 건수 줄 맞춤.
- 새 PR 없음 · 머지 안 함.

## 바뀐 것 (fork)
- `lib/card-bin/bin-data.ts`: 107개 (BCA 18 · BNI 37 · Mandiri 39 · BRI 13) = 두 목록 일치 58 + 한쪽에만 49. 후보 239 · 뺀 것 132. 남은 107개의 은행은 이전 표와 같음(이전 196 중 89개 빠짐 — 리뷰 재계산과 일치).
- 새 `lib/card-bin/build-bin-table.mjs`: 고정 커밋(venelinkochev `023a4f68` · iannuttall `e90a68a7`) CSV 를 받아 sha256 확인 → `bin-data.ts` · `excluded-bins.json` 씀 · `--check` · `--src DIR`. 네트워크는 이 스크립트 실행 때만. 앱 코드는 import 하지 않음(시험).
- 새 `lib/card-bin/excluded-bins.json` · `ATTRIBUTION.md` 건수 · 다시 만들기 줄.
- `components/payment/CardTenderPanel.tsx`: 목록에 없어 처음 고른 은행 → "Picked by cashier" (nit ①) · `lookupCardBank(parts.prefix)` 로 `splitCardSlip` 한 번만 (nit ③).
- `__tests__/m3-1217-m-card-bin.test.ts`: (7) 절 추가 — 충돌 8개(414931 · 407357 · 421313 · 451348 · 356280 · 403423 · 525744 · 379565) → null · 일치 표본 12개 그대로 · 제외 목록 ∩ 표 = 0 · 가짜 CSV 로 규칙 · 스크립트 import 0 · "Picked by cashier" 문구.

## 선택지 · 채택 · 이유
- 한쪽 목록에만 있는 49개: (A) 남김 107 (B) 뺌 58 → **A**. 다른 목록이 행이 없거나 칸이 빈 것은 "다르다"는 증거가 아님 · 있는 쪽은 4개 은행 본사라고 말함 · 자동은 탭해서 바꿀 수 있고 빼면 흔한 카드도 버튼이 늘어남(리뷰 권장과 같음).
- 스크립트의 Node 내장 모듈: CI `m2-1105-q-bundle-guard` 가 `lib/**` 의 `node:` import 를 막아 첫 push(30aa2f2) assertions 빨강. (A) `scripts/` 로 옮김 (B) 가드 고침 (C) `main()` 안에서만 불러옴 → **C**: 발부가 위치를 `lib/card-bin/` 으로 정함 · 가드는 파일 주인 밖 · 시험이 쓰는 순수 함수는 Node 내장 없이 돔.
- "처음 고른" 문구: 리뷰 제안 그대로 "Picked by cashier".

## 실제로 돌린 명령 (fork 워크트리 `~/curiocity-live/pos-wts/M3-1217-N` · detached → `HEAD:M3-1217-M` push)
| 명령 | 종료 | 결과 |
|---|---|---|
| `node lib/card-bin/build-bin-table.mjs --src <scratch CSV>` | 0 | 후보 239 · 남김 107 · 뺌 132 · 일치 58 |
| `node lib/card-bin/build-bin-table.mjs --check` (실제로 받음 · 8691845 뒤 다시) | 0 | SAME |
| 쓰기 모드로 다시 돌린 뒤 `git status lib/` | — | bin-data.ts · excluded-bins.json 변화 0 |
| `npx vitest run __tests__/m3-1217-m-card-bin.test.ts` | 0 | 62 passed |
| 망가뜨리기: 표에 `'414931': 'Mandiri'` 다시 넣음(scratch · 커밋 안 함) | 1 | 2 failed / 60 passed → 되돌린 뒤 62 passed |
| `npx vitest run` | 0 | 118 files · 1670 passed · 6 expected fail · 3 todo |
| `npx tsc --noEmit` | 2 | 15건 = 기존 그대로 · card-bin / CardTenderPanel 0건 |
| `npx eslint lib/card-bin components/payment/CardTenderPanel.tsx __tests__/m3-1217-m-card-bin.test.ts` | 0 | 0 error · 1 warning(기존 ConfirmButton) |
| `npx expo export -p web` → `node scripts/m3-1105-p-playwright.mjs` | 0 · 0 | 21/21 |
| `node scripts/m2-1105-q-bundle-guard.mjs` (8691845) | 0 | 전체 통과 |
| `node scripts/run-all.mjs assertions` | 1 | 48/49 · 실패 1 = `m0-1103-c` (로컬에 ImageMagick 없음 · 이 PR 과 무관 · CI assertions pass) |
| `npm run check:pr` (두 커밋 뒤 각각) | 0 | PASS=5 FAIL=0 |
| `git merge-tree --write-tree origin/master HEAD` | 0 | 충돌 없음 |
| relay `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 |
| `gh pr checks 367` (8691845) | — | assertions · flow-tests · lint · playwright · unit-tests · route pass (heavy-cloud skipping) |
| `gh pr checks 329` (c6d6e6f8a) | — | charter · dup-gate · sim-unit pass |

- check:pr 는 `../storeport` 임시 심볼릭 링크로 돌림(끝나고 지움). node_modules 는 `M3-1217-M` 워크트리 것을 임시 링크(지움).
- 로그(scratch): `/private/tmp/claude-501/s/711112249457/scratchpad/{vt1,vtbreak,vtall,tsc,export,pw,assert,checkpr,checkpr2}.log`
- 미검증: 화면에서 "Picked by cashier" 와 414931 → 버튼을 실 브라우저로 찍은 스샷은 없음(단위 시험이 찾기 결과 null · 문구를 확인 · 버튼 표시는 `autoBank === null` 기존 경로).

## 손대지 않은 것
- `app/checkout/tender-cash/[draftOrderId].tsx` · `app/checkout/[draftOrderId].tsx` · `api/hooks/pos-loyalty.ts` · `CardTenderInput` 모양 · storeport 수정 0.
- relay 는 `specs/screens/pos-payment-flow.md` 의 M3-1217-M 줄 4개만.

## 이연 순증감: 0
- 새로 미룬 것 0 · 끝낸 미룬 것 0 (운영 전 매입 은행 BIN 목록으로 다시 맞추기 — M3-1217-M 에서 이미 이연 · 그대로).
