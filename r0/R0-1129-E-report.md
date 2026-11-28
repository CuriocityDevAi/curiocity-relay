# R0-1129-E — CHANGES · storeport#490 (M1-1129-B)

**CHANGES** — PR https://github.com/CuriocityDevAi/storeport/pull/490 (head=642e19e · base=main)

## 2번 초기화 확인 결과

**유지 로직 자체는 안전** — 코드 읽기 상 다음 경로로 POS next-customer → Welcome 이 정상 복귀:

- `app/index.tsx:299-301` useEffect: `snapshot.id` 바뀌면 `setSkippedDismissed(false)` 리셋.
- `app/index.tsx:373-379` useMemo: `phase=building && flow.state=none && items.length=0` → `cdFallbackMain=true` → MainScreen(Welcome) — 변경 전과 동일.
- `app/index.tsx:383-386` 신규 override 는 `flowState === "skipped"` 조건 → 새 snapshot(flow=none) 에는 미작용. 유지 로직이 초기화를 막지 않음.

**그러나 테스트 공백** — 큐카드 지시 "테스트 없으면 CHANGES" 적용:

- 새 override 를 거친 전환 시나리오 (paid+skipped+dismissed → id 바뀐 building+none+items=0 → MainScreen) 를 어서트하는 테스트가 전무.
- 기존 CD-5 (`cd-pos-sync-v2.spec.ts:258-282`) 는 "empty building snapshot → welcome" 만 단독 검증, 유지 override 가 걸린 직후의 id 전환은 미검증.
- e2e 신규 파일 `m1-1129-b-qris-skipped-button.spec.ts` 는 `/cd-sync` 목업 경로를 사용해 `app/index.tsx` 의 타이머·override·cdFallbackMain 로직을 경유하지 않음.
- 유닛 테스트 `cd-screen-selector.test.ts` 는 selector 순수함수 커버만, index.tsx 쪽 조립 로직 미커버.

→ **요청 (CHANGES 조건 해소용)**: `cd-pos-sync-v2.spec.ts` 또는 신규 spec 에 2틱 전이 테스트 추가 — `paid+skipped+dismissed` → `items=0 building+none` → `main-screen` visible · `order-list`/`left-receipt-mini` hidden.

## main 충돌 여부

**충돌 없음** — merge-base `2c6b08e5`, `git merge-tree --write-tree origin/main origin/feat/M1-1129-B-cd-qris-skipped` → 결과 트리 `8a40b987…` · 충돌 블록 없음. PR mergeable=MERGEABLE.

- #489 (`fix/M3-1129-A-cd-total-keypad`) 는 squash-merge `12074266` 로 main 에 착지. PR #490 에는 그 분기 전신 2커밋 (`d1beff1f` `ed40fae1`) 이 그대로 남음 — 내용이 동일해 merge-tree 가 조용히 정리.
- 머지 전 base 변경 시 중복 커밋 2개는 rebase/merge 중 자동 흡수 (추가 스쿼시 작업 불요).

## 기타 확인 (대사 결정 파일 기준)

- A (QRIS 즉시 활성): `cd-screen-selector.ts:107-117` phase 무관 분기 + unit test 4건 + e2e 스샷 `A-qris-building-{800,1194}.png` — Enter phone 버튼 노출 눈으로 확인.
- A 회귀 안전: `flow=none+paid → receipt-full` 분기가 qris 분기보다 먼저 가로챔. QRIS→Cash 전환 시 tender.method!=qris 로 order-list 로 자연 복귀. QR 없음 상태는 `qris-qr-placeholder` 레이아웃 보존(Preparing…).
- B 버튼 존재·클릭: `SkippedPanel.tsx` + `PhoneFlowScreen.tsx` → `start_entry` · e2e 로 `skipped-enter-phone-button` 활성 + click→`keypad-panel` 전이 확인. 스샷 `B-skipped-qris-{800,1194}.png` 확인.
- B 결제 전 Skip 기존 동작 보존: `app/index.tsx:373-379` 의 build+none+items=0 분기 그대로.
- C 검정 바 ≥ 영수증 폭: `LeftPaymentPanel.tsx:590-600` miniSlotWrap 92% + miniSlot 100% → DOM 어서션 통과. 스샷 `C-bar-ge-paper-{800,1194}.png` 확인.
- D 진단 (QRIS 주문 CD 영수증 결제수단 "Cash" · 로고/PIM 없음 · 품목가 gross): CD 코드 패스 그대로, 서버 범위 (M0-1129-B) 로 올바르게 분리 · PR 본문 "서버 필요" 블록으로 명시.
- 기존 테스트 완화·삭제: 전무. ADDITIONS 만 (`cd-screen-selector.test.ts` +44 · e2e 신규 1파일). CD-5 (`cd-pos-sync-v2.spec.ts`) 및 `cd-pos-sync-v4-qris-none.spec.ts` 보존.
- CI: `rehearsal-dispatch / fork e2e-cd-pos 트리거` FAILURE — `curl: option --fail-with-body: is unknown` · PR 과 무관한 CI 툴링 문제. 수동 리허설 run 46196853480 (head=642e19e) **success**. 다른 필수 체크 (check·route·markers-and-forbidden·changes-filter·heavy-mac) 모두 PASS/완료.
- relay `docs/M1-1129-B-cd-qris-skipped` (`specs/screens/customer-display.md` CD-ENTER-PHONE-BTN · CD-SKIPPED 갱신) — 결정 파일 `decision-qris-phone-ab-20261129.md` A/B 와 문구·조건 일치. **명세 OK**. 머지는 오케.

## 조치

- PR #490 에 COMMENT 리뷰 제출 (자기 PR 로 REQUEST_CHANGES 불가해서 COMMENT body 로 CHANGES 명시).
- 승인 아님 → 대화 resolve 하지 않음.
- 머지 금지 유지.
