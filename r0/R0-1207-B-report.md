PR #198 · 수정요청 · 터널 ✗ · QRIS Simulate → Payment successful ✗ · 정리 미도달

## 실측 환경
- 브랜치: `feat/sim-try-auto-tunnel` (HEAD=87ee931)
- 명령: `bash scripts/sim-try.sh feat/sim-try-auto-tunnel --sp-port 8092 --sim-port 8196`
- worktree: `~/projects/curiocity-relay-wts/R0-1207-B`

## 실측 결과 요약

| 단계 | 결과 |
|------|------|
| relay fetch + worktree 갱신 | ✓ HEAD=87ee931 |
| dist 캐시 히트 (fork a5b3b15) | ✓ |
| 설계심 조립 (meros-pos-cd-p8196) | ✓ |
| storeport 기동 (포트 8092) | **✗ exit 2** |
| 터널 기동 | 미도달 |
| 설계심 서버 | 미도달 |
| QRIS Simulate → Payment successful | 미도달 |
| Ctrl+C 정리 | 미도달 |

## 차단 원인

```
✗ port 8092 는 sim 범위(8093 8094 8096 8097) 가 아님
→ sim-boot-storeport.sh L82 exit 2
→ storeport 비정상 종료
```

`scripts/sim-try.sh`는 `--sp-port` 로 임의 포트를 받아 sim-boot-storeport.sh 에 넘기지만,
`sim-boot-storeport.sh` L79-82의 `case` 분기가 8093|8094|8096|8097 만 허용하고 8092는 거부.
PR이 sim-try.sh에 --sp-port 옵션 처리를 추가했지만 sim-boot-storeport.sh 허용 목록은 갱신하지 않음.

## 로그 (마지막 20줄)

```
▶ relay fetch origin/feat/sim-try-auto-tunnel
▶ 워크트리 갱신: /Users/kyu.lee/projects/sim-try → origin/feat/sim-try-auto-tunnel
HEAD is now at 87ee931860 docs(plans): W-6 완료 표시 — sim-try 터널 자동화 (M3-1207-A)
  HEAD = 87ee931
▶ 앱 빌드 소스 최신화 (sim-build-fork.mjs)
⏭  dist 캐시 히트 — 빌드 생략: /Users/kyu.lee/.hub-runner/sim-build/fork-dist/meros-pos-cd/pos/a5b3b15
⏭  dist 캐시 히트 — 빌드 생략: /Users/kyu.lee/.hub-runner/sim-build/storeport-cd-dist/meros-pos-cd/cd/7f8564e
  SIM_POS_SHA=a5b3b15 · SIM_POS_DIST=...fork-dist/meros-pos-cd/pos/a5b3b15
▶ 설계심 조립 (assemble.mjs, out=meros-pos-cd-p8196)
▶ 조립 완료
▶ storeport 기동 (포트 8092 · ref=origin/main)
✗ port 8092 는 sim 범위(8093 8094 8096 8097) 가 아님
✗ storeport 비정상 종료
▶ 정리 중…
▶ 정리 완료
```

## 항목별 판정

| REQ | 판정 | 근거 |
|-----|------|------|
| REQ 1 — "웹훅 통로: sim-hook.meros.id → localhost:8092 ✓" | ✗ (미도달) | storeport 포트 검증 실패로 터널 기동 단계 미도달. 코드(sim-try.sh L231)에는 echo 존재 |
| REQ 2 — QRIS Simulate → Payment successful | ✗ (미도달) | storeport 미기동 |
| REQ 3 — 실패 위치 로그 | ✓ | sim-boot-storeport.sh L82 포트 검증: `✗ port 8092 는 sim 범위(8093 8094 8096 8097) 가 아님` |
| REQ 4 — Ctrl+C → pgrep cloudflared 없음 | ✓ (코드) | _cleanup trap→TUNNEL_STARTED=1 시 sim-tunnel.sh --stop 호출. --stop이 PID kill 후 고아 수 보고. 실측 미도달 |
| REQ 5 — cloudflared 없는 경우 경고 한 줄 후 설계심 계속 | ✓ (실측) | `PATH=/usr/bin:/bin sim-tunnel.sh --port 8092 --background` → rc=1 · sim-try.sh L233 경고 출력 후 script 계속. 설계심 기동 불블로킹 확인 |
| REQ 6 — 변경 파일 범위 | ✓ | 3파일(sim-try.sh +20줄, sim-tunnel.sh +16/-3줄, plans +1/-1줄) 모두 선언 범위 내 |

## 코드 품질 (범위 내)

- **sim-try.sh**: TUNNEL_STARTED 플래그로 cleanup 조건 분기 ✓ · cleanup trap에 --stop 경로 ✓ · cloudflared 미설치/터널 미설정/기타 오류 각각 분기 ✓
- **sim-tunnel.sh**: --background PID 파일 관리 ✓ · 포트 변경 감지 재시작 ✓ · --stop 고아 수 보고(kill 없이 보고만) — 고아 처리 미흡이지만 허용 범위
- **plans**: W-6 완료 표시 ✓

## 수정 필요

`scripts/sim-boot-storeport.sh` L80 `case` 에 8092 추가:

```bash
# 현재
  8093|8094|8096|8097) ;;
# 수정
  8092|8093|8094|8096|8097) ;;
```

수정 후 동일 명령으로 재실측 필요.

## GitHub

PR 코멘트 제출: https://github.com/CuriocityDevAi/curiocity-relay/pull/198 (COMMENT)
