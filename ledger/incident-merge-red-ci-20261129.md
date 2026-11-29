# 사고 — PR CI 빨강인 PR 을 오케가 머지 (2026-11-29 20:34 WIB · storeport#497)

## 무슨 일
- storeport#497(M0-1129-H · 손님 화면 점유 P2)을 R0-1129-U APPROVE 만 보고 머지 → 운영 배포(e409e7e8).
- PR CI 는 빨강이었음: `e2e/cd-pos-sync-v2.spec.ts:153` 실패(결제 완료 후 손님 화면 왼쪽 영수증의 "Order #N" 줄 누락). 같은 잡의 DB flaky 실패에 가려 R0 가 flaky 로 분류.
- 20:56 Kyu 의 ci-watch 스크린샷("storeport main CI 실패 · e409e7e — 다음 PR 머지 금지")로 발견. 오케가 먼저 잡지 못함.

## 운영 영향 (M0-1129-I)
결제 완료 후 손님 화면 왼쪽 영수증에 "Order #N" 줄이 안 보임. 결제·금액·적립·나머지 영수증 항목은 정상. 수정 PR storeport#498(2줄).

## 원인 (오케)
1. "머지가 성공하면 필수 검사가 초록이라는 뜻" 이라고 가정 — 확인하지 않은 가정이었고 storeport 에서는 틀렸음. 오케 세션은 GitHub 체크 API(403)를 못 읽음.
2. R0 리뷰 프롬프트에 "PR CI 를 잡별로 확인하고 실패 테스트를 나열" 을 넣지 않음. 리허설만 요구.
3. 머지 후 main CI 를 다시 보지 않음.

## 바꾸는 것 (즉시 적용)
- 머지 조건 = R0 APPROVE **+ R0 리포트에 PR CI 잡별 결과(실패 0 또는 실패 테스트별 분류+증거)가 적혀 있을 것**. 없으면 머지하지 않고 보완 요청.
- 모든 R0 프롬프트 [REQ] 에 상시 항목: "`gh pr checks` 로 잡별 확인 · 실패 테스트 이름 전부 나열 · flaky 분류는 재실행 초록으로 증명 · 이 PR 이 건드린 영역의 실패가 하나라도 남으면 APPROVE 금지".
- 머지 후 첫 감시 틱에서 ci-watch state 의 `runnerAlerts`(main_ci_failure)를 확인.
- 후속 검토(M2): heavy-mac 잡에서 pos-integration 과 customer-display e2e 분리(한 실패가 다른 실패를 가리지 않게) · 리포별 필수 검사 현황은 R0-1129-Y 가 조사(설정 변경은 Kyu 결정).

## 상태
수정 PR storeport#498 — R0-1129-Y 리뷰 중. storeport 머지는 그 결론 전까지 중단. 오늘 이 가정으로 머지한 다른 PR(fork#309 · #310 · #311 · storeport#495 · relay#87 · #88 · #90)의 main CI 는 ci-watch 기준 경보 없음(fork master 15:41 ci-summary ✓) — R0-1129-Y 가 필수 검사 현황을 확인하면 재판단.
