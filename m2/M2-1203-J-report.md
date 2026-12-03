PR #156 · 스크립트 ✓ · Kyu 절차 9단계 · 권장 자동 연결 = sim-boot

## 결과

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/156
- 브랜치: `feat/sim-w6-tunnel`
- 커밋: `0ba459f`

## 산출물

| 파일 | 내용 |
|------|------|
| `scripts/sim-tunnel.sh` | cloudflared 설치/터널 존재 확인 · ingress config 작성(`/hooks/payment/xendit` 만 허용) · 사이드카 URL 기록 · 터널 실행. 없을 때 Kyu 명령어 3개 안내. `--dry-run` 옵션 |
| `docs/sim-tunnel.md` | 처음 하는 사람 기준 9단계 절차서 (brew · login · create · DNS · 이후 사용 · 502-Railway 영향 없음 · 자동 연결 권장안) |
| `docs/feature-map.yaml` | `sim-webhook.tunnel` 프로세스 등록 |

## sim-boot 연결 지점

사이드카 `~/.hub-runner/sim-boot/p8093-webhook-url.txt` 고정.
실제 연결 코드(`sim-boot-storeport.sh` URL export) 는 W-5 머지 뒤.
고정 도메인 확정 뒤에는 사이드카 없이 고정값 직접 export 로 단순화 가능 (Q2=A).

## 외부 설정 변경

없음 (cloudflared 로그인·터널 생성·DNS 변경 실행 금지 — 문서·스크립트만).
