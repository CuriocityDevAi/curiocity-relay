원인 = 시드/환경 · Medusa initial-data-seed(migrate 단계)가 심는 Europe region·Sweatshirt 데모 상품이 e2e signIn/productCards.nth(0)의 "첫 항목"을 선점 → draft subtotal=10 → `apps/commerce-core/src/lib/loyalty/receipt-preview.ts:149` floor(10·1/100)=0 · 수정 커밋 2775f23 · 로컬 earned 값 전 0 → 후 5000.

# M0-1130-K — 리허설 earned=0 뿌리 진단·수정 보고

## 1. 결론 한 줄
**시드/환경 문제**였고 fork#322 (`feat/M2-1130-G-rehearse`) 에 수정 커밋 1개로 해결했다.

- 원인 요지: Medusa 의 `initial-data-seed.ts` (apps/commerce-core/src/migration-scripts/initial-data-seed.ts:84) 가 `db:migrate` 단계에서 Europe(EUR) region + "Medusa Sweatshirt" 등 데모 상품(EUR/USD 가격만) 을 심는다. seed-soopsok 의 Indonesia/Soopsok 은 그 뒤에 와서 밀린다. e2e `signIn()` 이 `/admin/regions?limit=1` 로 뽑는 첫 region = Europe · `productCards.nth(0)` = Medusa Sweatshirt.
- 수학: Sweatshirt price = 10 EUR (IDR 가격 없음) → draft 의 subtotal 이 10 (Rp 으로 fallback) → `apps/commerce-core/src/lib/loyalty/receipt-preview.ts:149` `creditEarned = floor(10 · 1 / 100) = 0` → Confirm 뒤 `receipt.earned = 0` → `apps/commerce-core/src/modules/register_session/lifecycle.ts:617` `points_earned = null` → `apps/customer-display/src/components/cd-sync/EarnedPanel.tsx:30` `earned-amount` 미렌더 → CI Case 1·1c `expect(earned-amount).toBeVisible()` 타임아웃 (run 46328802395).
- 수정 커밋: **2775f23** — `scripts/seed-rehearsal.sh` 에 `seed_cleanup_demo_data()` 추가. Europe region 과 title="Medusa …" 상품 4종을 멱등 삭제.
- 로컬 earned (세 번째 소수점이 아니라 실제 receipt.earned): **전 0 → 후 5000** (Chocolate Cake Whole 500,000 Rp · earn_rate_pct=1 → 5,000 Rp).

## 2. 재현 절차 (직접 실행)

