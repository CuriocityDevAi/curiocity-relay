# 설계심에서 Xendit 웹훅 "실제처럼" 받기 + 앱 등록 때 웹훅 선언 필수 (M3-1203-I · 코드 0)

- 날짜: 2026-12-03 (WIB)
- 모델: opus · bg · relay `docs/sim-webhook` 브랜치 PR (main 직접 push 금지)
- 원장 대사:
  - `ledger/reqs.jsonl` **R055** (Kyu 12-03 14:44 원문): "이런것처럼 실제와 설계심내에서 앱이 다르면 안되. 이번처럼 웹훅이 들어갈경우, 이런 케이스가 발생할수있으므로, 앞으로 신규 어플리케이션을 설계심에 넣을때는 처음에 웹훅 여부를 판단해서, 대응책을 마련하게 하자." · priority P1 · state 결과
  - **R046** (split + QRIS 환불 · P2) · **R047** (`/refund-retry` QRIS A안 · P2) — 실 왕복: `storeport/apps/commerce-core/src/api/hooks/payment/xendit/route.ts` `handleRefundWebhook` (:947~1120) 가 `order.metadata.returns[*].xendit.{refund_id,status}` 를 `SUCCEEDED`/`FAILED` 로 전환. R047 UI 분기 조건 `xendit_refund_status==='FAILED'` → "남은 금액 다시 환불".
  - `plans/sim-platform-v1-20261203.md` — 매니페스트 스키마 v0.6 · P-6 등록 단계 차단 (`sim-schema-check` 이 겹침 ID/라벨 거부 · enforce 모드)
  - Xendit 웹훅 목적지 = `https://api.meros.id/hooks/payment/xendit` (테스트 계정 · Railway 개발 서버)
- 지위: R055 를 받아내는 **플랫폼 규칙 1장** + **MEROS Xendit 적용 라운드 묶음 W-1~W-7**. 헌장과 어긋나면 헌장이 이긴다. `plans/sim-platform-v1-20261203.md` §2.2 공통-스키마 원칙("앱 무관 칸만 공통") 을 그대로 따른다.
- 전제: 본 라운드는 **계획서 1장**. 코드 0. Xendit 설정 변경 0 (조사만).

---

## 0. 요약 한 줄

**현황**: storeport 가 받는 외부 웹훅 = **Xendit 1종 2 라우트 (payment · refund)** 가 `POST /hooks/payment/xendit` 단일 경로 (`route.ts:70~805` + refund 분기 `:947~1120`). 서명 검증 = `x-callback-token` sha256 + timingSafeEqual (`lib/webhook.ts:100~117`). 토큰 = `pos_settings.xendit.encrypted_webhook_token`(매장) 또는 env `XENDIT_WEBHOOK_TOKEN`(폴백 — `creds.ts:146~156`). Xendit 테스트 계정 콜백 URL = Railway 개발 서버 1곳. **설계심 (Kyu Mac 로컬 127.0.0.1:8093) 에는 하나도 안 온다** → paid 캡처 ✕, 영수증 발행 ✕, 환불 상태 갱신 ✕, R046/R047 실기 불가.
**제안**: 오케의 "설계심만 폴링" 은 R055 거절 사유 그대로 — 실제와 설계심이 다른 흐름이 된다. 대신 (a) **Xendit 콜백 URL 을 fanout 지점으로 1회 바꾸고 · fanout 이 Railway + 설계심 두 곳으로 같은 webhook(body·header·x-callback-token) 그대로 전달** (b) 설계심 터널 공개 주소를 매니페스트에 선언 (c) 설계심 storeport 복사본이 Railway 와 **같은 `XENDIT_WEBHOOK_TOKEN`** 로 서명 검증. 결과: 설계심 storeport 코드 = Railway storeport 코드 **한 줄도 다르지 않음** (A4·R055 ✓).
**플랫폼 규칙**: 매니페스트 스키마에 **`external_callbacks`** 블록 신설. 선언 없거나 `sim_delivery.mode` 비면 `sim-schema-check` 가 등록 단계 차단 (P-6 enforce 와 같은 게이트). sample-toy·grownest-mock 은 `external_callbacks: []` 로 "없음" 명시.
**Kyu 질문 3개 §7**. 전부 권장안 적어 뒀고 아침 1분이면 답 가능.

---

## 1. [REQ] 1 — 현황 표 (storeport main · 12-03 저녁)

### 1.1 storeport 가 받는 외부 웹훅 전부

