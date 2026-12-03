계획서 commit e1835b938 (relay main · docs/sim-webhook) · 권장 = Cloudflare Worker fanout (안 ②) · 앱 코드 변경 0 ✓ · 스키마 칸 ✓ · 라운드 7개 · Kyu 결정 3개

# M3-1203-I — 설계심 Xendit 웹훅 계획서

## 결과

- 계획서: `plans/sim-webhook-20261203.md` (316줄 · docs only)
- 상태: relay `main` 직접 push 완료 (`e1835b938`)
- 코드 수정: 0 (storeport · 코어 · 어댑터 전부 그대로)
- Xendit 설정 변경: 0 (조사만)

## R055 응답 요약

- **현황**: `storeport /hooks/payment/xendit` (paid · expired · refund.succeeded · refund.failed) 가 Railway 1곳으로만 전송 → 설계심(127.0.0.1:8093) 에 하나도 안 도착 → QRIS 캡처 ✕ · 영수증 ✕ · 환불 상태 갱신 ✕ · R046/R047 실기 불가.
- **오케 "설계심 폴링" 거절 사유**: polling 분기 자체가 실제와 다른 code path → R055 "실제·설계심 다르면 안 됨" 직접 위반.
- **권장 = 안 ② Cloudflare Worker fanout**:
  1. storeport 코드 0 수정 — R055 "코드 다름 0" 의 가장 깨끗한 해석.
  2. 서명 (`x-callback-token`) 체인 유지 — Worker 는 body·header 변형 금지 · 설계심은 같은 `XENDIT_WEBHOOK_TOKEN` 으로 재검증.
  3. 실패 격리 — storeport 가 이미 멱등 설계 (`webhook_completed_at`·CAS claim) → Xendit exponential backoff 재시도 자연 회복.
- **백업 = 안 ① Railway 핸들러 꼬리 shim 5~15줄** · enum `relay_shim` 으로 열어둠 (Worker 배포 권한 제약 시).
- **거절**: 안 ③ 터널 직통 (개발 서버 영향 · Kyu 수동 콜백 URL 변경) · 안 ④ 폴링 (R055 직접 위반).

## 플랫폼 규칙 (R055)

- 공통 스키마 (`specs/sim/manifest.schema.json`) 에 `external_callbacks` 블록 신설 — **required**.
- 선언 없거나 `sim_delivery.mode` 비면 `sim-schema-check --mode enforce` 등록 차단 (P-6 enforce 와 같은 게이트).
- enum: `sim_delivery.mode ∈ {worker_fanout, relay_shim, tunnel_direct, none}` · `verification.kind ∈ {shared_token, hmac_sha256, mtls, none}`.
- meros-pos-cd = `xendit-payment / worker_fanout` 선언 · sample-toy·grownest-mock = `[]` ("없음" 명시).

## 설계심 비밀값

- `~/.curiocity/xendit-test.env` (chmod 600 · XENDIT_SECRET_KEY · XENDIT_WEBHOOK_TOKEN).
- `scripts/sim-boot-storeport.sh` 가 로드 (권한 체크 · `set -a` export · **로그·리포트·커밋에 값 출력 금지** · "present=yes/no" 만).
- 파일 없으면 storeport 가 503 반환 → Xendit 재전송으로 자연 회복 (데이터 유실 없음).

## 라운드 묶음 (M-ω · 7개)

| 라운드 | 허브 | 범위 (30~45분) | Kyu 실기 |
|---|---|---|---|
| **W-1** | M0 | 매니페스트 스키마 `external_callbacks` 추가 · ajv 샘플 2개 | ⬜ |
| **W-2** | M0 | `sim-schema-check` 룰 (required + sim_delivery enum) · report 모드 유지 | ⬜ |
| **W-3** | M3 | meros / sample-toy / grownest-mock 매니페스트에 선언 추가 | ⬜ |
| **W-4** | M1 | fanout 수단 1개 구현 (A: Worker 50줄 or B: Railway shim 5~15줄) | ⬛ 배포 1회 |
| **W-5** | M3 | `sim-boot-storeport.sh` 에 `~/.curiocity/xendit-test.env` 로더 추가 | ⬜ |
| **W-6** | T0 | 설계심 cloudflared 터널 + QRIS 1건 + 환불 1건 실 왕복 | ⬛ 15분 |
| **W-7** | M0 | relay CI 에 `sim-schema-check --mode enforce` 편입 | ⬜ |

- `plans/sim-platform-v1-20261203.md` P-1~P-8 묶음과 파일 교집합 0 → 동일 날 병행 가능.
- 병렬 (W-4 ∥ W-5) 적용 시 실 clock ≈ 3h.

## Kyu 결정 3개 (§7)

1. **fanout 수단** (Q1): A Worker · B Railway shim · C 터널 직통 → **권장 A**.
2. **설계심 공개 주소** (Q2): A 고정 도메인 (sim-kyu.curiocity.dev) · B 매번 일회성 cloudflared → **권장 A**.
3. **webhook 토큰** (Q3): A 설계심=Railway 같은 토큰 · B 분리 → **권장 A** (Xendit 테스트 계정은 토큰 1개).

## 회귀 금지 · 롤백

- W-3 까지 선언만 · 코드 참조 ✕ (영향 0).
- W-4/W-5 도 env 비면 아무것도 안 함 (프로덕션 안전).
- storeport 가 이미 멱등 (`[M0-1105-BV]` 멱등 가드 3중) → 중복 수신 안전.
- 중단 시: W-4 A는 wrangler revert + Xendit 콜백 URL 복귀 · W-4 B는 storeport PR revert 1커밋 · W-5는 `sim-boot-storeport.sh` revert.

## 보존 조건

- `bash sim/verify/run.sh` 지금 36/36 이상 유지 (본 묶음 어느 라운드도 코어 안 건드림).
- 🔴 보존 23 · V-2 신규 ✓ 유지.

## 조사 확인 포인트 (storeport)

- `apps/commerce-core/src/api/hooks/payment/xendit/route.ts` — webhook 엔드포인트 유일.
- `modules/payment_xendit/lib/webhook.ts:100-117` — sha256 timingSafeEqual 토큰 검증.
- `modules/payment_xendit/lib/creds.ts:118-156` — `resolveXenditCreds` (매장별 암호화 저장 → env 폴백 `XENDIT_WEBHOOK_TOKEN`).
- `src/api/hooks/` 하위 다른 외부 webhook 디렉토리 없음 (`notification_whatsapp_webhook` 은 외부 발신 publisher · 범위 밖).