### 2-1. 로컬 환경
- 리포 체크아웃: `~/curiocity-live/fork-wts/M2-1130-G` (fork#322 `feat/M2-1130-G-rehearse`).
- storeport 체크아웃: `~/curiocity-live/storeport-wts/M0-1130-K` (main `2c6b08e5` · node_modules 는 main 에서 심링크).
- Postgres: `test_meros_m0_1130_k` (DROP+CREATE · 매 실행 초기화).
- 러너 접근 없음 · 포트 9100/9102/9103 (8081·8082 미사용).

### 2-2. 기동 (수정 전 시드)
```
cd ~/curiocity-live/fork-wts/M2-1130-G && \
  STOREPORT_PATH=~/curiocity-live/storeport-wts/M0-1130-K \
  MEDUSA_PORT=9100 CD_PORT=9102 POS_PORT=9103 \
  TEST_DB_NAME=test_meros_m0_1130_k \
  bash scripts/start-test-env.sh up
```
→ `/health` OK · seed-rehearsal 로그 (수정 전):
```
[seed] loyalty enable + earn_rate_pct=1
[seed]   현재: enabled=true · earn_rate_pct=1
[seed] store nickname → SPT
[seed] existing customer phone=0813804420001
```

### 2-3. 재현 스크립트
`/tmp/m0-1130-k-repro2.mjs` — Case 1 플로우 완전 재현 (HTTP · 브라우저 미사용):
1. admin login → 2. 로열티 설정 조회 → 3. 상품 조회 (`PICK=first` = `/admin/products?limit=30` 의 0번째 · e2e 와 동일 규칙) → 4. register session open/reuse → 5. draft order 생성 → 6. draft items 추가 (Medusa oneshot) → 7. 스냅샷 조회 → 8. `pp_cash_default` tender → 9. 스냅샷 재조회 → 10. pair_code 발급 + device_token 교환 → 11. `start_entry` → `submit_phone` → `continue_first_visit` → `confirm` → 12. 최종 스냅샷의 `receipt.earned` · `customer_flow.points_earned` 측정.

### 2-4. 단계별 값 (수정 전 · PICK=first · PHONE=0813804420000)
| 단계 | 값 |
| :-- | :-- |
| 로열티 설정 | `enabled=true` · `earn_rate_pct=1` · `earn_base=paid_non_credit` · `round_mode=floor` · `tax_mode=payment` |
| 선택 상품 | `Medusa Sweatshirt` · variant_01M8N1C59228ZTQ7X31AC0V7CX · prices=`10 EUR · 15 USD` (IDR 없음) |
| draft total | **10** (서버 fallback) |
| tender | HTTP 200 (`pp_cash_default` · received_amount=10) |
| tender 뒤 스냅샷 | `snapshot_state=paid` · `receipt.earned=0` |
| customer_flow 액션 | start_entry → entering · submit_phone → first_visit · continue_first_visit → confirming · confirm → confirmed |
| confirm 응답 | 200 · `customer_flow.points_earned=null` |
| **최종 receipt.earned** | **0** |
| order.metadata.loyalty_earn | `{applied:true, earned:0, amount:0, credited:0, new_balance:500}` (금액 0 이지만 applied 플래그는 기록) |
| 판정 | **FAIL · 적립 0** (CI 와 동일 증상) |

### 2-5. 단계별 값 (수정 후 · PICK=first · PHONE=0813804420000)
seed-rehearsal.sh 가 Europe + Medusa 데모 상품 4종을 삭제한 뒤:
| 단계 | 값 |
| :-- | :-- |
| regions | Indonesia (idr) **단독** |
| 선택 상품 | `Chocolate Cake (Whole)` · variant_01M8N1C86HX1EXA23MCAKSJ1BJ · prices=`500000 IDR` |
| draft total | 500,000 |
| tender | HTTP 200 |
| tender 뒤 스냅샷 | `snapshot_state=paid` · `receipt.earned=0` (markSnapshotPaid 는 earn 전에 0 기록 · M0-1129-J preserve-rule 로 confirm 후 보존) |
| confirm 응답 | 200 · `customer_flow.points_earned=5000` |
| **최종 receipt.earned** | **5000** (= floor(500000 · 1 / 100)) |
| order.metadata.loyalty_earn | `{applied:true, earned:5000, credited:5000, new_balance:5000}` |
| 판정 | **PASS · 적립 발생** |

Case 1c 동치 (EXISTING_PHONE=0813804420001) 도 동일 값: `receipt.earned=5000` · `new_balance=10000` (앞서 신규 손님 5000 누적). 로그 파일 로컬 보존: `/tmp/m0-1130-k-first.log` (전) · `/tmp/m0-1130-k-after-fix.log` (후).

## 3. 어서션 (earned > 0 확인 스크립트)

재현 스크립트 자체에 어서션 포함 (verdict 블록) :

```js
const earned = Number(sC?.receipt?.earned ?? 0);
console.log("\n=== VERDICT ===");
console.log("earned =", earned);
console.log(earned > 0 ? "PASS · 적립 발생" : "FAIL · 적립 0");
process.exit(earned > 0 ? 0 : 1);
```
(원본은 process.exit 생략 · CI 어서션은 e2e 쪽 `expect(earnedAmount).toContainText(/\+Rp\s*[\d,.]+/)` 가 그대로 적립 > 0 을 강제함 · 수정 후 Chocolate Cake 가 "+Rp 5.000" 을 렌더 → 통과.)

## 4. 수정 범위
단일 파일 · 단일 커밋.
- `scripts/seed-rehearsal.sh` — 상단 주석 보강 (§5) + `seed_cleanup_demo_data()` 신설 + 실행 블록 선두에 호출 추가 (57 라인 증).
- 보존 (건드리지 않음): `e2e/**` 스펙 · 제품 코드 (apps/commerce-core/src/**) · seed-soopsok.ts · docs/testing/rehearse.md.

commit 2775f23 (push 완료 · origin/feat/M2-1130-G-rehearse) — 하단 메시지.

## 5. 왜 "제품 결함" 이 아닌가 (근거)

1. earn 경로 자체는 unit·integration 테스트가 이미 커버 (orchestrator.unit.spec.ts [case A], link-earn.spec.ts) · 모두 통과.
2. 수정 후 동일 코드 경로가 earned=5000 을 반환 — 즉 로직은 올바르고 earnBase 입력이 10 이라 결과가 0 이었다.
3. 운영 DB 에는 `initial-data-seed.ts` 를 안 돌리거나, 돌려도 Indonesia region/IDR 상품이 함께 등록돼 선택 대상이 아니므로 동일 증상이 재현되지 않는다 (Kyu Chocolate Cake 등 실상품만 사용). 영향 범위 = 테스트 DB 리허설.
4. floor 반올림은 계약 규칙 (loyalty-points.md §1.2 · earn_base 10 미만 → 0 이 정답). 데모 상품 가격을 올리는 것으로도 고칠 수 있지만 "운영 유사 시드 = Soopsok(IDR)" 원칙을 지키기 위해 demo 를 지우는 쪽이 맞다.

## 6. 보존 체크

- 운영 DB · 운영 적립률 설정: 접근 없음 (전부 `test_meros_m0_1130_k` 로컬 DB · 포트 9100).
- iMac 러너 dispatch: 하지 않음 (M3 사용 중 · 오케가 이어서 돌림).
- 러너 재시작: 하지 않음.
- `~/projects/agilo-fork-test` · `~/projects/kyu-display` · 포트 8081/8082: 사용하지 않음.
- `~/projects/storeport` 는 **읽기 전용** (코드 조회 · node_modules 심링크 소스). 변경·커밋 없음. 세션 종료 시 심링크 전부 제거됨 (worktree remove).
- `/loop` · 예약 깨우기 · `gh run watch` · 느낌표 메시지: 사용하지 않음.

## 7. 커밋 메시지 (push 결과)

```
commit 2775f23 (HEAD -> feat/M2-1130-G-rehearse, origin/feat/M2-1130-G-rehearse)

fix(rehearse): M0-1130-K — Medusa 데모 데이터 정리로 earned-amount 복구

CI run 46328802395 (Case 1·1c FAILED) 뿌리.
(…본문: 흐름 · 로컬 재현 · 전/후 값 · 범위 한정)

81979b8..2775f23  feat/M2-1130-G-rehearse -> feat/M2-1130-G-rehearse
```

## 8. 기술 선택지 메모 (PR 본문용)

- (A) 본 선택 — Europe region + "Medusa …" 상품 네 종을 seed 단계에서 삭제: 운영 유사 시드(Soopsok IDR) 를 유지하면서 e2e 가 뽑는 "첫 항목" 을 자동 교정. 1 파일 · 커밋 1 개.
- (B) Medusa 데모 상품에 IDR 가격을 덧붙이기: price list 가 복잡해지고 `initial-data-seed` 가 다시 돌면 (예: migration 재실행) 가격이 reset 되는 리스크.
- (C) e2e 스펙이 `products[0]` 대신 실제 IDR 상품을 locator 로 찾도록 수정: 과제 범위 밖 (e2e/** 수정 금지) · 다른 리허설 시나리오로도 번지는 영향.
- 채택 = (A). 이유 = 범위 최소 · 운영 유사 시드 원칙 유지 · 멱등 (fresh DB/반복 호출 모두 안전).

## 9. 운영 노출 여부

없음. `initial-data-seed.ts` 는 `db:migrate` 의 "Seeding product data" 블록에서 자동 실행되지만, 이 is 가 실행되는 것은 fresh test DB 뿐 · 운영 DB 는 이미 상품/region 이 Soopsok 로 세팅돼 "이미 있음" 분기 (seed-soopsok.ts:31 의 `listRegions({currency_code:"idr"})` existing 체크) 를 타고 재seed 가 일어나지 않는다. 운영에는 Europe region 자체가 없으므로 영향 없음 (확인 안 함 · 운영 접근 금지 · 로직 추론).

## 10. 열린 꼬리

- 운영 DB 쪽에 과거 `initial-data-seed` 가 한 번이라도 돌아 EUR region 이 잔존할 가능성은 이번 세션 범위 밖 — 운영 접근 금지라 확인 불가. 열린 질문으로만 남긴다 (실제 상품에는 IDR 가격이 걸려 있어 결제 경로에는 영향 없음 예상).
- `scripts/start-test-env.sh` 는 db:migrate 호출 뒤 seed-soopsok → user:create → seed-rehearsal 순서. 데모 데이터 cleanup 은 "develop 뒤" 레이어(HTTP) 에만 걸려 있으므로, start-test-env 를 쓰지 않는 경로 (예: 개발자가 수동 db:migrate 만 돌리고 seed-rehearsal 을 안 돌리는 경우) 에서는 Europe region 이 그대로 남는다. 리허설용 시드 전용이라 범위 밖.
