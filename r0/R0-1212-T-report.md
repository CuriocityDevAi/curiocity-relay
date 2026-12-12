R0-1212-T · relay #260 사후 리뷰 · 고칠 것 6건

**실제 모델: Claude Sonnet 5.5 (`claude-sonnet-5-5`). 일감의 `모델: fable` 은 적용되지 않았다.**

## 쉬운 말 결론
1. 이 일감은 Fable 시험이 **되지 않았다**. 러너가 `fable` 이라는 이름을 몰라 조용히 Sonnet 으로 돌렸다. Fable 을 시험하려면 러너를 고치고 다시 발부해야 한다.
2. "전화번호 없으면 적립 없음"을 적은 핵심 부분은 대체로 코드와 맞지만 6곳을 고쳐야 한다. 가장 큰 것은 명세가 Kyu 결정보다 넓게 인정되는 길(재검사 없음)을 결정과 다르다고 표시하지 않은 것이다.
3. 코드 쪽에서 따로 확인할 것 2가지를 찾았다(번호 재검사 없음 · 취소/환불 주문에 번호를 나중에 붙이는 경우). 읽어서 판단한 것이고 돌려 보지는 않았다.

## ② 러너 모델 확인
- 증거: 착수 커밋 relay `2e38275dd` 의 note 가 `model=sonnet · source=hub-def`.
- 원인: `scripts/lib/parse-model-line.mjs:1` 의 `KNOWN_MODELS = opus · sonnet · haiku` 에 `fable` 이 없다. `resolveItemModel`(`scripts/hub-runner-v8.11.mjs:1796-1799`)이 허브 기본값으로 내려간다. 경고는 `console.error` 한 줄뿐이고 착수 기록에는 남지 않는다.
- 재현: 이 일감의 queue 파일을 `parseModelLine` 에 넣으면 `알 수 없는 모델 값 "fable" · 기본값 사용` 이 찍히고 `null` 이 나온다.
- 확인된 것: 러너가 착수해 끝까지 도는 것은 Sonnet 기준이다. **Fable 로 도는지는 미검증.**
- 제안: `KNOWN_MODELS` 에 `fable` 추가, 모르는 값이면 착수 note 에도 표시(또는 착수 거절). 이번에는 코드를 고치지 않았다.

## ① 고칠 것 (storeport `c1f8413` 대조)
코드 경로는 `apps/commerce-core/src/` 기준.

