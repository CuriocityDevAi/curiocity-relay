fork#314 case1c 정정 O · 리허설 진행 중(run https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46305780912) · 남은 빨강 집계 중

# M2-1130-D 리포트 — fork#314 case1c 기대값 정정 · 리허설 8/8 초록 목표

작성: 2026-11-30 · 담당: M2

---

## [REQ1] case1c 기대값 정정

**파일**: `e2e/cd-pos/case1c-existing-customer.spec.ts`
**브랜치**: `feat/M1-1129-K-clean-slate-cd-tests`
**커밋**: `3331837` — test(e2e-cd-pos): M2-1130-D — case1c 기대값 정정 (자동 전환 없음 · Hand over 전환)

### 변경 요약

| 구분 | 이전 | 이후 |
|---|---|---|
| 헤더 주석 | "5s 자동 전환 · auto-release 검증" | "규칙 7·12: 자동 타이머 삭제 · Hand over 전환" |
| `T.postEarnedWait` | 25,000ms | 삭제 |
| `T.noAutoTransitionWait` | — | 7,000ms (5s 판정 창 + 2s 여유) |
| test.describe 이름 | "…earned 등장·5s 자동 전환" | "…earned 등장·유지·Hand over 전환" |
| test 이름 | "…5s 자동 main-screen 전환" | "…7s 유지 · Hand over → main-screen" |
| 步 9 (기존) | waitForTimeout(25s) → earned-panel NOT visible + main-screen visible | waitForTimeout(7s) → earned-panel **STILL visible** (유지 가드) + main-screen NOT visible |
| 步 10 (신규) | — | hand-over 클릭 → main-screen visible + earned-panel count=0 |
| 구 步 10 삭제 | cd-phone-status-reenter 어설션 (Hand over 후 POS 화면 없음) | 삭제 |
| 스크린샷 경로 | `M2-1128-F-case1c-*` | `M2-1130-D-case1c-*` |

**정본 반영**: 전환 신호는 ① Hand over ② 다음 카트에 상품이 담김만. earned-panel 은 시간이 지나도 스스로 전환하지 않음 (규칙 7·12).

---

## [REQ2] 다른 스펙의 자동 전환 어설션

```
grep -rn "자동 전환|auto.*release|postEarnedWait|5s.*자동|서버 auto" e2e/cd-pos/*.spec.ts
```

**결과: 없음.** `case1c-existing-customer.spec.ts` 외 다른 스펙에 자동 전환 기대 어설션 없음.

참고로 `sequential.spec.ts:118`의 `earned-panel not.toBeVisible()` 는 "번호 미입력 → 적립 없음" 케이스(자동 전환이 아님)이므로 변경 불필요.

---

## [REQ3] 브랜치 갱신 + e2e-cd-pos dispatch

**master 갱신**: `git merge origin/master` → merge commit `7562135`
- master HEAD 흡수: `b10ce29` (fix(ui): 상시 마운트 요소 jsx-no-leaked-render 정리 + Sell 화면 CD 스냅샷 회귀 스펙 · M3-1129-N + M3-1130-B · #316)

**push**: `origin/feat/M1-1129-K-clean-slate-cd-tests` → `3331837`

**dispatch**:
- storeport_sha: `9ad7ac17007a188c7500809bec1a14fab76e2076` (storeport origin/main 최신 · fix(cd): M0-1130-A — +Rp 0 뿌리 재진단 · 선-확정 적립 경로 복구 · #506)
- fork HEAD: `3331837e3959bdb0904da08e2df72251e1daf6061f3`
- run: **https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46305780912** (진행 중)

---

## [REQ3] 테스트 결과 (진행 중)

| 테스트 | 결과 | 소요 |
|---|---|---|
| case1.spec.ts | ⏳ 진행 중 | — |
| case1b.spec.ts | ⏳ 진행 중 | — |
| case1c-existing-customer.spec.ts | ⏳ 진행 중 | — |
| m3-1129-c-handover.spec.ts | ⏳ 진행 중 | — |
| sequential.spec.ts 3-5 | ⏳ 진행 중 | — |
| sequential.spec.ts 3-6a | ⏳ 진행 중 | — |
| sequential.spec.ts 3-6b | ⏳ 진행 중 | — |
| sequential.spec.ts 3-6c | ⏳ 진행 중 | — |

---

## [REQ5] fork#317 필요 여부

storeport#504 머지 완료 (`e0cef44e`) — ci-mirror-main 의 `/Users/KyuLee` 하드코딩 → `$HOME` 기준으로 수정됨.

**판단**: fork#317 (SHA 미지정 케이스 self-bootstrap) 은 스펙 변경으로 필요성이 감소했으나, `$HOME/ci-mirror/storeport` 가 없는 경우(러너 첫 기동 · 미러 지연)에 대한 방어적 가드로서 여전히 유용. 닫을 이유 없음 — 그러나 storeport#504 후에는 blocking 이슈 아님. 머지는 별도 판단.

---

*리포트는 run 완료 후 갱신 예정*