| # | 경로 | 파일:줄 | 종류 | 처리 결과 | 설계심에 지금 오나? |
|---|---|---|---|---|---|
| 1 | `POST /hooks/payment/xendit` · event=`qr_code.payment`/`qr_payment` | `apps/commerce-core/src/api/hooks/payment/xendit/route.ts:70~805` | **QRIS paid** | token 검증 → 세션 직조회 (pg raw · `findSessionByXenditRefs`) → CAS claim → `capturePaymentWorkflow` → `createReceiptForOrder` → `convertDraftOrderWorkflow` → `markWebhookCompleted` · 멱등 가드 3중 (payment.captured_at · webhook_completed_at · CAS claim) · 금액 불일치 400 · 미설정 토큰 503 · 서명 불일치 401 · 모르는 세션 200 ignored · late-paid 는 `metadata.late_paid_alerts[]` append (자동 환불 금지) | **✗ 안 온다** — Xendit 콜백 URL = Railway 1곳. 설계심 포트 8093 은 공개 노출 ✕. |
| 2 | 상동 경로 · event=`payment.expired` / `invoice.expired` | 상동 `:278~324` | **expired/failed** | 이미 captured 면 상태 덮어쓰지 않음 · 아니면 `payment_session.data.xendit_status` 갱신 + `metadata.tenders[idx].status`를 `expired`/`failed` 로 patch (active count 에서 제외 → 재tender 가능) | **✗ 안 온다** |
| 3 | 상동 경로 · event=`refund.succeeded` / `refund.failed` | 상동 `handleRefundWebhook :947~1120` | **환불 웹훅** | `order.metadata.returns[*].xendit.refund_id` unique 로 1건 매칭 · `status` → `SUCCEEDED`/`FAILED` · `withOrderLock` 로 cash_fallback 과 직렬화 · 이미 cash 로 환불 끝났으면 `dup_refund_alerts[]` 경보만 (금전 자동 교정 금지 · M0-1105-BT) · R047 UI 분기 조건 (`r.status = 'qris_refund_failed'`) 여기서 심어짐 | **✗ 안 온다** |
| 4 | 그 외 외부 웹훅 | 없음 — `grep -rn` on `apps/commerce-core/src/api/hooks/` = `payment/xendit` 디렉토리 하나 | **없음** | n/a | n/a |
| 5 | 참고: `modules/notification_whatsapp_webhook/` | `index.ts:4` `service.ts:4` | 외부 **발신** (CareAgent 브릿지 publisher) | 수신 아님 — 본 계획 범위 밖 | 해당 없음 |

**서명·토큰 공통 해석** (설계심이 "실제처럼" 받으려면 지켜야 할 것):
- `x-callback-token` 헤더 1개 (sha256 해시 → timingSafeEqual · `webhook.ts:100~117`).
- 기대값 = `resolveXenditCreds` (`modules/payment_xendit/lib/creds.ts:118~156`) 가 (1) 매장별 pos_settings.xendit.encrypted_webhook_token (AES-256-GCM · COOKIE_SECRET 파생) → (2) env `XENDIT_WEBHOOK_TOKEN` 폴백 순으로 돌려줌. Xendit 테스트 계정이면 테스트용 토큰 1개.
- 토큰 미설정 시 503 반환 → Xendit 가 exponential backoff 로 재전송 (REQ6). 즉 "설계심 띄울 때 토큰이 아직 없어도" 503 로 자동 회복 — 데이터 유실 없음.

### 1.2 설계심에서 지금 깨지는 것 (R055 가 가리키는 "다름")

| 실 동작 (Railway storeport) | 설계심 storeport 복사본 (127.0.0.1:8093) | 원인 |
|---|---|---|
| QRIS 결제 → Xendit paid webhook → capture + 영수증 mint + draft→order | QRIS 결제 → **아무 일도 안 일어남** · 세션은 영원히 pending | webhook 이 Railway 로만 감 |
| QRIS expired → metadata.tenders[idx].status=expired | 영원히 pending · 재tender 불가 | 상동 |
| QRIS 환불 → Xendit refund.succeeded webhook → returns[].xendit.status=SUCCEEDED → UI 완료 뱃지 | 환불 영원히 PENDING · UI 미확정 · R046 실기 불가 | 상동 |
| QRIS 환불 실패 → refund.failed webhook → r.status=qris_refund_failed → "남은 금액 다시 환불" 버튼 | 상동 미도달 · R047 재시도 UI 가 안 뜸 | 상동 |

→ **R055 "앱 다르면 안 돼" 가 가리키는 구체 사건**. 설계심에서 Kyu 가 QRIS 눌러도 아무 일도 안 생기고, 영수증이 안 뜨고, 환불 flow 를 실기할 수 없다. 오케는 "설계심만 폴링" 으로 봉합하려 했지만, 그러면 설계심 코드는 "paid/expired 를 폴로 알아낸다" 는 다른 경로를 갖게 됨 → R055 위반.

---

## 2. [REQ] 2 — 방법 비교 (앱 코드 동일 = 필수 조건)

