M3-1207-C · PR #198 · 포트 ✓ · 터널 ✓ · QRIS → Payment successful ✓ · 정리 ✓

## 수행 내용

### 1. 포트 허용 목록 수정 (`sim-boot-storeport.sh`)

**변경**: case 하드코딩(8093|8094|8096|8097) → `ALLOWED_SP_PORTS` 배열(8089 8090 8091 8092 8093 8094 8096 8097)

배정표 전체 허브(R0:8089 M1:8090 M2:8091 M3:8092 M0:8093 Kyu:8094) + 기존 8096 8097 유지.
8092 단위 테스트: 허용 ✓ / 8099: 거절 ✓ / 8095: 셸전용 거절 ✓

커밋: `fix(sim): sim-boot-storeport 포트 허용 목록 배정표 전체로 확장 (M3-1207-C)`

### 2. sim-try.sh 실행 증거

```
bash scripts/sim-try.sh feat/sim-try-auto-tunnel --sp-port 8092 --sim-port 8196

복원 단언: 상품 10/10 · 지역 2/2
READY 8092 7f8564e
웹훅 통로: sim-hook.meros.id → localhost:8092 ✓
```

### 3. QRIS → Payment successful (Playwright E2E 9/9)

| 단계 | 결과 |
|------|------|
| shell-ready | ✓ |
| pos-ready | ✓ |
| product-added | ✓ |
| checkout | ✓ |
| qris-tab | ✓ |
| generate-qr | ✓ |
| simulate-payment | ✓ |
| payment-successful | ✓ |
| cd-phone-input | ✓ |

스크린샷: `~/.hub-runner/reports/m3/M3-1207-C/shots/` (01~09.png)

storeport 로그 webhook 수신:
```
Processing payment.captured which has 2 subscribers
POST /hooks/payment/xendit ← - (200) - 354.862 ms
```

### 4. Cleanup 검증

SIGTERM → ports 8092+8196 cleared → `pgrep cloudflared` empty ✓

### 5. plans W-6 갱신

`sim-webhook-20261203.md` W-6 Kyu 실기 열: `⬛` → `✅ QRIS 결제 1건 완료 (M3-1207-C · 2026-12-07 · port 8092)`

커밋: `docs(plans): W-6 Kyu 실기 완료 — QRIS 1건 · port 8092 (M3-1207-C)`

### 6. PR #198 본문 갱신

Kyu 실기 항목 5개 모두 체크 완료. 포트 허용 목록 수정 내용 추가.
https://github.com/CuriocityDevAi/curiocity-relay/pull/198

## 커밋 목록

- `70b4c98` fix(sim): sim-boot-storeport 포트 허용 목록 배정표 전체로 확장 (M3-1207-C)
- `5d2ac17` docs(plans): W-6 Kyu 실기 완료 — QRIS 1건 · port 8092 (M3-1207-C)

브랜치: `feat/sim-try-auto-tunnel` (PR #198)
