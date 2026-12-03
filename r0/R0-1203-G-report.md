#534 REQUEST_CHANGES · 이중환불 경로 0 ✓(1건 기존 잔존 · 블로커 아님) · 통합 1/2 · #147 APPROVE

# R0-1203-G 리뷰 리포트

- 원장 대사: R046 · R048 · plans/pay-backlog-20261203 §1-3·§3·§4 R1-server · Kyu D1~D3 권장(12-03 10:54) · storeport #534(M0-1203-F) + relay #147(M1-1203-F)
- 모델: opus
- 범위: 리뷰 2건 (수정·머지 없음) · PR 코멘트 각 1건 게시

## ① storeport #534 — split-tender QRIS 몫 실 환불 (돈 PR)

**판정 · REQUEST_CHANGES** (코멘트로 게시 · 본인 PR 라 request-changes 이벤트 거부 → `--comment` 로 fallback)

### 설계 확인 (코드 레벨)
- 분배 순서 CASH→QRIS→CARD — `apps/commerce-core/src/workflows/pos-return/steps/compute-refund.ts:35-36` `sortRank` 가 cash=0·qris=1·card=2 로 정렬. `multi-item-drift.unit.spec.ts #D-4` 가 역순 입력에서도 정렬 확인. ✓
- D3 끝전 마지막 품목 — 라인 독립 반올림 + cross-tender 분배 흡수. `#D-3` 이 1 원 drift 보존 확인. ✓
- Xendit 성공 뒤에만 Medusa refund 기록 — `execute-refunds.ts:279-328` 가 `pack.method==='qris'` 분기에서 `tryXenditRefund` 를 호출, `!xRes.ok` 면 throw 하여 `refundPaymentWorkflow` 가 실행되지 않음. 성공분만 `refund_distribution` 에 push. ✓
- PIN 규칙 — `route.ts:186-191, 228-270` `hasCashTender || hasQrisTender` 로 확장. `card_terminal` 은 승인번호로 대체(기존 유지). ✓
- /return 단일 수단 QRIS 가드 제거 — `route.ts:194-204` nonCanceledPaymentCount>1 거부 제거, `hasQrisTender` 만 체크. ✓
- 응답 필드 — `route.ts:443-467` `refund_distribution`·`tender_results`·`xendit_refund{refund_id,status,payment_request_id}` 노출. ✓

### 이중 환불 가능 경로 — 대체로 0, 잔존 1건 (블로커 아님)
- 동시 /return 요청 — `withOrderLock(order_id)` 가 단일 노드 in-memory 큐로 직렬화 (`route.ts:46-61`). 다중 인스턴스 전환 시 DB advisory lock 승격 필요(주석에 명시).
- 재시도 중 재요청 (/return 중복 호출) — `persistPartialFailureMarker` 가 라인 전체 수량으로 `metadata.returns[]` partial entry 를 즉시 기록 (`execute-refunds.ts:166-200`). `fetch-and-validate-order.ts:108-132` Guard B 가 "이미 반품한 수량 + 이번 수량 > 산 수량" 으로 재호출 차단. `refundable_i = cap - already_refunded` 으로 refundable 도 중복 소진 반영.
- Xendit 웹훅 늦게 도착 — refund 웹훅 (`route.ts:115-116` 주석) 은 `metadata.returns[].status` 갱신만 하고 Medusa refund row 를 생성하지 않음. 선-기록된 refund_id 와 매칭.
- ⚠ 잔존 1건 — `xendit-client.ts:277` `buildReferenceId` 의 기본 nonce 가 랜덤이라 /refund-retry 재시도 시 reference_id 가 새로 발급됨. Xendit 가 "FAILED" 로 반환했지만 발급사에서 실제 돈이 움직인 극단 상황에서 재시도 시 2차 집행 가능. 이 PR 이 만든 결함 아님(기존 설계 유지) + Xendit 이 reference_id 로 멱등 보장하는 설계가 아닌 payment_request_id+amount 기반이라 판단. 응답 shape (`qris_refund_rejected`) 유지 OK. **블로커 아님** — plan 레벨 결정사항으로 넘김.

