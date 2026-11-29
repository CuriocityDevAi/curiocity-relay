운영으로 나간 요청: 없음(가) · 프록시 누락 페이지 0곳 · 가드 추가 X · 미실행

# M3-1130-J — POS checkout-snapshot 운영 송출 의혹 (3차 리허설 P5) 사실 확인

- 작업자: m3 hub runner (opus)
- 조사 시각: 2026-11-30T06:01Z ~ 2026-11-30T06:20Z
- fork#321 브랜치: `test/M3-1130-D-rehearsal` · HEAD `7407e06` (리허설 commit · origin/master 212abae 머지분)
- worktree: `/private/tmp/fork-M3-1130-J` (detached, 리뷰 전용)
- 참고 run: `46317840741` (3차 리허설 · 아이맥 러너 · P5 발견 run)

## 판정 요약

**(가) 전부 재라우팅됨 — 운영 서버 (`api.meros.id`) 로 실제 네트워크 요청이 나간 증거 없음.**

- `page.on("request", ...)` 가 `page.route(...)` 핸들러보다 **앞에** 발화한다. S08 가 캡처한 URL `https://api.meros.id/admin/pos/orders/.../checkout-snapshot` 은 **재라우팅 전** 원본 URL 이고, 실제 네트워크 호출은 `installApiProxy` (`e2e/cd-pos/helpers/url-proxy.ts:14-28`) 가 `route.fetch({url: forward})` 로 로컬 `http://127.0.0.1:9000` 으로 돌려 보냈다.
- 리허설 러너의 commerce-core 로그에서 S08 테스트의 주문 ID (`order_01M8MQ3SBGGT9Z8TGQ2KCWEAVH`) 에 해당하는 checkout-snapshot POST 3건과 `__temp__` 2건이 **모두 로컬** 에서 수신·응답 됐음을 교차 확인(아래 §2).
- 리허설 18 테스트 전원이 `setupRehearsal` 을 통해 `installApiProxy(posPage)` 를 거친다(§1 표). 프록시 누락 페이지 0곳.
- 따라서 **P5 는 "로그 표기 문제" 로 정정** — "운영 URL 로 요청이 나갔다" 가 아니라 "재라우팅 전 URL 을 request 이벤트가 그대로 기록한 것".

## 1. 리허설 POS 페이지 생성 지점 · 프록시 O/X (REQ 1)

### 1-1. fixture — 두 브라우저 픽스처는 공통

`e2e/cd-pos/fixtures/two-browser.ts:19-44` — `posContext = browser.newContext({baseURL: POS_URL()})` (line 20-27) · `posPage = posContext.newPage()` (line 36-39). fixture 수준에선 프록시를 걸지 않고, 각 테스트의 `setupRehearsal` 호출 시점에 `posPage` 에 proxy 를 건다.

### 1-2. 리허설 — 테스트 18건 전부 setupRehearsal 통과 (18/18 · 프록시 ✓)

`e2e/rehearsal/helpers/setup.ts:24` — `await installApiProxy(posPage);` (모든 시나리오 공통 진입점)

| # | 스펙 (test 이름) | test 라인 | setupRehearsal 라인 | 프록시 |
|---|---|---|---|---|
| 1 | basic/basic-store-day.spec.ts · "최소 생존 경로" | 16 | 19 | ✓ |
| 2 | scenarios/01-cash-basic.spec.ts · "Cash 결제 → 번호 OK → Yes → 적립…" | 26 | 30 | ✓ |
| 3 | scenarios/02-qris-prepayment-yes.spec.ts · "확정 전 번호·Yes → QR 승인 → +Rp > 0…" | 18 | 19 | ✓ |
| 4 | scenarios/03-qris-prepayment-ok-only.spec.ts · "Yes 를 QR 승인 뒤로 미루어도 적립 정상" | 17 | 18 | ✓ |
| 5 | scenarios/04-qris-select-enables-keypad.spec.ts · "QRIS 탭 → qris-enter-phone-button → keypad" | 15 | 19 | ✓ |
| 6 | scenarios/05-ask-phone-resume-digits.spec.ts · "입력 중단 → 재진입 시 숫자 보존" | 15 | 19 | ✓ |
| 7 | scenarios/06-chip-typing-dots-mask.spec.ts · "점 애니메이션 상태 전환" | 18 | 19 | ✓ |
| 8 | scenarios/07-success-order-pos-first.spec.ts · "payment-success → left-receipt-mini 순서" | 16 | 17 | ✓ |
| 9 | scenarios/08-order-number-match.spec.ts · "left-receipt-mini 머리 == payment-success #N" | 21 | 22 | ✓ |
| 10 | scenarios/09-occupancy-next-cart-ok-payment-lock.spec.ts · "입력 중 cart-pay 활성 · checkout-pay-cash 잠김" | 15 | 19 | ✓ |
| 11 | scenarios/10-no-text-node-across-screens.spec.ts · "Payment successful 까지 콘솔/textNode 0" | 15 | 16 | ✓ |
| 12 | scenarios/11-viewport-matrix.spec.ts · "CD 1050x1370 · 키패드 3열" | 29 | 30 | ✓ |
| 13 | scenarios/11-viewport-matrix.spec.ts · "CD cd-narrow-520" | 29 | 30 | ✓ |
| 14 | scenarios/11-viewport-matrix.spec.ts · "CD 1366x1024" | 29 | 30 | ✓ |
| 15 | scenarios/11-viewport-matrix.spec.ts · "POS 390x844" | 45 | 46 | ✓ |
| 16 | scenarios/11-viewport-matrix.spec.ts · "POS 820x1180" | 45 | 46 | ✓ |
| 17 | scenarios/11-viewport-matrix.spec.ts · "POS 1050x1370" | 45 | 46 | ✓ |
| 18 | scenarios/12-clean-slate-twice-green.spec.ts · "설치 뒤 main-screen 복귀" | 11 | 15 | ✓ |

