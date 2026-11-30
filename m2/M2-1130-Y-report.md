바인드 127.0.0.1 · LAN 거부 확인 · 셸 E2E 2/2 · 기본 판매 6/6

## 변경 내용

`sim/core/build/serve.mjs` 수정:
- `HOST = process.env.SIM_HOST ?? '127.0.0.1'` 추가 (line 32)
- `server.listen(PORT, HOST, ...)` 변경 (line 286)
- 시작 로그 `http://${HOST}:${PORT}/` 로 변경

## 검증 결과

### 바인드 확인
- `127.0.0.1:8095` → HTTP 200 ✓
- `172.20.10.5:8095` (LAN IP) → 연결 거부(000) ✓

### 셸 E2E 2/2
```
✓ (a) 3+ 스텝 기록 → 2번 스텝 클릭 → 현재 단계 복원 (1.0s)
✓ (b) Shift+클릭(sim:select) → 이름 표시 → 말풍선 → ⌘O Enter → 인박스 파일 (747ms)
2 passed (2.5s)
```

### 기본 판매 E2E 6/6 (SIM_EXTERNAL_PORT=8095)
```
✓ [1] 초기 (로그인 후):  idle
✓ [2] 상품 담기:         order-list
✓ [3] Checkout 진입:     order-list
✓ [4] 현금 선택:         order-list-tendering
✓ [5] 결제 완료:         paid-summary
✓ [6] Hand over:         done
통과: 6/6
```

## 커밋 · Push
- commit: `36c061cf3` (rebase 후 HEAD)
- `git push origin HEAD:main` 완료
- 백그라운드 프로세스(serve.mjs) 전부 종료 확인
