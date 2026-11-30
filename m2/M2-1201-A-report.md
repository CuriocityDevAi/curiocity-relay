fork master e2e run 46480059922 · 미러 SHA 줄 있음 · case1 빨강 case1b 초록 case1c 빨강 초기화아이콘 초록(flaky) handover 초록 sequential 빨강

## 실행 정보
- fork HEAD: fc6082be5bd6 (ci(e2e): M2-1130-AB — iMac 미러 self-sync + corepack 우회 #331)
- 트리거: workflow_dispatch · storeport_sha 미지정 (미러 self-sync 경로)
- 미러 SHA: main HEAD 5baefebf7fcd92a8bb4291045f2bf9b25817ec7b (불일치 없음 · self-sync 불필요)
- pnpm: npm i -g pnpm@9.15.0 직접 설치 성공 → 9.15.0

## 건별 결과 (9 tests · 1 worker)
| 케이스 | 결과 | 비고 |
|--------|------|------|
| case1 | 빨강 | earned-amount not visible (timeout 5000ms) · case1.spec.ts:170 |
| case1b | 초록 | Re-enter keypad OK (13.9s) |
| case1c | 빨강 | locator.click Timeout 5000ms exceeded · case1c-existing-customer.spec.ts:83 |
| 초기화아이콘 (m1-1129-e) | 초록(flaky) | route.fetch Request context disposed → retry #1 통과 |
| handover (m3-1129-c) | 초록 | Hand over → CD main-screen OK (17.7s) |
| sequential R4-3-5 | 빨강 | main-screen not visible (timeout 15000ms) · sequential.spec.ts:109 |
| sequential R4-3-6(a)(b)(c) | 초록 | 3개 모두 통과 |

## 첫 실패 지점 + trace 경로

**case1** (case1.spec.ts:170)
- `earned-amount` not visible after `earned-panel` visible (timeout 5000ms)
- trace: `e2e/test-results-cd-pos/case1-Case-1-·-결제-후-번호-입력--4a0c3-OK-→-Confirm-→-Correct-→-적립-cd-pos-chromium/trace.zip`

**case1c** (case1c-existing-customer.spec.ts:83)
- `locator.click: Timeout 5000ms exceeded` — Correct 버튼 클릭 단계
- trace: `e2e/test-results-cd-pos/case1c-existing-customer-C-e4e20--paid-age-30s-·-Welcome-아님--cd-pos-chromium/trace.zip`

**sequential R4-3-5** (sequential.spec.ts:109)
- `main-screen` not visible after Order A hand-over (timeout 15000ms) — CD 대기 화면 미복귀
- trace: `e2e/test-results-cd-pos/sequential-R4-·-연속·새로고침-3--ef00c-화면-→-Order-B-영수증-·-번호-없는-상태-cd-pos-chromium/trace.zip`

## 판정
case1 계열 여전히 빨강. 환경 문제(아이맥 미러/pnpm) 해소 후에도 case1·case1c 모두 실패
→ 테스트 환경 문제가 아닌 **앱 동작 문제** 가능성 높음.
- case1/case1c 공통 패턴: 적립(earned) 단계 직전에서 타임아웃 — `earned-amount`/`Correct 버튼` 미노출
- sequential R4-3-5: hand-over 후 CD main-screen 미복귀 (기존 known issue 여부 불명)
- m1-1129-e(초기화 아이콘): flaky이지만 retry에서 초록 → 불안정하나 기능 자체는 동작
- case1b/m3-1129-c/sequential R4-3-6: 초록 (환경 문제 해소 효과 일부 확인됨)

artifacts: e2e-cd-pos-46480059922
run URL: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46480059922