- **누락 페이지: 0곳.**
- 11 번 CD 전용 테스트(12·13·14)에서도 `setupRehearsal(posPage, cdPage)` 를 호출하므로 사용 안 하는 `posPage` 에도 proxy 가 걸린다(과도하지만 누락은 아님).

### 1-3. 기존 e2e/cd-pos/** (수정 금지 · 표만)

각 spec 은 `beforeEach` 안에서 `installApiProxy(posPage)` 를 호출.

| # | 파일 | test 개수 | 프록시 호출 지점 | 프록시 |
|---|---|---|---|---|
| 1 | `e2e/cd-pos/case1.spec.ts` | 1 (line 59) | beforeEach line 36 | ✓ |
| 2 | `e2e/cd-pos/case1b.spec.ts` | 1 (line 47) | beforeEach line 30 | ✓ |
| 3 | `e2e/cd-pos/case1c-existing-customer.spec.ts` | 1 (line 49) | beforeEach line 54 | ✓ |
| 4 | `e2e/cd-pos/case1-mutation-skip-confirm.spec.ts` | 1 (line 33) | beforeEach line 38 | ✓ |
| 5 | `e2e/cd-pos/m3-1129-c-handover.spec.ts` | 1 (line 55) | beforeEach line 39 | ✓ |
| 6 | `e2e/cd-pos/sequential.spec.ts` | 4 (79·147·159·195) | 모듈 beforeEach line 34 | ✓ |

- **누락 페이지: 0곳.**

## 2. commerce-core 로그 · S08 요청 수신 교차 확인 (REQ 2)

**근거 아티팩트:** `gh run download 46317840741 --name e2e-cd-pos-46317840741` → `/tmp/m3-1130-j-run/tmp/e2e-cd-pos/commerce-core.log`

### 2-1. S08 가 캡처한 요청 5건

run log 인용 (run 46317840741 · 2026-11-29T22:34:30.876Z):

> `[M3-1130-I S08] checkout-snapshot requests: ["POST https://api.meros.id/admin/pos/orders/__temp__/checkout-snapshot","POST https://api.meros.id/admin/pos/orders/__temp__/checkout-snapshot","POST https://api.meros.id/admin/pos/orders/order_01M8MQ3SBGGT9Z8TGQ2KCWEAVH/checkout-snapshot","POST https://api.meros.id/admin/pos/orders/order_01M8MQ3SBGGT9Z8TGQ2KCWEAVH/checkout-snapshot","POST https://api.meros.id/admin/pos/orders/order_01M8MQ3SBGGT9Z8TGQ2KCWEAVH/checkout-snapshot"]`

- `__temp__` 2건 + `order_01M8MQ3SBGGT9Z8TGQ2KCWEAVH` 3건 = **총 5건**.

### 2-2. 로컬 commerce-core 가 수신한 요청 (해당 주문 ID 로 필터)

`grep "order_01M8MQ3SBGGT9Z8TGQ2KCWEAVH" commerce-core.log` 발췌 (Referer 는 로컬 POS `:4321` 로 찍힘 — 운영 아님):

```
http:    POST /admin/pos/orders/order_01M8MQ3SBGGT9Z8TGQ2KCWEAVH/checkout-snapshot ← http://127.0.0.1:4321/ (200) - 128.082 ms
http:    POST /admin/pos/orders/order_01M8MQ3SBGGT9Z8TGQ2KCWEAVH/checkout-snapshot ← http://127.0.0.1:4321/ (200) - 62.074 ms
http:    POST /admin/pos/orders/order_01M8MQ3SBGGT9Z8TGQ2KCWEAVH/checkout-snapshot ← http://127.0.0.1:4321/ (200) - 41.785 ms
```

