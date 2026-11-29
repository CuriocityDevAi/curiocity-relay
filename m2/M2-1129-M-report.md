PR #500 · REQ1 해결 · REQ2 해결 · REQ3 해결

## PR

https://github.com/CuriocityDevAi/storeport/pull/500
브랜치: `feat/M2-1129-M-ci-red-cleanup`
커밋: `51d4b3e`

## gh pr checks 결과 (run 46282388714 외)

| Check | 결과 | 소요 | 링크 |
|-------|:----:|-----:|------|
| markers-and-forbidden | ✅ | 24s | https://github.com/CuriocityDevAi/storeport/actions/runs/46282388714/job/141407285379 |
| changes-filter | ✅ | 18s | https://github.com/CuriocityDevAi/storeport/actions/runs/46282388714/job/141407285124 |
| route | ✅ | 16s | https://github.com/CuriocityDevAi/storeport/actions/runs/46282388714/job/141407285396 |
| **heavy-mac-pos** | ✅ | 3m8s | https://github.com/CuriocityDevAi/storeport/actions/runs/46282388714/job/141407532264 |
| **heavy-mac-cd** | ✅ | 1m38s | https://github.com/CuriocityDevAi/storeport/actions/runs/46282388714/job/141407532230 |
| heavy-cloud | ⏭ skip | — | https://github.com/CuriocityDevAi/storeport/actions/runs/46282388714/job/141407533349 |
| actionlint | ✅ | 19s | https://github.com/CuriocityDevAi/storeport/actions/runs/46282388727/job/141407285226 |
| feature-map-check | ✅ | 25s | https://github.com/CuriocityDevAi/storeport/actions/runs/46282388806/job/141407285539 |

## REQ별 처리 내역

### REQ 1 · fork e2e-cd-pos 트리거 (rehearsal-dispatch.yml)

**해결**. `--fail-with-body`(curl 7.76+ 한정)를 `-o /tmp/fork_dispatch_body.json -w '%{http_code}'` 방식으로 교체.
- HTTP_STATUS ≥ 400 이면 `exit 1` + 응답 본문 출력 (토큰 미노출)
- HTTP_STATUS 정상이면 `dispatched: storeport/<sha> (HTTP <code>)` 출력

**검증 여부**: 미검증 (이 PR의 path 변경이 rehearsal-dispatch triggers와 불일치 → 실행 안 됨).
actionlint `-shellcheck ""` 통과 · 로직 단순 (HTTP_STATUS 숫자 비교) · curl 7.71 에서도 `-o -w` 플래그 지원 확인됨.

#498 FAIL / #499 PASS 원인 분석: storeport `.github/workflows/**` 변경이 `rehearsal-dispatch` 의 `paths:` (apps/customer-display/** 등)에 걸리지 않아 #499 에서는 rehearsal-dispatch 가 아예 실행되지 않았을 가능성 높음. 본 fix 는 실행될 때의 curl 오류 제거.

### REQ 2 · docker-smoke 3잡 (docker-smoke.yml)

**해결**. 3잡 모두 `Checkout` 직후 `Check Docker availability` 스텝 추가:
```
command -v docker && docker info → available=true  → 종전대로 실행
                  → available=false → ::warning:: + 잡 그린 통과
```
- `Set up Docker Buildx`, `Docker build/run`, `Compose cleanup` 모두 `if: steps.check_docker.outputs.available == 'true'` 조건 추가
- 클라우드 러너 옵션 미채택 (GitHub Actions 유료 분 발생)

**검증 여부**: 미검증 (docker-smoke는 Dockerfile/package.json 변경 시 트리거 · 이 PR 미해당).
actionlint 통과. Docker 없는 환경에서 `command -v docker` 가 non-zero 로 빠져나가는 것은 표준 동작.

### REQ 3 · heavy-mac 잡 분리 (ci.yml · heavy-steps/action.yml)

**해결 + 검증 완료**.

변경 내역:
- `heavy-steps/action.yml` — `scope` 입력 추가 (`pos` | `display` | 기본 `''`)
  - `scope != 'display'`: cc-standalone, build-cc, unit-cc, pos-integration, pos DB 스텝
  - `scope != 'pos'`: spec-guard-cd, customer-display, e2e-loyalty, wrangler-check
- `ci.yml` — `heavy-mac` 삭제 → `heavy-mac-pos`(scope=pos) + `heavy-mac-cd`(scope=display) 신설
  - 양 잡 독립(needs 없음) → 한쪽 실패가 다른 쪽 실행 차단 안 함
  - CI_VITE_PORT: heavy-mac-pos=5173+n, heavy-mac-cd=5174+n (충돌 방지)
- `ci-summary.yml` — annotation 필터 `heavy-mac` → `heavy-mac-pos or heavy-mac-cd` 추가
- `runner-watch.yml` — in_progress/queued 필터 `heavy-mac` → `heavy-mac-pos or heavy-mac-cd`

PR CI 실행 결과:
- heavy-mac-pos ✅ 3m8s (https://github.com/CuriocityDevAi/storeport/actions/runs/46282388714/job/141407532264)
- heavy-mac-cd ✅ 1m38s (https://github.com/CuriocityDevAi/storeport/actions/runs/46282388714/job/141407532230)

## 보존 요소 준수 확인

- 리포 설정/브랜치 보호: 미변경 ✅
- 러너 재시작/재설치: 없음 ✅
- Docker Desktop 설치: 없음 ✅
- FORK_DISPATCH_TOKEN 미노출: ✅
- agilo-fork-test 미사용: ✅
- apps/** 미변경: ✅ (.github/** 만 변경)

## 머지

머지 금지 조항 준수 · PR 오픈 상태 유지.
