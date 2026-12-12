R0-1212-M · #257 · CHANGES · blocker 1 · nit 3

## 쉬운 말 결론
1. 적립 켜기 자체는 잘 됩니다. 다만 새 테스트 파일 위치 때문에 CI(charter)가 빨개서 지금은 머지할 수 없습니다. 파일만 옮기면 됩니다.
2. 개발 DB 복사 모드에서는 seed 가 건너뛰어져 개발 DB 의 적립 설정을 덮어쓰지 않습니다.
3. 🔴 따로 큰 문제가 있습니다. 번호를 확인해도 가끔 320 포인트가 손님에게 안 옮겨집니다(20주문 중 3건). 이 PR 탓은 아니고 제품 결함이라, Kyu 가 확인할 때 Rp 0 이 다시 보일 수 있습니다.

코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/257#issuecomment-7650373560

## 오케가 할 일
- #257 작성자에게: E2E 를 `scripts/__tests__/sim-seed-loyalty/` 로 이동 (B1)
- M1-1212-J 에게: 아래 `receipt_no` 누락 결함 전달 (이 리뷰에서 전달하지 않음 · PR 코멘트에만 적음)

## REQ 결과
| # | 항목 | 결과 |
|---|---|---|
| 1 | 2파일 · M3-1212-E 시험 병합 | 2파일 · `git merge-tree` exit 0 |
| 2 | seed 2회 · 1행 · 꺼짐 알림 | 1행 · enabled=true · 꺼짐이면 throw. seed 전체 재실행은 상품 중복으로 exit 1(PR 전부터) |
| 3 | E2E | 첫 실행 DB 3/3. 새 DB 5회 중 3회 3/3 · 2회 2/3. 음성 대조 3/3 실패 |
| 4 | 개발 DB 복사본 | `devdb_copy` 실제 부팅 · seed 생략 · 원본·복사본 false/3% 유지 (대역 DB · 실제 개발 DB 는 미검증) |
| 5 | 건너뛰면 게스트에 320 | 사실. 640 → 960(결제 직후) → 960(건너뛰기 뒤) |

값(+Rp 320 · Rp 320 · 1% · floor)은 PR 보고와 같습니다. 다른 점은 3/3 이 매번 나오지는 않는다는 것입니다.

## 새 제품 결함 (PR 범위 밖)
- 새 DB 20주문 중 3건(현금 1/10 · 시험용 QR 2/10)은 확인 뒤에도 게스트에 320 이 남음
- 3건 모두 `metadata.receipt_no` 없음 · 나머지 17건은 있음
- storeport `lib/link-customer-order.ts:223` 이 `receipt_no` 유무로 결제 완료를 판정
- 원인 추정(미검증): 결제 라우트와 `payment.captured` 적립의 metadata 동시 쓰기

## Nit
- N1: E2E 머리 명령에 `SIM_APP_ID=meros-pos-cd` · `SIM_CD_DIST` 안내 없음
- N2: E2E 가 방금 결제한 주문이 손님에게 갔는지 안 봄
- N3: 위 결함으로 E2E 간헐 실패 · PR 본문에 조건 명시 필요

## 실측
BE 8089(fallback) · 8093(devdb_copy) · 셸 8193 · storeport 062e467 · fork 84e3a7e · 8094~8098 미접촉
- `SIM_APP_ID=meros-pos-cd bash scripts/sim-boot-storeport.sh --port 8089 --db-tag r0m2` → `READY 8089 062e467`
- `SIM_PORT=8193 SIM_STOREPORT_PORT=8089 playwright test seed-loyalty.e2e.spec.mjs` → 새 DB exit 1 · 0 · 0 · 0 · 1
- 로그·스샷(임시 폴더): `/private/tmp/claude-501/s/968030769606/scratchpad/` 의 `e2e-clean.log`, `rep1.log`~`rep4.log`, `neg.log`, `repro.log`, `boot2.log`, `fail-qr-then-cash.png`
- 시험 서버·시험 DB 는 정리함
- 미검증: POS 앱 화면 자체 구동 · Air 상시 서버

## 선택지 (E2E 실행 방법)
A 리포에 playwright 설치 · B spec 을 임시 폴더로 복사해 `pos-r0` 의 playwright 사용 · C 실행 생략
**B 채택**: spec 내용은 그대로 두고 리포를 건드리지 않습니다.

## 이연 순증감
+1 (새로 미룸 1: `receipt_no` 누락 결함 후속 · 끝낸 이연 0)