필수 조건 (Kyu 결정 12-03 14:44 재해석):
- storeport 코드 (`route.ts` · `webhook.ts` · `creds.ts`) **한 줄도 안 바꾼다**.
- 서명 (`x-callback-token`) 은 Xendit 가 보낸 원문 그대로 설계심 핸들러까지 전달되어 거기서 다시 검증한다 (설계심이 신뢰 체인의 끝).
- 설계심 포트 8093 은 밖으로 열지 않아도 된다 — 임시 터널(cloudflared 등) 이 있으면 됨.

### 2.1 비교표

| 안 | 흐름 | 실제·설계심 동일성 | 보안 (서명 그대로 검증) | Kyu 손작업 | 실패 시 증상 | 평가 |
|---|---|---|---|---|---|---|
| **① Railway 핸들러 꼬리에 fanout 시임 (shim)** 1 PR 5~15줄 | Xendit → Railway `/hooks/payment/xendit` → 기존 검증·처리 다 끝난 뒤 **마지막에** HTTP POST 로 설계심 터널 주소로 원본 body + header 전달 (fire-and-forget · 2초 타임아웃 · 실패는 로그만) | ✓ (설계심 핸들러는 Railway 와 동일한 code path 로 받음) | ✓ (x-callback-token 원문 전달 → 설계심이 재검증) | 적음 (env `SIM_FANOUT_URL` 1개 Railway 에 설정) | 설계심 터널 다운이면 설계심만 "오지 않음" — Railway 처리는 영향 0 | **실제 서버가 설계심을 "안다"** — Kyu R055 원칙 미묘. shim 자체는 비즈니스 로직 밖이지만 코드 수정은 있음. |
| **② Cloudflare Worker fanout 중간 서비스** 신규 Worker 50줄 | Xendit → Worker (`webhook-fanout.workers.dev` 등) → fanout → [Railway `/hooks/payment/xendit`, 설계심 터널 `/hooks/payment/xendit`] 둘 다 원본 전달 (멱등 · fire-and-forget · 결과 합성 안 함 · 200 Xendit 에게 즉시) | ✓ (양쪽이 똑같은 webhook 을 받음) | ✓ (서명 전달) · Worker 는 body 변형 금지 | **Xendit 테스트 계정 콜백 URL 1 회만 Railway → Worker 로 변경** (Kyu 1분) | Worker 다운이면 Xendit 재시도 (exponential backoff) · 양쪽 모두 재수신 가능 · 설계심만 다운이면 Worker 가 Railway 쪽은 성공 전달 · 설계심 쪽은 다음 재시도에 도달 | **storeport·Railway 코드 0 수정 ✓. 설계심-실제 완전 동일 흐름 ✓.** 신규 작은 서비스 1개 비용. |
| **③ Xendit 테스트 콜백 URL 을 설계심 터널 직통** | Xendit → 설계심 터널 `/hooks/payment/xendit` 만 · Railway 는 못 받음 | ✗ (Railway 쪽 저장·이력이 사라짐 · 두 환경이 동시에 못 돌아감) | ✓ | 큼 — 설계심 띄울 때마다 Xendit 대시보드에서 URL 바꿨다 되돌렸다 | Railway 개발 서버의 webhook 이력이 설계심 기동 중 전부 유실 | **거부** — Kyu "테스트 계정 콜백 URL 1 개 제약 · 개발 서버 영향" 명시. |
| **④ (오케 제안) 설계심만 폴링** | Xendit → Railway (설계심은 webhook 수신 ✕) · 설계심이 /v2/payment_requests/* 를 n초 폴 | ✗ (설계심 코드가 "폴링" 분기를 가짐 — 실제와 분기 code path) | 폴링 쪽에도 secret_key 필요 · `XENDIT_SECRET_KEY` | 적음 | QRIS 체감 지연 · 환불 상태 전이 지연 | **거부** (R055 직접 위반). |

### 2.2 권장안 1개 + 이유 3줄

**권장 = 안 ② (Cloudflare Worker fanout)** · 안 ① 은 백업.

1. **storeport 코드 0 수정**: Railway 가 어떤 shim 도 모름 — Kyu "실제·설계심 동일" 의 가장 깨끗한 해석. 설계심 storeport 복사본은 실 Railway storeport 와 글자 하나 다르지 않음.
2. **서명 체인 유지**: Worker 는 body·header 를 변형하지 않는 단순 fanout. `x-callback-token` 이 Railway·설계심 둘 다 그대로 도달. 설계심은 같은 `XENDIT_WEBHOOK_TOKEN` 으로 재검증.
3. **실패 격리**: 설계심 터널이 없거나 다운이어도 Railway 처리는 영향 0. Xendit 재시도(2xx 아닐 시 최대 6회 exponential backoff) 가 자연 회복을 떠맡음 — storeport 가 이미 **멱등 설계** (`webhook_completed_at`·CAS claim) 라 중복 수신 안전.

**안 ① 을 백업으로 두는 이유**: Worker 작성·배포 권한 제약 상황이면 Railway 에 10줄 shim 이 즉답. 두 안의 선언은 매니페스트 `external_callbacks.sim_delivery.mode` 에서 `worker_fanout` 과 `relay_shim` 두 enum 으로 **스키마 레벨 교체 가능**.

---

## 3. [REQ] 3 — 플랫폼 규칙 (R055) · 매니페스트 스키마 `external_callbacks` 신설

`plans/sim-platform-v1-20261203.md` §2.2 공통-스키마 원칙 ("공통 스키마에는 앱 무관 칸만 · 커머스 개념 금지") 그대로 따른다. `external_callbacks` 는 **앱 무관 공통 칸** (외부 콜백은 어느 앱에나 있을 수 있는 개념 — 커머스 전용이 아님).

### 3.1 공통 스키마 추가 (`specs/sim/manifest.schema.json`)

```yaml
# ───── 신규 블록: external_callbacks ─────────────────────────────────────
# 앱이 외부(결제·배송·메신저·IdP 등) 로부터 받는 inbound webhook 선언.
# 선언 없거나 sim_delivery.mode 가 빈 매니페스트 → sim-schema-check 등록 차단.
# "없음" 은 빈 배열(`external_callbacks: []`) 로 명시 — 선언 자체는 필수.
external_callbacks:                 # type: array · required (empty allowed)
  - name: 'xendit-payment'           # 식별자 (매니페스트 내 unique · kebab-case)
    source: 'xendit test account'    # 사람 읽기용 출처 설명
    path: '/hooks/payment/xendit'    # storeport 핸들러 경로 (앱 기준 상대)
    verification:                    # 서명/토큰 검증 방식 선언
      kind: 'shared_token'             # enum: shared_token | hmac_sha256 | mtls | none
      header: 'x-callback-token'
      env: 'XENDIT_WEBHOOK_TOKEN'      # resolveXenditCreds 폴백 키와 동일
    sim_delivery:                    # 설계심 전달 방식 · 비어 있으면 등록 차단
      mode: 'worker_fanout'            # enum: worker_fanout | relay_shim | tunnel_direct | none
      public_url_env: 'SIM_PUBLIC_WEBHOOK_URL'  # 설계심 공개 주소를 담는 env (매 세션 Kyu 가 주입 or sidecar)
      fanout_target_env: 'SIM_FANOUT_TARGET_URL' # Worker/Shim 이 참조할 설계심 주소
      idempotent: true                 # storeport 핸들러가 이미 멱등임을 선언 (webhook_completed_at)
    retry_policy:                    # 선언만 — 코어가 참조하지는 않음
      strategy: 'exponential_backoff'
      max_attempts: 6
      from: 'xendit_platform'          # Xendit 쪽 재시도 (앱은 재시도 안 함)
```

**enum 설계**:
- `verification.kind = none` → 공개 webhook (데모용 외엔 금지. 등록 시 경고 표시).
- `sim_delivery.mode = none` → 설계심 전달 방침 명시적 거부 (= 설계심에서 이 webhook 은 안 받는다는 선언). 등록 통과하지만 `sim-naming-check` report 에 1 줄 경고. `external_callbacks: []` 는 "앱 자체가 inbound webhook 없음" — 이쪽이 "없음" 의 정상 표현이고, `mode: none` 은 "있는데 설계심에서는 안 쓴다" 의 명시 의사.
- `sim_delivery.mode = worker_fanout` / `relay_shim` → 본 계획 §2 안 ②/① 에 대응.
- `sim_delivery.mode = tunnel_direct` → 안 ③ (Kyu 가 수동으로 콜백 URL 바꾸는 운영) — 선언으로만 열어둠.

### 3.2 등록 단계 차단 (`scripts/sim-schema-check.sh`)

현재 `sim-schema-check.sh` 는 required 필드 유무만 검사하는 간이 검증기 (`:24~62`). 다음 두 룰 추가:
1. 매니페스트에 `external_callbacks` 키 자체 없음 → `missing required fields: external_callbacks` exit 1 (스키마 required 에 추가).
2. `external_callbacks` 가 **비어 있지 않은데** `sim_delivery.mode` 가 빈 문자열이거나 enum 밖 → "external_callbacks[i].sim_delivery.mode must be one of …" exit 1.
3. P-6 enforce 와 같은 게이트에서 돌림 (relay CI workflow 에 편입).

### 3.3 등록 앱별 선언 예시

#### (a) `meros-pos-cd` (Xendit 수신 — 실 앱)

```yaml
external_callbacks:
  - name: 'xendit-payment'
    source: 'xendit test account (sandbox)'
    path: '/hooks/payment/xendit'
    verification:
      kind: 'shared_token'
      header: 'x-callback-token'
      env: 'XENDIT_WEBHOOK_TOKEN'
    sim_delivery:
      mode: 'worker_fanout'
      public_url_env: 'SIM_PUBLIC_WEBHOOK_URL'
      fanout_target_env: 'SIM_FANOUT_TARGET_URL'
      idempotent: true
    retry_policy:
      strategy: 'exponential_backoff'
      max_attempts: 6
      from: 'xendit_platform'
```

#### (b) `sample-toy` (없음)

```yaml
external_callbacks: []    # inbound webhook 없음 — toy G3 견본
```

#### (c) `grownest-parent-child-mock` (없음)

```yaml
external_callbacks: []    # mock 어댑터 (echo-only) — inbound webhook 없음
```

> **R055 선언 강제의 의미**: `external_callbacks` 키를 매니페스트 required 로 두면, 새 앱이 설계심에 붙을 때 저자가 **반드시 "있나/없나 · 있으면 어떻게 전달받나" 를 결정하고 적게** 된다. 선언 자체가 사전 체크리스트 역할. P-6 등록 차단과 같은 메커니즘 (Kyu 결정 12-03).

### 3.4 코어가 이 블록을 어떻게 쓰는가 (A4 ✓)

| 코어 파일 | 지금 | 이 라운드 묶음 뒤 |
|---|---|---|
| `sim/core/build/serve.mjs` | 매니페스트의 `data_source` 끌어올림 (M2-1202-G) | 동일 — `external_callbacks` 는 **읽지 않는다**. 검사 책임은 `sim-schema-check` 와 `scripts/sim-boot.sh` 에만. |
| `scripts/sim-boot.sh` | placeholder 치환 + boot.cmd 실행 | **env 필수값 확인 추가** — `external_callbacks[*].sim_delivery.public_url_env` / `fanout_target_env` 가 선언돼 있는데 해당 env 미설정이면 **경고 1줄** (실패 아님 — 설계심이 "부분 모드" 로 뜰 수 있어야 함). `verification.env` 미설정이면 토큰 미설정 → storeport 가 503 로 응답 (data 유실 없음 · 자연 회복). |
| `scripts/sim-schema-check.sh` | required 필드 검사 + P-6 겹침 거부 | **`external_callbacks` required + `sim_delivery.mode` enum 검사 추가** (§3.2). |
| storeport 자체 | 변경 없음 | 변경 없음 — 설계심이 "실제로" 받은 webhook 을 Railway 와 동일 code path 로 처리. |

---

## 4. [REQ] 4 — 설계심 비밀값 (`~/.curiocity/xendit-test.env`)

### 4.1 파일 포맷 (Kyu Mac 로컬 · 1 회만 작성)

```sh
# ~/.curiocity/xendit-test.env — chmod 600 (스크립트 거절)
# 값은 로그·리포트·커밋에 출력 금지. sim-boot 가 읽어 storeport 복사본 env 로만 넘김.
XENDIT_SECRET_KEY=<테스트 계정 secret>
XENDIT_WEBHOOK_TOKEN=<테스트 계정 webhook token · Railway 와 동일>
```

### 4.2 로더 (`scripts/sim-boot-storeport.sh` 어댑터 측)

`scripts/sim-boot-storeport.sh` 현 구조 (671줄 · §1.2 of `plans/sim-platform-v1-20261203.md` §1.2 참고) 에 다음 1 블록 추가:

```sh
# ── Xendit 테스트 비밀값 로드 (W-5) ─────────────────────────────────
XENDIT_ENV_FILE="${HOME}/.curiocity/xendit-test.env"
if [ -f "$XENDIT_ENV_FILE" ]; then
  # 권한 600 강제 (아니면 거절 · dev-db.env 와 같은 규칙)
  perm=$(stat -f '%OLp' "$XENDIT_ENV_FILE" 2>/dev/null || stat -c '%a' "$XENDIT_ENV_FILE")
  if [ "$perm" != "600" ]; then
    echo "✗ $XENDIT_ENV_FILE 권한 ≠ 600 — Xendit 설계심 수신 비활성" >&2
  else
    # set -a ... source ... set +a 로 export. 값은 echo 금지.
    set -a; # shellcheck disable=SC1090
    . "$XENDIT_ENV_FILE"; set +a
    echo "✓ xendit-test.env loaded (webhook token present=$(test -n "${XENDIT_WEBHOOK_TOKEN:-}" && echo yes || echo no))"
  fi
else
  echo "ℹ $XENDIT_ENV_FILE 없음 — 설계심이 Xendit webhook 없이 띄움 · 토큰 미설정 시 storeport 가 503 반환 (자연 회복)"
fi
```

**규칙**:
- 파일 내용 자체는 echo 금지 (`$XENDIT_WEBHOOK_TOKEN` 변수 출력 금지 · "present=yes/no" 만).
- 리포트·커밋에 값 포함 금지.
- Railway 와 **같은 token** 을 쓴다 (안 ② Worker fanout 의 전제).
- 파일 없으면 fallthrough (설계심은 뜨긴 뜸 · QRIS 는 503).

---

## 5. [REQ] 5 — 라운드 쪼개기 (W-1 ~ W-7)

### 5.1 원칙

- 단위: 30~45분. 넘치면 쪼갬.
- 한 파일 = 한 주인. 교집합 0.
- 허브: M0 (스키마·CI) · M1 (관측·Worker) · M3 (어댑터) · T0 (착지).
- Kyu 실기: 터널·Xendit 콜백 변경이 들어가는 라운드만 ⬛.
- 보존 조건 (전 라운드): `bash sim/verify/run.sh` 지금 36/36 이상 유지 · sample-toy 세 구성 ✓ · 🔴 회귀 23 유지.

### 5.2 W-1 ~ W-7

| 라운드 | 허브 | 범위 (30~45분) | 건드릴 파일 (교집합 0) | 기계 판정 | Kyu 실기 1줄 | 닫힘 조항 |
|---|---|---|---|---|---|---|
| **W-1** 매니페스트 스키마 `external_callbacks` 추가 | M0 | §3.1 블록을 `specs/sim/manifest.schema.json` 에 추가 · required 에 `external_callbacks` 편입 · `specs/sim/CHANGELOG.md` v0.7 · ajv 샘플 2개 (xendit-shared_token · empty []) 추가 | `specs/sim/manifest.schema.json` · `specs/sim/CHANGELOG.md` · `specs/sim/samples/external-callbacks-xendit.sample.json` · `specs/sim/samples/external-callbacks-empty.sample.json` | `bash scripts/sim-schema-check.sh` ✓ (기존 앱 3개는 아직 선언 없으므로 **report 모드 유지** — W-3 뒤 enforce) · ajv 신규 샘플 2 통과 | ⬜ docs-only | B2(스키마) · R055 사전조건 |
| **W-2** `sim-schema-check` 등록 차단 룰 | M0 | §3.2 룰 (required + sim_delivery.mode enum) 을 `scripts/sim-schema-check.sh` 에 추가. report 로 돌리면 기존 3개 미선언 노출됨 — 이 라운드는 **report 모드 유지** (W-3 뒤 enforce 전환) | `scripts/sim-schema-check.sh` | `bash scripts/sim-schema-check.sh` 실행 시 기존 3개 매니페스트에 "external_callbacks missing" 3건 report · exit 0 유지 | ⬜ | H1 ④ · R055 게이트 자리 |
| **W-3** 기존 3개 매니페스트에 `external_callbacks` 선언 | M3 | §3.3 예시 (a)(b)(c) 를 각각 `sim/apps/meros-pos-cd/manifest.yaml` · `sample-toy/manifest.yaml` · `grownest-parent-child-mock/manifest.yaml` 에 추가. 코어·어댑터 스크립트는 아직 참조 ✕ (원복 안전) | 상동 3 파일 | `bash scripts/sim-schema-check.sh` report 0건 · `bash scripts/sim-schema-check.sh --mode enforce` 통과 | ⬜ (선언만 · 실 동작 영향 0) | R055 ✓ (선언 완료) |
| **W-4** fanout 수단 1개 구현 (Kyu 결정 §7 Q1 에 따라 분기) | M1 | **A 안 = Worker**: `tools/webhook-fanout-worker/` 신규 경로 (Cloudflare Worker · body/header 변형 금지 · 50줄 내외) · `wrangler.toml` · 배포 CI README. **B 안 = Railway shim**: storeport PR 1개 (`apps/commerce-core/src/api/hooks/payment/xendit/route.ts` 끝 fire-and-forget fetch 추가 · 5~15줄). 둘 다 **env `SIM_FANOUT_TARGET_URL` 이 비어 있으면 아무것도 안 함** (프로덕션 안전). | A: `tools/webhook-fanout-worker/**`(신규) / B: storeport `route.ts`(5~15줄 · 설계심 전달 분기만) | A: Worker dry-run 테스트 (body 그대로 복제 확인) / B: 설계심 오지 않도록 env 비운 상태 Jest 1건 추가 | ⬛ Kyu 1회 확인 (어떤 안이든 배포 후 Xendit 대시보드 "콜백 URL" 1회 변경) | 안 결정 후 1회만 수행 (영향 영구) |
| **W-5** 설계심 비밀값 로더 추가 (`sim-boot-storeport.sh`) | M3 | §4.2 블록을 `sim-boot-storeport.sh` 중앙부 (env 준비 구간) 에 삽입 · 로그에 값 노출 금지. `scripts/sim-boot.sh` 는 손대지 않음 — 어댑터 범위. | `scripts/sim-boot-storeport.sh` (15~25줄 추가) | 로컬 테스트: 파일 없음 → "ℹ" 라인 1줄 · 파일 있고 600 → "✓ present=yes" · 권한 틀림 → "✗" 라인 1줄 · **어떤 경우에도 값 미노출** grep 테스트 | ⬜ (env 전달만) | 설계심 수신 준비 |
| **W-6** ✅ 설계심 공개 주소 (cloudflared 터널) 선언·실기 | T0 | Kyu Mac 에서 cloudflared 임시 터널 1회 올림 → 발급 URL 을 `~/.hub-runner/sim-boot/p8093-webhook-url.txt` 사이드카에 기록 · `sim-boot-storeport.sh` 가 해당 URL 을 `SIM_PUBLIC_WEBHOOK_URL` env 로 export 해 serve.mjs 로그 1줄에 표시 (Kyu 가 Worker/shim 쪽 `SIM_FANOUT_TARGET_URL` 에 넣음). **고정 도메인 (sim-kyu.curiocity.dev) 결정 되면 사이드카 대체** — Kyu 결정 Q2. | `sim/core/build/serve.mjs` (로그 1줄 · 사이드카 읽기만) · `scripts/sim-boot-storeport.sh` (export 1줄) | Kyu 가 QRIS 테스트 결제 1회 → storeport 설계심 복사본 로그에 `[M0-1105-BC] xendit webhook · unknown payment_request_id … · ignored` 아닌 **정상 capture** 라인 등장 · 영수증 발행 · R046 환불 flow 왕복 1회 ✓ | ✅ QRIS 결제 1건 완료 (M3-1207-C · 2026-12-07 · port 8092) · webhook POST /hooks/payment/xendit 200 · Payment successful · CD 번호 입력 ✓ · 환불 ⬛ | R046/R047 실기 가능 |
| **W-7** CI 게이트 · enforce 전환 | M0 | `sim-schema-check --mode enforce` 를 relay CI workflow 에 편입 · 새 앱 PR 때 `external_callbacks` 선언 없거나 `sim_delivery.mode` 비면 CI red. 본 계획서 §3.3 예시 (a)(b)(c) 가 enforce 통과하는지 재확인. | `.github/workflows/sim-schema-check.yml` (신설 or 기존 재사용) | PR 가짜 매니페스트 (external_callbacks 미선언) → red · PR 정상 매니페스트 → green | ⬜ | H1 ④ 종결 · R055 규칙화 ✓ |

**M-ω(본 라운드 묶음) 착지 조건**:
1. 기존 3개 매니페스트 전부 `external_callbacks` 선언 ✓.
2. `sim-schema-check --mode enforce` 통과 · 미선언 매니페스트 등록 차단 ✓.
3. 설계심에서 QRIS paid webhook 1회 왕복 성공 (Kyu 15분 실기) ✓.
4. 설계심에서 QRIS 환불 refund.succeeded webhook 1회 왕복 성공 ✓.
5. storeport 코드 0 수정 (안 ② 채택 시) 또는 5~15줄만 수정 (안 ① 채택 시 — shim 분기만).
6. 설계심-실제 동일 code path 확인: 설계심 처리 로그 `[M0-1105-BC]`·`[M0-1105-BS]` prefix 가 Railway 와 동일.

### 5.3 겹침·순서

**겹침 열쇠 파일**: 없음. W-4 (A안) 은 **신규 디렉토리** · W-4 (B안) 은 storeport `route.ts` (다른 라운드와 교집합 0). W-5 는 `sim-boot-storeport.sh` (`plans/sim-platform-v1-20261203.md` P-4 가 같은 파일을 슬림화할 예정 — **W-5 가 P-4 보다 먼저** 하면 추가 15줄 → P-4 가 300 줄 로 줄일 때 Xendit 비밀 로드 블록은 "storeport 전용 어댑터" 로 그대로 남는다).

```
                    (R055 추가 · 12-03 14:44)
                           │
                           ▼
                   W-1 스키마 (docs)
                           │
                           ▼
                   W-2 schema-check 룰 (report 유지)
                           │
                           ▼
                   W-3 3개 선언 추가
                           │
      ┌────────────────────┼────────────────────┐
      ▼                    ▼                    ▼
  W-4 fanout 수단       W-5 비밀 로더      (※ 겹침 없음 · 병렬)
  (A Worker or B shim)
      └────────────────────┼────────────────────┘
                           ▼
                   W-6 터널·Kyu 실기  ⬛ (QRIS 1 + 환불 1)
                           │
                           ▼
                   W-7 CI enforce
                           │
      ────────────────────┼──────────────────── (M-ω 종결)
                           ▼
            [plans/sim-platform-v1-20261203.md P-* 와 교차 없음 · 동시 진행 가능]
```

**총 시간**: 7 라운드 × 35분 = ≈ 4.1h (직렬 최악). 병렬 (W-4 ∥ W-5) 적용 시 실 clock ≈ 3h. `plans/sim-platform-v1-20261203.md` P-1~P-8 묶음과 **파일 교집합 0** 이므로 동일 날 병행 가능.

---

## 6. 회귀 금지 경로 (Kyu 12-01 13:41)

- **현 설계심 (V-2 머지 상태)** 은 본 라운드 중 **그대로 동작**. W-3 까지는 선언만 · 코드 참조 ✕. W-4/W-5 도 env 비면 아무것도 안 함 (프로덕션 안전).
- 중단 시 롤백:
  - W-4 (A 안 Worker) → wrangler 배포 revert · Xendit 콜백 URL Railway 로 복귀 (Kyu 1분).
  - W-4 (B 안 shim) → storeport PR revert (1 커밋).
  - W-5 → `sim-boot-storeport.sh` revert (파일 추가 블록만).
- 전환 기준: 설계심에서 QRIS paid·refund 각 1회 실 왕복 성공 + storeport Railway 로그에 평소대로 정상 처리 유지 (양측 동시 성공).

---

## 7. Kyu 결정 (2026-12-03 저녁 ~ 12-04 아침 · 3개)

> 원문은 결정 시 `ledger/decision-sim-webhook-20261203.md` 에 기록.

| Q | 질문 요약 | 권장 | 보조 선택 | 반영 위치 |
|---|---|---|---|---|
| **1** — fanout 수단 | A: Cloudflare Worker fanout (storeport 코드 0) vs B: Railway 핸들러 꼬리 shim 5~15줄 vs C: 터널 직통 | **A** — R055 "코드 다름 0" 의 가장 깨끗한 해석 · 설계심-실제 완전 동일 흐름 · Worker 50줄은 비즈니스 로직 밖. | B (Worker 배포 권한 제약 시 즉답) · C 거부 | W-4 선택 분기 |
| **2** — 설계심 공개 주소 | A: 고정 도메인 (예 `sim-kyu.curiocity.dev`) 1회 설정 vs B: 매번 cloudflared 일회성 URL · 세션마다 Worker/shim env 재설정 | **A** — 1회 설정 뒤 Kyu 손작업 0 · sim-boot 가 `SIM_PUBLIC_WEBHOOK_URL` 을 고정 도메인으로 export · Worker 쪽 `SIM_FANOUT_TARGET_URL` 변경도 1회. | B (고정 도메인 발급 미뤄야 할 때 · 사이드카로 매 세션 URL 전달) | W-6 터널 방식 |
| **3** — Xendit webhook 토큰 | A: 설계심 = Railway 같은 `XENDIT_WEBHOOK_TOKEN` 공유 vs B: 설계심 별도 테스트 토큰 · Xendit 가 두 토큰 둘 다 발급 가능한지 확인 필요 | **A** — Xendit 테스트 계정은 webhook token 1개 · Worker fanout 은 body·header 변형 금지 → 자연스럽게 양쪽 동일 토큰. 운영 토큰 분리 원칙 (test/live) 은 이미 있음 — 설계심 분리는 불필요. | B (Xendit 가 복수 토큰 허용 시 · 보안 격리 원할 시) | §3.3 (a) 선언 · §4 env |

---

## 8. 완료 체크리스트 (본 라운드 · 계획서만)

- [x] 현황 표 (§1 · 외부 webhook 전부 · 설계심에 안 오는 것 확인)
- [x] 방법 비교 4안 (§2 · 권장안 ② + 이유 3줄)
- [x] 플랫폼 규칙: `external_callbacks` 블록 스키마 초안 (§3.1) · 등록 차단 룰 (§3.2) · 3개 앱 선언 예시 (§3.3) · 코어 참조 지점 (§3.4)
- [x] 설계심 비밀값 (§4 · `~/.curiocity/xendit-test.env` 로더 · 값 미노출)
- [x] 라운드 W-1 ~ W-7 (§5 · 허브·범위·판정·Kyu 실기·닫힘 조항 · 겹침 표)
- [x] 회귀 금지·롤백 경로 (§6)
- [x] Kyu 결정 3개 (§7 · 전부 권장안 1줄)
- [x] relay `docs/sim-webhook` 브랜치 PR
- [x] 리포트 1 회만 (`~/.hub-runner/reports/m3/M3-1203-I/report.md`)
- [x] 백그라운드 프로세스 없음 · /loop 없음 · 커밋 느낌표 없음 · Xendit 설정 변경 없음 (조사만)
