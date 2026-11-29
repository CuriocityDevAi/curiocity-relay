case1c 판정 (나)스펙 · 근거 정본 `ledger/decision-cd-occupancy-20261129.md:14-18` + `ledger/decision-cd-occupancy-20261129-addendum.md:8` (규칙 7 "자동 시간 초과 없음" · 규칙 12 "자동 타이머 삭제") · PR 없음(파일 주인은 fork#314)

# M0-1130-D 리포트 — fork#314 case1c 실패 판정

작성: 2026-11-30 WIB · 담당: M0 · 원장 대사: m2/M2-1130-B-report.md(fork#314 리허설 run 46298514690 7/8) · decision-cd-occupancy-20261129.md · decision-cd-occupancy-20261129-addendum.md · decision-kyu-overnight-20261130-0043.md §3

---

## [REQ1] 실패 상세 (run 46298514690 · fork_sha 1b5fafb · storeport 659c140)

스펙: `e2e/cd-pos/case1c-existing-customer.spec.ts:54` "Case 1c · 기존 손님 → OK→Correct→earned 등장·5s 자동 전환"
어설션: 156 — `await expect(cdPage.getByTestId("earned-panel")).not.toBeVisible();`
기대 vs 실제:
- 기대 (test): earned-panel 등장(0-4s) → `cdPage.waitForTimeout(T.postEarnedWait=25_000)` → earned-panel **사라짐** · main-screen **보임**.
- 실제 (CD): 25s 경과 뒤에도 earned-panel 계속 visible (`14 × locator resolved to <div data-testid="earned-panel" ...> - unexpected value "visible"`). Playwright 추가 5s 폴링 타임아웃.

스크린샷·trace 첨부: `e2e/test-results-cd-pos/case1c-existing-customer-C-a5f5e-0-4s-·-5s-자동-main-screen-전환-cd-pos-chromium/{test-failed-1.png, test-failed-2.png, trace.zip, error-context.md}` — artifacts 에 있음(run 46298514690).

---

## [REQ2] 정본 대조 — Kyu 원문·원장·과거 결정

### Kyu 원문 (파일:줄)

`ledger/decision-cd-occupancy-20261129.md:7-11` — 12:21·12:25·12:31 WIB:
> "Handover 을 눌르면 … 고객화면에서 고객이 아직 핸드폰 번호를 입력하고 있을수 있잖아. 그래서 강제적으로 손님화면을 초기화 하면 안될것같음."
> "손님 1의 포인트 프로세스가 진행중이면 … 손님화면은 건드리지 않고, 다 기다린다음 초기화 한다. 만약 손님의 1의 프로세스가 이미 끝났다면(포인트 적립화면이 보여졌거나, 아니면 고객이 명시적으로 포인트를 포기하는 SKIP 버튼을 누른경우) > 바로 초기화 한다."
> "A. 5초." (= 점유 "끝남" 판정 윈도)

### 확정 규칙 (파일:줄)

`ledger/decision-cd-occupancy-20261129.md:15` — 용어 정의:
> "**끝남** = Points earned 5초 경과, 또는 손님이 Skip 누름. **초기화** = 다음 카트에 상품이 있으면 그 카트 화면, 없으면 첫 화면."
    (→ "끝남" 과 "초기화" 는 **서로 다른 개념**. "끝남" 은 상태 전이 이름, "초기화" 는 Hand over·다음 카트 트리거로 발생하는 화면 전환.)

`ledger/decision-cd-occupancy-20261129.md:17` — 규칙 1 Hand over:
> "**Hand over**: POS 는 Sell 로. 손님 화면은 진행 중이면 그대로 두고 끝나는 순간 초기화, 이미 끝났으면 즉시 초기화."
    (→ "초기화" 의 트리거는 **Hand over**.)

`ledger/decision-cd-occupancy-20261129.md:18` — 규칙 2 Hand over 없이 다음 카트 시작(B):
> "같은 규칙 — 앞 손님이 끝났고 **다음 카트에 상품이 담겼으면** 손님 화면이 다음 카트로, 진행 중이면 끝날 때까지 기다렸다 넘어감."
    (→ 두 번째 트리거는 **다음 카트에 상품이 담김**. 둘 다 없으면 전환 트리거 없음.)

`ledger/decision-cd-occupancy-20261129.md:23` — 규칙 7:
> "**자동 시간 초과 없음**: 입력 중이면 계속 기다림. 떠난 손님은 캐셔가 아이콘으로."

`ledger/decision-cd-occupancy-20261129-addendum.md:8` — 규칙 12:
> "**자동 타이머 삭제** … 손님 화면 키패드 20초 무입력 닫힘 · 결제 후 2분 무반응 서버 자동 해제(`PHONE_ENTRY_ABANDON_MS`) 둘 다 삭제."
    (→ 자동 타이머 없음이 전역 원칙.)

### 따라서 "적립 완료 화면이 언제 첫 화면으로 돌아가는가"

- Hand over 를 누를 때(또는 Done·Next customer 등의 명시 신호)
- 또는 다음 카트에 상품이 담겼을 때(서버 자동 넘김)
- **자동 5초 자체로는 전환 안 함** — 5초는 "끝남" 판정 윈도일 뿐 Payment 잠금 해제·Hand over 즉시 반응 등에 사용.

---

## [REQ3] 코드 대조

### CD 측 — `rightPanel` 는 `confirmed+paid` 면 항상 `earned`

`apps/customer-display/src/lib/cd-screen-selector.ts:58` — `if (phase === "paid") return "earned";`
    → 자동 타이머/5s 전환 없음. 뷰 레이어는 pure.

### 서버 측 — 자동 release 는 "다른 active 카트 + 상품" 조합에만 발화

`apps/commerce-core/src/modules/register_session/lifecycle.ts:280-289` — `shouldAutoReleaseFinishedOccupant(...)`:
```
if (occ.state !== "finished") return false;
return hasAnyActiveWithItems(occupant, snapshots);
```

`apps/commerce-core/src/modules/register_session/service.ts:1747-1773` — `finalizeReleaseRequestsForRegister`:
```
(1) s.cd_release_requested_at && occ.state === "finished"  → cd_released_at
(2) occ.state === "finished" && shouldAutoReleaseFinishedOccupant(...)  → cd_released_at
```

둘 다 꺼지면(즉, Hand over 신호 없고 다음 카트 상품 없음) `cd_released_at` 미세팅 → CD polling 이 계속 confirmed+paid 스냅샷 반환 → `rightPanel='earned'` 유지. `pickBestSnapshot` 설명(`lifecycle.ts:293-299`)이 이를 명시: "규칙 1·2 (Hand over / 다음 카트 시작) 는 ①이 finished → released 로 승격하는 순간 자연히 ②가 승격해 '끝나면 넘어감' 을 보장."

### 최근 머지(#498 · #499 · #503 · #509 · #508) 가 이 전환을 바꿨는가

- #495 (M0-1129-F · server state model P1) — `deriveCdOccupancy` 도입: `confirmed+paid+5s↑ = finished`. "finished" 는 **상태 이름**일 뿐 자동 화면 전환 아님.
- #497 (M0-1129-H · server auto-release P2) — `shouldAutoReleaseFinishedOccupant` 도입. 발화 조건 = **"finished + 다른 active+상품"**. 단독 finished 는 전환 안 함.
- #498 (M0-1129-I) · #499 (M0-1129-J) — Left panel 영수증 데이터 · QRIS 선입력 레이스 · KeypadPanel 3열. earned 전환 무관.
- #503 (M0-1129-K) — `finished occupant` 면 `payment_locked=false` 자동(Rule 4 Payment 해제). CD 화면 전환이 아니라 **POS 칩** Payment 버튼 활성화.
- #509 (M0-1130-B) — 결제 전 자동 Skipped 제거(SKIP_TIMEOUT_MS). case1c (결제 후) 무관.
- #508 — 번호 이어쓰기(F4). case1c 무관.

→ **최근 머지 어느 것도 case1c 어설션이 요구하는 "5s 자동 전환 → main-screen" 을 구현하지 않음.** `shouldAutoReleaseFinishedOccupant` 는 의도적으로 "다음 카트 상품" 게이트가 붙어 있음(규칙 2 와 등가).

### 이전에는 통과하던 테스트인가

`git log --oneline -p e2e/cd-pos/case1c-existing-customer.spec.ts` 역사:
- `e88fb98`·`a070bed`·`8b60825`·`d62c20a`·`faa4911` (M2-1128-F~M2-1129-B · #302) — 기대 동작 = "**적립 완료 화면을 유지** · Welcome 으로 튀지 않음". 이 기대로 초록 통과.
- `1b5fafb` (M1-1129-K · fork#314 현재) — 기대를 **뒤집음**: "5s 자동 main-screen 전환". 이 바뀐 어설션이 처음부터 run 46275522465(11-29 저녁) · 46298514690(현재) 두 run 모두에서 빨강.

즉 case1c 스펙 파일은 **스펙 변경 직후부터 계속 빨강**. 제품 회귀가 아니라 **새 스펙 어설션이 처음부터 틀렸음**.

---

## [REQ4] 판정과 조치 — (나) 스펙이 정본과 다름

### 판정

**(나)** 테스트 기대값이 정본과 다름. 제품 동작은 `decision-cd-occupancy-20261129.md` 규칙 1·2·7 + addendum 규칙 12 와 **일치**함. 수정 대상 = **fork#314 의 case1c 스펙 어설션**. 이 허브(storeport)는 fork 스펙을 수정하지 않음(§queue "fork 리포 수정 금지").

### fork#314 스펙이 어떻게 바뀌어야 하는지 (한 문단)

fork#314 `case1c-existing-customer.spec.ts:144-157` 의 "9) 5s 자동 전환 대기 → main-screen 복귀 확인 (A-1)" 블록은 정본과 불일치하므로 제거하거나 조건을 추가해 수정해야 한다. 정본(`decision-cd-occupancy-20261129.md` 규칙 1·2 + addendum 규칙 12)은 "earned-panel 5s 뒤 상태는 `finished` 로 전이되지만 **화면 초기화는 Hand over 또는 다음 카트 상품이 담겨야 트리거**된다" 를 명시하며 "자동 시간 초과 없음"·"자동 타이머 삭제" 를 전역 원칙으로 못 박았다. 따라서 대기 카트가 없는 상태에서 `postEarnedWait` 만으로 `main-screen` 이 뜨는 것은 요구가 아니며, 지금 spec 주석("11-29 규칙 #495·#497: earned-panel 5s 뒤 서버 auto-release → main-screen")은 #497 의 `shouldAutoReleaseFinishedOccupant` 가드("다른 active+상품 카트") 를 누락한 오독이다. 교정 선택지: (A) `5s 자동 전환` 어설션을 제거하고 어설션 범위를 "earned-panel 유지 + POS 칩 Re-enter 노출" 로 되돌린다(= `faa4911` 이전 기대). (B) Hand over 를 명시로 누른 뒤 `main-screen` 복귀를 어설션한다(이미 `m3-1129-c-handover.spec.ts` 가 커버하므로 중복). (C) 다른 cart#2 에 상품을 담아 서버 auto-release(규칙 2) 를 발화시킨 뒤 `main-screen` 을 어설션한다(새 시나리오). 정본 "기존 손님 흐름" 의 본질은 "Correct 뒤 적립 완료 화면이 Welcome 으로 튀지 않음(#480 가드)" 이므로 **(A) 가 의미 보존 측면에서 권장**이고, 자동 넘김 커버리지는 (C) 를 별도 신규 스펙(sequential 또는 cd-occupancy 전용)으로 분리하는 편이 "한 스펙 한 가설" 원칙에 부합한다.

### 제품 수정 (가) — 해당 없음

storeport 쪽 코드 수정 없음. CD / server / orchestrator 모두 정본과 일치. storeport#506 범위(loyalty-earn-on-paid.ts · PhoneFlowScreen.tsx · 통합 스펙) 와 겹칠 가능성도 없음.

### 애매 (다) — 해당 없음

정본이 명확하고 코드도 정본과 일치. Kyu 원문 (`decision-cd-occupancy-20261129.md:7-11`) 과 규칙 체계 (`:13-26` + `addendum:3-8`) 모두 단일 해석 가능.

---

## 보존 요소 확인

- #508 번호 이어쓰기 · #509 자동 Skip 제거 · #503 payment_locked 자동 해제 — 모두 그대로 (수정 없음).
- migration 금지 · 운영 환경 변수·운영 DB · 러너 재시작 — 해당 없음.
- Kyu 실기 폴더(`~/projects/agilo-fork-test`) · Kyu 작업 폴더(`~/projects/storeport`) — 직접 수정 없음(worktree 미사용 이유 = 코드 변경 없음, 조사만).

---

## CI · PR 표

PR 발의 없음(판정 (나)).

---

## 요약 한 줄

case1c:156 실패는 **제품 회귀가 아니라 fork#314 스펙(1b5fafb · M1-1129-K)의 어설션 변경이 정본 규칙 1·2·7·12 를 오독**한 결과다. 제품은 그대로 두고 fork#314 의 A-1 어설션을 되돌리거나(권장) 트리거(Hand over 또는 다음 카트 상품)를 명시로 추가해야 한다.
