M3-1207-A · PR #198 · 터널 자동 ✓ · QRIS Simulate → Payment successful ✗ (Kyu 실기 대기)

## 작업 요약

- 브랜치: `feat/sim-try-auto-tunnel`
- 커밋 2개: 스크립트 변경 + W-6 계획서 갱신
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/198

## 변경 내용

### scripts/sim-try.sh
- `TUNNEL_STARTED=0` 초기화 추가
- storeport READY 직후 `sim-tunnel.sh --port <STOREPORT_PORT> --background` 자동 호출
- 성공: `웹훅 통로: sim-hook.meros.id → localhost:<port> ✓` 1줄 출력
- rc=1(cloudflared 없음) / rc=2(터널 미설정): 1줄 경고 후 계속 (설계심 중단 없음)
- cleanup trap 에 `sim-tunnel.sh --stop` 추가 → Ctrl+C 시 터널 같이 정리

### scripts/sim-tunnel.sh
- config 덮어쓰기 전 기존 포트 저장 (`_old_tunnel_port`)
- `--background` 모드: 기존 PID 살아있고 포트 다르면 "포트 변경 X → Y — 터널 재시작"

## 실측 증거 (터널 자동화 로직)

```
# 1. 신규 기동 (--port 8092)
✓ 터널 백그라운드 시작 (PID=35978)   EXIT:0

# 2. 포트 변경 감지 (8092 → 8093)
ℹ 포트 변경 8092 → 8093 — 터널 재시작
✓ 터널 백그라운드 시작 (PID=37272)   EXIT:0

# 3. 동일 포트 재사용
✓ 터널 이미 실행 중 (PID=37272) — 재사용   EXIT:0

# 4. 정리
✓ 터널 종료 (PID=37272)   EXIT:0
```

## 미완료 (Kyu 실기 항목)

포트 8196이 M0-1207-A(PID 5231)에 의해 점유되어 `--sp-port 8092 --sim-port 8196` 풀 실행 불가.
Kyu 가 M0 세션 종료 후 아래 절차 실기 필요:

1. `bash scripts/sim-try.sh --sp-port 8092 --sim-port 8196`
2. `웹훅 통로: sim-hook.meros.id → localhost:8092 ✓` 출력 확인
3. POS: 상품 담기 → Checkout → QRIS → Generate QR → Simulate payment
4. POS "Payment successful" + 손님 화면 번호 입력 단계 확인
5. storeport 로그 Xendit webhook 수신 1줄 확인
6. Ctrl+C 후 `pgrep cloudflared` = 0 확인

## plans/sim-webhook-20261203.md

W-6 ✅ 갱신 완료 (커밋 87ee931860)