- 3건 전부 로컬에서 수신·200 응답.

__temp__ 쪽도 로그에 ↓ 로 수신됨 (전체 로그 다른 테스트와 섞여 __temp__ 는 다수 매칭, S08 쪽 시각에 매칭되는 2건 존재):

```
http:    POST /admin/pos/orders/__temp__/checkout-snapshot ← http://127.0.0.1:4321/ (404) - 17.099 ms
http:    POST /admin/pos/orders/__temp__/checkout-snapshot ← http://127.0.0.1:4321/ (404) - 10.504 ms
...
```

### 2-3. 매칭 결과

- S08 캡처 5건 (__temp__×2 + order×3) ↔ 로컬 수신 5건 (__temp__×2 404 + order×3 200) **시간·개수·경로 1:1 일치**.
- Referer 가 `http://127.0.0.1:4321/` → **POS 는 로컬 POS 번들에서 호출 중** (운영 POS 번들 아님).
- 운영 서버 (`api.meros.id`) 에 직접 접근하지 않았음 — 교차 확인은 로컬 commerce-core 로그만으로 충분.

### 2-4. 재라우팅 메커니즘 소스 (판정 근거)

`e2e/cd-pos/helpers/url-proxy.ts:14-28`:

```ts
export async function installApiProxy(page: Page) {
  const target = MEDUSA_URL().replace(/\/+$/, "");
  await page.route(`${PROD_BASE}/**`, async (route) => {        // PROD_BASE = "https://api.meros.id"
    const req = route.request();
    const url = new URL(req.url());
    const forward = `${target}${url.pathname}${url.search}`;    // target = "http://127.0.0.1:9000"
    try {
      const response = await route.fetch({ url: forward });     // 로컬로 fetch
      await route.fulfill({ response });                        // 응답을 그대로 반환
    } catch (err) {
      await route.abort();
      throw err;
    }
  });
}
```

- `route.fetch({url: forward})` 가 실제 네트워크 호출이고, 호출 대상은 `target = E2E_MEDUSA_URL || http://127.0.0.1:9000`.
- `page.on("request", ...)` 는 **route 가 호출 되기 전** 에 발화 → 거기서 보는 url 은 원본 `https://api.meros.id/...`.
- 결론: S08 의 `console.log` 는 재라우팅 **전** URL 이고, 실제 네트워크 송신은 **로컬**.

## 3. 판정 (REQ 3)

**→ (가) 전부 재라우팅됨. 안전 문제 없음. P5 는 "로그 표기 문제" 로 정정.**

**P5 정정안:** `[M3-1130-I S08] checkout-snapshot requests: [...]` 로그는 `request` 이벤트 기반(재라우팅 전 URL)이라 운영 주소가 리터럴로 찍힌다. 다만 실제 트래픽은 `page.route` 가 가로채 `E2E_MEDUSA_URL` 로 전송된다. "운영 서버 호출" 결론은 번복돼야 하고, S08 의 `receipt-queue-num` 미노출은 **다른 원인**(로컬 commerce-core 가 `pos_order_num` 을 반환하지 않는 미머지 — M0-1130-H) 에서 찾아야 한다.

## 4. 재실행 (REQ 4) — 미실행

판정이 (가) 이므로 가드 추가/프록시 보강/재실행 모두 필요하지 않음 → **재실행 미실행**. run 링크 없음.

## 5. 참고용 정정 — 3차 리포트 P4·P2 (REQ 5)

판정이 (가) 이면 REQ 5 의 수정은 "4번 재실행에 포함" 조건이므로 **파일 수정 없음**. 사실 확인만 기록:

### 5-1. P4 — `data-chip-animation` 속성은 실제 소스에 없음

- `components/customer-display/CustomerPhoneStatus.tsx` 전체 (fork#321 HEAD `7407e06` 기준) 에 `data-chip-animation` 문자열 **0 건**.
- 실제 점 애니메이션 DOM 구조 (`Dots` 서브컴포넌트 · line 467-498):
  - 컨테이너 `testID="cd-phone-status-dots"` (line 488) — `View` 로 렌더링되고 `Animated.loop` 가 돌 때만 세 점 애니메이션이 재생됨.
  - 개별 점 `testID="cd-phone-status-dot-${i}"` (line 492).
- `Dots` 가 렌더되는 상태: `entering`/`first_visit` + `isTypingNow === true` (line 320) · 레거시 `v1.3 typing` + `isTypingV1 === true` (line 172).
- 즉 "애니메이션 on/off" 를 테스트에서 보려면 `cd-phone-status-dots` 요소의 **존재/부재** 로 판정해야 한다 (이미 `e2e/flows/M1-1130-C-typing-dots.spec.ts:79·85·89·94` 가 이렇게 쓴다).

**S06 에 맞춰 넣을 예시 assertion (이 리포트는 수정 금지로 적용 X):**
```ts
// 입력 중: dots 존재
await expect(posPage.getByTestId("cd-phone-status-dots")).toBeVisible({ timeout: T.visible });
// 3s 후 소거
await posPage.waitForTimeout(3800);
await expect(posPage.getByTestId("cd-phone-status-dots")).toHaveCount(0, { timeout: 2000 });
// 다시 누르면 재등장
await cdPage.getByTestId("key-8").click();
await posPage.waitForTimeout(1600);
await expect(posPage.getByTestId("cd-phone-status-dots")).toBeVisible({ timeout: T.visible });
```

### 5-2. P2 — QRIS 탭 재선택 가정 재확인

- `e2e/rehearsal/helpers/pos-steps.ts:46-50` `pickQrisAndGenerate` 는 `checkout-pay-qris` 를 `toBeVisible` 확인 후 **다시** 클릭한다.
- 3차 리허설 로그에 따르면 "QRIS 탭 선택 즉시 Enter phone 활성(fork#318)" 이후 체크아웃 폼이 전이되어 `checkout-pay-qris` 가 hidden (DOM 유지 · 비가시) 상태가 됨 → 재클릭 실패.
- 수정 방향(미적용): "QRIS 가 이미 선택된 상태라면 재클릭 건너뛰고 `qris-generate` 로 직접 가기". 또는 `pickQrisAndGenerate` 를 두 단계로 분리(① 번호 전 선택 단계 ② 번호 확정 후 generate 단계).
- 이 조정도 (가) 판정 하에 파일 수정 범위 밖 → 참고만 기록.

## 6. 관찰만 — POS 칩 aria-label 에 원문 중간 4자리 노출 여부 (REQ 6)

**사실: entering/first_visit 상태에서 aria-label 이 원문 전체 번호를 그대로 담는다.** 반면 화면 표시 텍스트는 `maskPhonePartial` 로 가운데 4자리를 `*` 로 치환.

- `components/customer-display/CustomerPhoneStatus.tsx:314` (V1.4 customer_flow 경로, entering/first_visit 분기):
  ```ts
  accessibilityLabel={maskedDisplay ? `typing ${partial}` : 'Waiting for customer'}
  ```
  - `partial = flow.phone ?? ''` (line 304) — 서버 snapshot 의 `flow.phone` 그대로. e.g. `081234567` 이면 `aria-label="typing 081234567"`.
  - 반면 표시 텍스트 (line 310 `entryLabel` → line 318 `<Text>`) 는 `maskPhonePartial(partial)` 이라 가운데 4자리 마스크.
- `CustomerPhoneStatus.tsx:368` (confirmed 분기):
  ```ts
  accessibilityLabel={`Customer confirmed${phone ? `: ${phone}` : ''}${earned != null ? ` earned ${earned}` : ''}`}
  ```
  - `phone = flow.phone_masked ?? flow.phone ?? ''` (line 356) — `phone_masked` 가 있으면 마스킹, 없으면 **원문** 노출.
- `CustomerPhoneStatus.tsx:180` (v1.3 폴백 done 경로):
  ```ts
  accessibilityLabel={`Phone saved${status.phone ? `: ${status.phone}` : ''}`}
  ```
  - `status.phone` 이 masked 가 아니면 원문 노출 가능.
- `CustomerPhoneStatus.tsx:346` (confirming 분기) 와 `line 168` (v1.3 typing) 는 masked 사용 — 안전.

관찰만, 수정은 범위 밖. (M1-1129-M "가운데 4자리 마스킹" 의 접근성 라벨 쪽은 미반영 상태로 보임 — 소스 재점검 권장.)

## 7. 상시 조항 ⓒ 요약

- 운영 서버 접근 없음(로컬 commerce-core 로그만 참조).
- fork#321 `e2e/rehearsal/**` · 리허설 playwright 설정 · 그 외 어떤 파일도 **수정 없음**(판정 가, 지시: 수정은 (나)만).
- 커밋 · PR 없음(머지 금지 · 수정 없음).
- /loop · 예약 깨우기 없음.
- 러너 폴더 (`~/projects/curiocity-relay`) · storeport · 운영 DB 접근 없음.
- worktree: `/private/tmp/fork-M3-1130-J` (detached · 제거 안전) — 리뷰 후 `git worktree remove` 로 정리 가능.
