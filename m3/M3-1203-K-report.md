#156 REQUEST_CHANGES · 핵심 확인 4/5 · 문제 1

## 작업 요약

PR #156 `feat(sim): W-6 cloudflared named tunnel 스크립트 + Kyu 절차서` 리뷰.
변경 파일: `docs/sim-tunnel.md`(신규), `scripts/sim-tunnel.sh`(신규), `docs/feature-map.yaml`(수정).

## 핵심 확인 결과

| # | 항목 | 결과 |
|---|------|------|
| 1 | 처음 하는 사람 기준 9단계 구성 | ✅ §1~§9 순서 명확 |
| 2 | cloudflared named tunnel 절차 완전 | ✅ §3-1~3-5 login·create·route dns 완전 |
| 3 | meros.id 하위 주소 명시 | ✅ `sim-hook.meros.id` 전반 일관 |
| 4 | 설계심 꺼졌을 때 Railway 영향 0 명시 | ✅ §6 fire-and-forget·backoff·멱등 모두 명시 |
| 5 | sim-boot 자동 연결 권장의 위험(포트·프로세스 정리) | ❌ §7에 미명시 |

## 문제 (1건)

**§7 프로세스 정리 위험 미명시**

`scripts/sim-tunnel.sh` 는 `exec cloudflared ... run`으로 포그라운드 블로킹 실행됨.
sim-boot 사이드카로 쓰려면 반드시 `&` 백그라운드 실행이 필요한데,
bash 백그라운드 프로세스는 부모 종료 시 자동 종료되지 않는다.
`trap "kill $TUNNEL_PID" EXIT` 없이 W-5를 구현하면 고아 cloudflared 프로세스가 남아
다음 세션에서 config.yml 충돌·이중 실행 위험이 발생한다.
§7에 cleanup 경고를 추가해야 한다.

## PR 코멘트

GitHub PR #156에 COMMENT 이벤트로 REQUEST_CHANGES 판정·문제 상세 게시 완료.
(자기 PR 제한으로 COMMENT 이벤트 사용, 판정 의견은 본문에 명기)
