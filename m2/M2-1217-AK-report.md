M2-1217-AK · fork PR #369 · assertions ❌ 3→0 · head f63583a

**쉬운 말 결론**
1. 카드 은행 칸(#367)에서 확인 항목 3개를 명세에 올렸지만, 검사가 읽는 목록 파일에는 넣지 않았습니다. 그래서 POS master의 assertions 검사가 빨강이었습니다.
2. 목록 파일 `scripts/spec-guard-map.json`에 3개를 등록했습니다(+15줄). 화면 코드는 바꾸지 않았습니다. CI assertions는 초록입니다(❌ 0).
3. PR #369는 체크가 모두 초록이고 머지를 기다립니다. 머지하면 #368 · #366도 assertions 빨강이 사라집니다.

## REQ 1 · 검사가 읽는 것
- `.github/workflows/ci.yml:61` `assertions` 잡 → `:108-113` `spec-guard-audit` 단계 → `scripts/spec-guard-audit.mjs`.
- relay `specs/screens/pos-payment-flow.md` · `pos-order-detail.md` 표의 ID와 "일치 여부"를 `scripts/spec-guard-map.json`(ID → testID · 테스트 파일)과 대조합니다. "일치"인데 testID(소스에서 `testID="…"` grep, `:138-151`)와 테스트 파일이 둘 다 없으면 exit 1입니다(`:239`).

## REQ 2 · 2-1 · 등록
| ID | testID (소스) | 테스트 |
|---|---|---|
| TENDER-CARD-NUMBER | `card-number-input` (`components/payment/CardTenderPanel.tsx:132`) | `__tests__/m3-1217-m-card-bin.test.ts` · `scripts/m3-1105-p-playwright.mjs` (C-7 `:381` · C-7b `:386`) |
| TENDER-CARD-BANK-AUTO | `card-bank-auto` (`:186`) · `card-bank-badge` (`:271`) | 같음 |
| TENDER-CARD-BANK-PICK | `card-bank-options` (`:208`) | 같음 |
- 설명(note)은 relay `pos-payment-flow.md:129-131,138`과 같은 뜻으로 적었습니다.
- 2-1, "5개" 문제: CI 출력의 ❌는 master run 49999708654와 #368 run 50002291209 모두 정확히 3개였습니다(`❌ FAIL: 3`). M0-1217-R의 "5개"는 TENDER-CARD-* 전체를 센 숫자입니다. 나머지 2개(TITLE · HDR-PHONE)는 이미 등록되어 ✅ 커버됨 상태였습니다. 잡 출력에서 걸린 이름은 모두 등록했습니다.
- 선택지: 은행 버튼 testID가 템플릿 `card-bank-pick-${choice}`라서 grep으로 찾지 못합니다. (A) 묶음 `card-bank-options`로 등록 (B) 버튼별 ID를 적고 testID ❌ 경고를 받음 (C) audit 스크립트를 고침. **A**를 골랐습니다. 코드에 실제로 있는 testID이고, 파일 범위를 지킵니다.

## REQ 3 · 로컬 실측 (`node scripts/spec-guard-audit.mjs` · 명세는 로컬 relay)
| 상태 | 종료 코드 | 합계 |
|---|---|---|
| origin/master map | 1 | OK 32 · ❌ 3 · WARN 11 |
| PR (f63583a) | 0 | OK 35 · ❌ 0 · WARN 11 |
| 망가뜨리기: BANK-PICK 1개 제거 (scratch · 원복 · 커밋 안 함) | 1 | OK 34 · ❌ 1 (`TENDER-CARD-BANK-PICK ❌ map 미등록`) |
- `node scripts/run-all.mjs assertions` 전체는 로컬에서 돌리지 않았습니다(미검증). 대신 CI assertions 잡이 통과했습니다.

## REQ 4 · `gh pr checks 369 -R CuriocityDevAi/agilo-medusa-pos-fork`
assertions pass 1m9s · flow-tests pass · lint pass · playwright pass 7m16s · unit-tests pass · route pass ×2 · heavy-cloud skipping
- CI run 50018982698 spec-guard-audit 출력: `총 48개 ID · ✅ OK: 35 · ❌ FAIL: 0 · ⚠️ WARN: 11`

## 기타
- diff는 `scripts/spec-guard-map.json` 하나뿐입니다(+15). CardTenderPanel · lib/card-bin · e2e는 손대지 않았습니다. 머지하지 않았습니다.
- 워크트리: `~/curiocity-live/pos-wts/M2-1217-AK` · 가지 `M2-1217-AK`
- WARN 11(map 미등록 ⚠️ POS-RESET-CD 등)은 exit 조건이 아니어서 범위 밖으로 두었습니다.
- 이연 순증감: 새로 미룬 것 0 − 끝낸 것 1(#367 assertions 곁가지) = **−1**
