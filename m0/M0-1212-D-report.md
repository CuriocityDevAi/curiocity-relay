M0-1212-D · seed 적립 켬 · #1 +320 · #2 잔액 320 · 현금/QR 둘 다=예 · PR #257

## 쉬운 말 결론
- 설계심 시험 DB 를 만들 때 적립을 켜도록 고쳤고, 새 DB 에서 첫 결제 +Rp 320, 다음 결제 확인 화면 "Current balance Rp 320" 이 나왔습니다(현금·시험용 QR 둘 다).
- PR #257 은 머지 전입니다. 머지·재배포 뒤 Kyu 가 같은 번호로 두 번 결제해 보는 확인이 남았습니다(미검증).
- 별개로 제품 문제 후보 1건: 손님이 번호를 **건너뛰면** 그 적립 320 이 "POS 게스트" 계정에 쌓입니다. 고치지 않았습니다.

## 바뀐 것
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/257 · 커밋 ac78fb766 · 조회 시점에 MERGEABLE, 체크 항목 0개
- `sim/apps/meros-pos-cd/seed/idr-seed.ts`: `enabled=true`(1%·floor 유지) → 다시 읽어 아니면 seed 실패
- `sim/apps/meros-pos-cd/__tests__/seed-loyalty/seed-loyalty.e2e.spec.mjs`: 새 E2E 1개
- 제품 코드(storeport·fork) 수정 없음

## 실측 (새 시험 DB · BE 8093 · 셸 8190 · storeport 062e467 · fork 84e3a7e)
| 확인 | 결과 |
|---|---|
| 부팅 seed 로그 | `loyalty enabled=true rate=1% round=floor` · READY 8093 |
| 적립 블록 2회 추가 실행 | exit 0 · 설정 1행 · 값 동일 |
| E2E 최종 | 3/3 통과 · exit 0 |
| 현금 → 시험용 QR (…8777) | #1 +Rp 320 · #2 확인 화면 Rp 320 · #2 +Rp 320 |
| 시험용 QR → 현금 (…7956) | 같음 |
| 원장 | 두 손님 각 잔액 640 (320 ×2) · 게스트 0 |
| 음성 대조(enabled=false 로 바꿈) | 2/2 실패 |

- 명령: `sim-boot-storeport.sh --port 8093 --db-tag m01212d` → `assemble.mjs apps/meros-pos-cd` → `serve.mjs`(8190 · 채널 저장 끔 · 저장 폴더 분리) → `playwright test seed-loyalty.e2e.spec.mjs`
- 로그: `/Users/kyu.lee/.hub-runner/reports/m0/M0-1212-D/e2e.log` · `/Users/kyu.lee/.hub-runner/reports/m0/M0-1212-D/db.log`
- 스샷: `/Users/kyu.lee/.hub-runner/reports/m0/M0-1212-D/shots/` (핵심 = `qr-then-cash-order2-confirm-yes-button.png` · `cash-then-qr-order2-confirm-yes-button.png` · `*-earned-panel.png`)
- 범위: 주문·결제는 POS 앱과 같은 API 순서(게스트 고객 → checkout-snapshot → tenders)로 호출했고 **POS 앱 화면은 구동하지 않음**. 손님 화면은 실제 UI.
- 정리: 내가 띄운 8093·8190·시험 DB·worktree 제거. 상시 서버는 손대지 않음.

## 제품 결함 후보 (수정 안 함)
| 항목 | 내용 |
|---|---|
| 현상 | 결제 순간 POS 게스트(`noreply+pos-guest@agilo.com`)에게 먼저 적립 → 번호 확인 시 회수해 전화 손님에게 이전. 건너뛰면 게스트에 남음 |
| 실측 | 주문 1건 · `customer_flow_state=skipped` · 게스트 원장 `order_earn +320`, 회수 없음 |
| 명세 | `specs/domain/loyalty-points.md` §1.2 "paid ∧ confirmed … 어느 한쪽이라도 아니면 적립 없음" |
| 원인(추정) | storeport `apps/commerce-core/src/subscribers/loyalty-earn-on-paid.ts` 의 `customer_flow_state` 가드가 값이 비어 있으면 통과 |
| 영향 | 번호를 확인한 손님의 잔액은 정확. 적립이 꺼져 있던 동안에는 드러나지 않았음 |

## 선택지
- A seed 안에서 모듈 서비스로 켬 · B 부팅 뒤 admin API 호출 · C SQL 갱신
- 채택 A
- 이유: 2파일 범위 안이고, 서버 기동 전에 끝나며 제품 서비스 경로를 그대로 탐

## 미검증
- 머지 뒤 상시 서버 재배포와 Kyu 실기(새 시험 DB 로 다시 떠야 반영 · 옛 주문 소급 적립 없음)
- POS 앱 화면으로 누르는 결제
- 개발 DB 복사 모드(`~/.curiocity/dev-db.env` 가 있을 때): seed 를 건너뛰므로 이 수정이 적용되지 않음

## 이연 순증감
0 (새로 미룬 것 1 = 게스트 적립 결함 후보 − 끝낸 것 1 = M0-1212-C 의 "적립 켠 재현·현금 비교" 미검증)