| 명세 절 | 지금 문장 | 코드가 말하는 사실(파일:줄) | 고칠 문장 |
|---|---|---|---|
| 1. 요약표 · §1.2 | "적립 trigger = paid ∧ confirmed. 어느 한쪽이라도 아니면 적립 없음." | 주문 스냅샷이나 흐름 상태가 없으면 확인 없이 적립한다(`subscribers/loyalty-earn-on-paid.ts:157-170`). §1.4 와도 서로 어긋난다 | "paid 이고, 손님 흐름 상태가 있으면 confirmed 일 때만. 상태가 없으면 확인 없이 적립(§1.4)." |
| 2. §1.4 정의 1 · 알려진 한계 | "이 값은 다시 검사하지 않는다" · "해외 번호 손님은 적립되지 않는다" | 사실이다(`lib/loyalty/earn.ts:118`). 그러나 고객 metadata 는 번호 검증 없이 쓸 수 있는 API 가 있어, 결정보다 넓게 인정된다(아래 "번호 값의 출처") | "주의: 결정 ⑤ 보다 넓다. `phone_e164` 에 값이 있으면 해외 · 유선 · 형식 오류여도 '있음'. 해외 번호 미적립은 `phone` 칸으로만 판정할 때에 한한다." |
| 3. §1.4 결정 인용 | 질문 + "A" 만 인용 | 결정 원장의 ⑤ 행: "번호 있음 = 인도네시아 휴대폰으로 정규화되는 번호(08… · 62 8…). 이메일만 · 해외 · 유선 · 앞 0 없는 번호는 번호 없음". 명세에는 이 문구가 원문대로 없다(예시 표와 정규화 규칙으로 흩어져 있다) | 인용 블록에 위 문구를 그대로 추가 |
| 4. §1.4 나중 연결 | "아래를 모두 만족할 때만" (조건 5개) | 연결 함수는 취소(void) · 환불 여부를 보지 않는다(`lib/link-customer-order.ts:223-330`). void 는 `metadata.void` 를 더할 뿐 `receipt_no` 를 남긴다 | "주의: 취소 · 환불 여부는 서버가 검사하지 않는다(POS 화면은 취소 주문에서만 버튼을 숨긴다)." |
| 5. §1.3 · §2.3 · §3.3 (#260 이전 문장) | `modules/customer_flow/*` · `modules/loyalty/` | 두 경로 모두 없다. 실제는 `lib/customer-flow/orchestrator.ts` · `lib/loyalty/earn.ts` · `lib/loyalty/recover.ts` | 실제 경로로 교체 |
| 6. §3.3 · §6 (#260 이전 문장) | "M0-1126-P 진행 중" | A 회수 + B 적립이 main 에 구현돼 있다(`lib/link-customer-order.ts:382-501`). §6 의 실기 여부는 확인 못 함 | "구현됨(M0-1126-P) · 실기 여부 별도 확인" |

## [REQ] 별 결과
1. **정의 · 예시 7건**: 정규화 설명은 `lib/phone-id.ts:25-73` 과 줄 단위로 일치. 예시 입력 7개를 `normalizePhone` 에 직접 넣어 7/7 일치. 적립액(+320/0) 열은 다시 재지 않았다.
2. **적용 경로**: `earnForOrder` 호출부는 2곳(`loyalty-earn-on-paid.ts:172` · `link-customer-order.ts:532`). 빠진 진입점 없음. 손님 화면 확인과 link-phone 라우트는 `linkCustomerToOrder` 를 거친다. Admin mark-as-paid 는 Medusa 2.17.2 의 `capturePaymentWorkflow` 를 거쳐 `payment.captured` 를 낸다(패키지 코드 확인).
3. **나중 연결 조건**: 1~5 는 코드와 일치. 빠진 점은 표 4.
4. **Kyu 결정과 대조**: 표 2(더 넓음) · 표 3(문구 누락). 더 좁게 적은 곳은 찾지 못했다.
5. **결정 대기 1건**: 설명이 현행과 맞다. POS 손님 조회(`app/customer-lookup.tsx`)로 결제 전에 붙이면 흐름 상태가 비어 있어 적립된다. 손님 화면으로 보내는 `link_phone` 은 상태가 `confirming` 이 되어 확인 전에는 적립되지 않는다(`lib/customer-flow/transitions.ts` `link_phone`).
6. **`파일:줄` 표본 14개**: 모두 해당 줄을 가리킨다. `earn.ts:113-117` · `118` · `119` · `197-208` · `260-272`, `phone-id.ts:30-38` · `46-56` · `58-67`, `loyalty-earn-on-paid.ts:172-175`, `link-customer-order.ts:195-203` · `511-535`, `tenders/route.ts:1774-1780`, `xendit/route.ts:805-817`, `lifecycle.ts:514-532`.

## 번호 값의 출처 (`metadata.phone_e164`)
- 정규화한 값을 쓰는 곳: `lib/link-customer-order.ts:107`, `workflows/customer-identity/steps/upsert-customer.ts:103`.
- 검증 없이 쓸 수 있는 곳: Medusa 2.17.2 기본 고객 생성 · 수정 API 가 임의 metadata 를 받고, 이 리포의 middlewares 에는 이를 거르는 설정이 없다.
- 판정: 형식 검사 없이 "번호 있음"이 되는 구멍이 코드상 있다. 실제 요청으로 재현하지는 않았다. relay 가 공개 저장소라 악용 절차는 적지 않는다. 고칠 때는 이 값을 번호 조회 · 손님 매칭의 근거로 쓰는 곳도 함께 점검하는 것을 권한다.

## storeport #553 이 머지되면 달라지는 문장 (열림 · 고칠 것 수에 미포함)
- §1.4 조건 2 "`receipt_no` 가 없으면 적립하지 않는다 … Admin · 온라인 주문에는 없어서 적립되지 않는다": 완료 판정이 영수증 행 · 결제 금액까지 보므로 **틀려진다**.
- 조건 4(연결 가능 시간)와 늦은 연결 판정이 그런 주문에도 적용된다.
- "이미 적립된 주문은 다시 적립하지 않는다"(`earn_skipped_reason`) 조건이 새로 생긴다.
- `link-customer-order.ts` · `earn.ts` · `tenders` · `xendit` 의 `파일:줄` 이 밀린다.

## 실행 기록
- `git fetch` (storeport · relay) 종료 0 · storeport `origin/main` = `c1f8413` · POS fork 확인 기준 `84e3a7e`.
- 정규화 확인: `node --experimental-strip-types run.mts` (Node v26.15.0) → `cases 7 mismatch 0`, 종료 0. 스크립트 = `/private/tmp/claude-501/s/627299443510/scratchpad/phone/run.mts` (임시 폴더 · 리포에 넣지 않음).
- PR 코멘트 1개: https://github.com/CuriocityDevAi/curiocity-relay/pull/260#issuecomment-7653305360
- 코드 · 명세 수정 없음 · 커밋/PR 없음 · 시험 서버 · DB 사용 안 함.

## 미검증
- Fable 모델로의 러너 실행.
- metadata 로 번호 검사를 건너뛰는 요청의 실제 재현.
- 취소 · 환불 주문에 번호를 나중에 연결했을 때 실제로 적립되는지(읽기 판정).
- 온라인 카트 complete → capture 가 실제로 `payment.captured` 를 내는지.
- 예시 표의 적립액, §6 의 실기 상태, §1.3 의 손님 화면 `파일:줄`, §2 · §4 · §5 · §8 의 내용.
- 저장소의 기존 테스트 실행(읽기 리뷰라 돌리지 않았다).

## 이연 순증감
**+9** (새로 미룬 것 9 = 명세 6 · 러너 모델 이름 1 · 코드 확인 2 / 이번에 끝낸 미룬 것 0)
