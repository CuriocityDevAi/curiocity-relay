#156 APPROVE · #157 APPROVE · 문제 0

## #156 feat(sim): W-6 cloudflared named tunnel — APPROVE

이전 리뷰(M3-1203-K) REQUEST_CHANGES 전항목 해결 확인.

| REQ 항목 | 결과 |
|----------|------|
| 가짜 cloudflared로 시작 (sim-tunnel.test.sh T-1~T-4) | ✅ |
| EXIT/INT/TERM 정리 — `--stop` + docs §7-3 trap 패턴 | ✅ |
| PID 재사용 (alive→재사용, dead→정리 후 재시작) | ✅ |
| `pgrep` 고아 0 출력 (`--stop` 종료 후 카운트) | ✅ |
| docs §7 완성 (7-1~7-5) | ✅ |
| L311 `>&2` stderr 리다이렉트 (sim-boot-storeport.sh) | ✅ |

비고: `--background` 옵션·PID 파일·`--stop` 인터페이스로 고아 프로세스 위험 완전 해결. 동계 계정으로 APPROVE 불가 → COMMENT로 제출.

## #157 feat(sim): W-3 — 앱 3개 external_callbacks 선언 — APPROVE

| REQ 항목 | 결과 |
|----------|------|
| meros-pos-cd = Xendit · `/hooks/payment/xendit` | ✅ |
| `x-callback-token` header | ✅ |
| `mode: 'worker_fanout'` | ✅ |
| 토큰 공유 (`env: 'XENDIT_WEBHOOK_TOKEN'`, `kind: 'shared_token'`) | ✅ |
| sample-toy = `external_callbacks: []` | ✅ |
| grownest-parent-child-mock = `external_callbacks: []` | ✅ |
| `sim-schema-check` 위반 0건 · `--mode enforce` 통과 (PR 선언) | ✅ |

비고: 코어·어댑터 미참조 확인(기동 영향 0). R055·§3.3 (a)(b)(c) 대응 완료. 동계 계정으로 APPROVE 불가 → COMMENT로 제출.
