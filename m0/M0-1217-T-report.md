M0-1217-T · fork #369 APPROVE · blocker 0 nit 2 · assertions ❌ 0 · 본 head f63583a9608b8d1424adf1b467e08e7d7b110ff8

쉬운 말 결론
1. 맞게 등록했다 — 카드 은행 칸 확인 항목 3개의 화면 표시 이름이 모두 실제 코드에 있고, 테스트 파일 2개도 실제로 있고, 설명이 명세와 같은 뜻이다.
2. 검사가 초록이다 — 필수 검사 assertions 를 포함해 PR 체크가 전부 pass. 직접 돌린 검사도 통과(실패 0). master 그대로면 실패 3이었다.
3. 머지해도 된다 — 바뀐 건 검사 목록 파일 15줄뿐이고 화면 코드는 건드리지 않았다. 머지하면 손님 화면 2 PR 들의 막힘이 풀린다.

## 리뷰
- 리포/PR 두 번 확인: `CuriocityDevAi/agilo-medusa-pos-fork` #369 (gh pr view 로 번호·head·url 확인 후 게시)
- 리뷰 주소: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/369#pullrequestreview-6388799591 (state COMMENTED · commit_id f63583a · 본문 첫 줄 `판정: APPROVE`)
- `gh pr review --approve` 는 "Can not approve your own pull request" 로 거부 → 지시대로 COMMENT 리뷰로 게시.
- 시작·게시 직전 head 모두 `f63583a9608b8d1424adf1b467e08e7d7b110ff8` (변동 없음). base = master tip 5cebd5b(#367) 위.

## [REQ] 1 — testID · 테스트 파일 · 명세 뜻
- PR 변경 파일: `scripts/spec-guard-map.json` +15/-0 단 1개 (화면 코드 변경 없음). (발부에 적힌 `m2/M2-1217-AK-report.md` 는 PR 파일 목록에 없음 — 문제 아님)
- testID (git grep, head f63583a):
  - `card-number-input` → components/payment/CardTenderPanel.tsx:132
  - `card-bank-auto` → CardTenderPanel.tsx:186
  - `card-bank-badge` → CardTenderPanel.tsx:271
  - `card-bank-options` → CardTenderPanel.tsx:208 (radiogroup)
  - 개별 버튼 `card-bank-pick-${choice.toLowerCase()}` → CardTenderPanel.tsx:221
- 테스트 파일 존재: `__tests__/m3-1217-m-card-bin.test.ts` · `scripts/m3-1105-p-playwright.mjs` 둘 다 있음.
- 명세: relay origin/main 8c4f07c0a `specs/screens/pos-payment-flow.md` 129~131 · 138줄과 map note 3개 뜻 같음.

## [REQ] 2 — 선택 A(묶음 `card-bank-options`) 의견
속임 아님: `card-bank-options` 는 은행 버튼을 실제로 감싸는 radiogroup 이고, 개별 버튼 testID 는 템플릿 문자열이라 grep 이 못 찾는 한계를 메운 것. 버튼 자체는 vitest (6) 이 템플릿 문자열로 확인.

## [REQ] 3 — 실제 친 명령 · 종료 코드
- `SPEC_DIR=<relay origin/main specs/screens 사본> node scripts/spec-guard-audit.mjs` (PR head) → exit 0 · `총 48개 ID · ✅ OK: 35 · ❌ FAIL: 0 · ⚠️ WARN: 11` · TENDER-CARD-NUMBER / BANK-AUTO / BANK-PICK 각 `✅ 커버됨`
- 같은 명령, map 만 origin/master 판으로 → exit 1 · `✅ OK: 32 · ❌ FAIL: 3` (대조용 · 이 PR 이 빨강 3개를 정확히 끔)
- `gh pr checks 369 -R CuriocityDevAi/agilo-medusa-pos-fork` → exit 0, 출력 그대로:
```
sim-replay · 승인한 길	skipping	2s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/runs/154194239092	
assertions	pass	1m9s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/50018982698/job/154187815286	
flow-tests	pass	46s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/50018982698/job/154187815223	
lint	pass	1m14s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/50018982753/job/154187588573	
playwright	pass	7m16s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/50018982698/job/154189392251	
unit-tests	pass	49s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/50018982698/job/154187815411	
heavy-cloud	skipping	0	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/50018982698/job/154187819325	
route	pass	16s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/50018982698/job/154187279995	
route	pass	26s	https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/50018982753/job/154187277234	
```
- 작업 공간: 임시 detached worktree `~/projects/curiocity-relay-wts/M0-1217-T-pos`(fork, head f63583a) → 리뷰 후 제거. 러너 폴더는 `git fetch` + `git show origin/main:` 읽기만(파일 변경 없음).

## nit (머지 막지 않음)
1. `card-bank-options` 문자열 자체를 확인하는 테스트 없음 (vitest 는 `card-bank-pick-` 템플릿만, playwright 는 BIN 자동 경로만). vitest (6) `it.each` 에 한 줄 추가 권장.
2. relay 명세 131줄 구현 열은 `card-bank-pick-<은행>`, map 은 `card-bank-options` — 뜻 같고 map note 에 이유 기재.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0). nit 2건은 권장일 뿐 이연 등록 안 함.

코드 수정 · 커밋 · push · 머지 없음 (리뷰만).