### ⛔ 블로커 (CI red · heavy-mac-pos · run 47033971069)
- 통합 n/n = **1/2** (FAIL 1 · 신규 테스트 자체 + 회귀 1)
- **#SF-1 (신규 PR 테스트)** · `m0-1203-f-return-split-qris.spec.ts:358` — `expect(sumRefund(cashPay)).toBe(40000)` → Received: NaN. 테스트 helper 가 `Number(r?.raw_amount ?? 0)` 로 BigNumber 객체(`{value, precision}`) 를 변환 → NaN. 프로덕션 `fetch-and-validate-order.ts:155` 는 `toNum` 으로 올바르게 처리. 테스트 자체 버그로 "Medusa refund row 양쪽 기록" 검증이 작동 안 함. **조치**: `sumRefund` 를 `toNum(raw_amount ?? amount)` 로 교체.
- **store-day-rehearsal "d. 반품 1건 — QRIS 주문"** · `store-day-rehearsal.spec.ts:520` — `status=400 body={"type":"invalid_data","message":"manager_pin required"}`. 새 PIN 규칙(has_qris → PIN) 이 단일 수단 QRIS 환불에 PIN 필수를 요구하지만 기존 리허설 테스트가 PIN 미전달. Kyu 체크 "/return 가드 제거 뒤 단일 수단 주문 회귀 0" 기준 미충족. **조치**: 테스트에 `manager_pin` 전달 추가 (설계는 의도적 변경이므로 PIN 규칙 유지).

### 운영·안전 가드
- 운영·개발 DB 쓰기 X — `/tmp/R0-1203-G/` 에서만 로그 저장. railway CLI 미호출.
- 통합 테스트 Xendit = `globalThis.fetch` mock + `xnd_development_` 키 prefix. simulate 경로는 `xendit-refund.ts:236-258` 에서 테스트 모드 + simulated_at 마커 이중 조건으로 production 안전.

### PR 코멘트
`https://github.com/CuriocityDevAi/storeport/pull/534` 에 REQUEST_CHANGES 본문을 코멘트로 게시 (self-PR approve/request_changes 이벤트 불허 → comment event 로 fallback · 본문 상단에 "판정 · REQUEST CHANGES" 명시).

## ② curiocity-relay #147 — GrowNest 모의 설정 (가볍게)

**판정 · APPROVE** (코멘트로 게시 · self-PR approve 거부 → `--comment` fallback)

### 확인
- `sim-schema-check` 3앱(meros-pos-cd · sample-toy · grownest-parent-child-mock) B2 위반 0건 ✓
- `sim-naming-check --mode report` A4 위반 0건 ✓
- `scripts/sim-boot-grownest-mock.sh --port 3333` 더미 어댑터 `READY 3333` 출력 후 exit 0 ✓
- 커머스 칸(region·currency·store) 매니페스트·flow 어디에도 없음 ✓
- 실제 GrowNest 리포(`CuriocityDevAi/grownest`) `package.json` 교차검증: React `^18.2.0`·Vite `^4.4.5`·Express `^5.2.1`·pg `^8.20.0` **일치** ✓

### 범위
스키마 통과 증명 전용 4파일(manifest·flow·names·boot dummy), 108 LOC. 실 앱 기동 아님, 주석에 교체 지침 명시.

### PR 코멘트
`https://github.com/CuriocityDevAi/curiocity-relay/pull/147` 에 APPROVE 본문을 코멘트로 게시.

## 작업 가드
- 리포트 경로: 이 파일 `/Users/kyu.lee/.hub-runner/reports/r0/R0-1203-G/report.md` 에만 저장. git 리포 안에 쓴 리포트 없음, commit/push 없음.
- 커밋·머지·수정 없음. gh review 는 self-PR 제약으로 comment event 로 게시.
- 긴 로그는 `/tmp/R0-1203-G/` 에만 저장(ci-fail*.log · sf1-fail*.log · sdr-fail*.log · sim-schema.log · sim-naming.log · sim-boot.log · pr534-review.md · pr147-review.md).
